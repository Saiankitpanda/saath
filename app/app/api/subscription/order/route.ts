import { user, json, fail, sameOrigin, body } from '@/lib/server/http';
import { z } from 'zod';
import { createSeekerOrder, SEEKER_PLAN } from '@/lib/server/razorpay';
import { readSeekerSubscription } from '@/lib/server/subscription-store';

const orderSchema = z.object({
  amount: z.number().int().min(1).max(100000).optional(),
});

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await user();
    const current = await readSeekerSubscription(actor.userId);
    const data = await body(request, orderSchema);
    const paise = data.amount ? data.amount * 100 : SEEKER_PLAN.amount;
    if (!data.amount && current.active) {
      return json({ alreadyActive: true, currentPeriodEnd: current.currentPeriodEnd, name: SEEKER_PLAN.name });
    }
    const order = await createSeekerOrder(`seeker-${actor.userId.slice(0, 12)}-${Date.now()}`, paise);
    return json({ ...order, name: SEEKER_PLAN.name, alreadyActive: false }, 201);
  } catch (error) {
    return fail(error);
  }
}
