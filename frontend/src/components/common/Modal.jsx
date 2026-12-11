import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon.jsx";

// Pop-up window shown above the page, with a dark backdrop.
// Built on the .modal classes in styles/components.css.
//
// Usage:
//   <Modal open={isOpen} title="Delete resource?" onClose={() => setIsOpen(false)} footer={...buttons}>
//     <p>Some text</p>
//   </Modal>
//
// Props:
//   open        - true shows the window
//   title       - heading at the top (screen readers read it as the window's name)
//   onClose     - called by the X button, the Escape key or a click on the backdrop
//   footer      - buttons shown at the bottom
//   size        - "sm" (default) or "md"
//   closeDisabled - true while an action is running, so the window can't be closed half-way
//
// Keyboard: focus moves into the window when it opens, Tab stays inside it,
// Escape closes it, and focus goes back to the button that opened it.
const FOCUSABLE =
  'button:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Modal({ open, title, onClose, children, footer = null, size = "sm", closeDisabled = false }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const closeDisabledRef = useRef(closeDisabled);

  // Keep the latest values without re-running the open/close effect below.
  useEffect(() => {
    onCloseRef.current = onClose;
    closeDisabledRef.current = closeDisabled;
  });

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = document.activeElement;
    const dialog = dialogRef.current;

    // Focus the first button or field (or the window itself).
    const firstFocusable = dialog?.querySelector(FOCUSABLE);
    (firstFocusable || dialog)?.focus();

    // Stop the page behind from scrolling.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !closeDisabledRef.current) {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      // Keep Tab inside the window.
      if (event.key === "Tab" && dialog) {
        const items = [...dialog.querySelectorAll(FOCUSABLE)];
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open]);

  if (!open) return null;

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !closeDisabled) onClose();
  };

  return createPortal(
    <div className="modal-backdrop" onMouseDown={handleBackdropClick}>
      <div
        ref={dialogRef}
        className={`modal modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={closeDisabled}
            aria-label="Close"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export default Modal;