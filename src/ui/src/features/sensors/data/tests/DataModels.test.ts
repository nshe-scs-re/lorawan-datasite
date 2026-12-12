import { describe, test, expect } from "vitest";
import { SoilMoistureData } from "../models/SoilMoistureData";
import { AirTempData } from "../models/AirTempData";
import { TiltData } from "../models/TiltData";

const time = new Date("2026-02-01T12:00:00.000Z");

describe("SoilMoistureData", () => {
    test("getters return constructor values", () => {
        const d = new SoilMoistureData(time, 1, 14, 28.1, 132);
        expect(d.getGatewayTime()).toBe(time);
        expect(d.getSensorInt()).toBe(1);
        expect(d.getTempC()).toBe(14);
        expect(d.getWaterSatPerc()).toBe(28.1);
        expect(d.getConductUscm()).toBe(132);
        expect(d.getDataType()).toBe("soil_moisture");
        expect(d.getHexColor()).toBe("#88E788");
    });

    test("getMeasurements returns every reading", () => {
        const d = new SoilMoistureData(time, 1, 14, 28.1, 132);
        expect(d.getMeasurements()).toStrictEqual({
            sensorInt: 1,
            tempC: 14,
            waterSatPerc: 28.1,
            conductUscm: 132,
        });
    });

    test("setters update values", () => {
        const d = new SoilMoistureData(time, 1, 14, 28.1, 132);
        d.setSensorInt(2);
        d.setTempC(15);
        d.setWaterSatPerc(30);
        d.setConductUscm(140);
        expect(d.getMeasurements()).toStrictEqual({
            sensorInt: 2,
            tempC: 15,
            waterSatPerc: 30,
            conductUscm: 140,
        });
    });
});

describe("AirTempData", () => {
    test("getters return constructor values", () => {
        const d = new AirTempData(time, 1, 22.6);
        expect(d.getSensorInt()).toBe(1);
        expect(d.getTempC()).toBe(22.6);
        expect(d.getDataType()).toBe("air_temperature");
        expect(d.getHexColor()).toBe("#FFD580");
    });

    test("getMeasurements and setters", () => {
        const d = new AirTempData(time, 1, 22.6);
        d.setSensorInt(3);
        d.setTempC(-4.5);
        // Note: AirTempData reports its temperature under the lowercase key "tempc",
        // while SoilMoistureData uses "tempC".
        expect(d.getMeasurements()).toStrictEqual({ sensorInt: 3, tempc: -4.5 });
    });
});

describe("TiltData", () => {
    test("getters, setters and measurements", () => {
        const d = new TiltData(time, 2.3, -1.5);
        expect(d.getRoll()).toBe(2.3);
        expect(d.getPitch()).toBe(-1.5);
        expect(d.getDataType()).toBe("tilt");
        expect(d.getHexColor()).toBe("#ADD8E6");

        d.setRoll(10);
        d.setPitch(-20);
        expect(d.getMeasurements()).toStrictEqual({ roll: 10, pitch: -20 });
    });
});

describe("Data base class", () => {
    test("getMeasurement returns a single named reading", () => {
        const d = new SoilMoistureData(time, 1, 14, 28.1, 132);
        expect(d.getMeasurement("waterSatPerc")).toBe(28.1);
    });

    test("getMeasurement throws for an unknown measurement type", () => {
        const d = new TiltData(time, 2.3, -1.5);
        expect(() => d.getMeasurement("tempC")).toThrow("Unknown Measurement Type: tempC");
    });

    test("base setters update gateway time, color and data type", () => {
        const d = new TiltData(time, 2.3, -1.5);
        const later = new Date("2026-03-01T00:00:00.000Z");
        d.setGatewayTime(later);
        d.setHexColor("#000000");
        d.setDataType("custom");
        expect(d.getGatewayTime()).toBe(later);
        expect(d.getHexColor()).toBe("#000000");
        expect(d.getDataType()).toBe("custom");
    });
});
