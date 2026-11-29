import { useEffect, useState } from 'react';

// Full-screen loader: a spinning, hopping rupee coin. Fades out when `done` becomes true.
// If the server is slow (free hosting cold start), a friendly hint appears after a few seconds.
export default function Splash({ done }) {
  const [gone, setGone] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 3500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 500);
    return () => clearTimeout(t);
  }, [done]);

  if (gone) return null;
  return (
    <div className={'splash' + (done ? ' out' : '')} role="status" aria-live="polite">
      <div className="coinbox">
        <div className="coinwrap"><div className="coin">₹</div></div>
        <div className="shadow" />
      </div>
      <div className="stitle">घर खर्च</div>
      <div className="dots"><i /><i /><i /></div>
      <div className={'shint' + (slow && !done ? ' show' : '')}>Waking up the server… the first open can take up to a minute.</div>
    </div>
  );
}
