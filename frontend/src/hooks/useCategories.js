import { useEffect, useState } from "react";
import { getResourceCategories, getHazardCategories } from "../api/categoryApi.js";
import { message } from "../api/axiosClient.js";

export default function useCategories(kind = "resource") {
  const [state, setState] = useState({ categories: [], loading: true, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    setState({ categories: [], loading: true, error: "" });
    const load = kind === "hazard" ? getHazardCategories : getResourceCategories;
    load(controller.signal).then(categories => {
      if (!controller.signal.aborted) setState({ categories, loading: false, error: "" });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ categories: [], loading: false, error: message(error) });
    });
    return () => controller.abort();
  }, [kind]);
  return state;
}
