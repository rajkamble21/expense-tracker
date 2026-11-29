import { useState } from 'react';
import { inr } from './Sheets.jsx';
import ItemTrend from './ItemTrend.jsx';

const chip = (n) => n.split(' ')[0].slice(0, 3);

export default function MonthsTab({ months, onOpen }) {
  const [incl, setIncl] = useState(false); // include the latest (running) month in the stats?
  if (!months.length) return <div className="hero"><b>No months yet</b></div>;

  const last = months.at(-1);
  const set = incl || months.length < 2 ? months : months.slice(0, -1);
  const R = set.reduce((s, m) => s + m.received, 0);
  const S = set.reduce((s, m) => s + m.spent, 0);
  const avg = S / set.length;
  const net = R - S;
  const hi = set.reduce((a, m) => (m.spent > a.spent ? m : a), set[0]);
  const lo = set.reduce((a, m) => (m.spent < a.spent ? m : a), set[0]);
  const hm = Math.max(1, avg, ...months.map((m) => Math.max(m.received, m.spent)));

  return (
    <section>
      <div className="stats">
        <div className="tile"><small>Received</small><b className="ok">{inr(R)}</b></div>
        <div className="tile"><small>Spent</small><b>{inr(S)}</b></div>
        <div className="tile"><small>{net >= 0 ? 'Saved' : 'Overspent'}</small><b className={net >= 0 ? 'ok' : 'bad'}>{inr(Math.abs(net))}</b></div>
        <div className="tile"><small>Avg spent / month</small><b>{inr(avg)}</b></div>
      </div>
      <div className="ins">
        Highest spend: <b>{chip(hi.name)} {inr(hi.spent)}</b> · Lowest: <b>{chip(lo.name)} {inr(lo.spent)}</b>
      </div>
      {months.length > 1 && (
        <div className="note">
          Based on {chip(set[0].name)}{set.length > 1 ? `–${chip(set.at(-1).name)}` : ''}.{' '}
          <button className="ad" style={{ margin: 0 }} onClick={() => setIncl(!incl)}>
            {incl ? `Leave out ${chip(last.name)}` : `Include ${chip(last.name)} (running)`}
          </button>
        </div>
      )}

      <div className="trend">
        <b>Received vs spent</b>
        <div className="plot">
          {months.map((m, i) => {
            const d = m.received - m.spent;
            return (
              <button key={m._id} className="col" aria-label={`Open ${m.name}`} onClick={() => onOpen(m._id)}>
                <small className={'net ' + (d >= 0 ? 'ok' : 'bad')}>{d >= 0 ? '+' : '−'}{Math.round(Math.abs(d))}</small>
                <div className="pb">
                  <i style={{ height: (m.received / hm) * 150, background: 'var(--in)' }} />
                  <i style={{ height: (m.spent / hm) * 150, background: m.spent > m.received ? 'var(--bad)' : 'var(--out)' }} />
                </div>
              </button>
            );
          })}
          <div className="avg" style={{ bottom: (avg / hm) * 150 }}><small>avg {Math.round(avg / 100) / 10}k</small></div>
        </div>
        <div className="xl">
          {months.map((m, i) => <span key={m._id} className={i === months.length - 1 ? 'cur' : ''}>{chip(m.name)}</span>)}
        </div>
        <div className="legend">
          <span><i className="dot" style={{ background: 'var(--in)' }} />Received</span>
          <span><i className="dot" style={{ background: 'var(--out)' }} />Spent</span>
          <span><i className="dot" style={{ background: 'var(--bad)' }} />Overspent</span>
        </div>
      </div>

      <ItemTrend />
    </section>
  );
}
