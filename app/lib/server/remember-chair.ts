import { createServices } from './compose';

type SignedInUser = {
  id?: string;
  userId?: string;
  activeRole?: string;
  clientEnrolled?: boolean;
  listenerEnrolled?: boolean;
  displayName?: string;
  fullName?: string;
  pairingCode?: string | null;
  presence?: string;
};

/** Keep the chair they signed in with, so a refresh still faces the same way. */
export async function rememberSignedInChair<T extends SignedInUser>(userData: T): Promise<T> {
  const ownerId = userData.id || userData.userId;
  const activeRole = userData.activeRole === 'listener' || userData.activeRole === 'client'
    ? userData.activeRole
    : null;
  if (!ownerId || !activeRole) return userData;
  const listenerEnrolled = Boolean(userData.listenerEnrolled) || activeRole === 'listener';
  const clientEnrolled = Boolean(userData.clientEnrolled) || activeRole === 'client';
  try {
    const { profile } = await createServices().profiles.enroll(ownerId, {
      clientEnrolled,
      listenerEnrolled,
      activeRole,
      displayName: userData.displayName || userData.fullName || '',
    });
    return { ...userData, ...profile, id: ownerId };
  } catch {
    return userData;
  }
}
