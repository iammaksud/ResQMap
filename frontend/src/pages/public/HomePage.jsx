import { useLiveData } from "../../context/LiveDataContext.jsx";
import { createElement } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS, hazardDetailsPath } from "../../routes/paths.js";
import { IMAGE_ALLOWED_LABEL, IMAGE_MAX_SIZE_MB } from "../../utils/constants.js";
import { formatCoordinates, formatDateTime } from "../../utils/formatters.js";
import Icon from "../../components/common/Icon.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";

// "Reported hazards" opens the map in its hazards view (same link as the Navbar).
const REPORTED_HAZARDS_LINK = `${PATHS.MAP}?view=hazards`;



// One short line for each resource category, keyed by its marker_icon.
const CATEGORY_TEXT = {
  shelter: "Safe places to stay during floods, storms and other emergencies.",
  medical: "Hospitals, clinics and first-aid points that can give urgent care.",
  water: "Points where clean, safe drinking water is available.",
  food: "Centres handing out food and basic supplies to people in need.",
  charging: "Places to charge phones and devices when the power is out.",
  evacuation: "Meeting points for safe and organised evacuation from danger zones.",
};

const STEPS = [
  {
    icon: "map",
    title: "Find nearby resources",
    text: "Open the emergency map to see shelters, medical help, water, food and more. Share your location to sort them by distance.",
    link: { to: PATHS.MAP, label: "Open the map" },
  },
  {
    icon: "hazard",
    title: "Report local hazards",
    text: "Seen a flooded road, a blocked route or a fire? Pin it on the map with a short description and an optional photo.",
    link: { to: PATHS.REPORT_HAZARD, label: "Report a hazard" },
  },
  {
    icon: "shield-check",
    title: "Verify together",
    text: "People nearby confirm or flag each report, so everyone can see which information is reliable and up to date.",
    link: { to: REPORTED_HAZARDS_LINK, label: "See reported hazards" },
  },
];

// How a report moves through the system (statuses from the architecture doc).
const LIFECYCLE = [
  { tone: "warning", label: "Pending", text: "New reports appear on the map straight away, marked as not yet checked." },
  { tone: "success", label: "Verified", text: "Reviewed and verified by an administrator." },
  { tone: "danger", label: "Flagged", text: "An administrator has marked the report as disputed." },
  { tone: "info", label: "Under review", text: "An administrator is checking the report before deciding." },
  { tone: "neutral", label: "Outdated", text: "No updates for a while, so the situation may have changed." },
  { tone: "neutral", label: "Archived", text: "The hazard is over, so the report leaves the public map." },
];

const FEATURES = [
  {
    icon: "locate",
    title: "Distance from you",
    text: "Share your location once and every resource shows how far away it is.",
  },
  {
    icon: "sliders",
    title: "Search and filters",
    text: "Search by name or area, and show only the categories you need.",
  },
  {
    icon: "image",
    title: "Photos on reports",
    text: `Add a photo (${IMAGE_ALLOWED_LABEL}, up to ${IMAGE_MAX_SIZE_MB} MB) so others can see the situation.`,
  },
  {
    icon: "message",
    title: "Updates over time",
    text: "The reporter or an administrator can add an update when the situation on the ground changes.",
  },
  {
    icon: "flag",
    title: "Confirm or flag",
    text: "One vote per person per report keeps the reliability score fair.",
  },
  {
    icon: "shield-check",
    title: "Moderated",
    text: "Administrators review flagged reports and archive hazards that are over.",
  },
];

/* --------------------------------------------------------------------------
   Map illustration for the hero
   A drawing of the app's map (streets, a river, a park) with resource and hazard
   pins. It is decorative, so screen readers skip it; the caption explains it.
   The drawing is made with React's createElement instead of SVG tags in JSX.
   The result on screen is exactly the same.
   -------------------------------------------------------------------------- */
const MAP_SHAPES = [
  // Park and blocks
  { tag: "rect", x: 372, y: 58, width: 138, height: 92, rx: 6, className: "home-map-park" },
  { tag: "rect", x: 40, y: 330, width: 120, height: 80, rx: 6, className: "home-map-park" },
  // River
  { tag: "path", d: "M-20 286 C 90 250 170 330 290 300 S 470 214 640 250", className: "home-map-river" },
  // Main roads
  { tag: "path", d: "M-10 120 L 620 170", className: "home-map-road-major" },
  { tag: "path", d: "M210 -10 L 250 460", className: "home-map-road-major" },
  { tag: "path", d: "M-10 400 L 620 360", className: "home-map-road-major" },
  // Side streets
  { tag: "path", d: "M90 -10 L 120 460", className: "home-map-road" },
  { tag: "path", d: "M350 -10 L 380 460", className: "home-map-road" },
  { tag: "path", d: "M500 -10 L 530 460", className: "home-map-road" },
  { tag: "path", d: "M-10 40 L 620 70", className: "home-map-road" },
  { tag: "path", d: "M-10 220 L 620 228", className: "home-map-road" },
  // Bridge over the river
  { tag: "path", d: "M362 214 L 368 268", className: "home-map-bridge" },
];

function MapDrawing() {
  const children = MAP_SHAPES.map(({ tag, ...attributes }, index) => createElement(tag, { key: index, ...attributes }));
  return createElement(
    "svg",
    {
      className: "home-map-drawing",
      viewBox: "0 0 600 440",
      preserveAspectRatio: "xMidYMid slice",
      "aria-hidden": "true",
      focusable: "false",
    },
    children
  );
}

// Pins placed on the drawing (percentages of the drawing's width and height).
const PREVIEW_PINS = [
  { type: "resource", icon: "shelter", top: 20, left: 24 },
  { type: "resource", icon: "medical", top: 44, left: 72 },
  { type: "resource", icon: "water", top: 76, left: 46 },
  { type: "resource", icon: "food", top: 30, left: 52 },
  { type: "resource", icon: "evacuation", top: 82, left: 86 },
  { type: "hazard", icon: "flooded-road", top: 58, left: 34 },
  { type: "hazard", icon: "blocked-route", top: 25, left: 86 },
];

function HeroMapPreview() {
  return (
    <figure className="home-preview">
      <div className="home-preview-frame" aria-hidden="true">
        {/* A quiet copy of the map's search bar and view switch */}
        <div className="home-preview-toolbar">
          <span className="home-preview-search">
            <Icon name="search" />
            Shelters, clinics, water...
          </span>
          <span className="home-preview-switch">
            <span className="is-active">Resources</span>
            <span>Hazards</span>
          </span>
        </div>

        <div className="home-preview-map">
          <MapDrawing />
          {PREVIEW_PINS.map((pin) => (
            <span
              key={`${pin.icon}-${pin.top}`}
              className={`home-pin home-pin-${pin.type}`}
              style={{ top: `${pin.top}%`, left: `${pin.left}%` }}
            >
              <Icon name={pin.icon} size="xs" strokeWidth={1.75} />
            </span>
          ))}
          <span className="home-pin-you" style={{ top: "52%", left: "58%" }} />
        </div>
      </div>
      <figcaption className="home-preview-caption">
        Illustrative map layout, not real coordinates. Open the map to explore live records.
      </figcaption>
    </figure>
  );
}

/* --------------------------------------------------------------------------
   Home page
   -------------------------------------------------------------------------- */
function HomePage() {
  const { resources, hazards, resourceCategories: RESOURCE_CATEGORIES, hazardCategories } = useLiveData();
  const recentHazards = hazards.slice(0, 4);

  // How many places each category has on the map (shown next to the category).
  const countByCategory = resources.reduce((counts, resource) => {
    counts[resource.marker_icon] = (counts[resource.marker_icon] || 0) + 1;
    return counts;
  }, {});

  return (
    <div className="home">
      {/* 1. Hero: the promise on the left, a picture of the map on the right */}
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="container home-hero-inner">
          <div className="home-hero-text">
            <p className="home-kicker">Community emergency map</p>
            <h1 id="home-hero-title" className="home-hero-title">
              Find help fast. <em>Report hazards.</em> Keep your community safe.
            </h1>
            <p className="home-hero-lead">
              ResQMap shows nearby emergency resources such as shelters, medical facilities and
              drinking water on one map, and lets people report local hazards like flooded roads or
              fires so others can avoid them.
            </p>

            <div className="home-hero-actions">
              <RouterLink to={PATHS.MAP} className="btn btn-primary btn-lg">
                <Icon name="map" />
                Explore the emergency map
              </RouterLink>
              <RouterLink to={PATHS.REPORT_HAZARD} className="btn btn-secondary btn-lg">
                <Icon name="hazard" />
                Report a hazard
              </RouterLink>
            </div>

            <p className="home-hero-note">
              <Icon name="info" size="xs" />
              Anyone can view the map. A free account is needed to report hazards.
            </p>

            <dl className="home-hero-facts">
              <div>
                <dt>Available resources</dt>
                <dd>{resources.length}</dd>
              </div>
              <div>
                <dt>Public reports</dt>
                <dd>{hazards.length}</dd>
              </div>
              <div>
                <dt>Resource categories</dt>
                <dd>{RESOURCE_CATEGORIES.length}</dd>
              </div>
            </dl>
          </div>

          <HeroMapPreview />
        </div>
      </section>

      {/* 2. Resource categories */}
      <section className="home-section home-section-canvas" aria-labelledby="home-resources-title">
        <div className="container">
          <header className="home-section-head">
            <p className="home-section-label">
              <span>01</span> Emergency resources
            </p>
            <div className="home-section-heading">
              <h2 id="home-resources-title" className="home-section-title">
                Everything you need in an emergency, on one map.
              </h2>
              <p className="home-section-intro">
                ResQMap groups emergency services into six clear categories, so you can quickly find
                the help that matters to you.
              </p>
            </div>
          </header>

          <ul className="home-categories" role="list">
            {RESOURCE_CATEGORIES.map((category) => {
              const count = countByCategory[category.marker_icon] || 0;
              return (
                <li key={category.marker_icon} className="home-category">
                  <span className="home-category-icon">
                    <Icon name={category.marker_icon} size="lg" />
                  </span>
                  <div className="home-category-text">
                    <h3 className="home-category-title">{category.category_name}</h3>
                    <p>{CATEGORY_TEXT[category.marker_icon]}</p>
                  </div>
                  <span className="home-category-count">
                    {count} {count === 1 ? "place" : "places"}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="home-section-foot">
            <p className="home-fineprint">Counts reflect currently active, available places in the database.</p>
            <RouterLink to={PATHS.MAP} className="btn btn-link">
              Find resources on the map
              <Icon name="arrow-right" />
            </RouterLink>
          </div>
        </div>
      </section>

      {/* 3. How it works */}
      <section className="home-section" aria-labelledby="home-steps-title">
        <div className="container">
          <header className="home-section-head">
            <p className="home-section-label">
              <span>02</span> How it works
            </p>
            <div className="home-section-heading">
              <h2 id="home-steps-title" className="home-section-title">
                Three steps, shared by everyone who uses the map.
              </h2>
            </div>
          </header>

          <ol className="home-steps" role="list">
            {STEPS.map((step, index) => (
              <li key={step.title} className="home-step">
                <span className="home-step-number">{String(index + 1).padStart(2, "0")}</span>
                <Icon name={step.icon} size="lg" className="home-step-icon" />
                <h3 className="home-step-title">{step.title}</h3>
                <p className="home-step-text">{step.text}</p>
                <RouterLink to={step.link.to} className="home-step-link">
                  {step.link.label}
                  <Icon name="arrow-right" size="xs" />
                </RouterLink>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Community verification: how a report is checked */}
      <section className="home-verify" aria-labelledby="home-verify-title">
        <div className="container home-verify-inner">
          <div className="home-verify-text">
            <p className="home-section-label home-section-label-inverse">
              <span>03</span> Community verification
            </p>
            <h2 id="home-verify-title" className="home-verify-title">
              Every report is checked by the people who can see it.
            </h2>
            <p className="home-verify-lead">
              Anyone signed in can confirm a report they can see is accurate, or flag one that looks
              wrong. Each person has one vote per report, and you can&apos;t vote on your own.
            </p>

            <dl className="home-reliability">
              <div>
                <dt>High reliability</dt>
                <dd>5 or more confirmations</dd>
              </div>
              <div>
                <dt>Medium reliability</dt>
                <dd>
                  2 to 4 confirmations
                </dd>
              </div>
              <div>
                <dt>Low reliability</dt>
                <dd>Fewer than 2 confirmations</dd>
              </div>
            </dl>
          </div>

          <div className="home-lifecycle">
            <h3 className="home-lifecycle-title">The life of a hazard report</h3>
            <ol className="home-lifecycle-list" role="list">
              {LIFECYCLE.map((stage) => (
                <li key={stage.label} className={`home-lifecycle-item tone-${stage.tone}`}>
                  <span className="home-lifecycle-dot" aria-hidden="true" />
                  <span className="home-lifecycle-label">{stage.label}</span>
                  <span className="home-lifecycle-text">{stage.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 5. Latest community reports */}
      <section className="home-section" aria-labelledby="home-hazards-title">
        <div className="container">
          <header className="home-section-head">
            <p className="home-section-label">
              <span>04</span> Recent reports
            </p>
            <div className="home-section-heading home-section-heading-row">
              <h2 id="home-hazards-title" className="home-section-title">
                What people are reporting.
              </h2>
              <RouterLink to={REPORTED_HAZARDS_LINK} className="btn btn-secondary">
                View all reported hazards
              </RouterLink>
            </div>
          </header>

          <ul className="home-reports" role="list">
            {recentHazards.map((report) => (
              <li key={report.report_id}>
                <RouterLink to={hazardDetailsPath(report.report_id)} className="home-report">
                  <span className="home-report-icon">
                    <Icon name={report.marker_icon} size="md" />
                  </span>
                  <span className="home-report-main">
                    <span className="home-report-title">{report.category_name}</span>
                    <span className="home-report-description">{report.description}</span>
                  </span>
                  <span className="home-report-meta">
                    <span>{formatCoordinates(report.latitude, report.longitude)}</span>
                    <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
                  </span>
                  <span className="home-report-status">
                    <HazardStatusBadge status={report.status} />
                  </span>
                  <Icon name="chevron-right" className="home-report-chevron" />
                </RouterLink>
              </li>
            ))}
          </ul>

          <p className="home-fineprint">
            {recentHazards.length ? "Latest community reports from the live database." : "No public hazard reports have been submitted yet."}
          </p>
        </div>
      </section>

      {/* 6. Features */}
      <section className="home-section home-section-canvas" aria-labelledby="home-features-title">
        <div className="container">
          <header className="home-section-head">
            <p className="home-section-label">
              <span>05</span> Features
            </p>
            <div className="home-section-heading">
              <h2 id="home-features-title" className="home-section-title">
                Made for quick decisions on a phone, in a hurry.
              </h2>
            </div>
          </header>

          <ul className="home-features" role="list">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="home-feature">
                <Icon name={feature.icon} size="md" className="home-feature-icon" />
                <h3 className="home-feature-title">{feature.title}</h3>
                <p className="home-feature-text">{feature.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7. Call to action */}
      <section className="home-cta" aria-labelledby="home-cta-title">
        <div className="container home-cta-inner">
          <h2 id="home-cta-title" className="home-cta-title">
            Check the map before you travel. <em>Share what you see.</em>
          </h2>
          <div className="home-cta-side">
            <p className="home-cta-text">
              Your report could help a neighbour avoid danger or find help sooner.
            </p>
            <div className="home-hero-actions">
              <RouterLink to={PATHS.MAP} className="btn btn-primary btn-lg">
                Explore the emergency map
              </RouterLink>
              <RouterLink to={PATHS.REGISTER} className="btn btn-secondary btn-lg">
                Create a free account
              </RouterLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HomePage;