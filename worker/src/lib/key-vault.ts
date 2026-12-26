/**
 * Encrypts API keys at rest, so the web app can show them again. The encryption
 * key is derived from JWT_SECRET: whoever holds that can already sign tokens,
 * so reading the keys gives them nothing new. The key's id is authenticated
 * with it, which stops one row's value from being moved to another.
 */

const IV_BYTES = 12;
const encoder = new TextEncoder();

async function vaultKey(secret: string) {
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    'HKDF',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(),
      info: encoder.encode('freecrawl api key'),
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function sealKey(secret: string, id: string, key: string) {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(id) },
    await vaultKey(secret),
    encoder.encode(key),
  );
  return Buffer.concat([iv, new Uint8Array(sealed)]).toString('base64url');
}

/** Null when it cannot be decrypted, as after a change of JWT_SECRET. */
export async function openKey(secret: string, id: string, sealed: string) {
  const bytes = new Uint8Array(Buffer.from(sealed, 'base64url'));
  try {
    const key = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: bytes.slice(0, IV_BYTES),
        additionalData: encoder.encode(id),
      },
      await vaultKey(secret),
      bytes.slice(IV_BYTES),
    );
    return new TextDecoder().decode(key);
  } catch {
    return null;
  }
}
