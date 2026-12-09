import "./styles.css";
import { renderHeader } from "./components/header.ts";
import { destroyMap, initializeMap, renderMapPage } from "./pages/MapPage.ts";
import { renderAboutPage, type AboutSection } from "./pages/AboutPage.ts";
import { renderWelcomePage } from "./pages/WelcomePage.ts";
import { renderFooter } from "./components/footer.ts";
import { renderLoginPage, type AuthenticationMode } from "./pages/LoginPage.ts";
import {
  buildOnboardSensorRequest,
  renderOnboardingPage,
} from "./pages/OnboardingPage.ts";
import { submitRequest } from "./features/sensors/onboarding/services/OnboardingService.ts";
import { renderSensorDataPage } from "./pages/SensorDataPage.ts";
import {
  renderSensorGraphPage,
} from "./pages/SensorGraphPage.ts";
import {
  downloadSensorDataCsv,
} from "./features/sensors/data/services/DataService.ts";
import type { MapSensor } from "./features/sensors/mapping/models/MapSensor.ts";

// Looks for the root element in HTML and throws error if not found.
const rootElement = document.querySelector<HTMLDivElement>("#app");
if (!rootElement) throw new Error("The UI root element #app is missing.");
const root: HTMLDivElement = rootElement;

interface LoginUser {
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
}

const authStorageKey = "lorawan-datasite-user";
interface Asset {
    asset_id: number;
    title: string;
    description: string | null;
    file_path: string;
    file_type: string;
}

const aboutSections: AboutSection[] = [
  "Overview",
  "FAQs",
  "Meet the team",
  "Partners",
  "Data policy",
  "Contact us",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLoginUser(value: unknown): value is LoginUser {
  return isRecord(value)
      && typeof value.user_id === "number"
      && typeof value.first_name === "string"
      && typeof value.last_name === "string"
      && typeof value.email === "string";
}

function readStoredUser(): LoginUser | null {
  try {
      const storedUser = sessionStorage.getItem(authStorageKey);
      if (!storedUser) return null;
      const parsed: unknown = JSON.parse(storedUser);
      if (isLoginUser(parsed)) return parsed;
      console.warn("Ignoring invalid saved login state.");
      sessionStorage.removeItem(authStorageKey);
  } catch (error) {
      console.error("Could not restore the saved login state:", error);
  }
  return null;
}

async function readApiResponse(response: Response): Promise<unknown> {
  const payload: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
      const message = isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : `Request failed with status ${response.status}`;
      throw new Error(message);
  }

  if (payload === undefined) {
      throw new Error("The API returned an invalid response.");
  }

  return payload;
}

// Shared page and menu state. Saved profile data only controls this UI; it is not an API credential.
const state = {
  menuOpen: false,
  aboutMenuOpen: false,
  activePage: "Welcome",
  siteTitle: "Loading...",
  user: readStoredUser(),
  authMode: "login" as AuthenticationMode,
  authMessage: "",
  onboardingMessage: "",
  selectedSensor: null as MapSensor | null,
};

async function fetchSiteTitle(): Promise<void> {
  const response = await fetch("/api/assets/5"); //I would change out the ids and just use unique names like /api/site-title.
  if (!response.ok) {
    throw new Error(`Failed to fetch site title: ${response.status}`);
  }

  const asset: Asset = await response.json();
  state.siteTitle = asset.title;
  // Rendering again updates both header versions with the fetched title.
  render();
}

// Render the active page and navigation from the current UI state.
function render(): void {
    if (state.activePage === "Onboarding" && !state.user) {
        state.activePage = "Log in";
    }
    if ((state.activePage === "Sensor data" || state.activePage === "Sensor graph") && !state.selectedSensor) {
        state.activePage = "Device map";
    }

    const pages = [
        "Welcome",
        "Device map",
        "About",
        ...(state.user ? ["Onboarding"] : []),
        state.user ? "Log out" : "Log in",
    ];
    const aboutSection = aboutSections.find((section) =>
      state.activePage === "About" ? section === "Overview" : state.activePage === `About: ${section}`,
    ) ?? "Overview";

    // Leaflet needs its old map removed before the page markup replaces its container.
    destroyMap();
    root.innerHTML = `${renderHeader(pages, state.activePage, state.menuOpen, state.aboutMenuOpen)}

    <main>
      ${renderWelcomePage(pages.filter((page) => page !== "Log out"), state.activePage === "Welcome")}

      ${renderMapPage(state.activePage === "Device map")}

      ${renderAboutPage(state.activePage === "About" || state.activePage.startsWith("About: "), aboutSection)}

      ${state.user ? renderOnboardingPage(state.activePage === "Onboarding", state.user, state.onboardingMessage) : ""}

      ${renderLoginPage(state.activePage === "Log in", state.authMode)}

      ${renderSensorDataPage(state.activePage === "Sensor data", state.selectedSensor)}

      ${renderSensorGraphPage(
        state.activePage === "Sensor graph",
        state.selectedSensor,
      )}
    </main>

    ${renderFooter()}`;

  if (state.activePage === "Device map") {
    void initializeMap((sensor) => {
      state.selectedSensor = sensor;
      state.activePage = "Sensor data";
      state.menuOpen = false;
      render();
    });
  }

  // Loads in site title from web asset API
  // ALL OTHER API CALLS WILL BE LATER THIS IS JUST A PROOF OF CONCEPT
  root.querySelectorAll<HTMLElement>(".site-title").forEach((element) => {
    element.textContent = state.siteTitle;
  });

  // Keep the mobile menu's open/close controls in sync with state by re-rendering.
  root.querySelector(".menu-toggle")?.addEventListener("click", () => {
    state.menuOpen = true;
    render();
  });
  root.querySelector(".menu-close")?.addEventListener("click", () => {
    state.menuOpen = false;
    render();
  });
  root.querySelector<HTMLButtonElement>(".about-toggle")?.addEventListener("click", () => {
    state.aboutMenuOpen = !state.aboutMenuOpen;
    render();
  });
  root.querySelectorAll<HTMLButtonElement>("[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      const selectedPage = button.dataset.page ?? "Welcome";
      if (selectedPage === "Log out") {
        if (!window.confirm("Are you sure you want to log out?")) return;
        state.user = null;
        state.selectedSensor = null;
        try {
          sessionStorage.removeItem(authStorageKey);
        } catch (error) {
          console.error("Could not clear the saved login state:", error);
        }
        state.activePage = "Welcome";
      } else {
        state.activePage = selectedPage;
      }
      state.aboutMenuOpen = false;
      state.authMessage = "";
      state.menuOpen = false;
      render();
    });
  });

  root.querySelector<HTMLButtonElement>(".auth-mode-toggle")?.addEventListener("click", (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    state.authMode = button.dataset.authMode === "register" ? "register" : "login";
    state.authMessage = "";
    render();
  });

  root.querySelector<HTMLFormElement>("#authentication-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (form instanceof HTMLFormElement) {
      void submitAuthenticationForm(form);
    }
  });

  root.querySelector<HTMLFormElement>("#onboarding-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (form instanceof HTMLFormElement) {
      void submitOnboardingForm(form);
    }
  });

  const authStatus = root.querySelector<HTMLElement>("#auth-status");
  if (authStatus) authStatus.textContent = state.authMessage;

  root.querySelector<HTMLButtonElement>("#download-graph-csv")?.addEventListener("click", () => {
    if (state.selectedSensor) downloadSensorDataCsv(state.selectedSensor);
  });
  root.querySelector<HTMLButtonElement>("#download-graph-image")?.addEventListener("click", () => {
    downloadGraphImage();
  });
  root.querySelector<HTMLButtonElement>("#download-sensor-csv")?.addEventListener("click", () => {
    if (state.selectedSensor) {
      downloadSensorDataCsv(state.selectedSensor);
    }
  });
}

function downloadGraphImage(): void {
    const svg = root.querySelector<SVGSVGElement>("#sensor-time-series");
    if (!svg) {
        const status = root.querySelector<HTMLElement>("#graph-status");
        if (status) status.textContent = "There is no graph to download.";
        return;
    }
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sensor-time-series.svg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function submitOnboardingForm(form: HTMLFormElement): Promise<void> {
    const user = state.user;
    if (!user) {
        state.activePage = "Log in";
        render();
        return;
    }

    const submitButton = form.querySelector<HTMLButtonElement>('[type="submit"]');
    const status = root.querySelector<HTMLElement>("#onboarding-status");
    if (submitButton) submitButton.disabled = true;
    if (status) status.textContent = "Submitting sensor request...";

    try {
        // The current UI login state is not a server-verified authorization token.
        const request = buildOnboardSensorRequest(new FormData(form));
        const requestId = await submitRequest(request);
        state.onboardingMessage = `Sensor request submitted successfully. Request ID: ${requestId}.`;
        const currentStatus = root.querySelector<HTMLElement>("#onboarding-status");
        if (currentStatus) currentStatus.textContent = state.onboardingMessage;
    } catch (error) {
        state.onboardingMessage = error instanceof Error
            ? error.message
            : "Unable to submit the sensor request.";
        const currentStatus = root.querySelector<HTMLElement>("#onboarding-status");
        if (currentStatus) currentStatus.textContent = state.onboardingMessage;
    } finally {
        if (submitButton) submitButton.disabled = false;
    }
}

async function submitAuthenticationForm(form: HTMLFormElement): Promise<void> {
    const mode = form.dataset.authForm;
    if (mode !== "login" && mode !== "register") {
        throw new Error("Unknown authentication form.");
    }

    const submitButton = form.querySelector<HTMLButtonElement>('[type="submit"]');
    const status = root.querySelector<HTMLElement>("#auth-status");
    if (submitButton) submitButton.disabled = true;
    if (status) status.textContent = "Please wait...";

    try {
        const response = await fetch(mode === "register" ? "/api/logins/register" : "/api/logins", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
        });
        const payload = await readApiResponse(response);

        if (mode === "register") {
            state.authMode = "login";
            state.authMessage = "Account created. Log in with your new account.";
            render();
            return;
        }

        if (!isLoginUser(payload)) {
            throw new Error("The login API returned an invalid user profile.");
        }

        state.user = payload;
        state.authMessage = "";
        state.onboardingMessage = "";
        try {
            sessionStorage.setItem(authStorageKey, JSON.stringify(payload));
        } catch (error) {
            console.error("Could not save the login state for this tab:", error);
        }
        state.activePage = "Welcome";
        render();
    } catch (error) {
        state.authMessage = error instanceof Error ? error.message : "Unable to complete the request.";
        const currentStatus = root.querySelector<HTMLElement>("#auth-status");
        if (currentStatus) currentStatus.textContent = state.authMessage;
    } finally {
        if (submitButton) submitButton.disabled = false;
    }
}

// Render the welcome page immediately.
render();
void fetchSiteTitle().catch((error) => {
  console.error("Failed to fetch site title:", error);
});
