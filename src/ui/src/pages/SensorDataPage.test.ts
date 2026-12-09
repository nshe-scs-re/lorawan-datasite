import { expect, test } from "vitest";
import { mockSensors } from "../features/test_sensors/mockSensors.ts";
import { renderSensorDataPage } from "./SensorDataPage.ts";

test("renders a return-to-map control with the map navigation target", () => {
    const markup = renderSensorDataPage(true, mockSensors[0]);

    expect(markup).toContain('data-page="Device map"');
    expect(markup.indexOf('data-page="Device map"')).toBeLessThan(markup.indexOf("Device EUI:"));
    expect(markup).toContain('data-page="Sensor graph"');
    expect(markup).toContain('id="download-sensor-csv"');
    expect(markup).toContain("Sensor readings");
    expect(markup).toContain("Deployment date:");
    expect(markup).toContain("Project:");
});
