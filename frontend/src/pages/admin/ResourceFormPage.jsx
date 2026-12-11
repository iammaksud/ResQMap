import { useLiveData } from "../../context/LiveDataContext.jsx";
import { message } from "../../api/axiosClient.js";
import { addResource, editResource } from "../../api/adminResourceApi.js";
import { useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import { formatDateTime } from "../../utils/formatters.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import ResourceForm from "../../components/admin/ResourceForm.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";



const BACK = { to: PATHS.ADMIN_RESOURCES, label: "Emergency resources" };

function ResourceFormPage() {
  const { resourceId } = useParams(); // undefined on the "new" page
  // The key gives the form a fresh start when moving between "add" and "edit".
  return <ResourceFormContent key={resourceId || "new"} resourceId={resourceId} />;
}

function ResourceFormContent({ resourceId }) {
  const navigate = useNavigate();
  const isEdit = resourceId !== undefined;
  const { resource, resourceCategories } = useLiveData();

  if (isEdit && !resource) {
    return (
      <div className="page con-page">
        <ConsoleHeader section="Manage" title="Resource not found" back={BACK} />
        <EmptyState
          icon="layers"
          title="This resource does not exist"
          message={`There is no resource with the ID "${resourceId}". It may have been deleted.`}
          action={
            <RouterLink to={PATHS.ADMIN_RESOURCES} className="btn btn-primary">
              See all resources
            </RouterLink>
          }
        />
      </div>
    );
  }

  const handleSubmit = async (data) => {
    let saved;
    try { saved = isEdit ? await editResource(resource.resource_id, data) : await addResource(data); }
    catch (error) { throw new Error(message(error)); }
    navigate(PATHS.ADMIN_RESOURCES, {
      state: { notice: `"${saved.name}" was ${isEdit ? "updated" : "added"} and recorded in the activity log.` },
    });
  };

  return (
    <div className="page con-page con-form-page">
      <ConsoleHeader
        section={isEdit ? `Resource ${resource.resource_id}` : "Manage"}
        titleId="resource-form-title"
        title={isEdit ? `Edit ${resource.name}` : "Add an emergency resource"}
        lead={
          isEdit
            ? `Last updated ${formatDateTime(resource.updated_at)}. Changes appear on the emergency map as soon as you save.`
            : "Add a shelter, medical facility, water point or other resource to the emergency map. Only publish accurate, current information about real facilities."
        }
        back={BACK}
      />

      <ResourceForm
        resource={resource}
        categories={resourceCategories}
        submitLabel={isEdit ? "Save changes" : "Add resource"}
        onSubmit={handleSubmit}
        onCancel={() => navigate(PATHS.ADMIN_RESOURCES)}
      />
    </div>
  );
}

export default ResourceFormPage;