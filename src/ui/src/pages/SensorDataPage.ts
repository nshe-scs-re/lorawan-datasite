import type { MapSensor } from "../features/sensors/mapping/models/MapSensor";
import { getSensorValueColor, getSensorValueLabel } from "../features/sensors/mapping/measurementColor";
import closeUpFallback from "../features/test_sensors/test_sensor_images/Close_Up_Not_Found.png";
import contextFallback from "../features/test_sensors/test_sensor_images/Context_Not_Found.png";

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character] ?? character);
}

export function renderSensorDataPage(
    isActive: boolean,
    sensor: MapSensor | null,
): string {
    if (!sensor) {
        return `
            <section class="sensor-data-page" aria-labelledby="sensor-data-title" hidden>
                <h1 id="sensor-data-title">Select a sensor from the map</h1>
            </section>
        `;
    }

    const deployment = sensor.getProjectHistory().getDeploymentInfo();
    const latestData = sensor.getSensorData().at(-1);
    const measurementKeys = [...new Set(sensor.getSensorData().flatMap(
        (reading) => Object.keys(reading.getMeasurements()).filter((key) => key !== "sensorInt"),
    ))];
    const currentValueLabel = getSensorValueLabel(sensor);
    const closeUpId = sensor.getImageCloseUpAssetId();
    const contextId = sensor.getImageContextAssetId();
    const sensorRows = [...sensor.getSensorData()]
        .sort((a, b) => b.getGatewayTime().getTime() - a.getGatewayTime().getTime());
    const tableMarkup = sensorRows.length > 0
        ? `<div class="sensor-data-table-wrap"><table class="sensor-data-table">
            <thead><tr><th>Time</th>${measurementKeys.map((key) => `<th>${escapeHtml(key)}</th>`).join("")}</tr></thead>
            <tbody>${sensorRows.map((reading) => {
                const values = reading.getMeasurements();
                return `<tr><td>${escapeHtml(reading.getGatewayTime().toLocaleString())}</td>${measurementKeys.map((key) => `<td>${Number.isFinite(values[key]) ? escapeHtml(new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 }).format(values[key])) : "—"}</td>`).join("")}</tr>`;
            }).join("")}</tbody>
        </table></div>`
        : `<p>No sensor readings are available.</p>`;

    return `
        <section class="sensor-data-page" aria-labelledby="sensor-data-title" ${isActive ? "" : "hidden"}>
            <div class="page-label"><span>SENSOR</span><span>DATA</span></div>
            <div class="sensor-data-content">
                <div class="sensor-page-heading">
                    <div>
                        <p class="eyebrow">${escapeHtml(sensor.getDeviceType())}</p>
                        <h1 id="sensor-data-title">${escapeHtml(sensor.getDevName())}</h1>
                    </div>
                    <button class="return-to-map" type="button" data-page="Device map">Back to device map</button>
                </div>
                <p>Device EUI: <code>${escapeHtml(sensor.getDevEUI())}</code></p>
                <p>Classification: ${escapeHtml(sensor.getDeviceType())}</p>
                <p>Project: ${escapeHtml(sensor.getProjectHistory().getProject().getTitle())}</p>
                <p>Deployment date: <time datetime="${escapeHtml(deployment.getDeploymentDate().toISOString())}">${escapeHtml(deployment.getDeploymentDate().toLocaleString())}</time></p>
                <p class="${sensor.getConnectionStatus() ? "sensor-status is-connected" : "sensor-status is-offline"}">Connection: ${sensor.getConnectionStatus() ? "Connected" : "Offline"}</p>
                <p class="sensor-current-value">
                    <span class="sensor-value-swatch" style="background-color:${getSensorValueColor(sensor)}" aria-hidden="true"></span>
                    Current value: ${escapeHtml(currentValueLabel ?? "No current value")}
                    ${latestData ? `<small>Based on historical 5th–95th percentile distribution</small>` : ""}
                </p>
                <div class="deployment-photos">
                    <figure>
                        <img src="${closeUpFallback}" alt="${closeUpId > 4 ? `Close-up photo asset ${closeUpId} is not served by the current API` : "Close-up deployment photo unavailable"}">
                        <figcaption>Close-up deployment photo${closeUpId > 4 ? ` (asset ${closeUpId} not served by API)` : " (default image)"}</figcaption>
                    </figure>
                    <figure>
                        <img src="${contextFallback}" alt="${contextId > 4 ? `Context photo asset ${contextId} is not served by the current API` : "Context deployment photo unavailable"}">
                        <figcaption>Context deployment photo${contextId > 4 ? ` (asset ${contextId} not served by API)` : " (default image)"}</figcaption>
                    </figure>
                </div>
                <div class="sensor-data-actions">
                    <button class="auth-submit" type="button" data-page="Sensor graph">View time-series graph</button>
                    <button class="return-to-map" id="download-sensor-csv" type="button">Download CSV</button>
                </div>
                <h2>Sensor readings</h2>
                ${tableMarkup}
            </div>
        </section>
    `;
}