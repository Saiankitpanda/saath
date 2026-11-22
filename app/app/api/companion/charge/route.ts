import { z } from 'zod';
import { AppError } from '@/lib/application/errors';
import { readCompanionCharge, saveCompanionCharge } from '@/lib/server/companion-charge';
import { createServices } from '@/lib/server/compose';
import { user, json, fail, sameOrigin, body } from '@/lib/server/http';

const schema = z.object({
  amount: z.number().int().min(1).max(100000),
});

export async function GET() {
  try {
    const actor = await user();
    return json({ amount: await readCompanionCharge(actor.userId) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await user();
    const profile = await createServices().profiles.read(actor.userId);
    if (!profile.profile?.listenerEnrolled) {
      throw new AppError(403, 'Only a Companion can set a charge.', 'ROLE_REQUIRED');
    }
    const data = await body(request, schema);
    return json({ amount: await saveCompanionCharge(actor.userId, data.amount) });
  } catch (error) {
    return fail(error);
  }
}
