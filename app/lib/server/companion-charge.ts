import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), '.data');
const FILE_PATH = path.join(DATA_DIR, 'companion-charges.json');

let charges: Record<string, number> = {};
let loaded = false;

function ensureLoaded() {
  if (loaded) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(FILE_PATH)) charges = JSON.parse(fs.readFileSync(FILE_PATH, 'utf8')) as Record<string, number>;
  } catch {
    charges = {};
  }
  loaded = true;
}

function persist() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE_PATH, JSON.stringify(charges));
}

export function readCompanionCharge(userId: string): number | null {
  ensureLoaded();
  const amount = charges[userId];
  return typeof amount === 'number' ? amount : null;
}

export function saveCompanionCharge(userId: string, amount: number) {
  ensureLoaded();
  charges[userId] = amount;
  persist();
  return amount;
}
