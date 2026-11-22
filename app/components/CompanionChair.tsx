'use client';

import { useEffect, useState } from 'react';
import { Armchair, MessageCircle, Phone, Video } from 'lucide-react';
import { chairPresence, type ChairPresence, type EnrollmentProfile, type SessionRequest } from '@/lib/domain';

type Props = {
  profile: EnrollmentProfile;
  incoming: SessionRequest[];
  busy: boolean;
  onPresence: (presence: ChairPresence) => void;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  onJoinVoice: (id: string) => void;
  onJoinVideo: (id: string) => void;
  onOpenChat: (request: SessionRequest) => void;
  onCloseVisit: (id: string) => void;
  onSit: () => void;
};

export default function CompanionChair({
  profile,
  incoming,
  busy,
  onPresence,
  onAccept,
  onDecline,
  onJoinVoice,
  onJoinVideo,
  onOpenChat,
  onCloseVisit,
  onSit,
}: Props) {
  const presence = chairPresence(profile);
  const waiting = incoming.filter(item => item.status === 'pending');
  const accepted = incoming.filter(item => item.status === 'accepted');
  const [charge, setCharge] = useState('');
  const [savedCharge, setSavedCharge] = useState<number | null>(null);
  const [chargeBusy, setChargeBusy] = useState(false);

  useEffect(() => {
    let stop = false;
    void fetch('/api/companion/charge')
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (stop || !data || typeof data.amount !== 'number') return;
        setCharge(String(data.amount));
        setSavedCharge(data.amount);
      })
      .catch(() => {});
    return () => { stop = true; };
  }, []);

  async function saveCharge() {
    const amount = Math.round(Number(charge));
    if (!Number.isFinite(amount) || amount < 1) return;
    setChargeBusy(true);
    try {
      const response = await fetch('/api/companion/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      });
      if (response.ok) {
        const data = await response.json() as { amount?: number };
        setSavedCharge(typeof data.amount === 'number' ? data.amount : amount);
      }
    } finally {
      setChargeBusy(false);
    }
  }

  return (
    <div className="listen-shell open-chair-shell">
      <section className="open-chair" aria-label="Your chair">
        <div className="open-chair-mark" aria-hidden="true">
          <span className={presence === 'here' ? 'seat turned' : 'seat folded'} />
          <span className="seat opposite" />
        </div>
        <div>
          <div className="eyebrow">{presence === 'here' ? 'HERE FOR A WHILE' : 'CHAIR FOLDED'}</div>
          <h1>The chair is <em>turned.</em></h1>
          <p>
            {presence === 'here'
              ? 'Someone can ask to sit with you. Accept only if you can stay.'
              : 'Your invite code still works. New requests wait quietly until you turn the chair back.'}
          </p>
          {profile.pairingCode && (
            <p className="pairing-code">Invite code <strong>{profile.pairingCode}</strong></p>
          )}
          <div className="open-chair-switch" role="group" aria-label="How long you are sitting">
            <button type="button" className={presence === 'here' ? 'active' : ''} onClick={() => onPresence('here')}>
              Here for a while
            </button>
            <button type="button" className={presence === 'away' ? 'active' : ''} onClick={() => onPresence('away')}>
              Away
            </button>
          </div>
        </div>
      </section>

      <section className="plain-panel companion-charge" aria-label="What you charge a Seeker">
        <h2>What you charge a Seeker</h2>
        <label className="companion-charge-field" htmlFor="companion-charge">
          <span>Rupees</span>
          <input
            id="companion-charge"
            inputMode="numeric"
            value={charge}
            placeholder="199"
            onChange={event => setCharge(event.target.value.replace(/[^\d]/g, '').slice(0, 6))}
          />
        </label>
        <button className="button" type="button" disabled={chargeBusy || !charge} onClick={() => { void saveCharge(); }}>
          {chargeBusy ? 'Saving…' : 'Save charge'}
        </button>
        {savedCharge != null && <p className="small-print">Saved. ₹{savedCharge} for a Seeker.</p>}
      </section>

      <section className="plain-panel open-chair-wait">
        <h2>{waiting.length ? 'Someone asked to sit.' : 'The chair across from you is empty.'}</h2>
        {waiting.length ? waiting.map(item => (
          <div className="request-row" key={item.id}>
            <div>
              <strong>{item.topic}</strong>
              <span>{item.mode === 'voice' ? 'Voice' : item.mode === 'video' ? 'Video' : 'Chat'} · {item.status}</span>
              {item.context?.trim() && <p className="small-print">They want to talk about: {item.context}</p>}
            </div>
            {presence === 'here' && (
              <div className="inline-actions">
                <button className="button" type="button" disabled={busy} onClick={() => onAccept(item.id)}>Accept</button>
                <button className="quiet" type="button" disabled={busy} onClick={() => onDecline(item.id)}>Decline</button>
              </div>
            )}
          </div>
        )) : (
          <p className="small-print">When a Seeker uses your invite code, they appear here. You do not go looking for them.</p>
        )}
        {presence === 'away' && waiting.length > 0 && (
          <p className="small-print">These are waiting. Turn the chair to Here for a while when you can stay.</p>
        )}
        {accepted.map(item => (
          <div className="request-row" key={item.id}>
            <div>
              <strong>{item.topic}</strong>
              <span>Accepted · ready when you are</span>
              {item.context?.trim() && <p className="small-print">Talk about this: {item.context}</p>}
            </div>
            <div className="inline-actions">
              <button className="quiet" type="button" disabled={busy} onClick={() => onJoinVoice(item.id)}>
                <Phone size={14} /> Join voice
              </button>
              <button className="quiet" type="button" disabled={busy} onClick={() => onJoinVideo(item.id)}>
                <Video size={14} /> Join video
              </button>
              <button className="quiet" type="button" onClick={() => onOpenChat(item)}>
                <MessageCircle size={14} /> Open DM
              </button>
              <button className="quiet" type="button" disabled={busy} onClick={() => onCloseVisit(item.id)}>End visit</button>
              <button className="quiet" type="button" onClick={onSit}>
                <Armchair size={14} /> Listener chair
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
