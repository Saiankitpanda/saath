import { env } from 'cloudflare:workers';
import { AppError } from '../application/errors';

type SqlStatement = {
  bind(...values: unknown[]): SqlStatement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
};

type SqlDatabase = {
  prepare(query: string): SqlStatement;
};

type ChargeRow = { amount: number };

let tableReady: Promise<void> | null = null;

function database() {
  const db = (env as { DB?: SqlDatabase }).DB;
  if (!db) throw new AppError(503, 'Companion charges need the local database.');
  return db;
}

function ensureTable() {
  if (!tableReady) {
    tableReady = database().prepare(`CREATE TABLE IF NOT EXISTS companion_charges (
      owner_id text PRIMARY KEY NOT NULL,
      amount integer NOT NULL,
      updated_at text NOT NULL
    )`).run().then(() => undefined).catch(error => {
      tableReady = null;
      throw error;
    });
  }
  return tableReady;
}

export async function readCompanionCharge(userId: string): Promise<number | null> {
  await ensureTable();
  const row = await database().prepare(
    'SELECT amount FROM companion_charges WHERE owner_id = ?',
  ).bind(userId).first<ChargeRow>();
  return typeof row?.amount === 'number' ? row.amount : null;
}

export async function readCompanionCharges(userIds: string[]): Promise<Map<string, number>> {
  const charges = new Map<string, number>();
  for (const userId of userIds) {
    const amount = await readCompanionCharge(userId);
    if (amount != null) charges.set(userId, amount);
  }
  return charges;
}

export async function saveCompanionCharge(userId: string, amount: number) {
  await ensureTable();
  const updated = new Date().toISOString();
  await database().prepare(`INSERT INTO companion_charges (owner_id, amount, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(owner_id) DO UPDATE SET
        amount = excluded.amount,
        updated_at = excluded.updated_at`).bind(userId, amount, updated).run();
  return amount;
}
