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

// Sends the request object to the science-data-api, which stores it in the onboard request db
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

// Called when sensor is approved. Has the science-data-api send the request to the SCS-RE db.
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
