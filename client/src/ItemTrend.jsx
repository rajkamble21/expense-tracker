import { useEffect, useState } from 'react';
import { api } from './api';
import { inr } from './Sheets.jsx';

const chip = (n) => n.split(' ')[0].slice(0, 3);

// How much was spent on one item (e.g. petrol) in each month.
// Separate alternatives with commas, e.g. "petrol, पेट्रोल".
export default function ItemTrend() {
  const [q, setQ] = useState('');
  const [names, setNames] = useState([]);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api.suggestions('out').then((s) => { setNames(s); if (s[0]) setQ((c) => c || s[0].name); }).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { api.itemTrend(q).then(setRows).catch(() => setRows([])); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const total = rows.reduce((s, r) => s + r.total, 0);
  const count = rows.reduce((s, r) => s + r.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.total));
  const hi = rows.reduce((a, r) => (r.total > (a?.total ?? 0) ? r : a), null);

  return (
    <div className="trend" style={{ marginTop: 12 }}>
      <b>Item trend</b>
      <input className="search" style={{ marginTop: 10 }} type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Item (e.g. petrol, पेट्रोल)" aria-label="Item name" />
      <div className="sug">
        {names.map((n) => <button type="button" className="chip s" key={n.name} onClick={() => setQ(n.name)}>{n.name}</button>)}
      </div>
      {!q.trim() ? (
        <div className="empty">Type an item name or tap one above.</div>
      ) : count === 0 ? (
        <div className="empty">No spending matches that name.</div>
      ) : (
        <>
          <div className="isum">Total <b>{inr(total)}</b> · {count} entries · highest in <b>{chip(hi.name)}</b> ({inr(hi.total)})</div>
          {rows.map((r) => (
            <div className={'irow' + (r === hi ? ' top' : '')} key={r._id}>
              <span className="im">{chip(r.name)}</span>
              <div className="ib"><i style={{ width: (r.total / max) * 100 + '%' }} /></div>
              <span className="iv">{r.count ? <>{inr(r.total)} <small>{r.count}×</small></> : '—'}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
