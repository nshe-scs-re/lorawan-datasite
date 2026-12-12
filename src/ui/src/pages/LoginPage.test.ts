import { expect, test } from "vitest";
import { renderLoginPage } from "./LoginPage.ts";

test("renders a login form wired for the existing email/password API", () => {
    const markup = renderLoginPage(true, "login");

    expect(markup).toContain('data-auth-form="login"');
    expect(markup).toContain('name="email"');
    expect(markup).toContain('name="password"');
    expect(markup).toContain('data-auth-mode="register"');
    expect(markup).not.toContain(" hidden>");
});

test("renders registration fields expected by the existing API", () => {
    const markup = renderLoginPage(true, "register");

    expect(markup).toContain('data-auth-form="register"');
    expect(markup).toContain('name="first_name"');
    expect(markup).toContain('name="last_name"');
    expect(markup).toContain('minlength="8"');
    expect(markup).toContain('data-auth-mode="login"');
});

test("hides the login page while another page is active", () => {
    expect(renderLoginPage(false, "login")).toContain(" hidden>");
});
