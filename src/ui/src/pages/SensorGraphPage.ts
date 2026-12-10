import type { Data } from "../features/sensors/data/models/Data";
import type { MapSensor } from "../features/sensors/mapping/models/MapSensor";

export interface GraphSeries {
    sensor: MapSensor;
    readings: Data[];
}

const lineColors = ["#007c91", "#d1495b", "#2a9d55", "#7b5ea7", "#e08e0b", "#344e86"];

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character] ?? character);
}

function formatValue(value: number): string {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 }).format(value);
}

function renderChart(series: GraphSeries[], parameter: string): string {
    // Keep the chart as SVG so it can be downloaded directly as an image.
    const points = series.flatMap(({ sensor, readings }, index) => readings
        .map((reading) => ({
            sensor,
            color: lineColors[index % lineColors.length],
            time: reading.getGatewayTime().getTime(),
            value: reading.getMeasurements()[parameter],
        }))
        .filter((point) => Number.isFinite(point.value)));
    if (points.length === 0) return `<p class="graph-empty">No values available for this parameter and time range.</p>`;

    const width = 960;
    const height = 420;
    const left = 72;
    const right = 28;
    const top = 24;
    const bottom = 55;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const minTime = Math.min(...points.map((point) => point.time));
    const maxTime = Math.max(...points.map((point) => point.time));
    const minValue = Math.min(...points.map((point) => point.value));
    const maxValue = Math.max(...points.map((point) => point.value));
    const timeSpan = maxTime - minTime || 1;
    const valueSpan = maxValue - minValue || Math.max(Math.abs(minValue) * 0.1, 1);
    const yMin = minValue - (maxValue === minValue ? valueSpan / 2 : valueSpan * 0.05);
    const yMax = maxValue + (maxValue === minValue ? valueSpan / 2 : valueSpan * 0.05);
    const x = (time: number) => left + ((time - minTime) / timeSpan) * plotWidth;
    const y = (value: number) => top + ((yMax - value) / (yMax - yMin)) * plotHeight;
    const grid = Array.from({ length: 5 }, (_, index) => {
        const ratio = index / 4;
        const yPosition = top + ratio * plotHeight;
        const value = yMax - ratio * (yMax - yMin);
        return `<line x1="${left}" y1="${yPosition}" x2="${width - right}" y2="${yPosition}" class="graph-grid-line"/><text x="${left - 10}" y="${yPosition + 4}" text-anchor="end">${formatValue(value)}</text>`;
    }).join("");
    const paths = series.map(({ sensor, readings }, index) => {
        const values = readings.map((reading) => ({
            time: reading.getGatewayTime().getTime(),
            value: reading.getMeasurements()[parameter],
        })).filter((point) => Number.isFinite(point.value)).sort((a, b) => a.time - b.time);
        if (values.length === 0) return "";
        const path = values.map((point, pointIndex) =>
            `${pointIndex === 0 ? "M" : "L"}${x(point.time).toFixed(2)},${y(point.value).toFixed(2)}`,
        ).join(" ");
        return `<g class="graph-series" data-sensor="${escapeHtml(sensor.getDevEUI())}"><path d="${path}" fill="none" stroke="${lineColors[index % lineColors.length]}" stroke-width="2.5"/><title>${escapeHtml(sensor.getDevName())}</title></g>`;
    }).join("");
    const startLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "short", timeStyle: "short" }).format(minTime);
    const endLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "short", timeStyle: "short" }).format(maxTime);

    return `
        <svg id="sensor-time-series" class="sensor-time-series" viewBox="0 0 ${width} ${height}" role="img" aria-label="Time series graph of ${escapeHtml(parameter)}">
            <style>
                .sensor-time-series text { font: 12px Arial, sans-serif; fill: #25343b; }
                .graph-grid-line { stroke: #dbe3e5; stroke-width: 1; }
                .graph-axis-line { stroke: #40545c; stroke-width: 1; }
                .graph-axis-title { font-weight: 700; }
            </style>
            <text x="${left}" y="16" class="graph-axis-title">${escapeHtml(parameter)}</text>
            ${grid}
            <line x1="${left}" y1="${top}" x2="${left}" y2="${top + plotHeight}" class="graph-axis-line"/>
            <line x1="${left}" y1="${top + plotHeight}" x2="${width - right}" y2="${top + plotHeight}" class="graph-axis-line"/>
            ${paths}
            <text x="${left}" y="${height - 16}">${escapeHtml(startLabel)}</text>
            <text x="${width - right}" y="${height - 16}" text-anchor="end">${escapeHtml(endLabel)}</text>
        </svg>
    `;
}

function renderDataTable(series: GraphSeries[], parameter: string): string {
    const rows = series.flatMap(({ sensor, readings }) => readings
        .filter((reading) => Number.isFinite(reading.getMeasurements()[parameter]))
        .map((reading) => ({
            sensor: sensor.getDevName(),
            reading,
        })))
        .sort((a, b) => a.reading.getGatewayTime().getTime() - b.reading.getGatewayTime().getTime());
    if (rows.length === 0) return `<p class="graph-empty">No data rows to display.</p>`;

    return `
        <div class="sensor-data-table-wrap">
            <table class="sensor-data-table">
                <thead><tr><th>Time</th><th>Sensor</th><th>${escapeHtml(parameter)}</th></tr></thead>
                <tbody>${rows.map(({ sensor, reading }) => `
                    <tr>
                        <td>${escapeHtml(reading.getGatewayTime().toLocaleString())}</td>
                        <td>${escapeHtml(sensor)}</td>
                        <td>${formatValue(reading.getMeasurements()[parameter])}</td>
                    </tr>
                `).join("")}</tbody>
            </table>
        </div>
    `;
}

export function renderSensorGraphResults(series: GraphSeries[], parameter: string): string {
    if (!parameter) return `<p class="graph-empty">No numeric measurements are available for the selected sensors.</p>`;
    return `${renderChart(series, parameter)}${renderDataTable(series, parameter)}`;
}

const primaryMeasurements: Record<string, string> = {
    soil_moisture: "waterSatPerc",
    air_temperature: "tempc",
    tilt: "roll",
};

export function renderSensorGraphPage(isActive: boolean, selectedSensor: MapSensor | null): string {
    const readings = selectedSensor?.getSensorData() ?? [];
    const availableMeasurements = [...new Set(readings.flatMap((reading) =>
        Object.keys(reading.getMeasurements()).filter((key) => key !== "sensorInt"),
    ))];
    const preferredMeasurement = selectedSensor
        ? primaryMeasurements[selectedSensor.getDataType() ?? ""]
        : undefined;
    const parameter = preferredMeasurement && availableMeasurements.includes(preferredMeasurement)
        ? preferredMeasurement
        : availableMeasurements[0] ?? "";
    const series = selectedSensor ? [{ sensor: selectedSensor, readings }] : [];
    return `
        <section class="sensor-graph-page" aria-labelledby="sensor-graph-title" ${isActive ? "" : "hidden"}>
            <div class="page-label"><span>SENSOR</span><span>TIME SERIES</span></div>
            <div class="sensor-graph-content">
                <div class="sensor-page-heading">
                    <div>
                        <p class="eyebrow">${escapeHtml(selectedSensor?.getDeviceType() ?? "Sensor data")}</p>
                        <h1 id="sensor-graph-title">${escapeHtml(selectedSensor?.getDevName() ?? "Sensor graph")}</h1>
                    </div>
                    <button class="return-to-map" type="button" data-page="Device map">Back to device map</button>
                </div>
                <div class="graph-actions">
                    <button class="return-to-map" type="button" data-page="Sensor data">Back to sensor details</button>
                    <button id="download-graph-csv" type="button">Download CSV</button>
                    <button id="download-graph-image" type="button">Download graph image (SVG)</button>
                </div>
                <p>Showing all available readings for this sensor. The graph uses ${escapeHtml(parameter || "available sensor data")}.</p>
                <p id="graph-status" class="onboarding-status" role="status" aria-live="polite"></p>
                <div id="graph-results">${renderSensorGraphResults(series, parameter)}</div>
            </div>
        </section>
    `;
}
