const enc = new TextEncoder(), dec = new TextDecoder();

export function toB64(buf) {
  const b = new Uint8Array(buf); let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
export const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const urlSafe = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromUrlSafe = s => fromB64(s.replace(/-/g, '+').replace(/_/g, '/'));

export const newKey = () => urlSafe(toB64(crypto.getRandomValues(new Uint8Array(32))));
const importKey = k => crypto.subtle.importKey('raw', fromUrlSafe(k), 'AES-GCM', false, ['encrypt', 'decrypt']);

async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12)); // 每次都要換新的 iv
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { v: 1, iv: toB64(iv), ct: toB64(ct) };
}
async function open(key, box) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct));
  return JSON.parse(dec.decode(pt));
}
export const encryptWithKey = async (k, obj) => seal(await importKey(k), obj);
export const decryptWithKey = async (k, box) => open(await importKey(k), box);

async function passwordKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encryptWithPassword(password, obj) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: toB64(salt), ...await seal(await passwordKey(password, salt), obj) };
}
export const decryptWithPassword = async (password, box) => open(await passwordKey(password, fromB64(box.salt)), box);
