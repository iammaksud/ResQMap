import { useLiveData } from "../../context/LiveDataContext.jsx";
import { useMemo, useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import { HAZARD_STATUS } from "../../utils/constants.js";
import { STATUS_GROUPS, STATUS_HELP, countInGroup, getStatusGroup } from "../../utils/statusHelp.js";
import Icon from "../../components/common/Icon.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormInput from "../../components/common/Input.jsx";
import FormSelect from "../../components/common/Select.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import WorkspaceHeader from "../../components/common/WorkspaceHeader.jsx";
import HazardList from "../../components/hazards/HazardList.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";


const PAGE_SIZE = 5;

// Statuses explained in "What the statuses mean" (everything a user can see on their own reports).
const EXPLAINED_STATUSES = Object.values(HAZARD_STATUS).filter((status) => status !== HAZARD_STATUS.REMOVED);

// Newest first.
const byNewest = (a, b) => new Date(b.reported_at) - new Date(a.reported_at);

function matchesSearch(report, text) {
  if (!text) return true;
  const haystack = `${report.category_name} ${report.description || ""} #${report.report_id}`.toLowerCase();
  return haystack.includes(text.toLowerCase());
}

function MyReportsPage() {
  const { myReports: rows, hazardCategories } = useLiveData();
  const myReports = useMemo(() => [...rows].sort(byNewest), [rows]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);

  const statusKey = getStatusGroup(searchParams.get("status")) ? searchParams.get("status") : "all";
  const categoryId = searchParams.get("type") || ""; // "" = all types
  const search = searchParams.get("q") || "";

  // Change one filter in the address bar and go back to the first page.
  const setParam = (name, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== "all") next.set(name, value);
    else next.delete(name);
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
    setPage(1);
  };

  // Type and search apply first, so the tab counts show what each tab would list.
  const typeAndSearchMatches = myReports.filter(
    (report) =>
      (categoryId === "" || String(report.hazard_category_id) === categoryId) && matchesSearch(report, search.trim())
  );
  const activeGroup = getStatusGroup(statusKey);
  const visibleReports = activeGroup
    ? typeAndSearchMatches.filter((report) => activeGroup.statuses.includes(report.status))
    : typeAndSearchMatches;

  const pageCount = Math.max(1, Math.ceil(visibleReports.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageReports = visibleReports.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const filtersActive = statusKey !== "all" || categoryId !== "" || search !== "";

  const tabs = [
    { key: "all", label: "All", count: typeAndSearchMatches.length },
    ...STATUS_GROUPS.map((group) => ({
      key: group.key,
      label: group.label,
      tone: group.tone,
      count: countInGroup(typeAndSearchMatches, group),
    })),
  ];

  return (
    <div className="page my-reports">
      <WorkspaceHeader
        titleId="my-reports-title"
        kicker="My account"
        title="My reports"
        lead="Every hazard you have reported, its status and what the community says about it."
        actions={
          <RouterLink to={PATHS.REPORT_HAZARD} className="btn btn-primary">
            <Icon name="plus" />
            Report a hazard
          </RouterLink>
        }
      />

      {myReports.length === 0 ? (
        <EmptyState
          icon="reports"
          title="You haven't reported any hazards yet"
          message="When you report a hazard, it appears here with its status."
          action={
            <RouterLink to={PATHS.REPORT_HAZARD} className="btn btn-primary">
              Report a hazard
            </RouterLink>
          }
        />
      ) : (
        <>
          {/* Status tabs with counts */}
          <nav className="mr-tabs" aria-label="Filter by status">
            <ul role="list">
              {tabs.map((tab) => (
                <li key={tab.key}>
                  <button
                    type="button"
                    className="mr-tab"
                    aria-pressed={statusKey === tab.key}
                    onClick={() => setParam("status", tab.key)}
                  >
                    {tab.tone && <span className={`status-dot tone-${tab.tone}`} aria-hidden="true" />}
                    {tab.label}
                    <span className="mr-tab-count">{tab.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Search and type */}
          <div className="mr-toolbar" role="search">
            <FormInput
              id="my-reports-search"
              label="Search"
              type="search"
              className="mr-search"
              placeholder="Description, hazard type or report number"
              value={search}
              onChange={(event) => setParam("q", event.target.value)}
            />
            <FormSelect
              id="my-reports-type"
              label="Hazard type"
              value={categoryId}
              onChange={(event) => setParam("type", event.target.value)}
              placeholder="All hazard types"
              options={hazardCategories.map((category) => ({
                value: String(category.hazard_category_id),
                label: category.category_name,
              }))}
            />
            <button type="button" className="btn btn-ghost mr-reset" onClick={resetFilters} disabled={!filtersActive}>
              <Icon name="close" />
              Clear filters
            </button>
          </div>

          <p className="mr-count" aria-live="polite">
            {visibleReports.length === myReports.length
              ? `${myReports.length} ${myReports.length === 1 ? "report" : "reports"}`
              : `${visibleReports.length} of ${myReports.length} reports match`}
            <span className="ws-fineprint"> · Live reports from your account.</span>
          </p>

          {visibleReports.length > 0 ? (
            <>
              <HazardList reports={pageReports} caption="Hazard reports you submitted" showVotes showUpdateLink />
              <Pagination
                page={currentPage}
                pageSize={PAGE_SIZE}
                totalItems={visibleReports.length}
                itemLabel="reports"
                onPageChange={setPage}
                className="mr-pagination"
              />
            </>
          ) : (
            <EmptyState
              icon="search"
              title="No reports match"
              message="Try another status, hazard type or search, or clear the filters."
              action={
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  Clear filters
                </button>
              }
            />
          )}

          {/* Plain-language explanation of every status */}
          <details className="mr-legend">
            <summary>
              <Icon name="info" />
              What the statuses mean
              <Icon name="chevron-down" size="xs" className="mr-legend-chevron" />
            </summary>
            <dl className="mr-legend-list">
              {EXPLAINED_STATUSES.map((status) => (
                <div key={status}>
                  <dt>
                    <HazardStatusBadge status={status} />
                  </dt>
                  <dd>
                    {STATUS_HELP[status].meaning} <span>{STATUS_HELP[status].next}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        </>
      )}
    </div>
  );
}

export default MyReportsPage;