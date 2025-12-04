/**
 * Deposit proof generation helpers
 */

import { Noir } from "@noir-lang/noir_js";
import { DebugFileMap } from "@noir-lang/types";
import { UltraHonkBackend } from "@aztec/bb.js";
import { flattenFieldsAsArray } from "./proof";
import { getZKHonkCallData } from 'garaga';
import { encryptNote, computeCommitment } from './crypto';

// Import deposit circuit
import { bytecode as depositBytecode, abi as depositAbi } from "../assets/deposit.json";
import depositVkUrl from '../assets/deposit_vk/vk.bin?url';

/**
 * Generate deposit proof
 * @param amount - Amount to deposit
 * @param ownerAddress - Starknet wallet address (used as owner_pubkey)
 * @param vk - Verification key
 */
export async function generateDepositProof(
  amount: string,
  ownerAddress: string,
  vk: Uint8Array,
  pubKey: string
): Promise<{
  proof: Array<string>;
  commitment: string;
  ciphertext: string;
  secret: string;
}> {
  // Generate random secret for this note
  const secret = generateRandomSecret();

  // Use wallet address as owner_pubkey
  const ownerPubkey = ownerAddress;

  // Compute commitment
  const commitment = await computeCommitment(amount, ownerPubkey, secret);

  // Prepare circuit inputs
  const input = {
    owner_pubkey: ownerPubkey,
    secret: secret,
    amount: amount,
    commitment: commitment
  };

  console.log('Generating witness for deposit...', input);

  // Generate witness
  const noir = new Noir({
    bytecode: depositBytecode as any,
    abi: depositAbi as any,
    debug_symbols: '',
    file_map: {} as DebugFileMap
  });

  const execResult = await noir.execute(input);
  console.log('Witness generated:', execResult);

  // Generate proof
  console.log('Generating ZK proof...');
  const honk = new UltraHonkBackend(depositBytecode as any, { threads: 1 });
  const proofData = await honk.generateProof(execResult.witness, { starknetZK: true });
  honk.destroy();
  console.log('Proof generated:', proofData);

  // Prepare calldata for Starknet
  console.log('Preparing calldata...');
  const callData = getZKHonkCallData(
    proofData.proof,
    flattenFieldsAsArray(proofData.publicInputs),
    vk,
    1 // HonkFlavor.STARKNET
  );
  console.log('Calldata prepared:', callData);

  // Encrypt note using derived encryption public key
  // The pubKey here is the signature-derived public key, not the wallet's signing key
  const note = {
    amount: amount,
    owner_pubkey: ownerPubkey,
    secret: secret
  };
  const ciphertext = encryptNote(note, pubKey);

  return {
    proof: callData.slice(1).map(x => x.toString()),
    commitment: commitment,
    ciphertext: ciphertext,
    secret: secret  // Return secret to save with note
  };
}

/**
 * Generate a random secret for note
 * Must be within BN254 field modulus
 */
function generateRandomSecret(): string {
  // BN254 field modulus (same as Fr.MODULUS in circomlibjs)
  const BN254_MODULUS = BigInt('21888242871839275222246405745257275088548364400416034343698204186575808495617');

  // Generate random 31 bytes (248 bits) to ensure we're below the modulus
  const bytes = new Uint8Array(31);
  crypto.getRandomValues(bytes);

  // Convert to bigint
  let secret = BigInt(0);
  for (let i = 0; i < bytes.length; i++) {
    secret = (secret << BigInt(8)) | BigInt(bytes[i]);
  }

  // Additional safety check: ensure secret is within field
  secret = secret % BN254_MODULUS;

  return '0x' + secret.toString(16);
}

/**
 * Load deposit verification key
 */
export async function loadDepositVk(): Promise<Uint8Array> {
  const response = await fetch(depositVkUrl);
  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}
