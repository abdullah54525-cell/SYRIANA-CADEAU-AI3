// Biometric (passkey-style) quick sign-in for the customer app.
//
// The browser's platform authenticator (Face ID / Touch ID / Windows Hello / device PIN)
// is used as a real cryptographic gate: we ask it for a WebAuthn credential and use the
// PRF extension output as the key material for AES-GCM. The customer's password is stored
// on this device only, encrypted with that key, so it cannot be read without a successful
// biometric check on the same device.

const STORAGE_PREFIX = 'sc_bio_';
const RP_NAME = 'SYRIANA CADEAU';

export interface StoredBiometric {
  uid: string;
  email: string;
  credentialId: string;
  salt: string;
  iv: string;
  ciphertext: string;
  createdAt: number;
}

interface PrfExtensionResults {
  prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } };
}

const toBase64 = (buffer: ArrayBuffer | Uint8Array): string => {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

const fromBase64 = (value: string): Uint8Array => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
};

export function isBiometricSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials?.create === 'function'
  );
}

export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isBiometricSupported()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

function listStored(): StoredBiometric[] {
  const entries: StoredBiometric[] = [];
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(STORAGE_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as StoredBiometric;
      if (parsed?.credentialId && parsed?.ciphertext) entries.push(parsed);
    }
  } catch {
    // ignore malformed storage
  }
  return entries.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function getSavedBiometric(): StoredBiometric | null {
  return listStored()[0] || null;
}

async function deriveKey(prfOutput: ArrayBuffer, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', prfOutput, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: salt as unknown as BufferSource, info: new TextEncoder().encode('syriana-cadeau-biometric') },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function enableBiometric(params: {
  uid: string;
  email: string;
  password: string;
}): Promise<void> {
  if (!(await isPlatformAuthenticatorAvailable())) {
    throw new Error('هذا الجهاز لا يدعم الدخول بالبصمة أو الوجه.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: RP_NAME },
      user: { id: userId, name: params.email, displayName: params.email },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
      extensions: { prf: { eval: { first: salt } } } as unknown as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;

  if (!credential) throw new Error('لم يتم إنشاء مفتاح البصمة.');
  const extensionResults = credential.getClientExtensionResults() as PrfExtensionResults;
  const prfFromCreate = extensionResults.prf?.results?.first;

  let prfOutput = prfFromCreate;
  if (!prfOutput) {
    // Some authenticators only return PRF output on assertion, so ask once now.
    prfOutput = await getPrfOutput(credential.rawId, salt);
  }
  if (!prfOutput) {
    throw new Error('جهازك لا يدعم المفتاح الآمن للبصمة (PRF). استخدم البريد وكلمة المرور.');
  }

  const key = await deriveKey(prfOutput, salt);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(params.password);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    encoded
  );

  const record: StoredBiometric = {
    uid: params.uid,
    email: params.email,
    credentialId: toBase64(credential.rawId),
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(ciphertext),
    createdAt: Date.now(),
  };
  localStorage.setItem(`${STORAGE_PREFIX}${params.uid}`, JSON.stringify(record));
}

async function getPrfOutput(
  credentialId: ArrayBuffer | Uint8Array,
  salt: Uint8Array
): Promise<ArrayBuffer | undefined> {
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rpId: window.location.hostname,
      allowCredentials: [{ id: (credentialId as ArrayBuffer), type: 'public-key' }],
      userVerification: 'required',
      timeout: 60000,
      extensions: { prf: { eval: { first: salt } } } as unknown as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  if (!assertion) return undefined;
  const results = assertion.getClientExtensionResults() as PrfExtensionResults;
  return results.prf?.results?.first;
}

export async function unlockWithBiometric(): Promise<{ email: string; password: string; uid: string }> {
  const stored = getSavedBiometric();
  if (!stored) throw new Error('لا يوجد دخول سريع محفوظ على هذا الجهاز.');
  const salt = fromBase64(stored.salt);
  const credentialId = fromBase64(stored.credentialId);
  const prfOutput = await getPrfOutput(credentialId, salt);
  if (!prfOutput) throw new Error('تعذر التحقق من البصمة على هذا الجهاز.');
  const key = await deriveKey(prfOutput, salt);
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(stored.iv) as unknown as BufferSource },
    key,
    fromBase64(stored.ciphertext) as unknown as BufferSource
  );
  return { email: stored.email, password: new TextDecoder().decode(plain), uid: stored.uid };
}

export function disableBiometric(uid?: string): void {
  const stored = getSavedBiometric();
  const target = uid || stored?.uid;
  if (target) localStorage.removeItem(`${STORAGE_PREFIX}${target}`);
}
