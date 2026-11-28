import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { EntrySheet, MonthSheet, inr } from './Sheets.jsx';

const MF = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const chip = (n) => n.split(' ')[0].slice(0, 3);
const sum = (l) => l.reduce((s, x) => s + x.amount, 0);

function nextName(last) {
  if (!last) return '';
  const mi = MF.indexOf(last.name.split(' ')[0]);
  const y = last.name.match(/\d{4}/);
  return mi < 0 || !y ? '' : `${MF[(mi + 1) % 12]} ${+y[0] + (mi === 11 ? 1 : 0)}`;
}

export default function App() {
  const [months, setMonths] = useState([]);
  const [cur, setCur] = useState(null);
  const [entries, setEntries] = useState([]);
  const [tab, setTab] = useState('home');
  const [sheet, setSheet] = useState(null);   // { entry?, type? }
  const [msheet, setMsheet] = useState(null); // { month? }
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMonths = useCallback(async (select) => {
    const m = await api.months();
    setMonths(m);
    setCur((c) => select ?? (m.some((x) => x._id === c) ? c : m.at(-1)?._id ?? null));
  }, []);

  useEffect(() => {
    loadMonths().catch((e) => setErr(e.message)).finally(() => setLoading(false));
  }, [loadMonths]);

  useEffect(() => {
    if (!cur) return setEntries([]);
    api.entries(cur).then(setEntries).catch((e) => setErr(e.message));
  }, [cur, months]);

  const run = async (fn, select) => {
    try { setErr(''); await fn(); await loadMonths(select); } catch (e) { setErr(e.message); }
  };

  const month = months.find((m) => m._id === cur);
  const money = entries.filter((e) => e.type === 'in');
  const spending = entries.filter((e) => e.type === 'out').sort((a, b) => b.amount - a.amount);
  const received = sum(money), spent = sum(spending), rem = received - spent;
  const hm = Math.max(1, ...months.map((m) => Math.max(m.received, m.spent)));

  const saveEntry = (data) => run(async () => {
    if (sheet.entry) await api.editEntry(sheet.entry._id, { name: data.name, amount: data.amount });
    else await api.addEntry(cur, data);
    setSheet(null);
  });

  const row = (e) => (
    <li className="rl" key={e._id}>
      <button className="r" onClick={() => setSheet({ entry: e })}>
        <span>{e.name}</span><em>{inr(e.amount)}</em>
      </button>
    </li>
  );

  if (loading) return <div id="app"><p className="note">Loading…</p></div>;

  return (
    <>
      <div id="app">
        <h1>घर खर्च</h1>
        {err && <div className="note bad" role="alert">{err}</div>}
        <div className="chips" role="group" aria-label="Month">
          {months.map((m) => (
            <button key={m._id} className="chip" aria-pressed={m._id === cur} onClick={() => setCur(m._id)}>{chip(m.name)}</button>
          ))}
          <button className="chip" onClick={() => setMsheet({})}>+ Month</button>
        </div>

        {!month ? (
          <div className="hero"><b>No months yet</b><p className="note">Tap “+ Month” to add your first month.</p></div>
        ) : tab === 'home' ? (
          <section>
            <div className="hero">
              <div className="hh">
                <small>{rem >= 0 ? 'Left in ' : 'Overspent in '}{month.name}</small>
                <button className="ad" onClick={() => setMsheet({ month })}>Edit month</button>
              </div>
              <div className={'big ' + (rem >= 0 ? 'ok' : 'bad')}>{inr(Math.abs(rem))}</div>
              <div className="pair">
                <div><small>Money received</small><b className="ok">{inr(received)}</b></div>
                <div><small>Spent</small><b>{inr(spent)}</b></div>
              </div>
              <div className="bar"><i style={{ width: (received ? Math.min(100, (spent / received) * 100) : spent ? 100 : 0) + '%' }} /></div>
            </div>

            <h2>Money in <span><b>{inr(received)}</b><button className="ad" onClick={() => setSheet({ type: 'in' })}>+ Add</button></span></h2>
            <ul>{money.length ? money.map(row) : <li className="empty">Nothing here yet. Tap + Add.</li>}</ul>

            <h2>All spending <span><b>{inr(spent)}</b><button className="ad" onClick={() => setSheet({ type: 'out' })}>+ Add</button></span></h2>
            <ul>{spending.length ? spending.map(row) : <li className="empty">Nothing here yet. Tap + Add.</li>}</ul>
          </section>
        ) : null}

        {tab === 'trend' && (
          <section className="trend">
            <b>Received vs spent</b>
            <div className="cols">
              {months.map((m) => {
                const d = m.received - m.spent;
                return (
                  <div className="col" key={m._id}>
                    <small className={d >= 0 ? 'ok' : 'bad'}>{d >= 0 ? '+' : '−'}{Math.round(Math.abs(d))}</small>
                    <div className="pb">
                      <i style={{ height: (m.received / hm) * 150, background: 'var(--in)' }} />
                      <i style={{ height: (m.spent / hm) * 150, background: 'var(--out)' }} />
                    </div>
                    <small>{chip(m.name)}</small>
                  </div>
                );
              })}
            </div>
            <div className="legend">
              <span><i className="dot" style={{ background: 'var(--in)' }} />Received</span>
              <span><i className="dot" style={{ background: 'var(--out)' }} />Spent</span>
            </div>
          </section>
        )}
      </div>

      <nav><div>
        <button aria-current={tab === 'home' ? 'page' : undefined} onClick={() => setTab('home')}>Home</button>
        <button className="fab" aria-label="Add entry" disabled={!month} onClick={() => { setTab('home'); setSheet({ type: 'out' }); }}>+</button>
        <button aria-current={tab === 'trend' ? 'page' : undefined} onClick={() => setTab('trend')}>Months</button>
      </div></nav>

      {sheet && (
        <EntrySheet
          entry={sheet.entry} defaultType={sheet.type} monthName={month?.name}
          onClose={() => setSheet(null)} onSave={saveEntry}
          onDelete={() => run(async () => { await api.deleteEntry(sheet.entry._id); setSheet(null); })}
        />
      )}
      {msheet && (
        <MonthSheet
          month={msheet.month} defaultName={nextName(months.at(-1))} canDelete={months.length > 1}
          onClose={() => setMsheet(null)}
          onSave={(name) => run(async () => {
            if (msheet.month) { await api.renameMonth(msheet.month._id, name); setMsheet(null); return; }
            const m = await api.addMonth(name); setMsheet(null); setCur(m._id); setTab('home');
          }, undefined)}
          onDelete={() => run(async () => { await api.deleteMonth(msheet.month._id); setMsheet(null); setCur(null); })}
        />
      )}
    </>
  );
}
