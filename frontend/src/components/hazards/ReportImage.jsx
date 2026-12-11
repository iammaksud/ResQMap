import { useEffect, useState } from "react";
import { getImage } from "../../api/hazardApi.js";

export default function ReportImage({ reportId, imageId, alt, className = "hazard-gallery-image" }) {
  const [state, setState] = useState({ url: "", error: false });
  useEffect(() => {
    const controller = new AbortController();
    let url;
    setState({ url: "", error: false });
    getImage(reportId, imageId, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setState({ url, error: false });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ url: "", error: true });
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [reportId, imageId]);
  if (state.error) return <p className="hazard-gallery-placeholder" role="alert">Image unavailable.</p>;
  if (!state.url) return <p className="hazard-gallery-placeholder" role="status">Loading image…</p>;
  return <img src={state.url} alt={alt} className={className} loading="lazy"/>;
}
