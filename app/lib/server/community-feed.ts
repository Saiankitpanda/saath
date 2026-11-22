import { env } from 'cloudflare:workers';

export type FeedTopic = 'stress' | 'relationships' | 'work' | 'studies' | 'family' | 'alone' | 'grief';

export type FeedView = 'connect' | 'circles' | 'chairs' | 'activities';

export type FeedItem = {
  id: string;
  topic: FeedTopic;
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

export type CommunityFeed = {
  updatedAt: string;
  sources: { reddit: 'ok' | 'blocked' | 'empty'; quora: 'blocked'; communities: 'ok' | 'empty' };
  note: string;
  withheld: number;
  items: FeedItem[];
};

type Lane = {
  topic: FeedTopic;
  label: string;
  reddit: string;
  lemmy: string;
  strict?: boolean;
};

type Incoming = {
  id: string;
  title: string;
  body: string;
  url: string;
  publishedAt: string;
  nsfw?: boolean;
  source: 'reddit' | 'community';
  sourceLabel: string;
  topic: FeedTopic;
  topicLabel: string;
  strict?: boolean;
};

const LANES: Lane[] = [
  { topic: 'stress', label: 'Mental stress', reddit: 'Anxiety', lemmy: 'anxiety' },
  { topic: 'stress', label: 'Mental stress', reddit: 'mentalhealth', lemmy: 'mentalhealth' },
  { topic: 'relationships', label: 'Relationships', reddit: 'relationship_advice', lemmy: 'relationship_advice' },
  { topic: 'relationships', label: 'Relationships', reddit: 'relationships', lemmy: 'relationships' },
  { topic: 'work', label: 'Work', reddit: 'careerguidance', lemmy: 'jobs' },
  { topic: 'studies', label: 'Studies', reddit: 'GetStudying', lemmy: 'students', strict: true },
  { topic: 'studies', label: 'Studies', reddit: 'college', lemmy: 'college', strict: true },
  { topic: 'family', label: 'Family', reddit: 'parenting', lemmy: 'parenting' },
  { topic: 'alone', label: 'Feeling alone', reddit: 'lonely', lemmy: 'lonely' },
  { topic: 'grief', label: 'Grief', reddit: 'GriefSupport', lemmy: 'mentalhealth', strict: true },
];

const TOPIC_WORDS: Record<FeedTopic, RegExp> = {
  stress: /\b(anxiet|stress|panic|overwhelm|burnout|worry|nervous|depress|can't cope|cannot cope|heavy|exhausted)\b/i,
  relationships: /\b(relationship|partner|boyfriend|girlfriend|break-?up|dating|spouse|husband|wife|text him|text her|ex)\b/i,
  work: /\b(job|work|boss|career|laid off|layoff|office|manager|shift|interview|colleague)\b/i,
  studies: /\b(stud(y|ies|ying)|exam|school|college|class|homework|student|degree|grade|syllabus|assignment|university)\b/i,
  family: /\b(family|parent|mom|dad|mother|father|sibling|brother|sister|kid|child|son|daughter)\b/i,
  alone: /\b(lonely|alone|no friends|friendless|isolated|no one|nobody)\b/i,
  grief: /\b(grief|died|death|loss|funeral|passed away|mourning|miss (him|her|them))\b/i,
};

const SAATHI: Record<FeedTopic, { feature: string; view: FeedView; text: string; steps: string[] }> = {
  stress: {
    feature: 'Listen · Noor',
    view: 'connect',
    text: 'Noor is the slower-pace companion. A Seeker can open Listen and start a quiet chat when the day is too loud, or walk a guided exercise one step at a time.',
    steps: [
      'Name one feeling in the body, not the whole week.',
      'Give the next ten minutes a small job: water, a window, or one page.',
      'When you want company at a slower pace, sit with Noor on Listen.',
    ],
  },
  relationships: {
    feature: 'Two chairs',
    view: 'chairs',
    text: 'Practise the first true sentence in Two chairs before you send it. Mira, on Listen, sits with relationship conversations.',
    steps: [
      'Write the long version where no one else can see it.',
      'Say only the first true sentence out loud, then stop.',
      'Rehearse that sentence in Two chairs, and talk the rest through with Mira on Listen.',
    ],
  },
  work: {
    feature: 'Listen · Ari',
    view: 'connect',
    text: 'Ari is the work-and-change companion. A Seeker can talk the shift through on Listen, then leave the next task for a time you name.',
    steps: [
      'Finish the task already in your hands before you pick up a new one.',
      'Name a start time for the rest, and leave the desk when that time is later.',
      'Talk the change through with Ari on Listen.',
    ],
  },
  studies: {
    feature: 'Guided exercises',
    view: 'activities',
    text: 'Start with one page, not the whole syllabus. Guided exercises break that into steps. Ari on Listen can sit with study pressure too.',
    steps: [
      'Circle one page or one problem, not the syllabus.',
      'Set a ten-minute start, then decide whether to continue.',
      'If the page will not open, use a guided exercise, or sit with Ari on Listen.',
    ],
  },
  family: {
    feature: 'Listen · Tara',
    view: 'connect',
    text: 'Tara sits with family and belonging. A Seeker can also bring the same theme into a Peer Circle when they want more than one person in the room.',
    steps: [
      'Say the first true sentence, not the whole family history.',
      'Let the room stay tense. The sentence can still be true.',
      'Sit with Tara on Listen, or bring it to a family circle when you want peers.',
    ],
  },
  alone: {
    feature: 'Peer Circles',
    view: 'circles',
    text: 'A circle is people with a similar lived day. Listen is there when the circle is quiet and you still want one companion.',
    steps: [
      'Send one plain line to someone safe, or write it down if no one is free.',
      'Do not wait for the perfect words.',
      'Join a Peer Circle on this page, and use Listen if you want a single companion.',
    ],
  },
  grief: {
    feature: 'Peer Circles',
    view: 'circles',
    text: 'Grief does not need a tidy ending. A Peer Circle is a place to say the name. Tara on Listen can sit with belonging when a circle feels like too many people.',
    steps: [
      'Let two feelings share the same day.',
      'Do one small ordinary thing if you can, then stop.',
      'Say who you miss in a circle, without calling the feeling a failure.',
    ],
  },
};

const UA = 'web:saathi-circles:1.0';
const TTL_MS = 30_000;
const FEED_NOTE = 'Public stories about stress, relationships, work, study, family, and feeling alone. Saathi adds one small step you can try. A note you write stays in this browser.';

let cache: { at: number; payload: CommunityFeed } | null = null;

function cleanText(value: string): string {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#>*_`~]/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function excerptOf(body: string, title: string): string {
  const text = cleanText(body);
  if (text.length >= 40) {
    return text.length > 420 ? `${text.slice(0, 417).trim()}…` : text;
  }
  const named = cleanText(title);
  return named
    ? `Someone put this in public: “${named}”. The rest stays on the original page.`
    : 'Someone shared this in public. The rest stays on the original page.';
}

function blocked(title: string, body: string): boolean {
  const blob = `${title}\n${body}`;
  if (/\b(kill myself|killing myself|end my life|want to die|suicide|self-harm|self harm|cut myself)\b/i.test(blob)) return true;
  if (/\b\d+\s*mg\b|\b(adderall|vyvanse|xanax|dosage|how many pills|overdose)\b/i.test(blob)) return true;
  const minor = /\b(kid|kids|child|children|minor|underage|toddler|kindergarten)\b/i.test(blob);
  const sexual = /\b(private|privates|nude|naked|sex|sexual|porn|molest|groom)\b/i.test(blob);
  return minor && sexual;
}

function skipShape(title: string, body: string): boolean {
  if (/welcome|moderator|this community is for|safety planning|hotlines|important resources|volunteer/i.test(title)) return true;
  if (/\b(study finds|researchers found|administration proposes|seeking remote|retracted)\b/i.test(title)) return true;
  if (title.trim().length < 8 && cleanText(body).length < 40) return true;
  return false;
}

export function toFeedItem(post: Incoming): FeedItem | null {
  const title = cleanText(post.title).slice(0, 160);
  const body = post.body || '';
  if (!title || post.nsfw) return null;
  if (blocked(title, body) || skipShape(title, body)) return null;
  const blob = `${title} ${cleanText(body)}`;
  if (post.strict && !TOPIC_WORDS[post.topic].test(blob)) return null;
  const guide = SAATHI[post.topic];
  return {
    id: post.id,
    topic: post.topic,
    topicLabel: post.topicLabel,
    source: post.source,
    sourceLabel: post.sourceLabel,
    title,
    excerpt: excerptOf(body, title),
    url: post.url,
    publishedAt: post.publishedAt,
    steps: guide.steps,
    saathi: { feature: guide.feature, view: guide.view, text: guide.text },
  };
}

function pick(items: FeedItem[]): FeedItem[] {
  const ordered = [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const redditFirst = [
    ...ordered.filter(item => item.source === 'reddit'),
    ...ordered.filter(item => item.source !== 'reddit'),
  ];
  const chosen: FeedItem[] = [];
  const seen = new Set<string>();
  function take(item: FeedItem, perTopic: number) {
    const key = item.title.toLowerCase();
    if (seen.has(key)) return;
    const count = chosen.filter(current => current.topic === item.topic).length;
    if (count >= perTopic) return;
    chosen.push(item);
    seen.add(key);
  }
  for (const item of redditFirst) take(item, 1);
  for (const item of redditFirst) {
    if (chosen.length >= 8) break;
    take(item, 2);
  }
  return chosen.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

async function readJson(url: string, timeoutMs: number): Promise<unknown | null> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    const type = response.headers.get('content-type') || '';
    if (!type.includes('json') && !type.includes('javascript')) {
      const text = await response.text();
      if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) return null;
      return JSON.parse(text) as unknown;
    }
    return await response.json() as unknown;
  } catch {
    return null;
  }
}

function redditPosts(lane: Lane, payload: unknown): Incoming[] {
  const children = (payload as { data?: { children?: Array<{ data?: Record<string, unknown> }> } })?.data?.children || [];
  return children.map(child => {
    const data = child.data || {};
    const id = String(data.id || '');
    const permalink = String(data.permalink || '');
    return {
      id: `reddit-${id}`,
      title: String(data.title || ''),
      body: String(data.selftext || ''),
      url: permalink ? `https://www.reddit.com${permalink}` : '',
      publishedAt: new Date(Number(data.created_utc || 0) * 1000).toISOString(),
      nsfw: Boolean(data.over_18),
      source: 'reddit' as const,
      sourceLabel: `Reddit · r/${lane.reddit}`,
      topic: lane.topic,
      topicLabel: lane.label,
      strict: lane.strict,
    };
  }).filter(item => item.id !== 'reddit-');
}

function lemmyPosts(lane: Lane, payload: unknown): Incoming[] {
  const posts = (payload as { posts?: Array<{ post?: Record<string, unknown> }> })?.posts || [];
  return posts.map(entry => {
    const post = entry.post || {};
    const id = String(post.id || '');
    const ap = String(post.ap_id || '');
    return {
      id: `community-${lane.lemmy}-${id}`,
      title: String(post.name || ''),
      body: String(post.body || ''),
      url: ap || (id ? `https://lemmy.world/post/${id}` : ''),
      publishedAt: String(post.published || new Date().toISOString()),
      nsfw: Boolean(post.nsfw),
      source: 'community' as const,
      sourceLabel: `Lemmy · ${lane.lemmy}`,
      topic: lane.topic,
      topicLabel: lane.label,
      strict: lane.strict,
    };
  }).filter(item => item.id !== `community-${lane.lemmy}-`);
}

function redditCredentials(): { id: string; secret: string } | null {
  let fromBinding: { REDDIT_CLIENT_ID?: string; REDDIT_CLIENT_SECRET?: string } = {};
  try {
    fromBinding = (env as { REDDIT_CLIENT_ID?: string; REDDIT_CLIENT_SECRET?: string }) || {};
  } catch {
    fromBinding = {};
  }
  const fromProcess = typeof process !== 'undefined' ? process.env : undefined;
  const id = fromBinding.REDDIT_CLIENT_ID || fromProcess?.REDDIT_CLIENT_ID || '';
  const secret = fromBinding.REDDIT_CLIENT_SECRET || fromProcess?.REDDIT_CLIENT_SECRET || '';
  if (!id || !secret) return null;
  return { id, secret };
}

async function redditToken(): Promise<string | null> {
  const creds = redditCredentials();
  if (!creds) return null;
  try {
    const response = await fetch('https://www.reddit.com/api/v1/access_token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${creds.id}:${creds.secret}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': UA,
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = await response.json() as { access_token?: string };
    return data.access_token || null;
  } catch {
    return null;
  }
}

async function redditListing(subreddit: string, token: string | null): Promise<unknown | null> {
  if (token) {
    try {
      const response = await fetch(`https://oauth.reddit.com/r/${encodeURIComponent(subreddit)}/new?limit=10&raw_json=1`, {
        headers: { Authorization: `Bearer ${token}`, 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) return await response.json() as unknown;
    } catch {
      /* public listing is the other door */
    }
  }
  return readJson(`https://www.reddit.com/r/${encodeURIComponent(subreddit)}/new.json?limit=10&raw_json=1`, 7000);
}

async function loadFresh(): Promise<CommunityFeed> {
  const token = await redditToken();
  const withheld = { count: 0 };

  const communityBatches = await Promise.all(LANES.map(async lane => {
    const payload = await readJson(
      `https://lemmy.world/api/v3/post/list?community_name=${encodeURIComponent(lane.lemmy)}&sort=New&limit=12`,
      8000,
    );
    return lemmyPosts(lane, payload).map(post => {
      const item = toFeedItem(post);
      if (!item && blocked(post.title, post.body)) withheld.count += 1;
      return item;
    });
  }));

  const firstListing = await redditListing(LANES[0].reddit, token);
  const restListings = firstListing
    ? await Promise.all(LANES.slice(1).map(lane => redditListing(lane.reddit, token)))
    : [];
  const redditBatches = [firstListing, ...restListings].map((payload, index) => {
    return redditPosts(LANES[index], payload).map(post => {
      const item = toFeedItem(post);
      if (!item && blocked(post.title, post.body)) withheld.count += 1;
      return item;
    });
  });

  const items = pick(
    [...communityBatches, ...redditBatches].flat().filter((item): item is FeedItem => Boolean(item)),
  );
  const redditCount = items.filter(item => item.source === 'reddit').length;
  const sources = {
    reddit: redditCount ? 'ok' as const : 'empty' as const,
    quora: 'blocked' as const,
    communities: items.some(item => item.source === 'community') ? 'ok' as const : 'empty' as const,
  };
  const note = FEED_NOTE;

  return {
    updatedAt: new Date().toISOString(),
    sources,
    note,
    withheld: withheld.count,
    items,
  };
}

export async function loadCommunityFeed(force = false): Promise<CommunityFeed> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) return cache.payload;
  const payload = await loadFresh();
  cache = { at: Date.now(), payload };
  return payload;
}
