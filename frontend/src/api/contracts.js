// Shared, dependency-free boundary helpers for the FastAPI wire format.
export function normalizeDates(value) {
  if (Array.isArray(value)) return value.map(normalizeDates);
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key,
    (key.endsWith('_at') || key === 'action_time') && typeof item === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(item) ? item + 'Z' : normalizeDates(item)]));
}

export async function readPages(request, params = {}, signal) {
  const rows = [];
  for (let page = 1; ; page += 1) {
    const data = await request({ ...params, page, page_size: 200 }, signal);
    if (!Array.isArray(data.items) || !Number.isInteger(data.total_pages) || data.total_pages < 0) {
      throw new Error('Unexpected pagination response from ResQMap.');
    }
    rows.push(...data.items);
    if (page >= data.total_pages || !data.items.length) return rows;
  }
}

export function hazardCreateBody(values) {
  const { hazard_category_id, description, latitude, longitude, reported_at, image } = values;
  const payload = { hazard_category_id, description, latitude, longitude,
    reported_at: new Date(reported_at).toISOString() };
  if (!image) return payload;
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => form.append(key, String(value)));
  form.append('image', image);
  return form;
}
