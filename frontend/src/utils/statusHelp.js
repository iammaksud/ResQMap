import { HAZARD_STATUS } from "./constants.js";

// Plain-language explanation of each hazard report status, for the people who report.
// Used by the Dashboard ("Needs your attention"), My Reports ("What the statuses mean")
// and the Report a Hazard page ("What happens next").
// The rules match the architecture doc: new reports start as pending, the community
// confirms or flags them, administrators review flagged reports and archive old ones.
//
//   meaning - what the status means
//   next    - what happens next, or what the reporter can do
export const STATUS_HELP = {
  [HAZARD_STATUS.PENDING]: {
    meaning: "Shown on the map, but not confirmed yet.",
    next: "An administrator reviews the evidence before verifying it.",
  },
  [HAZARD_STATUS.VERIFIED]: {
    meaning: "Reviewed and verified by an administrator.",
    next: "Add an update if the situation changes.",
  },
  [HAZARD_STATUS.FLAGGED]: {
    meaning: "An administrator has marked the report as disputed.",
    next: "An administrator will check it. Add an update if it is still accurate.",
  },
  [HAZARD_STATUS.UNDER_REVIEW]: {
    meaning: "An administrator is checking the report.",
    next: "No action needed. The status changes when the review is done.",
  },
  [HAZARD_STATUS.OUTDATED]: {
    meaning: "No updates for a while, so it may have changed.",
    next: "Add an update if the hazard is still there.",
  },
  [HAZARD_STATUS.ARCHIVED]: {
    meaning: "The hazard is over and the report is closed.",
    next: "It no longer appears on the public map.",
  },
  [HAZARD_STATUS.REMOVED]: {
    meaning: "Removed by an administrator.",
    next: "It is hidden from public listings and retained for the reporter and administrators.",
  },
};

// Statuses where the reporter may want to act or keep an eye on the report.
export const ATTENTION_STATUSES = [
  HAZARD_STATUS.FLAGGED,
  HAZARD_STATUS.OUTDATED,
  HAZARD_STATUS.UNDER_REVIEW,
  HAZARD_STATUS.PENDING,
];

// Status groups used by the Dashboard summary and the tabs on My Reports.
// Each group links to My Reports with ?status=<key>. "all" shows every report.
//   key      - value in the URL
//   label    - tab and summary label
//   statuses - the backend statuses in the group
//   tone     - colour of the dot and the bar segment (ok | warn | bad | info | idle)
export const STATUS_GROUPS = [
  { key: "waiting", label: "Awaiting confirmation", statuses: [HAZARD_STATUS.PENDING], tone: "warn" },
  { key: "verified", label: "Verified", statuses: [HAZARD_STATUS.VERIFIED], tone: "ok" },
  {
    key: "review",
    label: "In review",
    statuses: [HAZARD_STATUS.FLAGGED, HAZARD_STATUS.UNDER_REVIEW],
    tone: "info",
  },
  { key: "outdated", label: "Outdated", statuses: [HAZARD_STATUS.OUTDATED], tone: "idle" },
  { key: "closed", label: "Closed", statuses: [HAZARD_STATUS.ARCHIVED, HAZARD_STATUS.REMOVED], tone: "closed" },
];

export function getStatusGroup(key) {
  return STATUS_GROUPS.find((group) => group.key === key) || null;
}

export function countInGroup(reports, group) {
  return reports.filter((report) => group.statuses.includes(report.status)).length;
}