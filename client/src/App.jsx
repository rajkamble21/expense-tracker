import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { EntrySheet, MonthSheet, LoginSheet, inr } from './Sheets.jsx';
import MonthsTab from './MonthsTab.jsx';
import Splash from './Splash.jsx';

const MF = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const chip = (n) => n.split(' ')[0].slice(0, 3);
const sum = (l) => l.reduce((s, x) => s + x.amount, 0);

// Animates a number from its previous value to the new one
function useCountUp(target, ms = 700) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(target); from.current = target; return; }
    const start = from.current, t0 = performance.now();
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms), val = start + (target - start) * (1 - Math.pow(1 - p, 3));
      from.current = val;
      setV(p < 1 ? Math.round(val) : target);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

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
  const [user, setUser] = useState(null);     // logged-in owner email, or null = view only
  const [login, setLogin] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [minWait, setMinWait] = useState(true);
  useEffect(() => { const t = setTimeout(() => setMinWait(false), 1100); return () => clearTimeout(t); }, []);

  const loadMonths = useCallback(async (select) => {
    const m = await api.months();
    setMonths(m);
    setCur((c) => select ?? (m.some((x) => x._id === c) ? c : m.at(-1)?._id ?? null));
  }, []);

  useEffect(() => {
    Promise.all([loadMonths(), api.me().then((r) => setUser(r.email || null))])
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [loadMonths]);

  useEffect(() => {
    if (!cur) return setEntries([]);
    api.entries(cur).then(setEntries).catch((e) => setErr(e.message));
  }, [cur, months]);

  const run = async (fn, select) => {
    try { setErr(''); await fn(); await loadMonths(select); }
    catch (e) {
      if (e.status === 401) { setUser(null); setSheet(null); setMsheet(null); setLogin(true); } // session ended
      setErr(e.message);
    }
  };

  const logout = async () => {
    try { await api.logout(); } catch { /* ignore */ }
    setUser(null); setSheet(null); setMsheet(null);
  };

  const month = months.find((m) => m._id === cur);
  const money = entries.filter((e) => e.type === 'in');
  const spending = entries.filter((e) => e.type === 'out').sort((a, b) => b.amount - a.amount);
  const received = sum(money), spent = sum(spending), rem = received - spent;
  const needle = q.trim().toLowerCase();
  const shown = needle ? spending.filter((e) => e.name.toLowerCase().includes(needle)) : spending;
  const top = spending[0]?.amount || 1;
  const at = months.findIndex((m) => m._id === cur);
  const prev = at > 0 ? months[at - 1] : null;
  const diff = prev ? spent - prev.spent : 0;
  const shownRem = useCountUp(Math.abs(rem));
  const ready = !loading && !minWait;
  const empty = user ? 'Nothing here yet. Tap + Add.' : 'Nothing here yet.';

  const saveEntry = (data) => run(async () => {
    if (sheet.entry) await api.editEntry(sheet.entry._id, { name: data.name, amount: data.amount });
    else await api.addEntry(cur, data);
    setSheet(null);
  });

  // Logged-in owner: rows are buttons that open the edit sheet. Visitors: plain rows.
  const row = (e) => {
    const Tag = user ? 'button' : 'div';
    return (
      <li className="rl" key={e._id}>
        <Tag className={'r' + (user ? '' : ' ro')} {...(user ? { onClick: () => setSheet({ entry: e }) } : {})}>
          <span>{e.name}</span><em>{inr(e.amount)}</em>
          {e.type === 'out' && <i className="share" style={{ '--p': e.amount / top }} />}
        </Tag>
      </li>
    );
  };

  return (
    <>
      <div id="app" className={ready ? 'go' : ''}>
        <div className="top">
          <h1>घर खर्च</h1>
          {user ? (
            <button className="ad" onClick={logout}>Log out</button>
          ) : (
            <span><small className="vo">View only</small><button className="ad" onClick={() => setLogin(true)}>Log in</button></span>
          )}
        </div>
        {err && <div className="note bad" role="alert">{err}</div>}
        <div className="chips" role="group" aria-label="Month">
          {user && <button className="chip" onClick={() => setMsheet({})}>+ Month</button>}
          {[...months].reverse().map((m) => (
            <button key={m._id} className="chip" aria-pressed={m._id === cur} onClick={() => { setCur(m._id); setQ(''); setTab('home'); window.scrollTo(0, 0); }}>{chip(m.name)}</button>
          ))}
        </div>

        {!month ? (
          <div className="hero">
            <b>No months yet</b>
            <p className="note">{user ? 'Tap “+ Month” to add your first month.' : 'Nothing has been added yet.'}</p>
          </div>
        ) : tab === 'home' ? (
          <section>
            <div className="hero">
              <div className="hh">
                <small>{rem >= 0 ? 'Left in ' : 'Overspent in '}{month.name}</small>
                {user && <button className="ad" onClick={() => setMsheet({ month })}>Edit month</button>}
              </div>
              <div className={'big ' + (rem >= 0 ? 'ok' : 'bad')}>{inr(shownRem)}</div>
              <div className="pair">
                <div><small>Money received</small><b className="ok">{inr(received)}</b></div>
                <div><small>Spent</small><b>{inr(spent)}</b></div>
              </div>
              <div className="bar"><i style={{ width: (received ? Math.min(100, (spent / received) * 100) : spent ? 100 : 0) + '%' }} /></div>
              {prev && (
                <div className={'delta ' + (diff <= 0 ? 'ok' : 'bad')}>
                  {diff === 0 ? `Same spending as ${chip(prev.name)}` : `${inr(Math.abs(diff))} ${diff < 0 ? 'less' : 'more'} spent than ${chip(prev.name)}`}
                </div>
              )}
            </div>

            <h2>Money in <span><b>{inr(received)}</b>{user && <button className="ad" onClick={() => setSheet({ type: 'in' })}>+ Add</button>}</span></h2>
            <ul>{money.length ? money.map(row) : <li className="empty">{empty}</li>}</ul>

            <h2>All spending <span><b>{inr(needle ? sum(shown) : spent)}</b>{user && <button className="ad" onClick={() => setSheet({ type: 'out' })}>+ Add</button>}</span></h2>
            <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search spending (e.g. petrol)" aria-label="Search spending" />
            <ul>{shown.length ? shown.map(row) : <li className="empty">{needle ? 'No match.' : empty}</li>}</ul>
          </section>
        ) : null}

        {tab === 'trend' && (
          <MonthsTab months={months} onOpen={(id) => { setCur(id); setQ(''); setTab('home'); window.scrollTo(0, 0); }} />
        )}
      </div>

      <nav><div>
        <button aria-current={tab === 'home' ? 'page' : undefined} onClick={() => setTab('home')}>Home</button>
        {user && <button className="fab" aria-label="Add entry" disabled={!month} onClick={() => { setTab('home'); setSheet({ type: 'out' }); }}>+</button>}
        <button aria-current={tab === 'trend' ? 'page' : undefined} onClick={() => setTab('trend')}>Months</button>
      </div></nav>

      {user && sheet && (
        <EntrySheet
          entry={sheet.entry} defaultType={sheet.type} monthName={month?.name}
          onClose={() => setSheet(null)} onSave={saveEntry}
          onDelete={() => run(async () => { await api.deleteEntry(sheet.entry._id); setSheet(null); })}
        />
      )}
      {user && msheet && (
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
      {login && <LoginSheet onClose={() => setLogin(false)} onDone={(email) => { setUser(email); setLogin(false); setErr(''); }} />}
      <Splash done={ready} />
    </>
  );
}