import { env } from 'cloudflare:workers';
import { AppError } from '../application/errors';
import { SEEKER_PLAN } from './razorpay';

type SqlStatement = {
  bind(...values: unknown[]): SqlStatement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};

type SqlDatabase = {
  prepare(query: string): SqlStatement;
};

type SubscriptionRow = {
  owner_id: string;
  plan: string;
  status: string;
  order_id: string;
  payment_id: string;
  current_period_end: string;
  updated_at: string;
};

export type SeekerSubscription = {
  active: boolean;
  plan: string | null;
  currentPeriodEnd: string | null;
};

let tableReady: Promise<void> | null = null;

function database() {
  const db = (env as { DB?: SqlDatabase }).DB;
  if (!db) throw new AppError(503, 'The subscription record needs the local database.');
  return db;
}

function ensureTable() {
  if (!tableReady) {
    tableReady = database().prepare(`CREATE TABLE IF NOT EXISTS seeker_subscriptions (
      owner_id text PRIMARY KEY NOT NULL,
      plan text NOT NULL,
      status text NOT NULL,
      order_id text NOT NULL,
      payment_id text NOT NULL,
      current_period_end text NOT NULL,
      updated_at text NOT NULL
    )`).run().then(() => undefined).catch(error => {
      tableReady = null;
      throw error;
    });
  }
  return tableReady;
}

function asPublic(row: SubscriptionRow | null): SeekerSubscription {
  if (!row || row.status !== 'active') return { active: false, plan: null, currentPeriodEnd: null };
  const active = Date.parse(row.current_period_end) > Date.now();
  return {
    active,
    plan: active ? row.plan : null,
    currentPeriodEnd: active ? row.current_period_end : null,
  };
}

export async function readSeekerSubscription(ownerId: string): Promise<SeekerSubscription> {
  await ensureTable();
  const row = await database().prepare(
    'SELECT owner_id, plan, status, order_id, payment_id, current_period_end, updated_at FROM seeker_subscriptions WHERE owner_id = ?',
  ).bind(ownerId).first<SubscriptionRow>();
  return asPublic(row);
}

export async function saveSeekerSubscription(ownerId: string, orderId: string, paymentId: string) {
  await ensureTable();
  const ends = new Date(Date.now() + SEEKER_PLAN.days * 24 * 60 * 60 * 1000).toISOString();
  const updated = new Date().toISOString();
  await database().prepare(`INSERT INTO seeker_subscriptions
      (owner_id, plan, status, order_id, payment_id, current_period_end, updated_at)
      VALUES (?, ?, 'active', ?, ?, ?, ?)
      ON CONFLICT(owner_id) DO UPDATE SET
        plan = excluded.plan,
        status = 'active',
        order_id = excluded.order_id,
        payment_id = excluded.payment_id,
        current_period_end = excluded.current_period_end,
        updated_at = excluded.updated_at`).bind(
    ownerId,
    SEEKER_PLAN.id,
    orderId,
    paymentId,
    ends,
    updated,
  ).run();
  return { active: true, plan: SEEKER_PLAN.id, currentPeriodEnd: ends };
}

export async function requireSeekerSubscription(ownerId: string, activeRole: string | undefined) {
  if (activeRole === 'listener') return;
  const subscription = await readSeekerSubscription(ownerId);
  if (!subscription.active) {
    throw new AppError(402, 'Subscribe to the Seeker month before asking a companion to sit.', 'SUBSCRIPTION_REQUIRED');
  }
}
