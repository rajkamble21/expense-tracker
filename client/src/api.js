async function call(url, method = 'GET', body) {
  const res = await fetch('/api' + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.statusText);
  return res.status === 204 ? null : res.json();
}

export const api = {
  months: () => call('/months'),
  addMonth: (name) => call('/months', 'POST', { name }),
  renameMonth: (id, name) => call(`/months/${id}`, 'PATCH', { name }),
  deleteMonth: (id) => call(`/months/${id}`, 'DELETE'),
  entries: (monthId) => call(`/months/${monthId}/entries`),
  addEntry: (monthId, e) => call(`/months/${monthId}/entries`, 'POST', e),
  editEntry: (id, e) => call(`/entries/${id}`, 'PATCH', e),
  deleteEntry: (id) => call(`/entries/${id}`, 'DELETE'),
  suggestions: (type) => call('/suggestions?type=' + type),
  itemTrend: (q) => call('/item-trend?q=' + encodeURIComponent(q)),
};
