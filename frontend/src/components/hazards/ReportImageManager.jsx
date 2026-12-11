import { useEffect, useState } from "react";
import { deleteImage, uploadImage } from "../../api/hazardApi.js";
import { message } from "../../api/axiosClient.js";
import { validateImageFile } from "../../utils/validators.js";
import { formatFileSize } from "../../utils/formatters.js";
import Alert from "../common/Alert.jsx";
import Button from "../common/Button.jsx";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import ImageUploadField from "./ImageUploadField.jsx";
import ReportImage from "./ReportImage.jsx";

// Only rendered for the reporter or an administrator. The server repeats every permission check.
export default function ReportImageManager({ report, allowUpload = true, allowDelete = true, onImagesChange }) {
  const [images, setImages] = useState(report.images || []);
  const [file, setFile] = useState(null);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState(null);
  useEffect(() => { setImages(report.images || []); }, [report.images]);
  const select = chosen => {
    const error = validateImageFile(chosen);
    setProblem(error); setNotice(""); setFile(error ? null : chosen);
  };
  const publish = rows => { setImages(rows); onImagesChange?.(rows); };
  const upload = async event => {
    event.preventDefault();
    if (!file || busy || !allowUpload) return;
    setBusy(true); setProblem(""); setNotice("");
    try {
      const image = await uploadImage(report.report_id, file);
      publish([...images, image]); setFile(null); setNotice("Image uploaded successfully.");
    } catch (error) { setProblem(message(error)); }
    finally { setBusy(false); }
  };
  const confirmDelete = async () => {
    if (!remove || busy || !allowDelete) return;
    setBusy(true); setProblem(""); setNotice("");
    try {
      await deleteImage(report.report_id, remove.image_id);
      publish(images.filter(image => image.image_id !== remove.image_id));
      setNotice("Image deleted.");
    } catch (error) { setProblem(message(error)); }
    finally { setBusy(false); setRemove(null); }
  };
  return (
    <section className="card live-image-manager" aria-labelledby={`report-images-${report.report_id}`}>
      <div className="card-header"><h2 id={`report-images-${report.report_id}`} className="card-title">Manage report images</h2><span className="badge badge-count">{images.length}</span></div>
      <div className="card-body">
        {notice && <Alert variant="success">{notice}</Alert>}
        {problem && <Alert variant="danger">{problem}</Alert>}
        {images.length ? <ul className="live-image-list">{images.map(image => <li key={image.image_id}>
          <ReportImage reportId={report.report_id} imageId={image.image_id} alt={`Uploaded hazard image ${image.image_id}`} />
          <div><span>{formatFileSize(image.byte_size)}</span>{allowDelete && <Button variant="danger-ghost" size="sm" disabled={busy} onClick={() => setRemove(image)}>Delete image</Button>}</div>
        </li>)}</ul> : <p className="text-muted text-small">No images attached.</p>}
        {allowUpload && <form className="live-upload-form" onSubmit={upload}>
          <ImageUploadField id={`add-report-image-${report.report_id}`} label="Add evidence photo" file={file} onSelect={select} disabled={busy} />
          <Button type="submit" disabled={!file || busy} loading={busy && !remove}>Upload photo</Button>
        </form>}
      </div>
      <ConfirmDialog open={Boolean(remove)} title="Delete this image?" message="The image will be removed from the report and its deletion recorded in the history." confirmLabel="Delete image" loading={busy} onConfirm={confirmDelete} onCancel={() => setRemove(null)} />
    </section>
  );
}
