import { useState } from 'react';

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
      <label htmlFor="fName">Name</label>
      <input id="fName" autoFocus={!edit} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. chapati, papa, rent" />
      <label htmlFor="fAmt">Amount (₹)</label>
      <input id="fAmt" type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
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