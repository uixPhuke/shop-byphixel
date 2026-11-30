import type { NextRequest } from 'next/server';

export function appUrl(path: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  return new URL(path, baseUrl);
}

export function hasSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === appUrl('/').origin;
  } catch {
    return false;
  }
}
