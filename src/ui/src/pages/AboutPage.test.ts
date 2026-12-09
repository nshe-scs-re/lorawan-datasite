import { expect, test } from "vitest";
import { renderAboutPage } from "./AboutPage.ts";

test("renders the project overview content", () => {
    const markup = renderAboutPage(true);

    expect(markup).toContain("Long Range Wide Area Network");
    expect(markup).not.toContain("What is the need?");
    expect(markup).not.toContain(" hidden>");
});

test("puts the overview questions and answers in FAQs", () => {
    const markup = renderAboutPage(true, "FAQs");

    expect(markup).toContain("What is the need?");
    expect(markup).toContain("What kind of data?");
    expect(markup).toContain("How does the network work in mountainous regions?");
    expect(markup).toContain("How much does this cost?");
    expect(markup).toContain("Current off-the-shelf sensors in use range from");
});

test("renders the supplied team members and roles", () => {
    const markup = renderAboutPage(true, "Meet the team");

    expect(markup).toContain("Garrett Blain-Castelli");
    expect(markup).toContain("Research Engineer - NSHE");
    expect(markup).toContain("Scotty Strachan");
});

test("renders placeholders where section details are still needed", () => {
    expect(renderAboutPage(true, "Data policy")).toContain("network name are provided");
    expect(renderAboutPage(true, "Contact us")).toContain("contact email address will be added");
});
