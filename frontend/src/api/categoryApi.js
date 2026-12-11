import { getData } from "./paging.js";
export const getResourceCategories = signal => getData("/resource-categories", undefined, signal);
export const getHazardCategories = signal => getData("/hazard-categories", undefined, signal);
