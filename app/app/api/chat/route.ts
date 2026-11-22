import { NextResponse } from 'next/server';
import { createServices } from '@/lib/server/compose';
import { user, HttpError } from '@/lib/server/http';
import { appendChatMessage, listChatMessages } from '@/lib/server/chat-service';

function practiceKey(userId: string, requestId: string) {
  if (requestId.startsWith('ai-dm-') || requestId.startsWith('guest-')) return `${userId}:${requestId}`;
  return null;
}

async function chatKey(userId: string, requestId: string) {
  const practice = practiceKey(userId, requestId);
  if (practice) return practice;
  const visit = await createServices().requests.forParticipant(userId, requestId);
  if (!visit || visit.status === 'declined' || visit.status === 'cancelled' || visit.status === 'expired') {
    throw new HttpError(403, 'This chat belongs to the two people on the visit.');
  }
  return requestId;
}

export async function GET(request: Request) {
  try {
    const actor = await user();
    const requestId = new URL(request.url).searchParams.get('requestId');
    if (!requestId) {
      return NextResponse.json({ error: 'requestId is required' }, { status: 400 });
    }
    const messages = await listChatMessages(await chatKey(actor.userId, requestId));
    return NextResponse.json({ success: true, currentUserId: actor.userId, messages });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 401;
    return NextResponse.json({ error: (error as Error).message || 'Authentication required' }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const actor = await user();
    const body = (await request.json()) as { requestId?: string; text?: string };
    const { requestId, text } = body || {};
    if (!requestId || !text || !text.trim()) {
      return NextResponse.json({ error: 'requestId and message text are required' }, { status: 400 });
    }
    const message = await appendChatMessage(
      await chatKey(actor.userId, requestId),
      actor.userId,
      actor.displayName || 'User',
      text,
    );
    return NextResponse.json({ success: true, message }, { status: 201 });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 401;
    return NextResponse.json({ error: (error as Error).message || 'Failed to send message' }, { status });
  }
}
