import { CLOSED_HAZARD_STATUSES } from "./constants.js";

export const isClosedReport = report => CLOSED_HAZARD_STATUSES.includes(report.status);
export const isPotentiallyOutdated = report => Boolean(report.is_potentially_outdated);
export const hoursSinceUpdate = report => Math.max(0, (Date.now() - new Date(report.last_updated_at).getTime()) / 3600000);
