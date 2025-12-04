/**
 * Test script to verify Poseidon commitment computation matches Noir circuit
 *
 * This corresponds to the test in circuit/deposit/src/main.nr:57-64
 */

import { buildPoseidon } from "circomlibjs";

async function testCommitment() {
  // Test values from circuit/deposit/src/main.nr:58-60
  const amount = BigInt("1000000000000000000");
  const owner_pubkey = BigInt("0x44c4aac32ccb5351ef6f70c08b472c794cee7501a6b88a2a1d76eb4038e7948");
  const secret = BigInt("678901");

  console.log('Test inputs:');
  console.log('  amount:', amount.toString());
  console.log('  owner_pubkey:', '0x' + owner_pubkey.toString(16));
  console.log('  secret:', secret.toString());
  console.log('');

  // Initialize Poseidon (circomlibjs)
  const poseidon = await buildPoseidon();
  const F = poseidon.F;

  // Compute Poseidon hash with 3 inputs
  const inputs = [amount, owner_pubkey, secret];
  const hashBytes = poseidon(inputs);

  // Convert to commitment
  const commitmentDecimal = F.toObject(hashBytes).toString();
  const commitmentHex = '0x' + BigInt(commitmentDecimal).toString(16);

  console.log('Computed commitment (using circomlibjs):');
  console.log('  decimal:', commitmentDecimal);
  console.log('  hex:', commitmentHex);
  console.log('');
  console.log('To verify, run in circuit directory:');
  console.log('  nargo test print_commitment --show-output');
  console.log('');
  console.log('Expected from Noir circuit:');
  console.log('  0x22e1aa8b5b62c6d22bd86f85830b72d8ec570c118f33afb6620232343e260bd1');
}

testCommitment().catch(console.error);
