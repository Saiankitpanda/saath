import { json } from '@/lib/server/http';
import { loadCommunityFeed, type FeedTopic } from '@/lib/server/community-feed';

const TOPICS = new Set<FeedTopic>(['stress', 'relationships', 'work', 'studies', 'family', 'alone', 'grief']);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const topic = url.searchParams.get('topic');
  const feed = await loadCommunityFeed(url.searchParams.get('fresh') === '1');
  if (topic && TOPICS.has(topic as FeedTopic)) {
    return json({ ...feed, items: feed.items.filter(item => item.topic === topic) });
  }
  return json(feed);
}
