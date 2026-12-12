import { expect, test } from "vitest";
import {
    buildOnboardSensorRequest,
    renderOnboardingPage,
    type OnboardingContact,
} from "./OnboardingPage.ts";

const contact: OnboardingContact = {
    first_name: "Ada",
    last_name: "Lovelace",
    email: "ada@example.com",
};

function validFormData(): FormData {
    const formData = new FormData();
    const fields: Record<string, string> = {
        contactFName: "Ada",
        contactLName: "Lovelace",
        email: "ada@example.com",
        devEUI: "1111111111111111",
        devAddr: "12345678",
        joinEUI: "2222222222222222",
        devNwsKey: "A".repeat(32),
        devAppsKey: "B".repeat(32),
        appKey: "C".repeat(32),
        atPin: "111111",
        otaPin: "222222",
        serialNo: "SN12345678",
        devName: "Soil Sensor",
        deviceType: "sensor",
        devMake: "Dragino",
        devModel: "LSE01",
        projectAssociation: "Field project",
        longitude: "-119.8138",
        latitude: "39.5296",
        imageCloseUpAssetId: "3",
        imageContextAssetId: "4",
        deploymentDate: "2026-01-10T08:00",
        comments: "Installed near the north plot.",
    };
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    return formData;
}

test("renders onboarding fields and pre-fills editable login contact information", () => {
    const markup = renderOnboardingPage(true, contact);

    expect(markup).toContain('id="onboarding-form"');
    expect(markup).toContain('name="contactFName" required value="Ada"');
    expect(markup).toContain('name="contactLName" required value="Lovelace"');
    expect(markup).toContain('name="email" required value="ada@example.com"');
    expect(markup).toContain('name="joinEUI"');
    expect(markup).toContain('<option value="sensor">Sensor</option>');
    expect(markup).toContain('<option value="border gateway">Border gateway</option>');
    expect(markup).toContain('<option value="relay gateway">Relay gateway</option>');
    expect(markup).toContain('name="imageCloseUpAssetId"');
    expect(markup).toContain('name="imageContextAssetId"');
    expect(markup).toContain('name="longitude" required placeholder="e.g. -119.8138" min="-180" max="180" step="any"');
    expect(markup).not.toContain(" hidden>");
});

test("renders a hidden onboarding form when inactive", () => {
    expect(renderOnboardingPage(false, contact)).toContain(" hidden>");
});

test("builds a validated API request from form values", () => {
    const request = buildOnboardSensorRequest(validFormData());
    const payload = JSON.parse(request.convertToJson()) as Record<string, unknown>;

    expect(payload).toMatchObject({
        contactFName: "Ada",
        contactLName: "Lovelace",
        email: "ada@example.com",
        devEUI: "1111111111111111",
        joinEUI: "2222222222222222",
        deviceType: "sensor",
        longitude: -119.8138,
        latitude: 39.5296,
        imageCloseUpAssetId: 3,
        imageContextAssetId: 4,
    });
    expect(payload.deploymentDate).toBe(new Date("2026-01-10T08:00").toISOString());
    expect(payload.comments).toEqual([
        expect.objectContaining({ comment: "Installed near the north plot." }),
    ]);
});

test("rejects malformed hexadecimal device credentials and coordinates", () => {
    const badHex = validFormData();
    badHex.set("devEUI", "not-a-dev-eui");
    expect(() => buildOnboardSensorRequest(badHex)).toThrow("invalid fields");

    const badCoordinates = validFormData();
    badCoordinates.set("latitude", "91");
    expect(() => buildOnboardSensorRequest(badCoordinates)).toThrow("Latitude");
});
