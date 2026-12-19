import { OnboardSensorRequest } from "../models/OnboardSensorRequest";

// The science-data-api owns all SQL for the onboard request db and the SCS-RE db.
// These functions only send requests to it.
const ONBOARDING_API = "/api/onboarding/requests";

// Throws with the API's error message if the response isn't ok, otherwise returns the JSON body.
async function readResponse<T>(response: Response): Promise<T> {
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(body.error ?? `Onboarding API request failed with status ${response.status}`);
    }

    return body as T;
}

// Sends the request object to the onboarding-api, which stores it in the onboard request db
// with a pending status (0). Sets and returns the new request id.
export async function submitRequest(request: OnboardSensorRequest): Promise<number> {
    const response = await fetch(ONBOARDING_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: request.convertToJson(),
    });

    const { request_id } = await readResponse<{ request_id: number }>(response);
    request.setRequestId(request_id);
    return request_id;
}

// Updates the onboard request db with the status number according to if it is approved (1) or denied (2).
export async function updateRequestStatus(requestId: number, statusValue: number): Promise<void> {
    // Validate the request ID
    if (!Number.isInteger(requestId) || requestId <= 0) {
        throw new Error(`Request ID is not valid. Was ${requestId}, should be a positive integer`);
    }

    // Validate the status value
    if (!Number.isInteger(statusValue) || statusValue < 0 || statusValue > 2) {
        throw new Error(`Status value is not valid. Was ${statusValue}, Should be 0, 1, or 2`);
    }

    const response = await fetch(`${ONBOARDING_API}/${requestId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusValue }),
    });

    await readResponse(response);
}

// Called when sensor is approved. Has the onboarding-api send the request to the SCS-RE db.
// Returns the new SCS-RE device id.
export async function registerSensor(requestId: number): Promise<number> {
    // Validate the request ID
    if (!Number.isInteger(requestId) || requestId <= 0) {
        throw new Error(`Request ID is not valid. Was ${requestId}, should be a positive integer`);
    }

    const response = await fetch(`${ONBOARDING_API}/${requestId}/register`, {
        method: "POST",
    });

    const { device_id } = await readResponse<{ device_id: number }>(response);
    return device_id;
}

// Which sensor photo it is. Also the sub folder it is saved in and its tag in the asset db.
export type SensorPhotoType = "close_up" | "context";

// Takes in the image added to the onboarding form, confirms it is an image, then saves
// the full sized image and a thumbnail named after the sensor. Returns the full sized image's asset id.
export async function submitSensorPhoto(image: File, sensorName: string, photoType: SensorPhotoType): Promise<number> {
    // Confirm the file is an image
    if (!image.type.startsWith("image/")) {
        throw new Error(`File is not an image. Was ${image.type || "unknown"}`);
    }

    const thumbnail = await createThumbnail(image);
    // Characters other than letters, numbers, _ and - become _ so the name is a safe file name
    const fileName = `${sensorName.replace(/[^A-Za-z0-9_-]/g, "_")}.${image.type.split("/")[1]}`;

    return saveSensorPhoto(image, thumbnail, fileName, photoType);
}

// Scales the image down to 256px wide, keeping its shape and image type.
async function createThumbnail(image: File): Promise<Blob> {
    const bitmap = await createImageBitmap(image, { resizeWidth: 256 });

    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);

    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not create thumbnail")), image.type);
    });
}

// Has the login-asset-api save the full sized image to sensor_photos/full/<photoType> and the thumbnail
// to sensor_photos/thumbnail/<photoType>. Only the full sized image is added to the asset db, so its asset id is returned.
async function saveSensorPhoto(image: Blob, thumbnail: Blob, fileName: string, photoType: SensorPhotoType): Promise<number> {
    const { asset_id } = await readResponse<{ asset_id: number }>(
        await fetch(`/api/assets/sensor-photos/full/${photoType}/${encodeURIComponent(fileName)}`, { method: "PUT", body: image }));
    await readResponse(
        await fetch(`/api/assets/sensor-photos/thumbnail/${photoType}/${encodeURIComponent(fileName)}`, { method: "PUT", body: thumbnail }));

    return asset_id;
}
