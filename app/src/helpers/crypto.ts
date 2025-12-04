/**
 * Crypto utilities for note encryption and Poseidon hashing
 */

import { Buffer } from 'buffer';

/**
 * Simple XOR encryption for demonstration purposes
 * In production, use proper encryption like ECIES
 *
 * Note: Since owner_pubkey is now the Starknet wallet address,
 * anyone can decrypt ciphertexts if needed. The privacy comes from
 * the nullifier mechanism, not from encryption.
 */
export function encryptNote(
  note: { amount: string; owner_pubkey: string; secret: string },
  ownerAddress: string
): string {
  const noteStr = JSON.stringify(note);
  const keyBigInt = BigInt(ownerAddress);

  // Convert string to bytes and XOR with key
  const encrypted: number[] = [];
  for (let i = 0; i < noteStr.length; i++) {
    const charCode = noteStr.charCodeAt(i);
    const keyByte = Number((keyBigInt >> BigInt(i % 32)) & BigInt(0xFF));
    encrypted.push(charCode ^ keyByte);
  }

  // Return as hex string
  return Buffer.from(encrypted).toString('hex');
}

/**
 * Decrypt note using owner address
 */
export function decryptNote(
  ciphertext: string,
  ownerAddress: string
): { amount: string; owner_pubkey: string; secret: string } | null {
  try {
    const keyBigInt = BigInt(ownerAddress);
    const encrypted = Buffer.from(ciphertext, 'hex');

    // XOR to decrypt
    const decrypted: number[] = [];
    for (let i = 0; i < encrypted.length; i++) {
      const keyByte = Number((keyBigInt >> BigInt(i % 32)) & BigInt(0xFF));
      decrypted.push(encrypted[i] ^ keyByte);
    }

    const noteStr = String.fromCharCode(...decrypted);
    return JSON.parse(noteStr);
  } catch (error) {
    console.error('Failed to decrypt note:', error);
    return null;
  }
}

/**
 * Compute Poseidon commitment
 * Note: This uses the Noir circuit format
 */
export function computeCommitment(
  amount: string,
  ownerPubkey: string,
  secret: string
): string {
  // This is a placeholder - in practice, you need to use the actual Poseidon hash
  // from the Noir circuit or a compatible library
  // For now, we'll use a simple hash as placeholder
  const input = `${amount}${ownerPubkey}${secret}`;
  const hash = simpleHash(input);
  return '0x' + hash.toString(16);
}

/**
 * Simple hash function (placeholder for Poseidon)
 * In production, use the actual Poseidon implementation from Noir/bb.js
 */
function simpleHash(input: string): bigint {
  let hash = BigInt(0);
  for (let i = 0; i < input.length; i++) {
    hash = (hash * BigInt(31) + BigInt(input.charCodeAt(i))) % BigInt(2) ** BigInt(252);
  }
  return hash;
}
