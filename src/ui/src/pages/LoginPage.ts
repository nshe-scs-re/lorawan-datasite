export type AuthenticationMode = "login" | "register";

export function renderLoginPage(
    isActive: boolean,
    mode: AuthenticationMode,
): string {
    const isRegistering = mode === "register";

    return `
        <section class="login-page" aria-labelledby="login-title" ${isActive ? "" : "hidden"}>
            <div class="page-label"><span>ACCOUNT</span><span>${isRegistering ? "REGISTER" : "LOG IN"}</span></div>
            <div class="login-content">
                <p class="eyebrow">ACCOUNT ACCESS</p>
                <h1 id="login-title">${isRegistering ? "Create an account" : "Log in"}</h1>
                <form id="authentication-form" data-auth-form="${mode}">
                    ${isRegistering ? `
                        <label for="auth-first-name">First name</label>
                        <input id="auth-first-name" name="first_name" autocomplete="given-name" required>
                        <label for="auth-last-name">Last name</label>
                        <input id="auth-last-name" name="last_name" autocomplete="family-name" required>
                    ` : ""}
                    <label for="auth-email">Email</label>
                    <input id="auth-email" name="email" type="email" autocomplete="email" required>
                    <label for="auth-password">Password</label>
                    <input id="auth-password" name="password" type="password"
                        autocomplete="${isRegistering ? "new-password" : "current-password"}"
                        ${isRegistering ? 'minlength="8"' : ""} required>
                    <button class="auth-submit" type="submit">${isRegistering ? "Create account" : "Log in"}</button>
                </form>
                <p id="auth-status" class="auth-status" role="status" aria-live="polite"></p>
                <button class="auth-mode-toggle" type="button" data-auth-mode="${isRegistering ? "login" : "register"}">
                    ${isRegistering ? "Already have an account? Log in" : "Need an account? Register"}
                </button>
            </div>
        </section>
    `;
}
