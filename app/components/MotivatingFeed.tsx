'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, MessageCircle, RefreshCw, Send } from 'lucide-react';
import { generateEmpatheticResponse, formatTimeNow, type ChatMessage } from '@/lib/client/ai-companion-dialogue';
import { samplePeople } from '@/lib/fixtures';
import type { Person } from '@/lib/domain';

type FeedView = 'connect' | 'circles' | 'chairs' | 'activities';

type FeedItem = {
  id: string;
  topic: string;
  topicLabel: string;
  source: 'reddit' | 'community';
  sourceLabel: string;
  title: string;
  excerpt: string;
  url: string;
  publishedAt: string;
  steps: string[];
  saathi: { feature: string; view: FeedView; text: string };
};

type FeedPayload = {
  updatedAt?: string;
  note?: string;
  withheld?: number;
  items?: FeedItem[];
};

type Note = { id: string; text: string; at: string };

type Props = {
  onOpen?: (view: FeedView) => void;
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'stress', label: 'Mental stress' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'work', label: 'Work' },
  { id: 'studies', label: 'Studies' },
  { id: 'family', label: 'Family' },
  { id: 'alone', label: 'Feeling alone' },
  { id: 'grief', label: 'Grief' },
] as const;

const MARKS = ['💛', '🌱', '🌧️', '✨', '🤝'] as const;
const STICKERS = [
  { id: 'hero', label: 'Hero', tone: '#F6C445' },
  { id: 'queen', label: 'Queen', tone: '#F3B23A' },
  { id: 'bhai', label: 'Bhai', tone: '#E8A23A' },
  { id: 'diva', label: 'Diva', tone: '#F6C445' },
  { id: 'star', label: 'Star', tone: '#FFD35A' },
  { id: 'filmy', label: 'Filmy', tone: '#F0B429' },
  { id: 'cute', label: 'Cute', tone: '#F8C9A0' },
  { id: 'boss', label: 'Boss', tone: '#E7B15A' },
] as const;

const NOTES_KEY = 'saath-feed-notes';
const MARKS_KEY = 'saath-feed-marks';
const POLL_MS = 30000;

function FilmySticker({ id, tone }: { id: string; tone: string }) {
  const shades = id === 'hero' || id === 'boss';
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      {id === 'queen' && <path d="M14 36c0-16 36-16 36 0 0-8-8-14-18-14S14 28 14 36z" fill="#6b341f" />}
      {id === 'boss' && <path d="M12 30c1-14 39-14 40 0v5H12z" fill="#1c2838" />}
      <circle cx="32" cy="34" r="22" fill={tone} stroke="#2c241c" strokeWidth="2.2" />
      {id === 'queen' && <circle cx="32" cy="24" r="2.1" fill="#c23b4a" />}
      {id === 'boss' && <path d="M16 30h32v3.2c0 1-14 2-16 2s-16-1-16-2z" fill="#1c2838" />}
      {shades ? (
        <g fill="#1a1a1a">
          <rect x="15" y="30" width="14" height="8" rx="2" />
          <rect x="35" y="30" width="14" height="8" rx="2" />
          <rect x="28" y="32.4" width="8" height="2.2" />
        </g>
      ) : id === 'diva' ? (
        <>
          <path d="M18 34c2-3 8-3 10 0" fill="none" stroke="#2c241c" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="41" cy="33" r="2.3" fill="#2c241c" />
        </>
      ) : id === 'star' ? (
        <g fill="#2c241c">
          <path d="M23 29.2l1.3 2.8 3 .3-2.3 2 .7 3-2.7-1.6-2.7 1.6.7-3-2.3-2 3-.3z" />
          <path d="M41 29.2l1.3 2.8 3 .3-2.3 2 .7 3-2.7-1.6-2.7 1.6.7-3-2.3-2 3-.3z" />
        </g>
      ) : (
        <g fill="#2c241c">
          <circle cx="24" cy="33" r="2.3" />
          <circle cx="40" cy="33" r="2.3" />
        </g>
      )}
      {id === 'filmy' && (
        <g fill="none" stroke="#2c241c" strokeWidth="2" strokeLinecap="round">
          <path d="M16 27c2-3 6-3 8 0" />
          <path d="M40 27c2-3 6-3 8 0" />
        </g>
      )}
      {id === 'bhai' && <path d="M20 40c4-4 8-1 12 0 4-1 8-4 12 0-4 3-8 2-12 1-4 1-8 2-12-1z" fill="#3a2918" />}
      {id === 'diva' && <circle cx="51" cy="40" r="3" fill="none" stroke="#c23b4a" strokeWidth="1.8" />}
      {id === 'cute' && (
        <g fill="#e07a8a" opacity="0.55">
          <ellipse cx="18" cy="40" rx="3.2" ry="2" />
          <ellipse cx="46" cy="40" rx="3.2" ry="2" />
        </g>
      )}
      {id === 'filmy' ? (
        <ellipse cx="32" cy="46" rx="4.5" ry="5.5" fill="#2c241c" />
      ) : id === 'bhai' ? (
        <path d="M22 46c3 6 17 6 20 0" fill="none" stroke="#2c241c" strokeWidth="2.2" strokeLinecap="round" />
      ) : id === 'boss' ? (
        <path d="M26 46c3 3 10 2 14-2" fill="none" stroke="#2c241c" strokeWidth="2.2" strokeLinecap="round" />
      ) : id === 'diva' ? (
        <path d="M26 45c2 3 10 3 12 0" fill="#c23b4a" />
      ) : (
        <path d="M24 44c2.6 4 13 4 16 0" fill="none" stroke="#2c241c" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

function ago(iso: string): string {
  const delta = Date.now() - Date.parse(iso);
  if (!Number.isFinite(delta) || delta < 60_000) return 'just now';
  const mins = Math.round(delta / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function MotivatingFeed({ onOpen }: Props) {
  const tara = useMemo(() => samplePeople.find(person => person.characterKey === 'tara') as Person, []);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [feedError, setFeedError] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [fresh, setFresh] = useState('just now');
  const [loading, setLoading] = useState(true);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, Note[]>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [chatFor, setChatFor] = useState<string | null>(null);
  const [thread, setThread] = useState<ChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    setMarks(readJson(MARKS_KEY, {}));
    setNotes(readJson(NOTES_KEY, {}));
  }, []);

  useEffect(() => {
    let stop = false;
    async function load(force = false) {
      try {
        const response = await fetch(`/api/circles/feed${force ? '?fresh=1' : ''}`);
        const data = await response.json() as FeedPayload;
        if (stop) return;
        setItems(Array.isArray(data.items) ? data.items : []);
        setFeedError('');
        setFresh('just now');
      } catch {
        if (!stop) setFeedError('Stories did not load. Try Updated again in a moment.');
      } finally {
        if (!stop) setLoading(false);
      }
    }
    void load();
    const timer = window.setInterval(() => { void load(false); }, POLL_MS);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, []);

  const visible = items.filter(item => filter === 'all' || item.topic === filter);

  useEffect(() => {
    if (!visible.length) return;
    if (!openId || !visible.some(item => item.id === openId)) setOpenId(visible[0].id);
  }, [visible, openId]);

  useEffect(() => {
    setThread([]);
    setChatDraft('');
    setChatFor(null);
  }, [openId]);

  function rememberMark(id: string, mark: string) {
    const next = { ...marks, [id]: mark };
    setMarks(next);
    localStorage.setItem(MARKS_KEY, JSON.stringify(next));
  }

  function addNote(id: string) {
    const text = (drafts[id] || '').trim();
    if (!text) return;
    const noteRow: Note = { id: crypto.randomUUID(), text: text.slice(0, 400), at: formatTimeNow() };
    const next = { ...notes, [id]: [...(notes[id] || []), noteRow].slice(-12) };
    setNotes(next);
    localStorage.setItem(NOTES_KEY, JSON.stringify(next));
    setDrafts(current => ({ ...current, [id]: '' }));
  }

  async function askCompanion(item: FeedItem) {
    const text = chatDraft.trim();
    if (!text || typing) return;
    const mine: ChatMessage = { id: crypto.randomUUID(), sender: 'user', text, time: formatTimeNow() };
    const history = thread;
    setThread(current => [...current, mine]);
    setChatDraft('');
    setTyping(true);
    const seeded = `I just read a public post titled "${item.title}". It was about ${item.topicLabel}. ${text}`;
    const reply = await generateEmpatheticResponse(seeded, history, tara);
    setThread(current => [...current, { id: crypto.randomUUID(), sender: 'ai', text: reply, time: formatTimeNow() }]);
    setTyping(false);
  }

  function openSaathi(item: FeedItem) {
    if (item.saathi.view === 'circles') {
      document.getElementById('peer-circles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    onOpen?.(item.saathi.view);
  }

  return (
    <section className="motive-feed" aria-label="Stories">
      <header className="motive-feed-head">
        {feedError && <p className="small-print">{feedError}</p>}
        <div className="motive-toolbar">
          <div className="motive-filters" role="tablist" aria-label="Feed themes">
            {FILTERS.map(item => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                className={filter === item.id ? 'active' : ''}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button type="button" className="outline-button motive-refresh" onClick={() => {
            setLoading(true);
            void fetch('/api/circles/feed?fresh=1')
              .then(response => response.json() as Promise<FeedPayload>)
              .then(data => {
                setItems(Array.isArray(data.items) ? data.items : []);
                setFeedError('');
                setFresh('just now');
              })
              .catch(() => setFeedError('Stories did not load. Try Updated again in a moment.'))
              .finally(() => setLoading(false));
          }}>
            <RefreshCw size={14} /> {loading ? 'Updating' : `Updated ${fresh}`}
          </button>
        </div>
      </header>

      <div className="motive-split">
        <div className="motive-index" role="list" aria-label="Fetched posts">
          {loading && !visible.length && <p className="small-print">Checking public communities now.</p>}
          {!loading && !visible.length && (
            <p className="small-print">
              {filter === 'all'
                ? 'No public post came back in this pull. Use Updated to try again.'
                : `No public post on ${FILTERS.find(item => item.id === filter)?.label} in this pull. All still has the other themes.`}
            </p>
          )}
          {visible.map(item => (
            <button
              key={item.id}
              type="button"
              className={item.id === openId ? 'active' : ''}
              onClick={() => setOpenId(item.id)}
            >
              <span>{item.topicLabel}</span>
              <strong>{item.title}</strong>
              <small>{item.sourceLabel} · {ago(item.publishedAt)}</small>
            </button>
          ))}
        </div>

        {visible.filter(item => item.id === openId).map(item => {
          const storyNotes = notes[item.id] || [];
          const draft = drafts[item.id] || '';
          return (
            <article className="motive-card" key={item.id}>
              <div className="motive-card-top">
                <span>{item.topicLabel} · {item.sourceLabel}</span>
                <span className="motive-live"><i /> {ago(item.publishedAt)}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.excerpt}</p>
              <div className="motive-steps">
                <strong>A way through</strong>
                <ol>
                  {item.steps.map(step => <li key={step}>{step}</li>)}
                </ol>
              </div>
              <div className="motive-saathi">
                <strong>{item.saathi.feature}</strong>
                <p>{item.saathi.text}</p>
                <button type="button" className="button" onClick={() => openSaathi(item)}>
                  Open on Saathi <ArrowUpRight size={14} />
                </button>
              </div>
              {item.url && (
                <a className="motive-source" href={item.url} target="_blank" rel="noreferrer">
                  Read the original <ArrowUpRight size={13} />
                </a>
              )}
              <div className="motive-marks" role="group" aria-label="Mark how this story lands">
                {MARKS.map(mark => (
                  <button
                    key={mark}
                    type="button"
                    className={marks[item.id] === mark ? 'active' : ''}
                    aria-pressed={marks[item.id] === mark}
                    onClick={() => rememberMark(item.id, mark)}
                  >
                    {mark}
                  </button>
                ))}
              </div>
              <div className="motive-faces" role="group" aria-label="Filmy sticker reactions">
                <span>Filmy stickers</span>
                {STICKERS.map(sticker => (
                  <button
                    key={sticker.id}
                    type="button"
                    className={marks[item.id] === sticker.id ? 'active' : ''}
                    aria-pressed={marks[item.id] === sticker.id}
                    aria-label={sticker.label}
                    onClick={() => rememberMark(item.id, sticker.id)}
                  >
                    <FilmySticker id={sticker.id} tone={sticker.tone} />
                    <small>{sticker.label}</small>
                  </button>
                ))}
              </div>
              <div className="motive-notes">
                <strong>Your note</strong>
                <p className="small-print">Saved on this device. It stays in this browser and is not added to the public story.</p>
                {storyNotes.length === 0 ? <p className="small-print">No note saved here yet.</p> : (
                  <ul>
                    {storyNotes.map(row => (
                      <li key={row.id}><span>{row.at}</span><p>{row.text}</p></li>
                    ))}
                  </ul>
                )}
                <div className="motive-compose">
                  <input
                    value={draft}
                    onChange={event => setDrafts(current => ({ ...current, [item.id]: event.target.value }))}
                    onKeyDown={event => { if (event.key === 'Enter') addNote(item.id); }}
                    maxLength={400}
                    placeholder="A note for yourself"
                    aria-label="Your note on this story"
                  />
                  <button type="button" className="button" disabled={!draft.trim()} onClick={() => addNote(item.id)}>Save</button>
                </div>
              </div>
              <div className="motive-bot">
                <button type="button" className="outline-button" onClick={() => setChatFor(current => current === item.id ? null : item.id)}>
                  <MessageCircle size={15} /> {chatFor === item.id ? 'Close the companion' : 'Ask Tara about this'}
                </button>
                {chatFor === item.id && (
                  <div className="motive-thread">
                    <p className="small-print">Tara is a fictional companion in this app, not a live person and not a celebrity.</p>
                    {thread.length === 0 && <p className="small-print">Ask how the story fits what you are carrying.</p>}
                    {thread.map(row => (
                      <p key={row.id} className={row.sender === 'user' ? 'you' : 'them'}>{row.text}</p>
                    ))}
                    {typing && <p className="small-print">Tara is writing…</p>}
                    <div className="motive-compose">
                      <input
                        value={chatDraft}
                        onChange={event => setChatDraft(event.target.value)}
                        onKeyDown={event => { if (event.key === 'Enter') void askCompanion(item); }}
                        maxLength={500}
                        placeholder="Ask the companion"
                        aria-label="Message to Tara"
                        disabled={typing}
                      />
                      <button type="button" className="button" disabled={!chatDraft.trim() || typing} onClick={() => void askCompanion(item)}>
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
