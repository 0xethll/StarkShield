/**
 * Contract addresses and ABIs
 */

// Contract addresses (from Deployments.md)
export const PRIVACY_POOL_ADDRESS = '0x05cc41a3435a4a45ba67160656853106718ff9bbff1a9ee3b3ec61d72e8a1ba5';
export const MOCK_ERC20_ADDRESS = '0x05797c036d20e3f1fbcf0af233ad25ead70b924d4a3d48c4bc4bb35584237e06';
export const DEPOSIT_VERIFIER_ADDRESS = '0x78c1db86b0b36d75992d900bb8486dae1bf3158de4fbe896151d66951e0a775';

/**
 * Privacy Pool ABI (simplified)
 */
export const PRIVACY_POOL_ABI = [
  {
    "type": "function",
    "name": "deposit",
    "inputs": [
      { "name": "amount", "type": "core::integer::u256" },
      { "name": "commitment", "type": "core::integer::u256" },
      { "name": "proof", "type": "core::array::Array::<core::felt252>" },
      { "name": "ciphertext", "type": "core::byte_array::ByteArray" }
    ],
    "outputs": [],
    "state_mutability": "external"
  },
  {
    "type": "function",
    "name": "get_merkle_root",
    "inputs": [],
    "outputs": [{ "type": "core::integer::u256" }],
    "state_mutability": "view"
  },
  {
    "type": "function",
    "name": "is_nullifier_used",
    "inputs": [{ "name": "nullifier", "type": "core::integer::u256" }],
    "outputs": [{ "type": "core::bool" }],
    "state_mutability": "view"
  },
  {
    "type": "function",
    "name": "get_commitment_count",
    "inputs": [],
    "outputs": [{ "type": "core::integer::u32" }],
    "state_mutability": "view"
  },
  {
    "type": "event",
    "name": "NewCommitment",
    "keys": ["commitment"],
    "data": ["commitment", "index", "ciphertext"]
  }
];

/**
 * ERC20 ABI (simplified)
 */
export const ERC20_ABI = [
  {
    "type": "function",
    "name": "approve",
    "inputs": [
      { "name": "spender", "type": "core::starknet::contract_address::ContractAddress" },
      { "name": "amount", "type": "core::integer::u256" }
    ],
    "outputs": [{ "type": "core::bool" }],
    "state_mutability": "external"
  },
  {
    "type": "function",
    "name": "balance_of",
    "inputs": [{ "name": "account", "type": "core::starknet::contract_address::ContractAddress" }],
    "outputs": [{ "type": "core::integer::u256" }],
    "state_mutability": "view"
  }
];
