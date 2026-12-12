import { describe, test, expect } from "vitest";
import { SensorInformation } from "../models/SensorInformation";
import { SensorComment } from "../models/SensorComment";
import { ProjectHistory } from "../models/ProjectHistory";
import { Project } from "../models/Project";
import { Deployment } from "../models/Deployment";

const date = new Date("2026-01-10T08:00:00.000Z");

describe("Project", () => {
    test("get and set title", () => {
        const p = new Project("A");
        expect(p.getTitle()).toBe("A");
        p.setTitle("B");
        expect(p.getTitle()).toBe("B");
    });
});

describe("Deployment", () => {
    test("coordinates are returned as [longitude, latitude]", () => {
        const d = new Deployment(date, -119.8, 39.5);
        expect(d.getDeploymentDate()).toBe(date);
        expect(d.getLongitude()).toBe(-119.8);
        expect(d.getLatitude()).toBe(39.5);
        expect(d.getCoordinates()).toEqual([-119.8, 39.5]);
    });

    test("setters update values", () => {
        const d = new Deployment(date, 0, 0);
        const newDate = new Date("2026-05-05T00:00:00.000Z");
        d.setDeploymentDate(newDate);
        d.setLongitude(-120);
        d.setLatitude(40);
        expect(d.getDeploymentDate()).toBe(newDate);
        expect(d.getCoordinates()).toEqual([-120, 40]);
    });
});

describe("SensorComment", () => {
    test("get and set comment and date", () => {
        const c = new SensorComment(date, "hello");
        expect(c.getPostedDate()).toBe(date);
        expect(c.getComment()).toBe("hello");

        const newDate = new Date("2026-02-02T00:00:00.000Z");
        c.setPostedDate(newDate);
        c.setComment("bye");
        expect(c.getPostedDate()).toBe(newDate);
        expect(c.getComment()).toBe("bye");
    });
});

describe("ProjectHistory", () => {
    test("getters return constructor values", () => {
        const project = new Project("P");
        const deployment = new Deployment(date, -119.8, 39.5);
        const h = new ProjectHistory(project, "First", "Last", "a@b.com", deployment);

        expect(h.getProject()).toBe(project);
        expect(h.getContactFName()).toBe("First");
        expect(h.getContactLName()).toBe("Last");
        expect(h.getEmail()).toBe("a@b.com");
        expect(h.getDeploymentInfo()).toBe(deployment);
        expect(h.getDeploymentCoords()).toEqual([-119.8, 39.5]);
    });

    test("setters update values", () => {
        const h = new ProjectHistory(new Project("P"), "F", "L", "a@b.com", new Deployment(date, 0, 0));
        const project = new Project("Q");
        const deployment = new Deployment(date, 5, 6);

        h.setProject(project);
        h.setContactFName("F2");
        h.setContactLName("L2");
        h.setEmail("c@d.com");
        h.setDeploymentInfo(deployment);

        expect(h.getProject()).toBe(project);
        expect(h.getContactFName()).toBe("F2");
        expect(h.getContactLName()).toBe("L2");
        expect(h.getEmail()).toBe("c@d.com");
        expect(h.getDeploymentCoords()).toEqual([5, 6]);
    });
});

describe("SensorInformation", () => {
    const makeInfo = () =>
        new SensorInformation(
            "0000000000000001",
            "Sensor 1",
            "tilt",
            [new SensorComment(date, "first")],
            3,
            4,
            new ProjectHistory(new Project("P"), "F", "L", "a@b.com", new Deployment(date, -119.8, 39.5)),
        );

    test("getters return constructor values", () => {
        const info = makeInfo();
        expect(info.getDevEUI()).toBe("0000000000000001");
        expect(info.getDevName()).toBe("Sensor 1");
        expect(info.getDeviceType()).toBe("tilt");
        expect(info.getComments()).toHaveLength(1);
        expect(info.getImageCloseUpAssetId()).toBe(3);
        expect(info.getImageContextAssetId()).toBe(4);
        expect(info.getProjectHistory().getProject().getTitle()).toBe("P");
        expect(info.getDeviceCoords()).toEqual([-119.8, 39.5]);
    });

    test("setters update values", () => {
        const info = makeInfo();
        const history = new ProjectHistory(new Project("Q"), "F", "L", "a@b.com", new Deployment(date, 1, 2));

        info.setDevEUI("0000000000000002");
        info.setDevName("Sensor 2");
        info.setDeviceType("air_temperature");
        info.setComments([]);
        info.setImageCloseUpAssetId(10);
        info.setImageContextAssetId(11);
        info.setProject(history);

        expect(info.getDevEUI()).toBe("0000000000000002");
        expect(info.getDevName()).toBe("Sensor 2");
        expect(info.getDeviceType()).toBe("air_temperature");
        expect(info.getComments()).toEqual([]);
        expect(info.getImageCloseUpAssetId()).toBe(10);
        expect(info.getImageContextAssetId()).toBe(11);
        expect(info.getProjectHistory()).toBe(history);
        expect(info.getDeviceCoords()).toEqual([1, 2]);
    });

    test("addComment appends to the comment list", () => {
        const info = makeInfo();
        info.addComment(new SensorComment(date, "second"));
        expect(info.getComments().map((c) => c.getComment())).toEqual(["first", "second"]);
    });
});
