interface AboutStackItem {
  layer: string;
  tools: string;
}

interface AboutDetails {
  name: string;
  summary: string;
  description: string;
  author: string;
  group: string;
  organization: string;
  version: string;
  license: string;
  stack: AboutStackItem[];
  features: string[];
}

const FALLBACK_ABOUT: AboutDetails = {
  name: "DepositOne",
  summary: "Internal platform for the operational tracking of deposit agreements and the viewing of analytics.",
  description: "The project description is temporarily unavailable because the supporting service does not answer.",
  author: "Bogdan Vitriak",
  group: "OKBI-204B",
  organization: "Moscow Technology Institute",
  version: "1.1.0",
  license: "MIT",
  stack: [],
  features: [],
};

function metaRow(label: string, value: string) {
  return `<div class="about-meta-row">
    <span class="about-meta-label">${label}</span>
    <span class="about-meta-value">${escapeHtml(value)}</span>
  </div>`;
}

function stackRow(item: AboutStackItem) {
  return `<div class="about-stack-row">
    <span class="about-stack-layer">${escapeHtml(item.layer)}</span>
    <span class="about-stack-tools">${escapeHtml(item.tools)}</span>
  </div>`;
}

function featureRow(feature: string) {
  return `<li class="about-feature">${escapeHtml(feature)}</li>`;
}

function aboutPage(about: AboutDetails) {
  const stack = about.stack.length === 0
    ? `<p class="about-empty">No Information</p>`
    : about.stack.map(stackRow).join("");
  const features = about.features.length === 0
    ? `<p class="about-empty">No Information</p>`
    : `<ul class="about-features">${about.features.map(featureRow).join("")}</ul>`;
  return `<div class="about-layout">
    <section class="about-story panel">
      <h2 class="about-title">What the platform does</h2>
      <p class="about-description">${escapeHtml(about.description)}</p>
      <h2 class="about-title">Features</h2>
      ${features}
    </section>
    <aside class="about-side">
      <section class="about-card panel">
        <h2 class="about-title">Technology</h2>
        <div class="about-stack">${stack}</div>
      </section>
      <section class="about-card panel">
        <h2 class="about-title">Project</h2>
        <div class="about-meta">
          ${metaRow("Author", about.author)}
          ${metaRow("Group", about.group)}
          ${metaRow("Organization", about.organization)}
          ${metaRow("Version", about.version)}
          ${metaRow("License", about.license)}
        </div>
      </section>
    </aside>
  </div>`;
}

function isAboutDetails(value: unknown): value is AboutDetails {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const textFields = ["name", "summary", "description", "author", "group", "organization", "version", "license"] as const;
  return textFields.every((key) => typeof Reflect.get(value, key) === "string")
    && "stack" in value
    && Array.isArray(value.stack)
    && value.stack.every((item: unknown) =>
      typeof item === "object" && item !== null
      && "layer" in item && typeof item.layer === "string"
      && "tools" in item && typeof item.tools === "string")
    && "features" in value
    && Array.isArray(value.features)
    && value.features.every((feature: unknown) => typeof feature === "string");
}

async function loadAbout() {
  let about = FALLBACK_ABOUT;
  try {
    const response = await fetch("/api/about");
    if (response.ok) {
      const data: unknown = await response.json();
      if (isAboutDetails(data)) {
        about = data;
      }
    }
  } catch {
    about = FALLBACK_ABOUT;
  }
  requireElement("aboutName").textContent = about.name;
  requireElement("aboutSummary").textContent = about.summary;
  document.title = "DepositOne About";
  requireElement("about").innerHTML = aboutPage(about);
}

loadAbout();
