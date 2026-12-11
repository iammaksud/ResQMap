// Title row at the top of a page: optional small label, the main heading,
// an optional subtitle, and optional buttons on the right (they wrap below on phones).
// Built on the .page-header / .page-title / .page-subtitle classes in index.css.
//
// Usage:
//   <PageHeader title="My Reports" subtitle="Everything you have reported." />
//   <PageHeader eyebrow="My dashboard" title="Welcome back" actions={<button ...>...</button>} />
//
// Props:
//   eyebrow   - small coloured label above the title
//   title     - main heading text (rendered as the page's h1)
//   subtitle  - grey text under the title
//   actions   - buttons or links shown next to the title
//   titleId   - id for the heading, so a section can point to it with aria-labelledby
//   className - extra classes for the outer element
function PageHeader({ eyebrow = "", title, subtitle = "", actions = null, titleId, className = "" }) {
  return (
    <header className={`page-header ${className}`}>
      <div className="page-header-text">
        {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
        <h1 id={titleId} className="page-title">
          {title}
        </h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="btn-group page-header-actions">{actions}</div>}
    </header>
  );
}

export default PageHeader;