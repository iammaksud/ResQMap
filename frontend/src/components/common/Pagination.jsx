import Icon from "./Icon.jsx";

// Page controls for long lists and tables.
// Built on the .pagination classes in styles/components.css.
//
// Usage (the page keeps the current page number in state):
//   const PAGE_SIZE = 10;
//   const [page, setPage] = useState(1);
//   const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
//   ...
//   <Pagination
//     page={page}
//     pageSize={PAGE_SIZE}
//     totalItems={rows.length}
//     itemLabel="reports"
//     onPageChange={setPage}
//   />
//
// Props:
//   page         - current page, starting at 1
//   pageSize     - rows per page
//   totalItems   - number of rows in the whole list
//   itemLabel    - word used in "Showing 1-10 of 42 reports" (default "items")
//   onPageChange - called with the new page number
//   className    - extra classes for the outer element
//
// Nothing is shown when everything fits on one page.

// Page numbers to show: always the first and last, the current page and its
// neighbours, with "..." where pages are skipped. e.g. 1 ... 4 5 6 ... 12
function getPageItems(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);

  const items = [];
  sorted.forEach((number, index) => {
    if (index > 0 && number - sorted[index - 1] > 1) items.push({ gap: true, key: `gap-${number}` });
    items.push({ number, key: `page-${number}` });
  });
  return items;
}

function Pagination({ page, pageSize, totalItems, itemLabel = "items", onPageChange, className = "" }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const current = Math.min(Math.max(1, page), totalPages);
  const first = (current - 1) * pageSize + 1;
  const last = Math.min(current * pageSize, totalItems);

  const goTo = (number) => {
    if (number >= 1 && number <= totalPages && number !== current) onPageChange(number);
  };

  return (
    <nav className={`pagination ${className}`} aria-label="Pagination">
      <p className="pagination-summary">
        Showing{" "}
        <strong>
          {first}–{last}
        </strong>{" "}
        of <strong>{totalItems}</strong> {itemLabel}
      </p>

      <ul className="pagination-pages">
        <li>
          <button
            type="button"
            className="pagination-page"
            onClick={() => goTo(current - 1)}
            disabled={current === 1}
            aria-label="Previous page"
          >
            <Icon name="chevron-left" />
          </button>
        </li>

        {getPageItems(current, totalPages).map((item) =>
          item.gap ? (
            <li key={item.key} className="pagination-gap is-far" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item.key} className={item.number !== current ? "is-far" : ""}>
              <button
                type="button"
                className="pagination-page"
                onClick={() => goTo(item.number)}
                aria-current={item.number === current ? "page" : undefined}
                aria-label={`Page ${item.number}`}
              >
                {item.number}
              </button>
            </li>
          )
        )}

        <li>
          <button
            type="button"
            className="pagination-page"
            onClick={() => goTo(current + 1)}
            disabled={current === totalPages}
            aria-label="Next page"
          >
            <Icon name="chevron-right" />
          </button>
        </li>
      </ul>
    </nav>
  );
}

export default Pagination;