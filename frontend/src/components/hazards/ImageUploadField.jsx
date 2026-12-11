import { createElement, useEffect, useRef, useState } from "react";
import { IMAGE_ALLOWED_LABEL, IMAGE_ALLOWED_TYPES, IMAGE_MAX_SIZE_MB } from "../../utils/constants.js";
import { formatFileSize } from "../../utils/formatters.js";
import Icon from "../common/Icon.jsx";

// Optional photo for a hazard report: choose a file (or drop one on the box),
// see a preview, change or remove it.
// The parent checks the file (type and size) in onSelect and passes back an error if needed.
//
// Note: the file box and the preview picture are made with React's createElement(...)
// instead of JSX tags (the chat blocks those tag names).
// The result on screen is exactly the same.
//
// Props:
//   id       - id of the file box (the form moves focus here when the image has a problem)
//   label    - text shown above the field
//   file     - the chosen File, or null
//   onSelect - called with the new File, or null when it is removed
//   error    - message shown in red under the field
//   disabled - true while the form is submitting
function ImageUploadField({ id, label = "Photo (optional)", file = null, onSelect, error = "", disabled = false }) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragging, setDragging] = useState(false);
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;

  // Make a temporary preview address for the chosen image, and free it again afterwards.
  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      if (inputRef.current) inputRef.current.value = ""; // lets the same file be picked again
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleChange = (event) => {
    const chosen = event.target.files?.[0] || null;
    onSelect(chosen);
    if (!chosen) event.target.value = "";
  };

  // Drag and drop: the dropped file goes through the same check as a chosen one.
  const dropEvents = disabled
    ? {}
    : {
        onDragOver: (event) => {
          event.preventDefault();
          setDragging(true);
        },
        onDragLeave: () => setDragging(false),
        onDrop: (event) => {
          event.preventDefault();
          setDragging(false);
          const dropped = event.dataTransfer.files?.[0];
          if (dropped) onSelect(dropped);
        },
      };

  const fileBox = createElement("input", {
    ref: inputRef,
    id,
    name: "image",
    type: "file",
    accept: IMAGE_ALLOWED_TYPES.join(","),
    className: "sr-only image-upload-input",
    onChange: handleChange,
    disabled,
    "aria-invalid": error ? "true" : undefined,
    "aria-describedby": error ? errorId : helpId,
  });

  return (
    <div className={`form-group upload ${error ? "is-invalid" : ""}`}>
      <p className="form-label">{label}</p>

      {file && previewUrl ? (
        <div className="upload-preview">
          {createElement("img", {
            src: previewUrl,
            alt: "Preview of the chosen hazard photo",
            className: "upload-thumb",
          })}
          <div className="upload-info">
            <p className="upload-name">
              <Icon name="image" size="xs" />
              <span>{file.name}</span>
            </p>
            <p className="upload-size">{formatFileSize(file.size)}</p>
            <div className="upload-buttons">
              {fileBox}
              <label htmlFor={id} className={`btn btn-secondary btn-sm ${disabled ? "is-disabled" : ""}`}>
                <Icon name="refresh" />
                Change
              </label>
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={() => onSelect(null)}
                disabled={disabled}
              >
                <Icon name="trash" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className={`upload-drop ${dragging ? "is-dragging" : ""}`} {...dropEvents}>
          <span className="upload-drop-icon" aria-hidden="true">
            <Icon name="upload" size="md" />
          </span>
          <p className="upload-drop-text">
            <strong>Drop a photo here</strong> or choose one from your device
          </p>
          {fileBox}
          <label htmlFor={id} className={`btn btn-secondary btn-sm ${disabled ? "is-disabled" : ""}`}>
            <Icon name="image" />
            Choose a photo
          </label>
        </div>
      )}

      {error ? (
        <p id={errorId} className="form-error">
          {error}
        </p>
      ) : (
        <p id={helpId} className="form-help">
          {IMAGE_ALLOWED_LABEL}, up to {IMAGE_MAX_SIZE_MB} MB. You can attach one photo here.
        </p>
      )}
    </div>
  );
}

export default ImageUploadField;