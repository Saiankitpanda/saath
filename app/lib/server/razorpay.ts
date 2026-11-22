import { env } from 'cloudflare:workers';
import { AppError } from '../application/errors';

export const SEEKER_PLAN = {
  id: 'seeker-month',
  name: 'Seeker month',
  amount: 19900,
  currency: 'INR',
  days: 30,
} as const;

type RazorpayEnv = {
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
};

export function razorpayConfig() {
  let values: RazorpayEnv = {};
  try {
    values = (env as unknown as RazorpayEnv) || {};
  } catch {
    values = {};
  }
  const fromProcess = typeof process !== 'undefined' ? process.env : undefined;
  const keyId = values.RAZORPAY_KEY_ID || fromProcess?.RAZORPAY_KEY_ID || '';
  const keySecret = values.RAZORPAY_KEY_SECRET || fromProcess?.RAZORPAY_KEY_SECRET || '';
  return { keyId, keySecret, configured: Boolean(keyId.startsWith('rzp_') && keySecret) };
}

function authHeader() {
  const { keyId, keySecret, configured } = razorpayConfig();
  if (!configured) {
    throw new AppError(503, 'Razorpay is not ready on this server.', 'PAYMENTS_NOT_CONFIGURED');
  }
  return `Basic ${btoa(`${keyId}:${keySecret}`)}`;
}

export async function createSeekerOrder(receipt: string, amount = SEEKER_PLAN.amount) {
  const charge = [14900, 19900, 24900].includes(amount) ? amount : SEEKER_PLAN.amount;
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: charge,
      currency: SEEKER_PLAN.currency,
      receipt: receipt.slice(0, 40),
      notes: { plan: SEEKER_PLAN.id },
    }),
  });
  const data = await response.json() as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
  if (!response.ok || !data.id) {
    throw new AppError(502, data.error?.description || 'Razorpay could not open this order.');
  }
  return {
    orderId: data.id,
    amount: data.amount ?? charge,
    currency: data.currency ?? SEEKER_PLAN.currency,
    keyId: razorpayConfig().keyId,
  };
}

export async function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  const { keySecret } = razorpayConfig();
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(keySecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${orderId}|${paymentId}`));
  const expected = [...new Uint8Array(signed)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  if (expected.length !== signature.length) return false;
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= expected.charCodeAt(index) ^ signature.charCodeAt(index);
  }
  return mismatch === 0;
}
