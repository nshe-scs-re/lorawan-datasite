import { expect, test } from "vitest";
import { mockSensors } from "../../test_sensors/mockSensors";
import { MapSensor } from "./models/MapSensor";
import { getSensorFreshnessColor } from "./measurementColor";

function sensorOfType(dataType: string): MapSensor {
    const source = mockSensors[0];
    return new MapSensor(
        source.getDevEUI(),
        source.getDevName(),
        "sensor",
        [],
        -1,
        -1,
        source.getProjectHistory(),
        source.getSensorData(),
        dataType,
    );
}

test("fresh sensors retain distinct colors for each sensor type", () => {
    const soilMoisture = sensorOfType("soil_moisture");
    const airTemperature = sensorOfType("air_temperature");
    const tilt = sensorOfType("tilt");
    const now = soilMoisture.getSensorData().at(-1)!.getGatewayTime().getTime();

    expect(getSensorFreshnessColor(soilMoisture, now)).toBe("#268b4b");
    expect(getSensorFreshnessColor(airTemperature, now)).toBe("#e67e22");
    expect(getSensorFreshnessColor(tilt, now)).toBe("#2b6fb0");
});

test("sensor marker colors fade toward gray over the 24-hour offline window", () => {
    const sensor = sensorOfType("soil_moisture");
    const latestTime = sensor.getSensorData().at(-1)!.getGatewayTime().getTime();

    expect(getSensorFreshnessColor(sensor, latestTime + 12 * 60 * 60 * 1000)).not.toBe("#268b4b");
    expect(getSensorFreshnessColor(sensor, latestTime + 24 * 60 * 60 * 1000)).toBe("#808080");
});
