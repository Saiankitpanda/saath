'use client';

type Props = {
  signedIn: boolean;
  active: boolean;
  until: string | null;
  configured: boolean;
  busy: boolean;
  onSubscribe: () => void;
  onSignIn: () => void;
};

function untilLabel(until: string | null) {
  if (!until) return '';
  const date = new Date(until);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function SeekerPlan({ signedIn, active, until, configured, busy, onSubscribe, onSignIn }: Props) {
  return (
    <section className="seeker-plan" aria-labelledby="seeker-plan-title">
      <div>
        <span className="eyebrow">Seeker subscription</span>
        <h2 id="seeker-plan-title">{active ? 'Seeker month is active' : 'Subscribe to sit with a companion'}</h2>
        {active ? (
          <p>Your month runs through {untilLabel(until)}. Companion visits stay open until then.</p>
        ) : (
          <p>A Seeker month is ₹199. It opens chat, voice, and video with a companion.</p>
        )}
      </div>
      {!active && (
        signedIn ? (
          <button type="button" className="button" disabled={busy || !configured} onClick={onSubscribe}>
            {busy ? 'Opening Razorpay…' : 'Subscribe · ₹199'}
          </button>
        ) : (
          <button type="button" className="button" onClick={onSignIn}>Sign in as a Seeker</button>
        )
      )}
      {signedIn && !configured && !active && (
        <p className="small-print">Payments are not ready on this server yet.</p>
      )}
    </section>
  );
}
