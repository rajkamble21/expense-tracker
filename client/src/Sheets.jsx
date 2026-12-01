import { useEffect, useRef, useState } from 'react';
import { api } from './api';

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const round = (n) => Math.round(n * 100) / 100;

function Backdrop({ onClose, onEnter, children }) {
  return (
    <div className="sheet open" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel" role="dialog" onKeyDown={(e) => e.key === 'Enter' && e.target.tagName === 'INPUT' && onEnter?.()}>{children}</div>
    </div>
  );
}

// Add a new entry, or edit/delete an existing one (with add/subtract helper)
export function EntrySheet({ entry, defaultType = 'out', monthName, onClose, onSave, onDelete }) {
  const edit = !!entry;
  const [type, setType] = useState(entry?.type || defaultType);
  const [name, setName] = useState(entry?.name || '');
  const [amount, setAmount] = useState(entry?.amount ?? '');
  const [adj, setAdj] = useState('');
  const [sign, setSign] = useState(1);
  const [armed, setArmed] = useState(false);
  const [msg, setMsg] = useState('');
  const [sug, setSug] = useState([]);
  const amtRef = useRef(null);
  useEffect(() => { if (!edit) api.suggestions(type).then(setSug).catch(() => {}); }, [type, edit]);
  const pick = (s) => {
    setName(s.name); setAmount(s.last);
    setTimeout(() => { amtRef.current?.focus(); amtRef.current?.select(); }, 0);
  };

  const base = parseFloat(amount) || 0;
  const d = parseFloat(adj) || 0;
  const total = round(base + (edit ? sign * d : 0));

  const save = () => {
    if (!name.trim() || amount === '' || base < 0) return setMsg('Enter a name and an amount');
    if (total < 0) return setMsg('Total can’t go below ₹0');
    onSave({ type, name: name.trim(), amount: total });
  };

  return (
    <Backdrop onClose={onClose} onEnter={save}>
      <b style={{ fontSize: 18 }}>{edit ? 'Edit entry' : 'Add entry'} · {monthName}</b>
      {!edit && (
        <div className="seg">
          <button type="button" aria-pressed={type === 'out'} onClick={() => setType('out')}>Spent</button>
          <button type="button" aria-pressed={type === 'in'} onClick={() => setType('in')}>Money in</button>
        </div>
      )}
      {!edit && sug.length > 0 && (
        <div className="sug">
          {sug.map((s) => <button type="button" className="chip s" key={s.name} onClick={() => pick(s)}>{s.name}</button>)}
        </div>
      )}
      <label htmlFor="fName">Name</label>
      <input id="fName" autoFocus={!edit} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. chapati, papa, rent" />
      <label htmlFor="fAmt">Amount (₹)</label>
      <input id="fAmt" ref={amtRef} type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
      {edit && (
        <>
          <label htmlFor="fAdj">Add or subtract from this amount</label>
          <div className="adj">
            <div className="seg">
              <button type="button" aria-pressed={sign === 1} onClick={() => setSign(1)}>+</button>
              <button type="button" aria-pressed={sign === -1} onClick={() => setSign(-1)}>−</button>
            </div>
            <input id="fAdj" autoFocus type="number" inputMode="decimal" value={adj} onChange={(e) => setAdj(e.target.value)} placeholder="0" />
          </div>
          <div className="note" style={{ minHeight: 20 }}>
            {d ? `${inr(base)} ${sign > 0 ? '+' : '−'} ${inr(d)} = ${inr(total)}` : ''}
          </div>
        </>
      )}
      {msg && <div className="note bad">{msg}</div>}
      <button type="button" className="save" onClick={save}>Save</button>
      {edit && (
        <button type="button" className="del" onClick={() => (armed ? onDelete() : setArmed(true))}>
          {armed ? 'Tap again to delete' : 'Delete entry'}
        </button>
      )}
    </Backdrop>
  );
}

// Add a month (starts empty) or rename/delete one
export function MonthSheet({ month, defaultName, canDelete, onClose, onSave, onDelete }) {
  const [name, setName] = useState(month?.name ?? defaultName ?? '');
  const [armed, setArmed] = useState(false);
  return (
    <Backdrop onClose={onClose} onEnter={() => name.trim() && onSave(name.trim())}>
      <b style={{ fontSize: 18 }}>{month ? 'Edit month' : 'Add month (starts empty)'}</b>
      <label htmlFor="mName">Month name</label>
      <input id="mName" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. December 2026" />
      <button type="button" className="save" onClick={() => name.trim() && onSave(name.trim())}>Save month</button>
      {month && canDelete && (
        <button type="button" className="del" onClick={() => (armed ? onDelete() : setArmed(true))}>
          {armed ? 'Tap again to delete this month and all its entries' : 'Delete month'}
        </button>
      )}
    </Backdrop>
  );
}

// Owner login. The session is saved in a secure cookie, so you stay logged in on this device.
export function LoginSheet({ onClose, onDone }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try { const r = await api.login(email.trim(), pw); onDone(r.email); }
    catch (x) { setMsg(x.message); }
    finally { setBusy(false); }
  };

  return (
    <Backdrop onClose={onClose}>
      <form onSubmit={submit}>
        <b style={{ fontSize: 18 }}>Log in</b>
        <div className="note">Only the owner can add, edit or delete. You will stay logged in on this device.</div>
        <label htmlFor="lEmail">Email</label>
        <input id="lEmail" type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="lPw">Password</label>
        <div className="adj">
          <input id="lPw" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <button type="button" className="chip s" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
        </div>
        {msg && <div className="note bad" role="alert">{msg}</div>}
        <button type="submit" className="save" disabled={busy || !email || !pw}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </Backdrop>
  );
}