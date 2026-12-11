import crypto from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // unambiguous

function randomChars(length: number) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

export function generateInvitationCode() {
  // Format: BEMSA-XXXX-XXXX-XXXX
  const a = randomChars(4);
  const b = randomChars(4);
  const c = randomChars(4);
  return `BEMSA-${a}-${b}-${c}`;
}

export function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, '');
}

export function hashInvitationCode(code: string) {
  const pepper = process.env.CODE_HASH_PEPPER;
  if (!pepper) throw new Error('CODE_HASH_PEPPER is not configured on the server.');
  const normalized = normalizeCode(code);
  return crypto.createHash('sha256').update(`${pepper}:${normalized}`, 'utf8').digest('hex');
}

export function codePrefix(code: string) {
  const n = normalizeCode(code);
  return n.slice(0, 10); // "BEMSA-XXXX"
}

export function codeLast4(code: string) {
  const n = normalizeCode(code).replace(/-/g, '');
  return n.slice(-4);
}

export function generateReceiptNumber() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = randomChars(6);
  return `BEMSA-${ts}-${rand}`;
}
