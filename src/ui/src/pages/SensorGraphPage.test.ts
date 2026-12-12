import { expect, test } from "vitest";
import { mockSensors } from "../features/test_sensors/mockSensors.ts";
import { renderSensorGraphPage, renderSensorGraphResults } from "./SensorGraphPage.ts";

test("renders a simple graph with no filter controls and an easy-to-find return button", () => {
    const markup = renderSensorGraphPage(true, mockSensors[0]);

    expect(markup).not.toContain("<form");
    expect(markup).not.toContain("<select");
    expect(markup).not.toContain('type="checkbox"');
    expect(markup).toContain("Showing all available readings for this sensor.");
    expect(markup.indexOf('data-page="Device map"')).toBeLessThan(markup.indexOf("Download CSV"));
    expect(markup.indexOf('data-page="Sensor data"')).toBeLessThan(markup.indexOf("Download CSV"));
    expect(markup.indexOf('data-page="Sensor data"')).toBeLessThan(markup.indexOf("Download graph image (SVG)"));
    expect(markup).toContain('id="sensor-time-series"');
});

test("renders an SVG time-series graph and matching data table", () => {
    const sensor = mockSensors[0];
    const markup = renderSensorGraphResults(
        [{ sensor, readings: sensor.getSensorData() }],
        "waterSatPerc",
    );

    expect(markup).toContain('id="sensor-time-series"');
    expect(markup).toContain("graph-series");
    expect(markup).toContain("<table");
    expect(markup).toContain("waterSatPerc");
});
