/**
 * Deterministic 60-second rotating pass token for anti-share gym turnstiles.
 * Uses a compact FNV-1a checksum so the Kiosk can validate tokens offline.
 */

const WINDOW_SECONDS = 60;

function shortHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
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
  nowMs: number = Date.now()
): { token: string; secondsLeft: number; windowId: number } {
  const clean = (code || 'PULSECLUB').trim().toUpperCase();
  const windowId = getPassWindow(nowMs);
  const sig = shortHash(`PC:${clean}:${windowId}`);
  return {
    token: `PC1:${clean}:${windowId}:${sig}`,
    secondsLeft: getSecondsRemainingInWindow(nowMs),
    windowId,
  };
}

/**
 * Validates either a rotating token (accepting current or immediately previous 60s window
 * for clock skew) or a raw member/card code (marked as static).
 */
export function parsePassInput(
  rawInput: string,
  nowMs: number = Date.now()
): { valid: boolean; code: string; isDynamic: boolean; expired?: boolean } {
  const trimmed = rawInput.trim().toUpperCase();
  if (!trimmed) return { valid: false, code: '', isDynamic: false };

  if (trimmed.startsWith('PC1:')) {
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
    const expectedSig = shortHash(`PC:${code}:${winNum}`);
    if (sig !== expectedSig) {
      return { valid: false, code, isDynamic: true };
    }
    // Accept current window and 1 previous window (grace period up to 60s)
    if (Math.abs(currentWin - winNum) > 1) {
      return { valid: false, code, isDynamic: true, expired: true };
    }
    return { valid: true, code, isDynamic: true };
  }

  return { valid: true, code: trimmed, isDynamic: false };
}
