export type AboutSection =
    | "Overview"
    | "FAQs"
    | "Meet the team"
    | "Partners"
    | "Data policy"
    | "Contact us";

// Team content is kept as data so each profile uses the same page layout.
const teamMembers = [
    {
        name: "Garrett Blain-Castelli",
        role: "Research Engineer - NSHE",
        bio: "Garrett brings years of experience in DevOps to the NSHE Research Engineering team to provide guidance in best practices in infrastructure management, cybersecurity, and modern software development to field science monitoring applications.",
    },
    {
        name: "Jehren Boehm",
        role: "Graduate Research Engineer - NSHE",
        bio: "Jehren has been our resident tinkerer and has laid the foundation for the LoRaWAN network by identifying shortcomings to standard LoRaWAN sensor network deployments.",
    },
    {
        name: "Keane Flynn",
        role: "Field Networks Research Engineer - NSHE",
        bio: "Keane has led the development of field infrastructure through software and electrical engineering to create a more robust LoRaWAN network adapted for field science.",
    },
    {
        name: "William Honjas",
        role: "Senior Field Systems Engineer - Nevada Seismology Lab",
        bio: "Will has provided support to the NSHE field team.",
    },
    {
        name: "Bill Savran",
        role: "Associate Director - Nevada Seismology Lab",
        bio: "As director of the Nevada Seismology Lab (NSL), Dr. Savran has worked to expand and bolster the natural disaster detection network in Nevada for monitoring wildfire and seismic events. This impressive network has allowed for the piggybacking of this sensor network to allow for coverage across the Great Basin and Eastern Sierras.",
    },
    {
        name: "Scotty Strachan",
        role: "Principal Research Engineer - NSHE",
        bio: "",
    },
];

function renderOverview(): string {
    return `
        <div class="about-content about-overview">
            <p class="eyebrow">ABOUT THIS PROJECT</p>
            <h1 id="about-title">LoRaWAN — an odd acronym everyone pronounces differently!</h1>
            <p>Long Range Wide Area Network is a global standard that has been maturing over the past decade while being used mainly for large scale industrial monitoring where bandwidth needs are minimal and wireless transmission distances are vast. As this technology matured, it has become inexpensive and open-source.</p>
        </div>
    `;
}

function renderTeam(): string {
    return `
        <div class="about-content">
            <p class="eyebrow">PEOPLE BEHIND THE NETWORK</p>
            <h1 id="about-title">Meet the team</h1>
            <div class="team-grid">
                ${teamMembers.map((member) => `
                    <article class="team-card">
                        <h2>${member.name}</h2>
                        <p class="team-role">${member.role}</p>
                        ${member.bio ? `<p>${member.bio}</p>` : ""}
                    </article>
                `).join("")}
            </div>
        </div>
    `;
}

function renderSectionContent(section: AboutSection): string {
    switch (section) {
        case "Overview":
            return renderOverview();
        case "FAQs":
            return `
                <div class="about-content">
                    <p class="eyebrow">HELP &amp; INFORMATION</p>
                    <h1 id="about-title">FAQs</h1>
                    <section class="faq-item">
                        <h2>What is the need?</h2>
                        <p>Collecting data for science can be an expensive venture, not only for the price of fancy instruments but costs associated with going to where the data needs to be collected. In most cases where data collection costs look to be high, satellite data is used in its place and model calculations fill in the gaps in both time and resolution. While this works well in regions that are flat and using wavelengths of measurement that clouds do obscure, mountainous regions are underserved and poorly understood. The only way to overcome this data gap is to get real data from the ground.</p>
                    </section>
                    <section class="faq-item">
                        <h2>What kind of data?</h2>
                        <p>LoRaWAN supports the transmission of very small packets (50–200 bytes) very long distances (5–50 kilometers). The data this supports includes infrequent, simple numerical values such as: temperature, soil moisture, solar insolation, precipitation, location, etc. The foremost goal of this project is to enable an expansive soil moisture network unlike any other in mountainous regions, matching the deployments seen in networks such as SNOTEL but with greater density at a fraction of the cost. Other goals include fuel moisture, snow depth, and animal tracking.</p>
                    </section>
                    <section class="faq-item">
                        <h2>How does the network work in mountainous regions?</h2>
                        <p>It’s hard to transmit data in mountainous regions, from walkie talkies to cell phones bad signals and static are the norm. It takes great planning and effort to install effective communication infrastructure in mountainous areas to serve the needs of different user groups. This growing network of LoRaWAN coverage is looking to serve the needs of research and land management / stewardship in ways that alternative coverage options lack. Working with the Nevada Seismological Laboratory’s Alert Wildfire camera network, we are able to position our internet-enabled gateways at mountain top locations throughout the Great Basin region spanning across California, Nevada, and Utah. These maximally elevated gateway locations allow the LoRaWAN transmission protocols to extend well beyond their advertised distances and propagate down into lower hills and valleys that are not serviced by commercial telecom companies.</p>
                    </section>
                    <section class="faq-item">
                        <h2>How much does this cost?</h2>
                        <p>Current off-the-shelf sensors in use range from $100–$200 and have multiple year battery life that can be extended with solar panel options.</p>
                    </section>
                </div>
            `;
        case "Meet the team":
            return renderTeam();
        case "Partners":
            return `
                <div class="about-content">
                    <p class="eyebrow">PROJECT COLLABORATORS</p>
                    <h1 id="about-title">Partners</h1>
                    <ul class="partner-list">
                        <li><strong>Nevada System of Higher Education</strong><span>Partner details or link to be added.</span></li>
                        <li><strong>Nevada Seismology Lab</strong><span>Partner details or link to be added.</span></li>
                        <li><strong>National Science Foundation</strong><span>Partner details or link to be added.</span></li>
                    </ul>
                </div>
            `;
        case "Data policy":
            return `
                <div class="about-content">
                    <p class="eyebrow">DATA USE</p>
                    <h1 id="about-title">Data policy</h1>
                    <p>The network data policy will be published here once its complete text and network name are provided.</p>
                </div>
            `;
        case "Contact us":
            return `
                <div class="about-content">
                    <p class="eyebrow">GET IN TOUCH</p>
                    <h1 id="about-title">Contact us</h1>
                    <p>Contact us with questions or to request elevated privileges. The contact email address will be added when provided.</p>
                </div>
            `;
    }
}

export function renderAboutPage(
    isActive: boolean,
    section: AboutSection = "Overview",
): string {
    return `
        <section class="about-page" aria-labelledby="about-title" ${isActive ? "" : "hidden"}>
            <div class="page-label"><span>PAGE 03</span><span>${section.toUpperCase()}</span></div>
            ${renderSectionContent(section)}
        </section>
    `;
}
