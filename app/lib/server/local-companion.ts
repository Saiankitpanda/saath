import type { ChatTurn, LanguageModel } from '../application/ports.ts';

function lastUserText(messages: ChatTurn[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === 'user' && messages[index].content.trim()) {
      return messages[index].content.trim();
    }
  }
  return '';
}

/** A reply when no live model key is configured. It listens and reflects. It does not invent a provider. */
export function localCompanionReply(text: string): string {
  const clean = text.trim();
  if (!clean) return 'I am here. Say as much or as little as you want.';
  if (/suicid|kill myself|end my life|want to die|self-harm|hurt myself/i.test(clean)) {
    return 'I am glad you said this, and I am not an emergency service. If you might act on it, contact local emergency help or someone who is with you now. You can also stay and tell me that you are safe.';
  }
  if (/[\u0900-\u097F]/.test(clean)) {
    return 'मैं सुन रही हूँ। जो आप कह रहे हैं, वह भारी लग रहा है। आराम से बताइए, इस समय सबसे ज़्यादा क्या महसूस हो रहा है?';
  }
  if (/anxious|anxiety|nervous|scared|panic|overwhelmed|stress|tension/i.test(clean)) {
    return 'That weight makes sense. You do not have to solve all of it in this moment. What is the one part that feels loudest right now?';
  }
  if (/lonely|alone|nobody|isolated/i.test(clean)) {
    return 'Being unseen hurts, even when people are nearby. I am here with what you just said. What brought this feeling up?';
  }
  if (/family|parents|mom|dad|partner|relationship/i.test(clean)) {
    return 'Love and expectation can sit in the same place, and that split is exhausting. What is the hardest part to say to them?';
  }
  if (/practice|rehearse|say to|confront|boundary|tell him|tell her|tell them/i.test(clean)) {
    return 'We can practise the words here. This is a fictional chair, not the real person. Who is the conversation with, and what is the one honest line you want them to hear?';
  }
  return 'I heard you. Thank you for putting it into words. What feels most important to stay with for a moment?';
}

export class LocalCompanionModel implements LanguageModel {
  configured() {
    return true;
  }

  async complete(input: { messages: ChatTurn[] }): Promise<string> {
    return localCompanionReply(lastUserText(input.messages));
  }
}
