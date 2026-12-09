import { expect, test } from "vitest";
import { renderHeader } from "./header.ts";

test("renders the About dropdown sections collapsed by default", () => {
    const markup = renderHeader(["Welcome", "About", "Log in"], "Welcome", false, false);

    expect(markup).toContain('class="nav-button about-toggle ');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('data-page="About: FAQs"');
    expect(markup).toContain('data-page="About: Meet the team"');
    expect(markup).toContain('data-page="About: Partners"');
    expect(markup).toContain('data-page="About: Data policy"');
    expect(markup).toContain('data-page="About: Contact us"');
    expect(markup).toContain('class="about-dropdown" hidden');
});

test("opens and marks the active About section", () => {
    const markup = renderHeader(["Welcome", "About"], "About: Partners", false, true);

    expect(markup).toContain('aria-expanded="true"');
    expect(markup).toContain('class="about-dropdown" >');
    expect(markup).toContain('class="about-dropdown__item is-current"');
    expect(markup).toContain('aria-current="page"');
});
