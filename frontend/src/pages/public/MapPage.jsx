import { useLiveData } from "../../context/LiveDataContext.jsx";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PATHS } from "../../routes/paths.js";
import useGeolocation from "../../hooks/useGeolocation.js";
import useMediaQuery from "../../utils/useMediaQuery.js";
import { HAZARD_STATUS } from "../../utils/constants.js";
import { RESOURCE_MARKER_STYLES, resourceCategoryClass } from "../../utils/mapIcons.js";
import { PHONE_QUERY, sheetOffset, withDistance } from "../../utils/mapHelpers.js";
import MapView from "../../components/map/MapView.jsx";
import MapControls from "../../components/map/MapControls.jsx";
import MapLegend from "../../components/map/MapLegend.jsx";
import MapSheet from "../../components/map/MapSheet.jsx";
import MapModeSwitch from "../../components/map/MapModeSwitch.jsx";
import MarkerClusterLayer from "../../components/map/MarkerClusterLayer.jsx";
import ResourceMarker from "../../components/map/ResourceMarker.jsx";
import HazardMarker from "../../components/map/HazardMarker.jsx";
import UserLocationMarker from "../../components/map/UserLocationMarker.jsx";
import ResourceSearchBar from "../../components/resources/ResourceSearchBar.jsx";
import ResourceFilterPanel from "../../components/resources/ResourceFilterPanel.jsx";
import NearbySearchControl from "../../components/resources/NearbySearchControl.jsx";
import ResourceList from "../../components/resources/ResourceList.jsx";
import ResourceMapDetails from "../../components/resources/ResourceMapDetails.jsx";
import HazardReportsView from "../../components/hazards/HazardReportsView.jsx";
import Icon from "../../components/common/Icon.jsx";

/* ==========================================================================
   Emergency map  (/map)  (Redesign R6)

   /map                 -> resource map (this file)
   /map?view=hazards    -> hazard map (components/hazards/HazardReportsView.jsx)
   /map?resource=4      -> resource map with place 4 already open

   Resource map layout
     Large screens: search, filters and results in a panel on the left,
                    the map fills the rest. Picking a place swaps the list
                    for its details.
     Phones:        the map fills the screen; the panel is a bottom sheet.

   LiveDataBoundary loads all pages of the public resource and hazard APIs.
   Search, category and radius filters operate on these real records locally.
   ========================================================================== */

const getResourceKey = (resource) => resource.resource_id;

// Key for the legend: one entry per category, plus "You" and (when shown) hazards.


function matchesSearch(resource, query) {
  if (!query) return true;
  const text = `${resource.name} ${resource.address || ""} ${resource.category_name}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

function ResourceMap() {
  const { resources, hazards: publicHazards, resourceCategories: RESOURCE_CATEGORIES } = useLiveData();
  const RESOURCE_LEGEND_ITEMS = RESOURCE_CATEGORIES.map((category) => ({
    key: category.marker_icon,
    label: RESOURCE_MARKER_STYLES[category.marker_icon]?.label || category.category_name,
    className: resourceCategoryClass(category.marker_icon),
    icon: RESOURCE_MARKER_STYLES[category.marker_icon]?.icon,
    shape: "resource",
  }));
  const loading = false;
  const [searchParams] = useSearchParams();
  const isPhone = useMediaQuery(PHONE_QUERY);
  const geo = useGeolocation();

  const [query, setQuery] = useState("");
  const [categoryIds, setCategoryIds] = useState([]);
  const [radiusKm, setRadiusKm] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [focus, setFocus] = useState(null);
  const [popupRequest, setPopupRequest] = useState(0);
  const [snap, setSnap] = useState("peek");
  const [showHazards, setShowHazards] = useState(false);
  const hazards = publicHazards.filter(report => report.status !== HAZARD_STATUS.OUTDATED);



  const withDistances = useMemo(() => withDistance(resources, geo.position), [resources, geo.position]);

  // Search and distance first; the category counts are worked out from this.
  const searchMatches = useMemo(
    () =>
      withDistances.filter(
        (resource) =>
          matchesSearch(resource, query.trim()) &&
          (radiusKm === null || (resource.distance_km !== null && resource.distance_km <= radiusKm))
      ),
    [withDistances, query, radiusKm]
  );

  const categoryCounts = useMemo(() => {
    const counts = {};
    searchMatches.forEach((resource) => {
      counts[resource.category_id] = (counts[resource.category_id] || 0) + 1;
    });
    return counts;
  }, [searchMatches]);

  const visible = useMemo(() => {
    const list = searchMatches.filter(
      (resource) => categoryIds.length === 0 || categoryIds.includes(resource.category_id)
    );
    // Nearest first when the location is known, otherwise by name.
    return list.sort((a, b) =>
      a.distance_km !== null && b.distance_km !== null
        ? a.distance_km - b.distance_km
        : a.name.localeCompare(b.name)
    );
  }, [searchMatches, categoryIds]);

  const selected = withDistances.find((resource) => resource.resource_id === selectedId) || null;

  // The open place always stays on the map, even if a filter would hide it.
  const markers = useMemo(
    () => (selected && !visible.includes(selected) ? [...visible, selected] : visible),
    [visible, selected]
  );
  const fitPoints = useMemo(() => markers.map((item) => [item.latitude, item.longitude]), [markers]);

  const filtersActive = query.trim() !== "" || categoryIds.length > 0 || radiusKm !== null;

  const selectResource = useCallback(
    (resource, { fromMap = false } = {}) => {
      setSelectedId(resource.resource_id);
      if (isPhone) setSnap("half");
      // A pin that was pressed is already in view on large screens.
      if (!fromMap || isPhone) {
        setFocus({
          latitude: resource.latitude,
          longitude: resource.longitude,
          zoom: 15,
          offsetY: sheetOffset(isPhone),
        });
      }
      if (!fromMap && !isPhone) setPopupRequest((count) => count + 1);
    },
    [isPhone]
  );

  // /map?resource=4 opens that place once the list has loaded.
  const requestedId = searchParams.get("resource");
  useEffect(() => {
    if (loading || !requestedId) return;
    const resource = resources.find((item) => String(item.resource_id) === requestedId);
    if (resource) selectResource(resource);
    // Only when the page loads or the link changes, not on every selection.
  }, [loading, requestedId]);

  const locate = () => {
    geo.requestLocation().then((position) => {
      if (position) {
        setFocus({ ...position, zoom: 14, offsetY: sheetOffset(isPhone) });
      }
    });
  };

  const toggleCategory = (categoryId) =>
    setCategoryIds((current) =>
      current.includes(categoryId) ? current.filter((id) => id !== categoryId) : [...current, categoryId]
    );

  const resetFilters = () => {
    setQuery("");
    setCategoryIds([]);
    setRadiusKm(null);
  };

  const legendGroups = [
    { title: "Places", items: RESOURCE_LEGEND_ITEMS },
    {
      items: [
        ...(geo.position ? [{ key: "you", label: "You are here", shape: "user" }] : []),
        ...(showHazards ? [{ key: "hazard", label: "Hazard report", shape: "hazard", className: "hazard-cat-default", icon: "hazard" }] : []),
        { key: "cluster", label: "Several places, zoom in", shape: "cluster", className: "mx-cluster-resource" },
      ],
    },
  ];

  const sortLabel = geo.position ? "nearest first" : "A to Z";

  const panelHeader = (
    <div className="mx-head">
      <div className="mx-head-row">
        <MapModeSwitch current="resources" />
        <p className="mx-head-count t-data" aria-live="polite">
          {loading ? "Loading..." : `${visible.length} of ${resources.length} places`}
        </p>
      </div>
      <h1 className="sr-only">Emergency resource map</h1>
      <ResourceSearchBar
        value={query}
        onChange={(value) => {
          setQuery(value);
          if (selectedId !== null) setSelectedId(null);
        }}
        hideLabel
        label="Search places by name or area"
        placeholder="Search shelters, clinics, areas..."
      />
    </div>
  );

  return (
    <div className="mx mx-resources">
      <MapSheet
        id="mx-resource-panel"
        label="Resource search and results"
        side="left"
        snap={snap}
        onSnap={setSnap}
        contentKey={selected ? `place-${selected.resource_id}` : "list"}
        header={panelHeader}
      >
        {selected ? (
          <ResourceMapDetails
            resource={selected}
            onBack={() => setSelectedId(null)}
            onCentre={() => selectResource(selected)}
          />
        ) : (
          <>
            <div className="mx-filters">
              <ResourceFilterPanel
                categories={RESOURCE_CATEGORIES}
                selectedIds={categoryIds}
                counts={categoryCounts}
                onToggle={toggleCategory}
                onClear={() => setCategoryIds([])}
              />
              <NearbySearchControl
                status={geo.status}
                radiusKm={radiusKm}
                onRadiusChange={setRadiusKm}
                onLocate={locate}
                error={geo.error}
              />
            </div>

            <div className="mx-results-head">
              <h2 className="t-label">
                Results <span className="mx-results-sort">/ {sortLabel}</span>
              </h2>
              {filtersActive && (
                <button type="button" className="mx-text-btn" onClick={resetFilters}>
                  <Icon name="refresh" size="xs" />
                  Clear filters
                </button>
              )}
            </div>

            <ResourceList
              resources={visible}
              selectedId={selectedId}
              onSelect={selectResource}
              loading={loading}
              onReset={filtersActive ? resetFilters : null}
            />
          </>
        )}
      </MapSheet>

      <div className="mx-stage">
        <MapView focus={focus} zoomControl={false} label="Map of emergency resources" className="mx-map">
          {showHazards &&
            hazards.map((report) => (
              <HazardMarker
                key={`hazard-${report.report_id}`}
                report={report}
                popupLink={{ to: `${PATHS.MAP}?view=hazards&report=${report.report_id}`, label: "Open on the hazard map" }}
              />
            ))}

          <MarkerClusterLayer
            items={markers}
            getKey={getResourceKey}
            kind="resource"
            keepSeparate={selectedId}
            renderMarker={(resource) => (
              <ResourceMarker
                key={resource.resource_id}
                resource={resource}
                selected={resource.resource_id === selectedId}
                openPopupRequest={resource.resource_id === selectedId ? popupRequest : 0}
                onSelect={(item) => selectResource(item, { fromMap: true })}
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
                id: "hazards",
                label: "Hazard reports",
                hint: "Active reports from the hazard map",
                checked: showHazards,
                onChange: setShowHazards,
              },
            ]}
          />
        </MapView>

        <p className="mx-chip-note">
          <span className="mx-dot mx-tone-warn" aria-hidden="true" />
          Live · active, available resources
        </p>

        <MapLegend title="Map key" groups={legendGroups} />
      </div>
    </div>
  );
}

function MapPage() {
  const [searchParams] = useSearchParams();
  // "Reported Hazards" in the top bar links to /map?view=hazards
  return searchParams.get("view") === "hazards" ? <HazardReportsView /> : <ResourceMap />;
}

export default MapPage;