import { MapSensor } from "../models/MapSensor";
import { SensorComment } from "../../sensor_information/models/SensorComment";
import { ProjectHistory } from "../../sensor_information/models/ProjectHistory";
import { Project } from "../../sensor_information/models/Project";
import { Deployment } from "../../sensor_information/models/Deployment";
import { Data } from "../../data/models/Data";
import { getLatestData } from "../../data/services/DataService";
import { mockSensors, USE_MOCK_SENSORS } from "../../../test_sensors/mockSensors";

// The science-data-api owns all SQL for the SCS-RE db. These functions only send requests to it.
const SENSORS_API = "/api/sensors";

// One sensor row returned by the science-data-api. NUMERIC columns come back from Postgres as strings.
interface SensorRow {
    device_id: number;
    device_type: string;
    dev_eui: string;
    name: string;
    project_name: string;
    contact_first_name: string;
    contact_last_name: string;
    email: string;
    deployment_datetime: string;
    latitude: string | number;
    longitude: string | number;
    close_up_image_id: number | null;
    context_image_id: number | null;
    comments: {
        datetime: string;
        comment: string | null
    }[];
}

// Throws with the API's error message if the response isn't ok, otherwise returns the JSON body.
async function readResponse<T>(response: Response): Promise<T> {
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(body.error ?? `Sensor API request failed with status ${response.status}`);
    }

    return body as T;
}

async function rowToMapSensor(row: SensorRow): Promise<MapSensor> {
    const comments = row.comments.map(
        (c) => new SensorComment(new Date(c.datetime), c.comment ?? ""),
    );

    const history = new ProjectHistory(
        new Project(row.project_name),
        row.contact_first_name,
        row.contact_last_name,
        row.email,
        new Deployment(
            new Date(row.deployment_datetime),
            Number(row.longitude),
            Number(row.latitude),
        ),
    );

    // Only the latest reading is loaded for the map; it drives connection status.
    // A sensor with no readings gets an empty array and shows as offline.
    let sensorData: Data[] = [];
    try {
        sensorData = [await getLatestData(row.dev_eui)];
    } catch {
        sensorData = [];
    }

    return new MapSensor(
        row.dev_eui,
        row.name,
        row.device_type,
        comments,
        row.close_up_image_id ?? -1,
        row.context_image_id ?? -1,
        history,
        sensorData,
    );
}

// Returns every sensor
export async function getAllSensors(): Promise<MapSensor[]> {
    // MOCK testing call
    if (USE_MOCK_SENSORS) {
        return mockSensors;
    }

    // Actual science data call
    const rows = await readResponse<SensorRow[]>(await fetch(SENSORS_API));
    return Promise.all(rows.map(rowToMapSensor));
}

// Returns the sensor with the given devEUI, or throws if none exists.
export async function getSensor(devEUI: string): Promise<MapSensor> {
    // MOCK testing call
    if (USE_MOCK_SENSORS) {
        const sensor = mockSensors.find((s) => s.getDevEUI() === devEUI);
        if (!sensor) {
            throw new Error(`No mock sensor found with devEUI ${devEUI}`);
        }
        return sensor;
    }

    // Actual science data call. The API responds 404 if there is no sensor with that devEUI.
    const row = await readResponse<SensorRow>(
        await fetch(`${SENSORS_API}/${encodeURIComponent(devEUI)}`)
    );
    return rowToMapSensor(row);
}

// Returns sensors whose deployment coordinates fall inside the box (bounds inclusive).
export async function getSensorsWithinRange(longMin: number, longMax: number, latMin: number, latMax: number): Promise<MapSensor[]> {
    // MOCK testing call
    if (USE_MOCK_SENSORS) {
        return mockSensors.filter((s) => {
            const [longitude, latitude] = s.getSensorLocation();
            return longitude >= longMin && longitude <= longMax && latitude >= latMin && latitude <= latMax;
        });
    }

    // Actual science data call
    const params = new URLSearchParams({
        longMin: String(longMin),
        longMax: String(longMax),
        latMin: String(latMin),
        latMax: String(latMax),
    });
    const rows = await readResponse<SensorRow[]>(await fetch(`${SENSORS_API}?${params}`));
    return Promise.all(rows.map(rowToMapSensor));
}
