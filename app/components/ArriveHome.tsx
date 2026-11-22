'use client';

import { ArrowRight, Armchair, MessageCircle, Phone, Sparkles, Users, Video } from 'lucide-react';
import { interestOptions, samplePeople } from '@/lib/fixtures';
import {
  chairPresence,
  ROLE_LABELS,
  SAMPLE_PROFILE_NOTICE,
  type ChairPresence,
  type EnrollmentProfile,
  type InterestId,
  type MoodEntry,
  type Person,
  type SessionRequest,
  type View,
} from '@/lib/domain';

type Props = {
  profile: EnrollmentProfile | null;
  incoming: SessionRequest[];
  accepted: SessionRequest[];
  moods: MoodEntry[];
  interests: InterestId[];
  onToggleInterest: (id: InterestId) => void;
  go: (view: View) => void;
  onTalkWithPersona: (person: Person) => void;
  onAskForPerson: () => void;
  onStartCall: (requestId: string, media?: 'voice' | 'video') => void;
  onOpenChat?: (request: SessionRequest) => void;
  onCloseVisit?: (requestId: string) => void;
  onActIncoming?: (id: string, action: 'accept' | 'decline') => void;
  onPresence?: (presence: ChairPresence) => void;
  busy?: boolean;
};

export default function ArriveHome({
  profile,
  incoming,
  accepted,
  moods,
  interests,
  onToggleInterest,
  go,
  onTalkWithPersona,
  onAskForPerson,
  onStartCall,
  onOpenChat,
  onCloseVisit,
  onActIncoming,
  onPresence,
  busy = false,
}: Props) {
  const latest = moods[0] ?? null;
  const pendingIncoming = incoming.filter(item => item.status === 'pending');
  const personReady = accepted[0] ?? null;
  const turned = profile?.activeRole === 'listener';
  const presence = chairPresence(profile);
  const seeker = ROLE_LABELS.client.short;
  const companion = ROLE_LABELS.listener.short;
  const roleLine = [
    profile?.clientEnrolled ? seeker : null,
    profile?.listenerEnrolled ? companion : null,
  ].filter(Boolean).join(' · ') || 'Enroll when you want saved requests';

  const suggested = samplePeople.find(item => {
    if (interests.includes('spiritual-life') || interests.includes('quiet-sitting')) return item.id === 'sample-kabir';
    if (interests.includes('work')) return item.id === 'sample-arjun';
    if (interests.includes('finding-words')) return item.id === 'sample-isha';
    if (interests.includes('family') || interests.includes('alongside')) return item.id === 'sample-meera';
    return item.id === 'sample-isha';
  }) ?? samplePeople[2];

  const seekerPaths = [
    {
      view: 'strangers' as View,
      icon: Phone,
      title: 'Dial a companion',
      text: 'Nearby people, same situation — voice or chat without a waiting lobby.',
    },
    {
      view: 'circles' as View,
      icon: Users,
      title: 'Peer Circles',
      text: 'Secrets, thoughts, and a Joined session with people who get it.',
    },
    {
      view: 'chairs' as View,
      icon: MessageCircle,
      title: 'Two chairs',
      text: 'Practise the hard conversation, then sit when both people are ready.',
    },
    {
      view: 'connect' as View,
      icon: Sparkles,
      title: 'Listen',
      text: 'AI companions for voice or DM when a live person is not free yet.',
    },
    {
      view: 'activities' as View,
      icon: ArrowRight,
      title: 'Guided exercises',
      text: 'Stepped paths you complete at your own pace.',
    },
    {
      view: 'profile' as View,
      icon: Sparkles,
      title: 'Your profile',
      text: 'Notes, connections, and what you choose to share — open the person icon.',
    },
  ];
  const companionPaths = [
    {
      view: 'connect' as View,
      icon: Armchair,
      title: 'Your chair',
      text: 'Your invite code, and whether you are here for a while.',
    },
    {
      view: 'circles' as View,
      icon: Users,
      title: 'Peer Circles',
      text: 'Secrets, thoughts, and a Joined session with people who get it.',
    },
    {
      view: 'chairs' as View,
      icon: MessageCircle,
      title: 'Listener chair',
      text: 'Hold space first. Practise stays on the second tab.',
    },
    {
      view: 'activities' as View,
      icon: ArrowRight,
      title: 'Guided exercises',
      text: 'Stepped paths you complete at your own pace.',
    },
    {
      view: 'profile' as View,
      icon: Sparkles,
      title: 'Your profile',
      text: 'Notes, and the only place to turn back to Seeker.',
    },
  ];
  const paths = turned ? companionPaths : seekerPaths;

  return (
    <div className="arrive-shell">
      <header className="arrive-hero">
        <div className="arrive-hero-copy">
          <div className="eyebrow">{turned ? 'YOUR CHAIR' : 'YOUR VISIT'}</div>
          <h1>{turned ? <>The chair is<br/><em>turned.</em></> : <>You arrived.<br/>Start where you <em>are.</em></>}</h1>
          <p>
            {turned
              ? 'You are here for the person who asked to sit. Accept only if you can stay.'
              : 'Talk with a Companion, sit with peers, or practise hard words first. Nothing has to happen all at once.'}
          </p>
          <div className="arrive-identity">
            <div>
              <strong>{profile?.displayName || 'Welcome'}</strong>
              <span>{roleLine}</span>
            </div>
            {latest && <span className="arrive-mood-chip">Today feels {latest.mood}</span>}
          </div>
        </div>
      </header>

      <section className="arrive-next" aria-label="What you can do now">
        <span className="eyebrow">RIGHT NOW</span>
        {turned ? (
          <>
            {profile?.pairingCode && <p className="pairing-code">Invite code <strong>{profile.pairingCode}</strong></p>}
            <div className="open-chair-switch" role="group" aria-label="How long you are sitting">
              <button type="button" className={presence === 'here' ? 'active' : ''} onClick={() => onPresence?.('here')}>Here for a while</button>
              <button type="button" className={presence === 'away' ? 'active' : ''} onClick={() => onPresence?.('away')}>Away</button>
            </div>
            {presence === 'away' ? (
              <>
                <h2>The chair is folded.</h2>
                <p>{pendingIncoming.length ? `${pendingIncoming.length} request${pendingIncoming.length === 1 ? '' : 's'} waiting quietly.` : 'No one is waiting. New requests will wait until you turn the chair back.'}</p>
              </>
            ) : pendingIncoming.length ? (
              <>
                <h2>Someone asked to sit.</h2>
                {pendingIncoming.map(item => (
                  <div className="request-row" key={item.id}>
                    <div>
                      <strong>{item.topic}</strong>
                      <span>{item.mode === 'voice' ? 'Voice' : item.mode === 'video' ? 'Video' : 'Chat'}</span>
                    </div>
                    <div className="inline-actions">
                      <button className="button" type="button" disabled={busy} onClick={() => onActIncoming?.(item.id, 'accept')}>Accept</button>
                      <button className="quiet" type="button" disabled={busy} onClick={() => onActIncoming?.(item.id, 'decline')}>Decline</button>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <>
                <h2>No one is waiting.</h2>
                <p>The chair across from you is empty. Share your invite code when you want to be found.</p>
              </>
            )}
          </>
        ) : personReady ? (
          <>
            <h2>Someone accepted — you can talk.</h2>
            <p>{personReady.providerName} is ready. Start a voice call or a video call. The microphone and camera stay off until you join.</p>
            <div className="inline-actions">
              <button type="button" className="button" onClick={() => onStartCall(personReady.id, 'voice')}>
                <Phone size={16} /> Start voice call
              </button>
              <button type="button" className="button" onClick={() => onStartCall(personReady.id, 'video')}>
                <Video size={16} /> Start video call
              </button>
              <button type="button" className="outline-button" onClick={() => onOpenChat?.(personReady)}>
                <MessageCircle size={16} /> Open chat
              </button>
              <button type="button" className="outline-button" onClick={() => go('chairs')}>Open Two chairs</button>
              <button type="button" className="quiet" disabled={busy} onClick={() => onCloseVisit?.(personReady.id)}>End visit</button>
            </div>
          </>
        ) : pendingIncoming.length ? (
          <>
            <h2>Someone is waiting on you.</h2>
            <p>A request is pending. Accept only if you can stay present.</p>
            <div className="inline-actions">
              <button type="button" className="button" onClick={() => go('connect')}>
                Review requests <ArrowRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>No live person is waiting yet.</h2>
            <p>
              Connect with a companion nearby, or talk with {suggested.name} while you warm up.
              <span className="arrive-ai-note"> {SAMPLE_PROFILE_NOTICE}</span>
            </p>
            <div className="inline-actions">
              <button type="button" className="button" onClick={onAskForPerson}>
                <Users size={16} /> Talk to a companion
              </button>
              <button type="button" className="outline-button" onClick={() => onTalkWithPersona(suggested)}>
                Talk with {suggested.name}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="arrive-paths">
        <h2>Paths that help you move</h2>
        <p>Pick one. You can always return here.</p>
        <div className="arrive-path-grid">
          {paths.map(path => {
            const Icon = path.icon;
            return (
              <button type="button" key={path.view + path.title} className="arrive-path" onClick={() => go(path.view)}>
                <span className="arrive-path-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={1.5} />
                </span>
                <strong>{path.title}</strong>
                <span>{path.text}</span>
              </button>
            );
          })}
        </div>
      </section>

      {!turned && <section className="arrive-interests">
        <h2>What would help you grow today?</h2>
        <p>Mark interests so suggestions feel closer. Nothing is shared until you preview and approve.</p>
        <div className="arrive-interest-grid">
          {interestOptions.map(item => (
            <button
              type="button"
              key={item.id}
              className={interests.includes(item.id) ? 'selected' : ''}
              onClick={() => onToggleInterest(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>}
    </div>
  );
}
