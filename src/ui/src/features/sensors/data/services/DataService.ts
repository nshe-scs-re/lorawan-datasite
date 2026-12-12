import { Data } from "../models/Data";
import { SoilMoistureData } from "../models/SoilMoistureData";
import { AirTempData } from "../models/AirTempData";
import { TiltData } from "../models/TiltData";
import { mockSensors, USE_MOCK_SENSORS } from "../../../test_sensors/mockSensors";
import type { MapSensor } from "../../mapping/models/MapSensor";

type DataType = "soil_moisture" | "air_temperature" | "tilt";

// The science-data-api owns all SQL for the SCS-RE db. These functions only send requests to it.
const SENSORS_API = "/api/sensors";

// One reading returned by the science-data-api. Columns that don't apply to a data_type are null.
// NUMERIC columns come back from Postgres as strings, hence string | number.
interface SensorDataRow {
    data_type: DataType;
    gateway_time: string;
    sensor_int: number | null;
    temp_c: string | number | null;
    soil_water_sat_perc: string | number | null;
    soil_conduct_uscm: string | number | null;
    roll: string | number | null;
    pitch: string | number | null;
}

// Throws with the API's error message if the response isn't ok, otherwise returns the JSON body.
async function readResponse<T>(response: Response): Promise<T> {
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(body.error ?? `Data API request failed with status ${response.status}`);
    }

    return body as T;
}

// Convert the returned generalized row data into a specific data type object
function rowToData(row: SensorDataRow): Data {
    const gatewayTime = new Date(row.gateway_time);

    switch (row.data_type) {
        case "soil_moisture":
            return new SoilMoistureData(
                gatewayTime,
                Number(row.sensor_int),
                Number(row.temp_c),
                Number(row.soil_water_sat_perc),
                Number(row.soil_conduct_uscm),
            );
        case "air_temperature":
            return new AirTempData(
                gatewayTime, 
                Number(row.sensor_int), 
                Number(row.temp_c)
            );
        case "tilt":
            return new TiltData(
                gatewayTime, 
                Number(row.roll), 
                Number(row.pitch)
            );
        default:
            throw new Error(`Sensor data type is not supported ${row.data_type}`);
    }
}

// Returns the most recent reading for a sensor, or throws if it has none.
export async function getLatestData(devEUI: string): Promise<Data> {
    // MOCK testing call
    if (USE_MOCK_SENSORS) {
        const sensor = mockSensors.find((s) => s.getDevEUI() === devEUI);
        if (!sensor) {
            throw new Error(`No mock sensor found with devEUI ${devEUI}`);
        }

        const latest = sensor.getSensorData().at(-1);
        if (!latest) {
            throw new Error(`No data found for sensor ${devEUI}`);
        }
        
        return latest;
    }

    // Actual science data call. The API responds 404 if the sensor has no readings.
    const row = await readResponse<SensorDataRow>(
        await fetch(`${SENSORS_API}/${encodeURIComponent(devEUI)}/data/latest`)
    );
    return rowToData(row);
}

// Fetches the most recent reading for each sensor and adds it to that sensor's data array.
// Sensors with no readings are left unchanged.
export async function getLatestDataForAll(sensors: MapSensor[]): Promise<void> {
    for (const sensor of sensors) {
        try {
            const latest = await getLatestData(sensor.getDevEUI())
            const data = sensor.getSensorData();
            const current = data.at(-1);

            // If the current data is the most recent, dont waste time filling it again
            if (current && current.getGatewayTime().getTime() >= latest.getGatewayTime().getTime()) {
                continue;
            }

            sensor.setSensorData([...data, latest]);
        } catch {
            // No data (or unknown devEUI) for this sensor; leave its data array as is
        }
    }
}

// Returns a sensor's readings between minDate and maxDate (inclusive), oldest first.
export async function getDataInDateRange(devEUI: string, minDate: Date, maxDate: Date): Promise<Data[]> {
    // MOCK testing call
    if (USE_MOCK_SENSORS) {
        const sensor = mockSensors.find((s) => s.getDevEUI() === devEUI);
        if (!sensor) {
            throw new Error(`No mock sensor found with devEUI ${devEUI}`);
        }

        return sensor.getSensorData().filter((d) => {
                const t = d.getGatewayTime().getTime();
                return t >= minDate.getTime() && t <= maxDate.getTime();
            }).sort((a, b) => 
                a.getGatewayTime().getTime() - b.getGatewayTime().getTime()
            );
    }

    // Actual science data call
    const params = new URLSearchParams({
        minDate: minDate.toISOString(),
        maxDate: maxDate.toISOString(),
    });
    const rows = await readResponse<SensorDataRow[]>(
        await fetch(`${SENSORS_API}/${encodeURIComponent(devEUI)}/data?${params}`)
    );
    return rows.map(rowToData);
}

// Quote a CSV field if it contains a comma, quote, or newline.
function quoteCsv(value: string): string {
    return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

// Builds a CSV of every reading on the sensor, oldest first.
export function sensorDataToCsv(sensor: MapSensor): string {
    const data = [...sensor.getSensorData()].sort(
        (a, b) => a.getGatewayTime().getTime() - b.getGatewayTime().getTime()
    );

    const measurementKeys: string[] = [];
    for (const d of data) {
        for (const key of Object.keys(d.getMeasurements())) {
            if (!measurementKeys.includes(key)) measurementKeys.push(key);
        }
    }

    const header = ["gateway_time", "data_type", ...measurementKeys];
    const rows = data.map((d) => {
        const measurements = d.getMeasurements();
        return [
            d.getGatewayTime().toISOString(),
            d.getDataType(),
            ...measurementKeys.map((key) => (key in measurements ? String(measurements[key]) : "")),
        ];
    });

    return [header, ...rows]
        .map((row) => row.map(quoteCsv).join(","))
        .join("\r\n");
}

// Triggers a browser download of all of the sensor's data as a CSV file.
export function downloadSensorDataCsv(sensor: MapSensor): void {
    const csv = sensorDataToCsv(sensor);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    //filename with a replace to replace unsafe characters with underscores
    const fileName = `${sensor.getDevName()}_${sensor.getDevEUI()}`.replace(/[^\w.-]+/g, "_");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName}_data.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
