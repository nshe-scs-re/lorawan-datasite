import "./header.css";

export function renderHeader(
    pages: string[], 
    activePage: string, 
    menuOpen: boolean,
    aboutMenuOpen: boolean,
): string {
    // Reuse the same button markup for desktop and mobile navigation.
    const pageButton = (page: string) => {
        if (page === "About") {
            const aboutPages = [
                ["About", "Overview"],
                ["About: FAQs", "FAQs"],
                ["About: Meet the team", "Meet the team"],
                ["About: Partners", "Partners"],
                ["About: Data policy", "Data policy"],
                ["About: Contact us", "Contact us"],
            ];
            const isCurrent = activePage.startsWith("About");
            return `
                <div class="about-nav ${aboutMenuOpen ? "is-open" : ""}">
                    <button
                        type="button"
                        class="nav-button about-toggle ${isCurrent ? "is-current" : ""}"
                        aria-expanded="${aboutMenuOpen}"
                        aria-haspopup="true"
                    >About <span aria-hidden="true">▾</span></button>
                    <div class="about-dropdown" ${aboutMenuOpen ? "" : "hidden"}>
                        ${aboutPages.map(([route, label]) => `
                            <button
                                type="button"
                                class="about-dropdown__item ${activePage === route ? "is-current" : ""}"
                                data-page="${route}"
                                ${activePage === route ? 'aria-current="page"' : ""}
                            >${label}</button>
                        `).join("")}
                    </div>
                </div>
            `;
        }

        const isCurrent = page === activePage;

        return `<button 
            type="button" 
            class="nav-button ${isCurrent ? "is-current" : ""}" 
            data-page="${page}"
            ${isCurrent ? 'aria-current="page"' : ""}
        >${page}</button>`;
    };

    return `
        <header class="site-header">
            <div class="brand-block">
                <span class="logo">logo here</span>
                <strong class="site-title">Loading...</strong>
                <span class="active-page">/ ${activePage}</span>
            </div>
            <nav class="desktop-nav" aria-label="Page navigation">${pages.map(pageButton).join("")}</nav>
            <button class="menu-toggle" type="button" aria-label="Open page menu" aria-expanded="${menuOpen}">☰</button>
        </header>

        <nav class="mobile-menu ${menuOpen ? "is-open" : ""}" aria-label="Mobile page navigation">
            <div class="mobile-menu__top">
                <div class="brand-block">
                    <strong class="site-title">Loading...</strong>
                    <span class="active-page">/ ${activePage}</span>
                </div>
                <button class="menu-close" type="button" aria-label="Close page menu">×</button>
            </div>
            ${pages.map(pageButton).join("")}
        </nav>
    `;
}
