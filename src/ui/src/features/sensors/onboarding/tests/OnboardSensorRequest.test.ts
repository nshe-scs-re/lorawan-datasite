import {test, expect} from "vitest";

import { OnboardSensorRequest } from "../models/OnboardSensorRequest";
import { SensorComment } from "../../sensor_information/models/SensorComment";
import { ProjectHistory } from "../../sensor_information/models/ProjectHistory";
import { Project } from "../../sensor_information/models/Project";
import { Deployment } from "../../sensor_information/models/Deployment";

const mockProject1 = new Project("Jacob's Home Test");
const mockProject2 = new Project("Gotta be a second project name here fs");
const defaultContactInfo = {contactFName: "Jacobo", contactLName: "comp", email: "email@getanemail.com"};

test("Validation function in onboarding does not allow a small devEUI value", () => {
    expect(() => {
        const request = new OnboardSensorRequest(
            "11111111111",
            "Soil Moisture Test Sensor",
            "soil_moisture",
            [new SensorComment(
                new Date(),
                "Onboarding comment for testing"
            )],
            3,
            4,
            new ProjectHistory(
                mockProject1,
                defaultContactInfo.contactFName,
                defaultContactInfo.contactLName,
                defaultContactInfo.email,
                new Deployment(
                    new Date(),
                    -119.8138,
                    39.5296
                )
            ),
            "12345678",
            "2222222222222222",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "111111",
            "111111",
            "SN12345678",
            "Dragino",
            "LSE01"
        );
    }).toThrow("Onboard object was instantiated with invalid fields");
});

test("Validation function in onboarding allows a valid request", () => {
    expect(() => {
        const request = new OnboardSensorRequest(
            "1111111111111111",
            "Soil Moisture Test Sensor",
            "soil_moisture",
            [new SensorComment(
                new Date(),
                "Onboarding comment for testing"
            )],
            3,
            4,
            new ProjectHistory(
                mockProject1,
                defaultContactInfo.contactFName,
                defaultContactInfo.contactLName,
                defaultContactInfo.email,
                new Deployment(
                    new Date(),
                    -119.8138,
                    39.5296
                )
            ),
            "12345678",
            "2222222222222222",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "111111",
            "111111",
            "SN12345678",
            "Dragino",
            "LSE01"
        );
    }).not.toThrow();
});

test("Validation function in onboarding does not allow for a single empty string", () => {
    expect(() => {
        const request = new OnboardSensorRequest(
            "1111111111111111",
            "Soil Moisture Test Sensor",
            "soil_moisture",
            [new SensorComment(
                new Date(),
                "Onboarding comment for testing"
            )],
            3,
            4,
            new ProjectHistory(
                mockProject1,
                defaultContactInfo.contactFName,
                defaultContactInfo.contactLName,
                defaultContactInfo.email,
                new Deployment(
                    new Date(),
                    -119.8138,
                    39.5296
                )
            ),
            "",
            "2222222222222222",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "",
            "111111",
            "111111",
            "SN12345678",
            "",
            "LSE01"
        );
    }).toThrow("Onboard object was instantiated with invalid fields");
});

test("ConvertToJson includes every field of the onboard request", () => {
    const dateTime = new Date();

    const request = new OnboardSensorRequest(
        "1111111111111111",
        "Soil Moisture Test Sensor",
        "soil_moisture",
        [
            new SensorComment(
                dateTime, 
                "Onboarding comment for testing"
            ),
            new SensorComment(
                dateTime, 
                "Second comment to show the array shape"
            ),
        ],
        3,
        4,
        new ProjectHistory(
            new Project("Jacob's Home Test"),
            "Nick",
            "Campbell",
            "email@getanemail.com",
            new Deployment(
                dateTime, 
                -119.8138, 39.5296
            )
        ),
        "12345678",
        "2222222222222222",
        "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",
        "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
        "111111",
        "222222",
        "SN12345678",
        "Dragino",
        "LSE01"
    );
    request.setRequestId(42);

    expect(JSON.parse(request.convertToJson())).toEqual({
        contactFName: "Nick",
        contactLName: "Campbell",
        email: "email@getanemail.com",
        devEUI: "1111111111111111",
        devAddr: "12345678",
        joinEUI: "2222222222222222",
        devNwsKey: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        devAppsKey: "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",
        appKey: "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
        atPin: "111111",
        otaPin: "222222",
        serialNo: "SN12345678",
        devName: "Soil Moisture Test Sensor",
        deviceType: "soil_moisture",
        devMake: "Dragino",
        devModel: "LSE01",
        projectAssociation: "Jacob's Home Test",
        longitude: -119.8138,
        latitude: 39.5296,
        imageCloseUpAssetId: 3,
        imageContextAssetId: 4,
        deploymentDate: dateTime.toISOString(),
        comments: [
            {
                postedDate: dateTime.toISOString(),
                comment: "Onboarding comment for testing"
            },
            {
                postedDate: dateTime.toISOString(),
                comment: "Second comment to show the array shape"
            }
        ]
    });
});

test("Validation function in onboarding requires an email", () => {
    expect(() => {
        const request = new OnboardSensorRequest(
            "1111111111111111",
            "Soil Moisture Test Sensor",
            "soil_moisture",
            [new SensorComment(
                new Date(),
                "Onboarding comment for testing"
            )],
            3,
            4,
            new ProjectHistory(
                mockProject1,
                defaultContactInfo.contactFName,
                defaultContactInfo.contactLName,
                "",
                new Deployment(
                    new Date(),
                    -119.8138,
                    39.5296
                )
            ),
            "12345678",
            "2222222222222222",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF",
            "111111",
            "111111",
            "SN12345678",
            "Dragino",
            "LSE01"
        );
    }).toThrow("Onboard object was instantiated with invalid fields");
});

// Builds a valid request, letting a test swap out a single field to check validation
function buildRequest(overrides: Record<string, string> = {}) {
    const f = {
        devAddr: "12345678",
        joinEUI: "2222222222222222",
        devNwsKey: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        devAppsKey: "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB",
        appKey: "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
        email: defaultContactInfo.email,
        ...overrides,
    };

    return new OnboardSensorRequest(
        "1111111111111111",
        "Soil Moisture Test Sensor",
        "soil_moisture",
        [new SensorComment(
            new Date(),
            "Onboarding comment for testing"
        )],
        3,
        4,
        new ProjectHistory(
            mockProject2,
            defaultContactInfo.contactFName,
            defaultContactInfo.contactLName,
            f.email,
            new Deployment(
                new Date(),
                -119.8138,
                39.5296
            )
        ),
        f.devAddr,
        f.joinEUI,
        f.devNwsKey,
        f.devAppsKey,
        f.appKey,
        "111111",
        "222222",
        "SN12345678",
        "Dragino",
        "LSE01"
    );
}

test("Getters return the values the request was built with", () => {
    const request = buildRequest();

    expect(request.getRequestId()).toEqual(-1);
    expect(request.getDevAddr()).toEqual("12345678");
    expect(request.getJoinEUI()).toEqual("2222222222222222");
    expect(request.getDevNwsKey()).toEqual("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
    expect(request.getDevAppsKey()).toEqual("BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB");
    expect(request.getAppKey()).toEqual("CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC");
    expect(request.getAtPin()).toEqual("111111");
    expect(request.getOtaPin()).toEqual("222222");
    expect(request.getSerialNo()).toEqual("SN12345678");
    expect(request.getDevMake()).toEqual("Dragino");
    expect(request.getDevModel()).toEqual("LSE01");
});

test("Setters update the request's values", () => {
    const request = buildRequest();

    request.setRequestId(7);
    request.setDevAddr("87654321");
    request.setJoinEUI("3333333333333333");
    request.setDevNwsKey("DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD");
    request.setDevAppsKey("EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE");
    request.setAppKey("FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF");
    request.setAtPin("999999");
    request.setOtaPin("888888");
    request.setSerialNo("SN00000000");
    request.setDevMake("Milesight");
    request.setDevModel("EM500");

    expect(request.getRequestId()).toEqual(7);
    expect(request.getDevAddr()).toEqual("87654321");
    expect(request.getJoinEUI()).toEqual("3333333333333333");
    expect(request.getDevNwsKey()).toEqual("DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD");
    expect(request.getDevAppsKey()).toEqual("EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE");
    expect(request.getAppKey()).toEqual("FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF");
    expect(request.getAtPin()).toEqual("999999");
    expect(request.getOtaPin()).toEqual("888888");
    expect(request.getSerialNo()).toEqual("SN00000000");
    expect(request.getDevMake()).toEqual("Milesight");
    expect(request.getDevModel()).toEqual("EM500");
    expect(request.validateFields()).toEqual(true);
});

test("Validation function in onboarding requires devAddr to be 8 hex characters", () => {
    expect(() => buildRequest({ devAddr: "1234567" })).toThrow("Onboard object was instantiated with invalid fields");
    expect(() => buildRequest({ devAddr: "123456789" })).toThrow("Onboard object was instantiated with invalid fields");
    expect(() => buildRequest({ devAddr: "1234567Z" })).toThrow("Onboard object was instantiated with invalid fields");
});

test("Validation function in onboarding requires joinEUI to be 16 characters", () => {
    expect(() => buildRequest({ joinEUI: "222222222222222" })).toThrow("Onboard object was instantiated with invalid fields");
    expect(() => buildRequest({ joinEUI: "22222222222222222" })).toThrow("Onboard object was instantiated with invalid fields");
});

test("Validation function in onboarding requires each key to be 32 hex characters", () => {
    expect(() => buildRequest({ devNwsKey: "A".repeat(31) })).toThrow("Onboard object was instantiated with invalid fields");
    expect(() => buildRequest({ devAppsKey: "B".repeat(33) })).toThrow("Onboard object was instantiated with invalid fields");
    expect(() => buildRequest({ appKey: "G".repeat(32) })).toThrow("Onboard object was instantiated with invalid fields");
});

test("Validation function in onboarding rejects a malformed email", () => {
    expect(() => buildRequest({ email: "no-at-sign.com" })).toThrow("Onboard object was instantiated with invalid fields");
    expect(() => buildRequest({ email: "user@domain" })).toThrow("Onboard object was instantiated with invalid fields");
    expect(() => buildRequest({ email: "user name@domain.com" })).toThrow("Onboard object was instantiated with invalid fields");
});

test("validateFields returns false after a setter makes a field invalid", () => {
    const request = buildRequest();
    request.setDevAddr("nothex!!");

    expect(request.validateFields()).toEqual(false);
});