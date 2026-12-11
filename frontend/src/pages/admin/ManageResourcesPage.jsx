import { useLiveData } from "../../context/LiveDataContext.jsx";
import { message } from "../../api/axiosClient.js";
import { removeResource } from "../../api/adminResourceApi.js";
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import { RESOURCE_STATUS, RESOURCE_STATUS_LABELS } from "../../utils/constants.js";
import { clampPage, countBy, matchesSearch, paginate } from "../../utils/adminHelpers.js";
import { getResourceMarkerStyle, resourceCategoryClass } from "../../utils/mapIcons.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import AdminToolbar from "../../components/admin/AdminToolbar.jsx";
import ResourceTable from "../../components/admin/ResourceTable.jsx";
import ResourceDetailsModal from "../../components/admin/ResourceDetailsModal.jsx";
import Alert from "../../components/common/Alert.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormSelect from "../../components/common/Select.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import Icon from "../../components/common/Icon.jsx";



const PAGE_SIZE = 8;

function ManageResourcesPage() {
  const location = useLocation();
  const { resources: initial, resourceCategories: RESOURCE_CATEGORIES } = useLiveData();
  const [resources, setResources] = useState(initial);
  const [actionError, setActionError] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  // Message from the add/edit page ("Resource added"), or from a delete on this page.
  const [notice, setNotice] = useState(location.state?.notice || "");

  const visible = resources.filter(
    (resource) =>
      matchesSearch(search, [resource.name, resource.address, resource.contact_info, resource.resource_id]) &&
      (categoryId === "" || String(resource.category_id) === categoryId) &&
      (status === "" || resource.status === status) &&
      (activeFilter === "" || resource.is_active === (activeFilter === "active")),
  );
  const filtersActive = search.trim() !== "" || categoryId !== "" || status !== "" || activeFilter !== "";
  const currentPage = clampPage(page, visible.length, PAGE_SIZE);
  const pageRows = paginate(visible, currentPage, PAGE_SIZE);

  const byCategory = countBy(resources, "category_id");
  const available = resources.filter((resource) => resource.status === RESOURCE_STATUS.AVAILABLE && resource.is_active).length;

  // Any filter change goes back to the first page.
  const filterWith = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setCategoryId("");
    setStatus("");
    setActiveFilter("");
    setPage(1);
  };

  const askDelete = (resource) => {
    setViewing(null);
    setToDelete(resource);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setActionError("");
    try {
      await removeResource(toDelete.resource_id);
      setResources(rows => rows.filter(row => row.resource_id !== toDelete.resource_id));
      setNotice(`"${toDelete.name}" was deleted and recorded in the activity log.`);
    } catch (error) { setActionError(message(error)); }
    finally { setDeleting(false); setToDelete(null); }
  };

  const categoryChips = (
    <div className="con-chips" role="group" aria-label="Filter by category">
      <button
        type="button"
        className="chip"
        aria-pressed={categoryId === ""}
        onClick={() => filterWith(setCategoryId)("")}
      >
        All categories
        <span className="chip-count">{resources.length}</span>
      </button>
      {RESOURCE_CATEGORIES.map((category) => {
        const value = String(category.category_id);
        const style = getResourceMarkerStyle(category.marker_icon);
        return (
          <button
            key={value}
            type="button"
            className={`chip ${resourceCategoryClass(category.marker_icon)}`}
            aria-pressed={categoryId === value}
            onClick={() => filterWith(setCategoryId)(categoryId === value ? "" : value)}
          >
            <span className="con-chip-swatch" aria-hidden="true">
              <Icon name={style.icon} size="xs" strokeWidth={2} />
            </span>
            {category.category_name}
            <span className="chip-count">{byCategory[category.category_id] || 0}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="page con-page">
      <ConsoleHeader
        section="Manage"
        titleId="manage-resources-title"
        title="Emergency resources"
        lead="Shelters, medical facilities, water points and the other places people find on the emergency map."
        meta={[
          { label: "Total", value: resources.length },
          { label: "Available", value: available, tone: "ok" },
          { label: "Unavailable", value: resources.length - available, tone: "idle" },
          { label: "Categories", value: RESOURCE_CATEGORIES.length },
        ]}
        actions={
          <RouterLink to={PATHS.ADMIN_RESOURCE_NEW} className="btn btn-primary">
            <Icon name="plus" />
            Add resource
          </RouterLink>
        }
      />

      {notice && <Alert variant="success">{notice}</Alert>}
      {actionError && <Alert variant="danger">{actionError}</Alert>}

      <AdminToolbar
        label="Search and filter resources"
        searchId="resource-search"
        searchLabel="Search resources"
        searchPlaceholder="Search by name, address, contact or ID"
        search={search}
        onSearch={filterWith(setSearch)}
        shown={visible.length}
        total={resources.length}
        itemLabel="resources"
        canReset={filtersActive}
        onReset={resetFilters}
        after={categoryChips}
      >
        <FormSelect
          id="resource-status-filter"
          label="Status"
          placeholder="Any status"
          options={Object.values(RESOURCE_STATUS).map((value) => ({
            value,
            label: RESOURCE_STATUS_LABELS[value],
          }))}
          value={status}
          onChange={(event) => filterWith(setStatus)(event.target.value)}
        />
        <FormSelect id="resource-active-filter" label="Activation" placeholder="Any activation" options={[{value:"active",label:"Active"},{value:"inactive",label:"Inactive"}]} value={activeFilter} onChange={event => filterWith(setActiveFilter)(event.target.value)}/>
      </AdminToolbar>

      {visible.length > 0 ? (
        <div className="con-table-block">
          <ResourceTable resources={pageRows} onView={setViewing} onDelete={askDelete} />
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={visible.length}
            itemLabel="resources"
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon="layers"
          title={resources.length === 0 ? "No resources yet" : "No resources match these filters"}
          message={
            resources.length === 0
              ? "Add the first emergency resource so people can find it on the map."
              : "Try another search or category, or clear the filters."
          }
          action={
            resources.length === 0 ? (
              <RouterLink to={PATHS.ADMIN_RESOURCE_NEW} className="btn btn-primary">
                Add resource
              </RouterLink>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Clear filters
              </button>
            )
          }
        />
      )}

      <ResourceDetailsModal resource={viewing} onClose={() => setViewing(null)} onDelete={askDelete} />

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this resource?"
        message="It will be removed from the emergency map straight away. This can't be undone."
        confirmLabel="Delete resource"
        loadingText="Deleting..."
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        {toDelete && (
          <p className="modal-summary">
            <strong>{toDelete.name}</strong>
            <span>{toDelete.category_name}</span>
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

export default ManageResourcesPage;