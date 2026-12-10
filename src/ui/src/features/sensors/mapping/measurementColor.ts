import { MAX_TIME_SINCE_DATA_MS, type MapSensor } from "./models/MapSensor";

const sensorTypeColors: Record<string, [number, number, number]> = {
    soil_moisture: [38, 139, 75],
    air_temperature: [230, 126, 34],
    tilt: [43, 111, 176],
};
const offlineColor: [number, number, number] = [128, 128, 128];

const sensorValueKeys: Record<string, string> = {
    soil_moisture: "waterSatPerc",
    air_temperature: "tempc",
    tilt: "roll",
};

function percentile(values: number[], fraction: number): number {
    const position = (values.length - 1) * fraction;
    const lowerIndex = Math.floor(position);
    const upperIndex = Math.ceil(position);
    const weight = position - lowerIndex;
    return values[lowerIndex] * (1 - weight) + values[upperIndex] * weight;
}

function interpolateColor(value: number): string {
    const stops = [
        { position: 0, rgb: [33, 102, 172] },
        { position: 0.5, rgb: [255, 255, 191] },
        { position: 1, rgb: [178, 24, 43] },
    ];
    const upperIndex = stops.findIndex((stop) => stop.position >= value);
    const upper = stops[Math.max(upperIndex, 1)];
    const lower = stops[Math.max(upperIndex - 1, 0)];
    const amount = (value - lower.position) / (upper.position - lower.position);
    const rgb = lower.rgb.map((channel, index) =>
        Math.round(channel + (upper.rgb[index] - channel) * amount),
    );
    return `#${rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function colorToHex(color: number[]): string {
    return `#${color.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

// Keep sensor types distinct while fading older readings to gray over 24 hours.
export function getSensorFreshnessColor(sensor: MapSensor, now = Date.now()): string {
    const typeColor = sensorTypeColors[sensor.getDataType() ?? ""];
    const latestTime = sensor.getSensorData().at(-1)?.getGatewayTime().getTime();
    if (!typeColor || latestTime === undefined) return colorToHex(offlineColor);

    const age = Math.max(0, now - latestTime);
    const freshness = Math.max(0, 1 - age / MAX_TIME_SINCE_DATA_MS);
    const fadedColor = typeColor.map((channel, index) =>
        offlineColor[index] + (channel - offlineColor[index]) * freshness,
    );
    return colorToHex(fadedColor);
}

// Color a sensor's latest domain measurement against its historical 5th-95th percentiles.
export function getSensorValueColor(sensor: MapSensor): string {
    const key = sensorValueKeys[sensor.getDataType() ?? ""];
    if (!key) return "#808080";

    const values = sensor.getSensorData()
        .map((reading) => reading.getMeasurements()[key])
        .filter((value): value is number => Number.isFinite(value))
        .sort((a, b) => a - b);
    if (values.length === 0) return "#808080";

    const latestValue = sensor.getSensorData().at(-1)?.getMeasurements()[key];
    if (typeof latestValue !== "number" || !Number.isFinite(latestValue)) return "#808080";

    const low = percentile(values, 0.05);
    const high = percentile(values, 0.95);
    const normalized = high === low
        ? 0.5
        : Math.max(0, Math.min(1, (latestValue - low) / (high - low)));
    return interpolateColor(normalized);
}

export function getSensorValueLabel(sensor: MapSensor): string | null {
    const key = sensorValueKeys[sensor.getDataType() ?? ""];
    if (!key) return null;
    const value = sensor.getSensorData().at(-1)?.getMeasurements()[key];
    return typeof value === "number" && Number.isFinite(value)
        ? `${key}: ${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)}`
        : null;
}
