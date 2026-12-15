import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  displayName?: string;
  emailVerified?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface CachedTokenEntry {
  user: AuthenticatedUser;
  expiresAt: number;
}

const tokenCache = new Map<string, CachedTokenEntry>();

function getFirebaseApiKey(): string {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error('firebase-applet-config.json is missing.');
  }
  const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { apiKey?: string };
  if (!raw.apiKey) {
    throw new Error('Firebase apiKey missing from firebase-applet-config.json.');
  }
  return raw.apiKey;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<AuthenticatedUser> {
  const tokenHash = crypto.createHash('sha256').update(idToken).digest('hex');
  const cached = tokenCache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const apiKey = getFirebaseApiKey();
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!response.ok) {
    throw new Error('Invalid or expired authentication token.');
  }

  const data = (await response.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      displayName?: string;
      emailVerified?: boolean;
    }>;
  };

  const fbUser = data.users?.[0];
  if (!fbUser?.localId) {
    throw new Error('Authentication token did not resolve to a valid user.');
  }

  const user: AuthenticatedUser = {
    uid: fbUser.localId,
    email: fbUser.email ?? '',
    displayName: fbUser.displayName,
    emailVerified: fbUser.emailVerified,
  };

  tokenCache.set(tokenHash, {
    user,
    expiresAt: Date.now() + 60_000,
  });

  if (tokenCache.size > 500) {
    const firstKey = tokenCache.keys().next().value;
    if (firstKey) tokenCache.delete(firstKey);
  }

  return user;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    req.user = await verifyFirebaseIdToken(token);
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Unable to verify authentication session.',
    });
  }
}
