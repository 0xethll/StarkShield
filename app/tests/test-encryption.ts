/**
 * Test script for note encryption and decryption
 *
 * Tests:
 * 1. Key derivation from signature is deterministic
 * 2. Note encryption and decryption works correctly
 * 3. Wrong key cannot decrypt note
 */

import { deriveKeyPairFromSignature, encryptNote, decryptNote } from '../src/helpers/crypto';

async function testEncryption() {
  console.log('='.repeat(60));
  console.log('Testing Signature-Derived Encryption');
  console.log('='.repeat(60));
  console.log('');

  // Test 1: Key derivation is deterministic
  console.log('Test 1: Deterministic Key Derivation');
  console.log('-'.repeat(60));

  // Simulate Starknet signature (r, s components)
  const mockSignature = [
    '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    '0xfedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321'
  ];

  const keys1 = await deriveKeyPairFromSignature(mockSignature);
  const keys2 = await deriveKeyPairFromSignature(mockSignature);

  console.log('First derivation:');
  console.log('  Public Key:', keys1.publicKey);
  console.log('  Private Key:', keys1.privateKey.slice(0, 20) + '...');
  console.log('');
  console.log('Second derivation:');
  console.log('  Public Key:', keys2.publicKey);
  console.log('  Private Key:', keys2.privateKey.slice(0, 20) + '...');
  console.log('');

  const keysMatch = keys1.publicKey === keys2.publicKey && keys1.privateKey === keys2.privateKey;
  console.log('✓ Keys are deterministic:', keysMatch ? 'PASS' : 'FAIL');
  console.log('');

  if (!keysMatch) {
    throw new Error('Key derivation is not deterministic!');
  }

  // Test 2: Encryption and Decryption
  console.log('Test 2: Encrypt and Decrypt Note');
  console.log('-'.repeat(60));

  const testNote = {
    amount: '1000000000000000000', // 1 token
    owner_pubkey: '0x44c4aac32ccb5351ef6f70c08b472c794cee7501a6b88a2a1d76eb4038e7948',
    secret: '0xa5e7d'
  };

  console.log('Original note:');
  console.log('  Amount:', testNote.amount);
  console.log('  Owner Pubkey:', testNote.owner_pubkey);
  console.log('  Secret:', testNote.secret);
  console.log('');

  // Encrypt the note
  const ciphertext = encryptNote(testNote, keys1.publicKey);
  console.log('Encrypted ciphertext (hex):');
  console.log('  Length:', ciphertext.length, 'characters');
  console.log('  Preview:', ciphertext.slice(0, 64) + '...');
  console.log('');

  // Decrypt the note
  const decryptedNote = decryptNote(ciphertext, keys1.privateKey);
  console.log('Decrypted note:');
  console.log('  Amount:', decryptedNote?.amount);
  console.log('  Owner Pubkey:', decryptedNote?.owner_pubkey);
  console.log('  Secret:', decryptedNote?.secret);
  console.log('');

  const notesMatch =
    decryptedNote?.amount === testNote.amount &&
    decryptedNote?.owner_pubkey === testNote.owner_pubkey &&
    decryptedNote?.secret === testNote.secret;

  console.log('✓ Encryption/Decryption works:', notesMatch ? 'PASS' : 'FAIL');
  console.log('');

  if (!notesMatch) {
    throw new Error('Note decryption does not match original!');
  }

  // Test 3: Wrong key cannot decrypt
  console.log('Test 3: Wrong Key Cannot Decrypt');
  console.log('-'.repeat(60));

  // Generate different keys from different signature
  const differentSignature = [
    '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
  ];

  const wrongKeys = await deriveKeyPairFromSignature(differentSignature);
  console.log('Attempting decryption with wrong private key...');

  const wrongDecryption = decryptNote(ciphertext, wrongKeys.privateKey);
  console.log('  Result:', wrongDecryption === null ? 'null (expected)' : 'unexpected success');
  console.log('');

  const wrongKeyFails = wrongDecryption === null;
  console.log('✓ Wrong key fails to decrypt:', wrongKeyFails ? 'PASS' : 'FAIL');
  console.log('');

  if (!wrongKeyFails) {
    throw new Error('Wrong key should not be able to decrypt!');
  }

  // Test 4: Support for hex with 0x prefix
  console.log('Test 4: Hex String Compatibility (with/without 0x)');
  console.log('-'.repeat(60));

  // Test with 0x prefix on public key
  const ciphertext2 = encryptNote(testNote, '0x' + keys1.publicKey);
  const decrypted2 = decryptNote(ciphertext2, '0x' + keys1.privateKey);

  const prefixWorks =
    decrypted2?.amount === testNote.amount &&
    decrypted2?.owner_pubkey === testNote.owner_pubkey &&
    decrypted2?.secret === testNote.secret;

  console.log('✓ 0x prefix support:', prefixWorks ? 'PASS' : 'FAIL');
  console.log('');

  if (!prefixWorks) {
    throw new Error('Hex prefix handling failed!');
  }

  // Final summary
  console.log('='.repeat(60));
  console.log('All Tests Passed! ✓');
  console.log('='.repeat(60));
  console.log('');
  console.log('Summary:');
  console.log('  ✓ Key derivation is deterministic');
  console.log('  ✓ Encryption and decryption works correctly');
  console.log('  ✓ Wrong keys cannot decrypt notes');
  console.log('  ✓ Hex string formats are properly handled');
  console.log('');
}

testEncryption().catch((error) => {
  console.error('');
  console.error('Test failed with error:');
  console.error(error);
  process.exit(1);
});
