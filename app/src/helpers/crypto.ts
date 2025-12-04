/**
 * Crypto utilities for note encryption and Poseidon hashing
 */

import { Buffer } from 'buffer';
import { buildPoseidon } from "circomlibjs";
import { encrypt, decrypt, PrivateKey, PublicKey } from 'eciesjs';

/**
 * Fixed message for signature-based key derivation
 * Users sign this message to generate their encryption keypair
 */
export const ENCRYPTION_SIGNATURE_MESSAGE = 'Generate encryption keys';


/**
 * Derive encryption keypair from Starknet wallet signature
 * This implements the signature-derived key approach for Web3 DApps
 *
 * @param signature - Starknet signature array (r, s components as bigints or strings)
 * @returns Object containing privateKey and publicKey as hex strings for encryption
 */
export async function deriveKeyPairFromSignature(
  signature: string[] | bigint[]
): Promise<{ privateKey: string; publicKey: string }> {
  // Convert signature components to a consistent format
  const sigString = signature.map(s => BigInt(s).toString(16).padStart(64, '0')).join('');

  // Hash the signature using SHA-256 to derive a seed
  const msgBuffer = Buffer.from(sigString, 'hex');
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashBytes = new Uint8Array(hashBuffer);

  // Use the hash as a secp256k1 private key (32 bytes)
  // eciesjs expects hex string without 0x prefix for PrivateKey
  const privateKeyHex = Buffer.from(hashBytes).toString('hex');

  // Derive public key using eciesjs
  const privateKey = PrivateKey.fromHex(privateKeyHex);
  const publicKey = privateKey.publicKey;

  return {
    privateKey: privateKey.toHex(),  // Returns hex without 0x prefix
    publicKey: publicKey.toHex(),    // Returns compressed public key hex
  };
}


/**
 * Encrypt note using recipient's public key (ECIES encryption)
 * @param note - The note to encrypt
 * @param pubKeyHex - The recipient's public key in hex format (with or without 0x prefix)
 * @returns Encrypted ciphertext as hex string
 */
export function encryptNote(
  note: { amount: string; owner_pubkey: string; secret: string },
  pubKeyHex: string
): string {
  const noteStr = JSON.stringify(note);
  const noteBytes = Buffer.from(noteStr, 'utf8');

  // Remove 0x prefix if present
  const cleanPubKey = pubKeyHex.startsWith('0x') ? pubKeyHex.slice(2) : pubKeyHex;

  // Parse public key and encrypt
  const recipientPublicKey = PublicKey.fromHex(cleanPubKey);
  const encrypted = encrypt(recipientPublicKey.toHex(), noteBytes);

  // Return as hex string
  return Buffer.from(encrypted).toString('hex');
}

/**
 * Decrypt note using private key (ECIES decryption)
 * @param ciphertext - The encrypted note as hex string
 * @param privateKeyHex - The private key used for decryption (with or without 0x prefix)
 * @returns Decrypted note object or null if decryption fails
 */
export function decryptNote(
  ciphertext: string,
  privateKeyHex: string
): { amount: string; owner_pubkey: string; secret: string } | null {
  try {
    // Remove 0x prefix if present
    const cleanPrivKey = privateKeyHex.startsWith('0x') ? privateKeyHex.slice(2) : privateKeyHex;
    const cleanCiphertext = ciphertext.startsWith('0x') ? ciphertext.slice(2) : ciphertext;

    // Convert hex to buffer
    const encryptedBuffer = Buffer.from(cleanCiphertext, 'hex');

    // Decrypt
    const decrypted = decrypt(cleanPrivKey, encryptedBuffer);

    // Parse JSON - decrypted is already a Buffer, convert to string
    return JSON.parse(Buffer.from(decrypted).toString('utf8'));
  } catch (e) {
    console.error("Decrypt failed", e);
    return null;
  }
}

/**
 * Compute Poseidon commitment using circomlibjs
 * This matches the Noir circuit: bn254::hash_3([amount, owner_pubkey, secret])
 * Compatible with Circom and Noir Poseidon implementations on BN254
 */
export async function computeCommitment(
  amount: string,
  ownerPubkey: string,
  secret: string
): Promise<string> {
  // Initialize Poseidon hash function
  const poseidon = await buildPoseidon();
  const F = poseidon.F;

  // Prepare inputs (convert to BigInt if they're strings with 0x prefix)
  const inputs = [
    BigInt(amount),
    BigInt(ownerPubkey),
    BigInt(secret)
  ];

  // Compute Poseidon hash with 3 inputs
  // This corresponds to Noir's bn254::hash_3([amount, owner_pubkey, secret])
  const hashBytes = poseidon(inputs);

  // Convert to decimal string format (Noir-compatible)
  const commitment = F.toObject(hashBytes).toString();

  // Return as hex string with 0x prefix
  return '0x' + BigInt(commitment).toString(16);
}
