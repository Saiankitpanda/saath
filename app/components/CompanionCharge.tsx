'use client';

import { useEffect, useState } from 'react';

type Props = {
  charge: number;
  busy?: boolean;
  onSave: (amount: number) => void;
};

export default function CompanionCharge({ charge, busy = false, onSave }: Props) {
  const [draft, setDraft] = useState(String(charge));
  useEffect(() => setDraft(String(charge)), [charge]);

  return (
    <section className="plain-panel open-chair-wait" aria-label="Your charge">
      <h2>Your charge</h2>
      <form
        className="companion-charge"
        onSubmit={event => {
          event.preventDefault();
          const amount = Number(draft);
          if (!Number.isInteger(amount) || amount < 49 || amount > 9999) return;
          onSave(amount);
        }}
      >
        <label>
          <span>₹</span>
          <input
            type="number"
            min={49}
            max={9999}
            step={1}
            inputMode="numeric"
            value={draft}
            aria-label="Amount a Seeker pays"
            onChange={event => setDraft(event.target.value)}
          />
        </label>
        <button className="button" type="submit" disabled={busy}>Save</button>
      </form>
    </section>
  );
}
