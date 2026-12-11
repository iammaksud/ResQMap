import { createContext, useContext, useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { message } from "../api/axiosClient.js";
import { getHazardCategories, getResourceCategories } from "../api/categoryApi.js";
import { getPublicResources, getResourceById } from "../api/resourceApi.js";
import { getPublicHazards, getMyHazards, getHazardById } from "../api/hazardApi.js";
import { getAllResources, getAdminResource } from "../api/adminResourceApi.js";
import { getAllHazards, getOutdatedHazards, getAdminHazard, getHazardActivity } from "../api/adminHazardApi.js";
import { getDashboardStats, getActivityLogs } from "../api/adminDashboardApi.js";
import Icon from "../components/common/Icon.jsx";

const LiveContext = createContext(null);
export function useLiveData() {
  const value = useContext(LiveContext);
  if (!value) throw new Error("Live data boundary is missing");
  return value;
}

// Each route requests only the datasets needed by its existing components.
// Path changes and session changes discard previous data, including private reports.
const loaders = {
  explore: (_, signal) => ({ resources: getPublicResources(signal), hazards: getPublicHazards(signal),
    resourceCategories: getResourceCategories(signal), hazardCategories: getHazardCategories(signal) }),
  resource: (p, signal) => ({ resource: getResourceById(p.resourceId, signal) }),
  hazard: (p, signal) => ({ report: getHazardById(p.hazardId, signal) }),
  workspace: (_, signal) => ({ myReports: getMyHazards(signal), hazards: getPublicHazards(signal) }),
  mine: (_, signal) => ({ myReports: getMyHazards(signal), hazardCategories: getHazardCategories(signal) }),
  createHazard: (_, signal) => ({ hazardCategories: getHazardCategories(signal) }),
  adminDashboard: (_, signal) => ({ stats: getDashboardStats(signal) }),
  adminResources: (_, signal) => ({ resources: getAllResources(signal), resourceCategories: getResourceCategories(signal) }),
  resourceForm: (p, signal) => ({ resource: p.resourceId ? getAdminResource(p.resourceId, signal) : null,
    resourceCategories: getResourceCategories(signal) }),
  adminHazards: (_, signal) => ({ hazards: getAllHazards(signal), hazardCategories: getHazardCategories(signal) }),
  outdated: (_, signal) => ({ hazards: getOutdatedHazards(signal) }),
  review: (p, signal) => ({ report: getAdminHazard(p.hazardId, signal), activity: getHazardActivity(p.hazardId, signal) }),
  activity: (_, signal) => ({ activity: getActivityLogs(signal) }),
};

function LiveRequest({ kind, params, children }) {
  const [result, setResult] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setResult({ loading: true });
    async function load() {
      try {
        const requests = loaders[kind](params, controller.signal);
        const entries = await Promise.all(Object.entries(requests).map(async ([key, request]) => [key, await request]));
        if (!controller.signal.aborted) setResult({ data: Object.fromEntries(entries) });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ error: message(error), status: error.response?.status });
      }
    }
    load();
    return () => controller.abort();
  }, [kind, attempt]); // params are stable for this keyed route instance.
  if (result.loading) return <section className="live-state" role="status"><span className="live-spinner" aria-hidden="true"/><h1>Loading live data</h1><p>Connecting to ResQMap…</p></section>;
  if (result.error) return <section className="live-state" role="alert"><Icon name="alert" size="xl"/><h1>{result.status === 404 ? "Record not found" : "Unable to load this page"}</h1><p>{result.error}</p><button className="btn btn-primary" onClick={() => setAttempt(value => value + 1)}>Try again</button></section>;
  return <LiveContext.Provider value={result.data}>{children}</LiveContext.Provider>;
}
export function LiveDataBoundary({ kind, children }) {
  const params = useParams();
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  if (loading) return <section className="live-state" role="status"><span className="live-spinner"/><p>Checking your session…</p></section>;
  return <LiveRequest key={`${kind}:${pathname}:${user?.user_id ?? "guest"}:${user?.role ?? "guest"}`} kind={kind} params={params}>{children}</LiveRequest>;
}
