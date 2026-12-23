import type { Session } from '@freecrawl/auth/types';

/**
 * This worker has one user. The web app, API keys and MCP OAuth all act as this
 * id, so the Logs page shows all of their requests.
 */
export const OWNER_ID = 'owner';

export function ownerSession(sessionId: string): Session {
  const now = new Date();
  return {
    session: {
      id: sessionId,
      createdAt: now,
      updatedAt: now,
      userId: OWNER_ID,
      expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
      token: sessionId,
      ipAddress: null,
      userAgent: null,
      impersonatedBy: null,
      activeOrganizationId: null,
    },
    user: {
      id: OWNER_ID,
      createdAt: now,
      updatedAt: now,
      email: '',
      emailVerified: false,
      name: OWNER_ID,
      image: null,
      banned: null,
    },
  };
}
