/**
 * Deterministic 60-second rotating pass token for anti-share gym turnstiles.
 * Uses a keyed dual-round FNV-1a checksum and constant-time equality check so
 * the Kiosk can validate rotating tokens offline without bare predictable hashes.
 */

const WINDOW_SECONDS = 60;
const DEFAULT_PASS_SALT =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_QR_PASS_SALT) ||
  'PC-OFFLINE-GATE-V2';

function fnv1a(input: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function shortHash(input: string, salt: string = DEFAULT_PASS_SALT): string {
  const round1 = fnv1a(`${salt}:${input}`, 2166136261);
  const round2 = fnv1a(`${input}:${round1.toString(36)}:${salt}`, 0x9e3779b1);
  return (
    round1.toString(36).toUpperCase().padStart(4, '0').slice(0, 4) +
    round2.toString(36).toUpperCase().padStart(4, '0').slice(0, 4)
  );
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function getPassWindow(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / (WINDOW_SECONDS * 1000));
}

export function getSecondsRemainingInWindow(nowMs: number = Date.now()): number {
  const elapsed = Math.floor(nowMs / 1000) % WINDOW_SECONDS;
  return WINDOW_SECONDS - elapsed;
}

export function buildDynamicPassToken(
  code: string,
  nowMs: number = Date.now(),
  clubSalt?: string
): { token: string; secondsLeft: number; windowId: number } {
  const clean = (code || 'PULSECLUB').trim().toUpperCase();
  const windowId = getPassWindow(nowMs);
  const sig = shortHash(`PC:${clean}:${windowId}`, clubSalt || DEFAULT_PASS_SALT);
  return {
    token: `PC2:${clean}:${windowId}:${sig}`,
    secondsLeft: getSecondsRemainingInWindow(nowMs),
    windowId,
  };
}

/**
 * Validates either a rotating PC2 token (accepting current or immediately
 * previous 60s window for clock skew) or a raw member/card code (marked as static).
 */
export function parsePassInput(
  rawInput: string,
  nowMs: number = Date.now(),
  clubSalt?: string
): { valid: boolean; code: string; isDynamic: boolean; expired?: boolean } {
  const trimmed = rawInput.trim().toUpperCase();
  if (!trimmed) return { valid: false, code: '', isDynamic: false };

  if (trimmed.startsWith('PC2:')) {
    const parts = trimmed.split(':');
    if (parts.length !== 4) {
      return { valid: false, code: '', isDynamic: true };
    }
    const [, code, winStr, sig] = parts;
    const winNum = Number(winStr);
    if (!code || !Number.isFinite(winNum)) {
      return { valid: false, code: '', isDynamic: true };
    }
    const currentWin = getPassWindow(nowMs);
    const expectedSig = shortHash(
      `PC:${code}:${winNum}`,
      clubSalt || DEFAULT_PASS_SALT
    );
    if (!safeEqual(sig, expectedSig)) {
      return { valid: false, code, isDynamic: true };
    }
    if (Math.abs(currentWin - winNum) > 1) {
      return { valid: false, code, isDynamic: true, expired: true };
    }
    return { valid: true, code, isDynamic: true };
  }

  return { valid: true, code: trimmed, isDynamic: false };
}
