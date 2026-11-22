import { z } from 'zod';
import { user, json, fail, sameOrigin, body } from '@/lib/server/http';
import { AppError } from '@/lib/application/errors';
import { verifyRazorpaySignature } from '@/lib/server/razorpay';
import { saveSeekerSubscription } from '@/lib/server/subscription-store';

const schema = z.object({
  razorpay_order_id: z.string().trim().min(1).max(80),
  razorpay_payment_id: z.string().trim().min(1).max(80),
  razorpay_signature: z.string().trim().min(1).max(200),
});

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await user();
    const payment = await body(request, schema);
    const valid = await verifyRazorpaySignature(
      payment.razorpay_order_id,
      payment.razorpay_payment_id,
      payment.razorpay_signature,
    );
    if (!valid) throw new AppError(400, 'Razorpay could not confirm this payment.');
    return json(await saveSeekerSubscription(actor.userId, payment.razorpay_order_id, payment.razorpay_payment_id));
  } catch (error) {
    return fail(error);
  }
}
