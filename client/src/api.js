async function call(url, method = 'GET', body) {
  const res = await fetch('/api' + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  if (!res.ok) {
    const err = new Error((await res.json().catch(() => ({}))).error || res.statusText);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  me: () => call('/auth/me'),
  login: (email, password) => call('/auth/login', 'POST', { email, password }),
  logout: () => call('/auth/logout', 'POST'),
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