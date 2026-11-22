import { user, json, fail } from '@/lib/server/http';
import { createServices } from '@/lib/server/compose';
import { readCompanionCharges } from '@/lib/server/companion-charge';

export async function GET() {
  try {
    await user();
    const rows = await createServices().profiles.listListeners();
    const charges = await readCompanionCharges(rows.map(row => row.ownerId));
    return json({
      companions: rows.map(row => ({
        id: row.ownerId,
        name: row.displayName || 'Companion',
        charge: charges.get(row.ownerId) ?? 199,
        pairingCode: row.pairingCode,
      })),
    });
  } catch (error) {
    return fail(error);
  }
}
