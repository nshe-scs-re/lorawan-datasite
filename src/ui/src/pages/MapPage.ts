import * as L from "leaflet";
import { getAllSensors } from "../features/sensors/mapping/services/SensorService";
import type { MapSensor } from "../features/sensors/mapping/models/MapSensor";
import { getSensorFreshnessColor, getSensorValueLabel } from "../features/sensors/mapping/measurementColor";
import closeUpFallback from "../features/test_sensors/test_sensor_images/Close_Up_Not_Found.png";
import "leaflet/dist/leaflet.css";

let map: L.Map | undefined;

function createSensorPreview(
    sensor: MapSensor,
    onSelectSensor: (sensor: MapSensor) => void,
): HTMLElement {
    const preview = document.createElement("div");
    preview.className = "sensor-popup";

    const photo = document.createElement("img");
    photo.className = "sensor-preview-photo";
    photo.src = closeUpFallback;
    photo.alt = sensor.getImageCloseUpAssetId() > 4
        ? `Close-up photo asset ${sensor.getImageCloseUpAssetId()} is unavailable`
        : "Default close-up sensor photo";
    preview.append(photo);

    const details = document.createElement("div");
    details.className = "sensor-popup-details";
    const title = document.createElement("h2");
    title.textContent = sensor.getDevName();
    details.append(title);

    const deviceType = document.createElement("p");
    deviceType.textContent = `Type: ${sensor.getDeviceType()}`;
    details.append(deviceType);

    const isConnected = sensor.getConnectionStatus();
    const status = document.createElement("p");
    status.textContent = `Status: ${isConnected ? "Connected" : "Offline"}`;
    details.append(status);

    const deploymentDate = document.createElement("p");
    deploymentDate.textContent = `Deployed: ${new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
    }).format(sensor.getProjectHistory().getDeploymentInfo().getDeploymentDate())}`;
    details.append(deploymentDate);

    const latestValue = document.createElement("p");
    latestValue.className = "sensor-preview-value";
    latestValue.textContent = `Most recent: ${getSensorValueLabel(sensor) ?? "No data"}`;
    details.append(latestValue);

    const swatch = document.createElement("span");
    swatch.className = "sensor-value-swatch";
    swatch.style.backgroundColor = getSensorFreshnessColor(sensor);
    swatch.setAttribute("aria-label", `Sensor type and freshness color${isConnected ? "" : "; offline"}`);
    latestValue.prepend(swatch);
    preview.append(details);

    const dataButton = document.createElement("button");
    dataButton.className = "sensor-preview-data-button";
    dataButton.type = "button";
    dataButton.textContent = "View sensor data";
    dataButton.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectSensor(sensor);
    });
    preview.append(dataButton);

    return preview;
}

export function renderMapPage(isActive: boolean): string {
    return `
        <section class="device-map-page" aria-labelledby="device-map-title" ${isActive ? "" : "hidden"}>
            <div class="page-label"><span>PAGE 02</span><span>DEVICE MAP</span></div>
            <div class="map-heading">
                <h1 id="device-map-title">Device map</h1>
                <p><span class="offline-map-key" aria-hidden="true"></span> Hover or click for preview; use its button to view data. Marker color identifies sensor type and fades toward gray as readings get older (offline after 24 hours).</p>
            </div>
            <div class="device-map" id="sensor-map" role="region" aria-label="Interactive map of deployed sensors"></div>
        </section>
    `;
}

export async function initializeMap(onSelectSensor: (sensor: MapSensor) => void): Promise<void> {
    const container = document.getElementById("sensor-map");
    if (!container) {
        throw new Error("The sensor map container is missing.");
    }

    try {
        const sensors = await getAllSensors();
        if (!container.isConnected) return;
        // Remove any previous Leaflet instance before attaching a map to the rendered container.
        destroyMap();
        const activeMap = L.map(container).setView([39.53, -119.82], 12);
        map = activeMap;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(activeMap);

        const sensorLocations: L.LatLng[] = [];

        sensors.forEach((sensor) => {
            // Sensor locations are stored as [longitude, latitude]; Leaflet uses [latitude, longitude].
            const [longitude, latitude] = sensor.getSensorLocation();
            const location = L.latLng(latitude, longitude);
            const sensorColor = getSensorFreshnessColor(sensor);

            const marker = L.circleMarker(location, {
                radius: 9,
                color: "#ffffff",
                weight: 2,
                fillColor: sensorColor,
                fillOpacity: 0.9,
            })
                .addTo(activeMap);
            const popup = L.popup({
                autoPan: true,
                autoPanPadding: [20, 20],
                keepInView: true,
                maxWidth: 380,
                minWidth: 280,
            }).setContent(createSensorPreview(sensor, onSelectSensor));
            let closeTimer: number | undefined;
            const cancelClose = () => {
                if (closeTimer !== undefined) window.clearTimeout(closeTimer);
                closeTimer = undefined;
            };
            const scheduleClose = () => {
                cancelClose();
                // Allow the pointer to move from the marker into its popup before closing it.
                closeTimer = window.setTimeout(() => marker.closePopup(), 180);
            };

            marker.bindPopup(popup);
            marker.on("mouseover", () => marker.openPopup());
            marker.on("mouseout", scheduleClose);
            marker.on("click", () => {
                cancelClose();
                marker.openPopup();
            });
            marker.on("popupopen", () => {
                cancelClose();
                const popupElement = popup.getElement();
                popupElement?.addEventListener("mouseenter", cancelClose);
                popupElement?.addEventListener("mouseleave", scheduleClose);
            });

            sensorLocations.push(location);
        });

        // Frame the map around all sensors, using a close view when there is only one.
        if (sensorLocations.length === 1) {
            activeMap.setView(sensorLocations[0], 14);
        } else if (sensorLocations.length > 1) {
            activeMap.fitBounds(L.latLngBounds(sensorLocations).pad(0.2), { maxZoom: 14 });
        }

        activeMap.invalidateSize();
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        container.textContent = `Unable to load sensors: ${message}`;
    }
}

export function destroyMap(): void {
    // Leaflet binds event handlers to the container, so remove its instance on page changes.
    map?.remove();
    map = undefined;
}
