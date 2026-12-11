import { useEffect, useRef } from "react";
import { Link as RouterLink, matchPath, useLocation } from "react-router-dom"; // RouterLink = React Router's Link
import Icon from "../common/Icon.jsx";
import Brand from "./Brand.jsx";

// Application side navigation ("rail"), shared by UserSidebar and AdminSidebar so both
// behave the same and differ only in their links and colour.
//
// Props:
//   title         - name of the area, shown next to the logo, e.g. "Workspace" or "Console"
//   label         - name read out by screen readers for this menu
//   homePath      - where the logo goes (the area's own start page)
//   sections      - groups of links: [{ heading, items }]
//                     heading - optional small label above the group
//                     items   - [{ to, label, icon, end, activePaths }]
//                       to          - where the link goes (a value from PATHS)
//                       icon        - icon name from Icon.jsx
//                       end         - true = only active on exactly this URL, not on pages below it
//                       activePaths - extra route patterns that also highlight this link,
//                                     e.g. the "Update hazard" page highlights "My reports"
//   footerSections - groups pinned to the bottom (links back to the public site).
//                    These leave the app area, so they show a small arrow.
//   variant       - "light" (user workspace) or "brand" (dark wine, admin console)
//   id            - id of the menu, used by the top bar's menu button (aria-controls)
//   open          - phones: true while the menu is shown as a drawer
//   onClose       - phones: called to close the drawer (link chosen, Escape, close button)
//   toggleId      - id of the top bar's menu button, so focus can go back to it on close
//
// Desktop (1024px and wider): a 240px column with icons and labels.
// Tablets (768px to 1023px): a 64px column with icons only; the name appears beside the
//   icon on hover or keyboard focus.
// Phones: hidden until the top bar's menu button opens it as a drawer from the left.
function SidebarNav({
  title,
  label,
  homePath,
  sections,
  footerSections = [],
  variant = "light",
  id = "app-navigation",
  open = false,
  onClose = () => {},
  toggleId,
}) {
  const { pathname } = useLocation();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Close the phone drawer after moving to another page.
  useEffect(() => {
    onCloseRef.current();
  }, [pathname]);

  // Phone drawer: focus the first link, close with Escape, stop the page behind from scrolling.
  useEffect(() => {
    if (!open) return undefined;

    panelRef.current?.querySelector("a, button")?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        if (toggleId) document.getElementById(toggleId)?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, toggleId]);

  // Exactly one link is highlighted.
  // First choice: the link whose own path matches the URL.
  // Otherwise: the link that lists the URL's route in its activePaths.
  const allItems = sections.flatMap((section) => section.items);
  const ownMatch = (item) => matchPath({ path: item.to, end: item.end ?? false }, pathname) !== null;
  const extraMatch = (item) =>
    (item.activePaths || []).some((path) => matchPath({ path, end: true }, pathname) !== null);
  const activeItem = allItems.find(ownMatch) || allItems.find(extraMatch);

  const renderLink = (item, leavesArea = false) => {
    const active = item === activeItem;
    return (
      <li key={item.to}>
        <RouterLink
          to={item.to}
          className={`rail-link ${active ? "is-active" : ""}`}
          aria-current={active ? "page" : undefined}
          data-label={item.label}
        >
          <Icon name={item.icon} size="md" className="rail-link-icon" />
          <span className="rail-link-label">{item.label}</span>
          {leavesArea && <Icon name="arrow-up-right" size="xs" className="rail-link-trail" />}
        </RouterLink>
      </li>
    );
  };

  const renderSection = (section, index, leavesArea) => (
    <div className="rail-section" key={section.heading || index}>
      {section.heading && <p className="rail-heading">{section.heading}</p>}
      <ul className="rail-list">{section.items.map((item) => renderLink(item, leavesArea))}</ul>
    </div>
  );

  return (
    <>
      <div id={id} ref={panelRef} className={`rail rail-${variant} ${open ? "is-open" : ""}`}>
        <div className="rail-head">
          <Brand to={homePath} context={title} inverse={variant === "brand"} />
          <button
            type="button"
            className="rail-close"
            onClick={() => {
              onClose();
              if (toggleId) document.getElementById(toggleId)?.focus();
            }}
            aria-label="Close menu"
          >
            <Icon name="close" size="md" />
          </button>
        </div>

        <nav className="rail-body" aria-label={label}>
          {sections.map((section, index) => renderSection(section, index, false))}
        </nav>

        {footerSections.length > 0 && (
          <nav className="rail-foot" aria-label="Public site">
            {footerSections.map((section, index) => renderSection(section, index, true))}
          </nav>
        )}
      </div>

      {/* Dark layer behind the phone drawer; a tap closes it */}
      {open && <div className="rail-backdrop" aria-hidden="true" onClick={onClose} />}
    </>
  );
}

export default SidebarNav;