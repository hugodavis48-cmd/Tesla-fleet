// Keeps bearer authentication tokens strictly in JS runtime memory rather than localStorage/sessionStorage.
let inMemorySessionToken: string | null = null;

export function getMemorySessionToken(): string | null {
  return inMemorySessionToken;
}

export function setMemorySessionToken(token: string | null): void {
  inMemorySessionToken = token && typeof token === 'string' && token.trim() ? token.trim() : null;
}
