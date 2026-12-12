import { OnboardSensorRequest } from "../features/sensors/onboarding/models/OnboardSensorRequest";
import { Deployment } from "../features/sensors/sensor_information/models/Deployment";
import { Project } from "../features/sensors/sensor_information/models/Project";
import { ProjectHistory } from "../features/sensors/sensor_information/models/ProjectHistory";
import { SensorComment } from "../features/sensors/sensor_information/models/SensorComment";

export interface OnboardingContact {
    first_name: string;
    last_name: string;
    email: string;
}

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character] ?? character);
}

function formString(formData: FormData, name: string): string {
    const value = formData.get(name);
    if (typeof value !== "string") {
        throw new Error(`Missing form value: ${name}`);
    }
    return value.trim();
}

function positiveInteger(formData: FormData, name: string): number {
    const value = Number(formString(formData, name));
    if (!Number.isInteger(value) || value <= 0) {
        throw new Error("Enter a valid positive asset ID for both deployment photos.");
    }
    return value;
}

// Convert the browser form values into the model shape expected by the onboarding API.
export function buildOnboardSensorRequest(
    formData: FormData,
): OnboardSensorRequest {
    const deviceType = formString(formData, "deviceType");
    // Must match device.device_type in the SCS-RE db
    if (!["sensor", "border gateway", "relay gateway"].includes(deviceType)) {
        throw new Error("Select a supported device type.");
    }

    const longitude = Number(formString(formData, "longitude"));
    const latitude = Number(formString(formData, "latitude"));
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        throw new Error("Longitude must be a number from -180 to 180.");
    }
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        throw new Error("Latitude must be a number from -90 to 90.");
    }

    const deploymentDate = new Date(formString(formData, "deploymentDate"));
    if (Number.isNaN(deploymentDate.getTime())) {
        throw new Error("Enter a valid deployment date and time.");
    }

    const commentsText = formString(formData, "comments");
    const comments = commentsText
        ? [new SensorComment(new Date(), commentsText)]
        : [];
    const history = new ProjectHistory(
        new Project(formString(formData, "projectAssociation")),
        formString(formData, "contactFName"),
        formString(formData, "contactLName"),
        formString(formData, "email"),
        new Deployment(deploymentDate, longitude, latitude),
    );

    return new OnboardSensorRequest(
        formString(formData, "devEUI"),
        formString(formData, "devName"),
        deviceType,
        comments,
        positiveInteger(formData, "imageCloseUpAssetId"),
        positiveInteger(formData, "imageContextAssetId"),
        history,
        formString(formData, "devAddr"),
        formString(formData, "joinEUI"),
        formString(formData, "devNwsKey"),
        formString(formData, "devAppsKey"),
        formString(formData, "appKey"),
        formString(formData, "atPin"),
        formString(formData, "otaPin"),
        formString(formData, "serialNo"),
        formString(formData, "devMake"),
        formString(formData, "devModel"),
    );
}

function renderField(
    id: string,
    label: string,
    name: string,
    options: {
        type?: string;
        pattern?: string;
        maxlength?: number;
        placeholder?: string;
        value?: string;
        min?: number;
        max?: number;
        step?: string;
    } = {},
): string {
    const type = options.type ?? "text";
    const attributes = [
        `type="${type}"`,
        `id="${id}"`,
        `name="${name}"`,
        "required",
        options.pattern ? `pattern="${options.pattern}"` : "",
        options.maxlength ? `maxlength="${options.maxlength}"` : "",
        options.placeholder ? `placeholder="${escapeHtml(options.placeholder)}"` : "",
        options.value !== undefined ? `value="${escapeHtml(options.value)}"` : "",
        options.min !== undefined ? `min="${options.min}"` : "",
        options.max !== undefined ? `max="${options.max}"` : "",
        options.step ? `step="${options.step}"` : "",
    ].filter(Boolean).join(" ");

    return `<label for="${id}">${label}</label><input ${attributes}>`;
}

export function renderOnboardingPage(
    isActive: boolean,
    contact: OnboardingContact,
    statusMessage = "",
): string {
    const firstName = escapeHtml(contact.first_name);
    const lastName = escapeHtml(contact.last_name);
    const email = escapeHtml(contact.email);

    return `
        <section class="onboarding-page" aria-labelledby="onboarding-title" ${isActive ? "" : "hidden"}>
            <div class="page-label"><span>PAGE 04</span><span>ONBOARDING</span></div>
            <div class="onboarding-content">
                <p class="eyebrow">SENSOR ONBOARDING</p>
                <h1 id="onboarding-title">Onboard a sensor</h1>
                <p>Submit a sensor request for review. Contact information is prefilled from your login and can be edited.</p>
                <form id="onboarding-form">
                    <fieldset>
                        <legend>Point of contact</legend>
                        ${renderField("onboard-contact-first", "First name", "contactFName", { value: firstName })}
                        ${renderField("onboard-contact-last", "Last name", "contactLName", { value: lastName })}
                        ${renderField("onboard-contact-email", "Email", "email", { type: "email", value: email })}
                    </fieldset>

                    <fieldset>
                        <legend>Device credentials</legend>
                        ${renderField("onboard-dev-eui", "DevEUI (16 hexadecimal characters)", "devEUI", { pattern: "[0-9A-Fa-f]{16}", maxlength: 16 })}
                        ${renderField("onboard-dev-addr", "DevAddr (8 hexadecimal characters)", "devAddr", { pattern: "[0-9A-Fa-f]{8}", maxlength: 8 })}
                        ${renderField("onboard-join-eui", "JoinEUI (16 hexadecimal characters)", "joinEUI", { pattern: "[0-9A-Fa-f]{16}", maxlength: 16 })}
                        ${renderField("onboard-dev-nws-key", "DevNwsKey (32 hexadecimal characters)", "devNwsKey", { pattern: "[0-9A-Fa-f]{32}", maxlength: 32 })}
                        ${renderField("onboard-dev-apps-key", "DevAppsKey (32 hexadecimal characters)", "devAppsKey", { pattern: "[0-9A-Fa-f]{32}", maxlength: 32 })}
                        ${renderField("onboard-app-key", "AppKey (32 hexadecimal characters)", "appKey", { pattern: "[0-9A-Fa-f]{32}", maxlength: 32 })}
                        ${renderField("onboard-at-pin", "AtPin (hexadecimal)", "atPin", { pattern: "[0-9A-Fa-f]+" })}
                        ${renderField("onboard-ota-pin", "OTAPin (hexadecimal)", "otaPin", { pattern: "[0-9A-Fa-f]+" })}
                        ${renderField("onboard-serial-no", "Serial number", "serialNo")}
                    </fieldset>

                    <fieldset>
                        <legend>Sensor</legend>
                        ${renderField("onboard-device-name", "Device name", "devName")}
                        <label for="onboard-device-type">Device type (classification)</label>
                        <select id="onboard-device-type" name="deviceType" required>
                            <option value="">Select a classification</option>
                            <option value="sensor">Sensor</option>
                            <option value="border gateway">Border gateway</option>
                            <option value="relay gateway">Relay gateway</option>
                        </select>
                        ${renderField("onboard-device-make", "Device make", "devMake")}
                        ${renderField("onboard-device-model", "Device model", "devModel")}
                        ${renderField("onboard-project", "Project association", "projectAssociation")}
                    </fieldset>

                    <fieldset>
                        <legend>Deployment</legend>
                        ${renderField("onboard-longitude", "Longitude (-180 to 180)", "longitude", { type: "number", min: -180, max: 180, step: "any", placeholder: "e.g. -119.8138" })}
                        ${renderField("onboard-latitude", "Latitude (-90 to 90)", "latitude", { type: "number", min: -90, max: 90, step: "any", placeholder: "e.g. 39.5296" })}
                        ${renderField("onboard-close-up-image", "Close-up photo asset ID", "imageCloseUpAssetId", { type: "number", min: 1, step: "1" })}
                        <small>Enter an existing image asset ID; image-file upload is not supported by the current API.</small>
                        ${renderField("onboard-context-image", "Context photo asset ID", "imageContextAssetId", { type: "number", min: 1, step: "1" })}
                        <small>Enter an existing image asset ID; image-file upload is not supported by the current API.</small>
                        ${renderField("onboard-deployment-date", "Deployment date and time", "deploymentDate", { type: "datetime-local" })}
                    </fieldset>

                    <fieldset>
                        <legend>Comments</legend>
                        <label for="onboard-comments">Comments (optional)</label>
                        <textarea id="onboard-comments" name="comments" rows="4"></textarea>
                    </fieldset>

                    <button class="auth-submit" type="submit">Submit sensor request</button>
                </form>
                <p id="onboarding-status" class="onboarding-status" role="status" aria-live="polite">${escapeHtml(statusMessage)}</p>
            </div>
        </section>
    `;
}
