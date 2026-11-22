import { user, json, fail } from '@/lib/server/http';
import { SEEKER_PLAN, razorpayConfig } from '@/lib/server/razorpay';
import { readSeekerSubscription } from '@/lib/server/subscription-store';

export async function GET() {
  try {
    const actor = await user();
    const subscription = await readSeekerSubscription(actor.userId);
    const payments = razorpayConfig();
    return json({
      ...subscription,
      amount: SEEKER_PLAN.amount,
      currency: SEEKER_PLAN.currency,
      name: SEEKER_PLAN.name,
      paymentsConfigured: payments.configured,
    });
  } catch (error) {
    return fail(error);
  }
}
