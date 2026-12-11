import { useLiveData } from "../../context/LiveDataContext.jsx";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom"; // RouterLink = React Router's Link
import { Marker, Popup } from "react-leaflet";
import useGeolocation from "../../hooks/useGeolocation.js";
import useMediaQuery from "../../utils/useMediaQuery.js";
import { PATHS } from "../../routes/paths.js";
import { HAZARD_STATUS } from "../../utils/constants.js";
import {
  HAZARD_MARKER_STYLES,
  getContextIcon,
  hazardCategoryClass,
} from "../../utils/mapIcons.js";
import { PHONE_QUERY, sheetOffset, withDistance } from "../../utils/mapHelpers.js";
import MapView from "../map/MapView.jsx";
import MapControls from "../map/MapControls.jsx";
import MapLegend from "../map/MapLegend.jsx";
import MapSheet from "../map/MapSheet.jsx";
import MapModeSwitch from "../map/MapModeSwitch.jsx";
import MarkerClusterLayer from "../map/MarkerClusterLayer.jsx";
import HazardMarker from "../map/HazardMarker.jsx";
import UserLocationMarker from "../map/UserLocationMarker.jsx";
import HazardMapFilters from "./HazardMapFilters.jsx";
import HazardMapList from "./HazardMapList.jsx";
import HazardMapDetails from "./HazardMapDetails.jsx";
import Icon from "../common/Icon.jsx";

/* ==========================================================================
   Hazard map  (/map?view=hazards)  (Redesign R6)

   A different layout from the resource map, because the job is different
   (scanning what is happening, not finding one place):
     - filter bar across the top: search, hazard types, status
     - map in the middle
     - report list and details on the right (a bottom sheet on phones)

   Outdated reports stay on the map but are drawn grey and faded, and sit at
   the end of the "Newest" list, so active hazards always stand out.

   /map?view=hazards&report=101 opens report 101 straight away.

   Reports are loaded from GET /api/hazards by LiveDataBoundary.
   ========================================================================== */

const getReportKey = (report) => report.report_id;
const REVIEW_STATUSES = [HAZARD_STATUS.FLAGGED, HAZARD_STATUS.UNDER_REVIEW];

// Which reports each status filter keeps.
const STATUS_TESTS = {
  all: () => true,
  active: (report) => report.status !== HAZARD_STATUS.OUTDATED,
  verified: (report) => report.status === HAZARD_STATUS.VERIFIED,
  pending: (report) => report.status === HAZARD_STATUS.PENDING,
  review: (report) => REVIEW_STATUSES.includes(report.status),
  outdated: (report) => report.status === HAZARD_STATUS.OUTDATED,
};



const STATUS_LEGEND_ITEMS = [
  { key: "verified", label: "Verified", shape: "status", className: "mx-tone-ok" },
  { key: "pending", label: "Waiting for confirmation", shape: "status", className: "mx-tone-warn" },
  { key: "review", label: "Flagged or under review", shape: "status", className: "mx-tone-bad" },
  { key: "outdated", label: "Outdated (faded)", shape: "faded" },
];

function matchesSearch(report, query) {
  if (!query) return true;
  const text = `${report.category_name} ${report.description} #${report.report_id}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

const isOutdated = (report) => report.status === HAZARD_STATUS.OUTDATED;

function HazardReportsView() {
  const { hazards: reports, resources, hazardCategories } = useLiveData();
  const HAZARD_LEGEND_ITEMS = hazardCategories.map((category) => ({
    key: category.marker_icon,
    label: HAZARD_MARKER_STYLES[category.marker_icon]?.label || category.category_name,
    className: hazardCategoryClass(category.marker_icon),
    icon: HAZARD_MARKER_STYLES[category.marker_icon]?.icon,
    shape: "hazard",
  }));
  const loading = false;
  const [radiusKm, setRadiusKm] = useState("");
  const [searchParams] = useSearchParams();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const geo = useGeolocation();
  const [now] = useState(() => new Date());

  const [query, setQuery] = useState("");
  const [typeIds, setTypeIds] = useState([]);
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [selectedId, setSelectedId] = useState(null);
  const [focus, setFocus] = useState(null);
  const [popupRequest, setPopupRequest] = useState(0);
  const [snap, setSnap] = useState("peek");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showResources, setShowResources] = useState(false);




  const withDistances = useMemo(() => withDistance(reports, geo.position), [reports, geo.position]);

  // Counts for the filter buttons: types count after search and status,
  // statuses count after search and types.
  const searched = useMemo(
    () => withDistances.filter((report) => matchesSearch(report, query.trim()) && (!radiusKm || (report.distance_km !== null && report.distance_km <= Number(radiusKm)))),
    [withDistances, query, radiusKm]
  );

  const typeCounts = useMemo(() => {
    const counts = {};
    searched.filter(STATUS_TESTS[status]).forEach((report) => {
      counts[report.hazard_category_id] = (counts[report.hazard_category_id] || 0) + 1;
    });
    return counts;
  }, [searched, status]);

  const statusCounts = useMemo(() => {
    const ofType = searched.filter(
      (report) => typeIds.length === 0 || typeIds.includes(report.hazard_category_id)
    );
    return Object.fromEntries(
      Object.entries(STATUS_TESTS).map(([key, test]) => [key, ofType.filter(test).length])
    );
  }, [searched, typeIds]);

  const visible = useMemo(() => {
    const list = searched.filter(
      (report) =>
        STATUS_TESTS[status](report) &&
        (typeIds.length === 0 || typeIds.includes(report.hazard_category_id))
    );
    if (sort === "nearest" && geo.position) {
      return list.sort((a, b) => a.distance_km - b.distance_km);
    }
    // Newest first, with outdated reports after the active ones.
    return list.sort(
      (a, b) =>
        Number(isOutdated(a)) - Number(isOutdated(b)) ||
        new Date(b.reported_at) - new Date(a.reported_at)
    );
  }, [searched, status, typeIds, sort, geo.position]);

  const selected = withDistances.find((report) => report.report_id === selectedId) || null;

  const markers = useMemo(
    () => (selected && !visible.includes(selected) ? [...visible, selected] : visible),
    [visible, selected]
  );
  const fitPoints = useMemo(() => markers.map((item) => [item.latitude, item.longitude]), [markers]);

  const activeCount = visible.filter((report) => !isOutdated(report)).length;
  const filtersActive = query.trim() !== "" || typeIds.length > 0 || status !== "all" || radiusKm !== "";

  const selectReport = useCallback(
    (report, { fromMap = false } = {}) => {
      setSelectedId(report.report_id);
      if (isPhone) setSnap("half");
      if (!fromMap || isPhone) {
        setFocus({
          latitude: report.latitude,
          longitude: report.longitude,
          zoom: 15,
          offsetY: sheetOffset(isPhone),
        });
      }
      if (!fromMap && !isPhone) setPopupRequest((count) => count + 1);
    },
    [isPhone]
  );

  // /map?view=hazards&report=101 opens that report once the list has loaded.
  const requestedId = searchParams.get("report");
  useEffect(() => {
    if (loading || !requestedId) return;
    const report = reports.find((item) => String(item.report_id) === requestedId);
    if (report) selectReport(report);
    // Only when the page loads or the link changes, not on every selection.
  }, [loading, requestedId]);

  const locate = () => {
    geo.requestLocation().then((position) => {
      if (position) setFocus({ ...position, zoom: 14, offsetY: sheetOffset(isPhone) });
    });
  };

  const toggleType = (typeId) =>
    setTypeIds((current) =>
      current.includes(typeId) ? current.filter((id) => id !== typeId) : [...current, typeId]
    );

  const resetFilters = () => {
    setQuery("");
    setTypeIds([]);
    setStatus("all");
    setRadiusKm("");
  };

  const legendGroups = [
    { title: "Hazard type", items: HAZARD_LEGEND_ITEMS },
    {
      title: "Status dot",
      items: [
        ...STATUS_LEGEND_ITEMS,
        ...(geo.position ? [{ key: "you", label: "You are here", shape: "user" }] : []),
        ...(showResources
          ? [{ key: "resource", label: "Emergency resource", shape: "status", className: "mx-legend-ctx" }]
          : []),
      ],
    },
  ];

  const panelHeader = (
    <div className="mx-head mx-head-hazards">
      <div className="mx-head-row">
        <h2 className="mx-head-title">
          {loading ? "Loading reports..." : `${visible.length} ${visible.length === 1 ? "report" : "reports"}`}
        </h2>
        {!loading && (
          <p className="mx-head-count t-data" aria-live="polite">
            {activeCount} active / {visible.length - activeCount} outdated
          </p>
        )}
      </div>
      <div className="segmented mx-sort" role="group" aria-label="Sort reports">
        <button
          type="button"
          className="segmented-option"
          aria-pressed={sort === "newest"}
          onClick={() => setSort("newest")}
        >
          <Icon name="clock" size="xs" />
          Newest
        </button>
        <button
          type="button"
          className="segmented-option"
          aria-pressed={sort === "nearest" && Boolean(geo.position)}
          onClick={() => {
            setSort("nearest");
            if (!geo.position) locate();
          }}
          title={geo.position ? undefined : "Uses your location"}
        >
          <Icon name="distance" size="xs" />
          Nearest
        </button>
      </div>
      {geo.error && sort === "nearest" && (
        <p className="mx-near-error" role="alert">
          {geo.error}
        </p>
      )}
    </div>
  );

  return (
    <div className="mx mx-hazards">
      <h1 className="sr-only">Hazard map</h1>

      <div className="mx-toolbar">
        <MapModeSwitch current="hazards" />
        <HazardMapFilters
          query={query}
          onQueryChange={(value) => {
            setQuery(value);
            if (selectedId !== null) setSelectedId(null);
          }}
          categories={hazardCategories}
          typeIds={typeIds}
          onToggleType={toggleType}
          typeCounts={typeCounts}
          status={status}
          onStatusChange={setStatus}
          statusCounts={statusCounts}
          filtersActive={filtersActive}
          onReset={resetFilters}
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          radiusKm={radiusKm} onRadiusChange={setRadiusKm} hasLocation={Boolean(geo.position)}
        />

        <RouterLink to={PATHS.REPORT_HAZARD} className="btn btn-primary mx-toolbar-cta">
          <Icon name="plus" />
          <span>Report a hazard</span>
        </RouterLink>
      </div>

      <div className="mx-body">
        <div className="mx-stage">
          <MapView focus={focus} zoomControl={false} label="Map of reported hazards" className="mx-map">
            {showResources &&
              resources.map((resource) => (
                <Marker
                  key={`resource-${resource.resource_id}`}
                  position={[resource.latitude, resource.longitude]}
                  icon={getContextIcon("resource", resource.marker_icon)}
                  title={resource.name}
                  alt={resource.name}
                >
                  <Popup className="mx-popup">
                    <p className="mx-popup-kicker">{resource.category_name}</p>
                    <p className="mx-popup-title">{resource.name}</p>
                    <RouterLink to={`${PATHS.MAP}?resource=${resource.resource_id}`} className="mx-popup-link">
                      Open on the resource map
                    </RouterLink>
                  </Popup>
                </Marker>
              ))}

            <MarkerClusterLayer
              items={markers}
              getKey={getReportKey}
              kind="hazard"
              keepSeparate={selectedId}
              radius={36}
              maxClusterZoom={15}
              renderMarker={(report) => (
                <HazardMarker
                  key={report.report_id}
                  report={report}
                  selected={report.report_id === selectedId}
                  openPopupRequest={report.report_id === selectedId ? popupRequest : 0}
                  onSelect={(item) => selectReport(item, { fromMap: true })}
                />
              )}
            />

            <UserLocationMarker position={geo.position} />

            <MapControls
              geoStatus={geo.status}
              onLocate={locate}
              fitPoints={fitPoints}
              layers={[
                {
                  id: "resources",
                  label: "Emergency resources",
                  hint: "Shelters, medical, water and more, as small dots",
                  checked: showResources,
                  onChange: setShowResources,
                },
              ]}
            />
          </MapView>

          <p className="mx-chip-note">
            <span className="mx-dot mx-tone-warn" aria-hidden="true" />
            Live · community hazard reports
          </p>

          <MapLegend title="Map key" groups={legendGroups} />
        </div>

        <MapSheet
          id="mx-hazard-panel"
          label="Hazard reports"
          side="right"
          snap={snap}
          onSnap={setSnap}
          contentKey={selected ? `report-${selected.report_id}` : "list"}
          title={selected ? `${selected.category_name} #${selected.report_id}` : ""}
          header={selected ? null : panelHeader}
        >
          {selected ? (
            <HazardMapDetails
              report={selected}
              onBack={() => setSelectedId(null)}
              onCentre={() => selectReport(selected)}
              now={now}
            />
          ) : (
            <HazardMapList
              reports={visible}
              selectedId={selectedId}
              onSelect={selectReport}
              loading={loading}
              onReset={filtersActive ? resetFilters : null}
              now={now}
            />
          )}
        </MapSheet>
      </div>
    </div>
  );
}

export default HazardReportsView;