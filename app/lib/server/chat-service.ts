import { env } from 'cloudflare:workers';
import { AppError } from '../application/errors';

export type ChatMessage = {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  text: string;
  at: string;
};

type SqlStatement = {
  bind(...values: unknown[]): SqlStatement;
  all<T>(): Promise<{ results?: T[] }>;
  run(): Promise<unknown>;
};

type SqlDatabase = {
  prepare(query: string): SqlStatement;
};

type ChatRow = {
  id: string;
  request_id: string;
  sender_id: string;
  sender_name: string;
  text: string;
  at: string;
};

let tableReady: Promise<void> | null = null;

function database() {
  const db = (env as { DB?: SqlDatabase }).DB;
  if (!db) throw new AppError(503, 'Chat needs the local database.');
  return db;
}

function ensureTable() {
  if (!tableReady) {
    tableReady = database().prepare(`CREATE TABLE IF NOT EXISTS chat_messages (
      id text PRIMARY KEY NOT NULL,
      request_id text NOT NULL,
      sender_id text NOT NULL,
      sender_name text NOT NULL,
      text text NOT NULL,
      at text NOT NULL
    )`).run().then(() => database().prepare(
      'CREATE INDEX IF NOT EXISTS chat_request_idx ON chat_messages (request_id)',
    ).run()).then(() => undefined).catch(error => {
      tableReady = null;
      throw error;
    });
  }
  return tableReady;
}

function asMessage(row: ChatRow): ChatMessage {
  return {
    id: row.id,
    requestId: row.request_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    text: row.text,
    at: row.at,
  };
}

export async function listChatMessages(requestId: string): Promise<ChatMessage[]> {
  await ensureTable();
  const result = await database().prepare(
    'SELECT id, request_id, sender_id, sender_name, text, at FROM chat_messages WHERE request_id = ? ORDER BY at ASC LIMIT 200',
  ).bind(requestId).all<ChatRow>();
  return (result.results || []).map(asMessage);
}

export async function appendChatMessage(
  requestId: string,
  senderId: string,
  senderName: string,
  text: string,
): Promise<ChatMessage> {
  await ensureTable();
  const message: ChatMessage = {
    id: crypto.randomUUID(),
    requestId,
    senderId,
    senderName,
    text: text.trim().slice(0, 1000),
    at: new Date().toISOString(),
  };
  await database().prepare(
    'INSERT INTO chat_messages (id, request_id, sender_id, sender_name, text, at) VALUES (?, ?, ?, ?, ?, ?)',
  ).bind(message.id, message.requestId, message.senderId, message.senderName, message.text, message.at).run();
  return message;
}
