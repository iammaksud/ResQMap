import Modal from "./Modal.jsx";
import Button from "./Button.jsx";

// "Are you sure?" window for actions such as delete, remove or suspend.
//
// Usage:
//   <ConfirmDialog
//     open={target !== null}
//     title="Delete resource?"
//     message="This removes the resource from the map."
//     confirmLabel="Delete resource"
//     variant="danger"
//     loading={deleting}
//     onConfirm={handleDelete}
//     onCancel={() => setTarget(null)}
//   />
//
// Props:
//   title, message - what the window asks (message can be text or JSX)
//   confirmLabel   - text of the confirm button
//   cancelLabel    - text of the cancel button (default "Cancel")
//   variant        - colour of the confirm button: "danger" (default), "primary", "success"...
//   loading        - true while the action runs: the confirm button shows a spinner
//   loadingText    - text on the confirm button while loading
//   children       - optional extra content, e.g. a summary of the item
function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  loadingText = "Working...",
  onConfirm,
  onCancel,
  children = null,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      closeDisabled={loading}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm} loading={loading} loadingText={loadingText}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {message && <p className="modal-message">{message}</p>}
      {children}
    </Modal>
  );
}

export default ConfirmDialog;