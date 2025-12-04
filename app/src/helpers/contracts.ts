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
      "type": "impl",
      "name": "PrivacyPoolImpl",
      "interface_name": "contracts::privacy_pool::IPrivacyPool"
    },
    {
      "type": "struct",
      "name": "core::integer::u256",
      "members": [
        { "name": "low", "type": "core::integer::u128" },
        { "name": "high", "type": "core::integer::u128" }
      ]
    },
    {
      "type": "struct",
      "name": "core::byte_array::ByteArray",
      "members": [
        {
          "name": "data",
          "type": "core::array::Array::<core::bytes_31::bytes31>"
        },
        { "name": "pending_word", "type": "core::felt252" },
        {
          "name": "pending_word_len",
          "type": "core::internal::bounded_int::BoundedInt::<0, 30>"
        }
      ]
    },
    {
      "type": "enum",
      "name": "core::bool",
      "variants": [
        { "name": "False", "type": "()" },
        { "name": "True", "type": "()" }
      ]
    },
    {
      "type": "interface",
      "name": "contracts::privacy_pool::IPrivacyPool",
      "items": [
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
          "name": "transfer",
          "inputs": [
            { "name": "proof", "type": "core::array::Array::<core::felt252>" },
            { "name": "merkle_root", "type": "core::integer::u256" },
            {
              "name": "nullifiers",
              "type": "core::array::Array::<core::integer::u256>"
            },
            {
              "name": "new_commitments",
              "type": "core::array::Array::<core::integer::u256>"
            },
            {
              "name": "ciphertexts",
              "type": "core::array::Array::<core::byte_array::ByteArray>"
            }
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
        }
      ]
    },
    {
      "type": "impl",
      "name": "MerkleTreeImpl",
      "interface_name": "contracts::merkle_tree::IMerkleTree"
    },
    {
      "type": "struct",
      "name": "core::array::Span::<core::integer::u256>",
      "members": [
        {
          "name": "snapshot",
          "type": "@core::array::Array::<core::integer::u256>"
        }
      ]
    },
    {
      "type": "interface",
      "name": "contracts::merkle_tree::IMerkleTree",
      "items": [
        {
          "type": "function",
          "name": "insert",
          "inputs": [{ "name": "leaf", "type": "core::integer::u256" }],
          "outputs": [{ "type": "core::integer::u32" }],
          "state_mutability": "external"
        },
        {
          "type": "function",
          "name": "get_root",
          "inputs": [],
          "outputs": [{ "type": "core::integer::u256" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "get_leaf_count",
          "inputs": [],
          "outputs": [{ "type": "core::integer::u32" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "is_known_root",
          "inputs": [{ "name": "root", "type": "core::integer::u256" }],
          "outputs": [{ "type": "core::bool" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "verify_proof",
          "inputs": [
            { "name": "leaf", "type": "core::integer::u256" },
            { "name": "index", "type": "core::integer::u32" },
            {
              "name": "proof",
              "type": "core::array::Span::<core::integer::u256>"
            }
          ],
          "outputs": [{ "type": "core::bool" }],
          "state_mutability": "view"
        }
      ]
    },
    {
      "type": "constructor",
      "name": "constructor",
      "inputs": [
        {
          "name": "token_address",
          "type": "core::starknet::contract_address::ContractAddress"
        },
        {
          "name": "deposit_verifier_address",
          "type": "core::starknet::contract_address::ContractAddress"
        },
        {
          "name": "transfer_verifier_address",
          "type": "core::starknet::contract_address::ContractAddress"
        }
      ]
    },
    {
      "type": "event",
      "name": "contracts::merkle_tree::MerkleTreeComponent::LeafInserted",
      "kind": "struct",
      "members": [
        { "name": "index", "type": "core::integer::u32", "kind": "key" },
        { "name": "leaf", "type": "core::integer::u256", "kind": "data" },
        { "name": "new_root", "type": "core::integer::u256", "kind": "data" }
      ]
    },
    {
      "type": "event",
      "name": "contracts::merkle_tree::MerkleTreeComponent::Event",
      "kind": "enum",
      "variants": [
        {
          "name": "LeafInserted",
          "type": "contracts::merkle_tree::MerkleTreeComponent::LeafInserted",
          "kind": "nested"
        }
      ]
    },
    {
      "type": "event",
      "name": "contracts::privacy_pool::PrivacyPool::NewCommitment",
      "kind": "struct",
      "members": [
        { "name": "commitment", "type": "core::integer::u256", "kind": "key" },
        { "name": "index", "type": "core::integer::u32", "kind": "data" },
        {
          "name": "ciphertext",
          "type": "core::byte_array::ByteArray",
          "kind": "data"
        }
      ]
    },
    {
      "type": "event",
      "name": "contracts::privacy_pool::PrivacyPool::NullifierUsed",
      "kind": "struct",
      "members": [
        { "name": "nullifier", "type": "core::integer::u256", "kind": "key" }
      ]
    },
    {
      "type": "event",
      "name": "contracts::privacy_pool::PrivacyPool::Event",
      "kind": "enum",
      "variants": [
        {
          "name": "MerkleTreeEvent",
          "type": "contracts::merkle_tree::MerkleTreeComponent::Event",
          "kind": "nested"
        },
        {
          "name": "NewCommitment",
          "type": "contracts::privacy_pool::PrivacyPool::NewCommitment",
          "kind": "nested"
        },
        {
          "name": "NullifierUsed",
          "type": "contracts::privacy_pool::PrivacyPool::NullifierUsed",
          "kind": "nested"
        }
      ]
    }
  ] as const;

/**
 * ERC20 ABI (simplified)
 */
export const ERC20_ABI = [
    {
      "type": "struct",
      "name": "core::integer::u256",
      "members": [
        { "name": "low", "type": "core::integer::u128" },
        { "name": "high", "type": "core::integer::u128" }
      ]
    },
    {
      "type": "function",
      "name": "mint",
      "inputs": [
        {
          "name": "recipient",
          "type": "core::starknet::contract_address::ContractAddress"
        },
        { "name": "amount", "type": "core::integer::u256" }
      ],
      "outputs": [],
      "state_mutability": "external"
    },
    {
      "type": "impl",
      "name": "ERC20MixinImpl",
      "interface_name": "openzeppelin_token::erc20::interface::IERC20Mixin"
    },
    {
      "type": "enum",
      "name": "core::bool",
      "variants": [
        { "name": "False", "type": "()" },
        { "name": "True", "type": "()" }
      ]
    },
    {
      "type": "struct",
      "name": "core::byte_array::ByteArray",
      "members": [
        {
          "name": "data",
          "type": "core::array::Array::<core::bytes_31::bytes31>"
        },
        { "name": "pending_word", "type": "core::felt252" },
        {
          "name": "pending_word_len",
          "type": "core::internal::bounded_int::BoundedInt::<0, 30>"
        }
      ]
    },
    {
      "type": "interface",
      "name": "openzeppelin_token::erc20::interface::IERC20Mixin",
      "items": [
        {
          "type": "function",
          "name": "total_supply",
          "inputs": [],
          "outputs": [{ "type": "core::integer::u256" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "balance_of",
          "inputs": [
            {
              "name": "account",
              "type": "core::starknet::contract_address::ContractAddress"
            }
          ],
          "outputs": [{ "type": "core::integer::u256" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "allowance",
          "inputs": [
            {
              "name": "owner",
              "type": "core::starknet::contract_address::ContractAddress"
            },
            {
              "name": "spender",
              "type": "core::starknet::contract_address::ContractAddress"
            }
          ],
          "outputs": [{ "type": "core::integer::u256" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "transfer",
          "inputs": [
            {
              "name": "recipient",
              "type": "core::starknet::contract_address::ContractAddress"
            },
            { "name": "amount", "type": "core::integer::u256" }
          ],
          "outputs": [{ "type": "core::bool" }],
          "state_mutability": "external"
        },
        {
          "type": "function",
          "name": "transfer_from",
          "inputs": [
            {
              "name": "sender",
              "type": "core::starknet::contract_address::ContractAddress"
            },
            {
              "name": "recipient",
              "type": "core::starknet::contract_address::ContractAddress"
            },
            { "name": "amount", "type": "core::integer::u256" }
          ],
          "outputs": [{ "type": "core::bool" }],
          "state_mutability": "external"
        },
        {
          "type": "function",
          "name": "approve",
          "inputs": [
            {
              "name": "spender",
              "type": "core::starknet::contract_address::ContractAddress"
            },
            { "name": "amount", "type": "core::integer::u256" }
          ],
          "outputs": [{ "type": "core::bool" }],
          "state_mutability": "external"
        },
        {
          "type": "function",
          "name": "name",
          "inputs": [],
          "outputs": [{ "type": "core::byte_array::ByteArray" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "symbol",
          "inputs": [],
          "outputs": [{ "type": "core::byte_array::ByteArray" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "decimals",
          "inputs": [],
          "outputs": [{ "type": "core::integer::u8" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "totalSupply",
          "inputs": [],
          "outputs": [{ "type": "core::integer::u256" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "balanceOf",
          "inputs": [
            {
              "name": "account",
              "type": "core::starknet::contract_address::ContractAddress"
            }
          ],
          "outputs": [{ "type": "core::integer::u256" }],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "transferFrom",
          "inputs": [
            {
              "name": "sender",
              "type": "core::starknet::contract_address::ContractAddress"
            },
            {
              "name": "recipient",
              "type": "core::starknet::contract_address::ContractAddress"
            },
            { "name": "amount", "type": "core::integer::u256" }
          ],
          "outputs": [{ "type": "core::bool" }],
          "state_mutability": "external"
        }
      ]
    },
    {
      "type": "impl",
      "name": "OwnableMixinImpl",
      "interface_name": "openzeppelin_access::ownable::interface::OwnableABI"
    },
    {
      "type": "interface",
      "name": "openzeppelin_access::ownable::interface::OwnableABI",
      "items": [
        {
          "type": "function",
          "name": "owner",
          "inputs": [],
          "outputs": [
            { "type": "core::starknet::contract_address::ContractAddress" }
          ],
          "state_mutability": "view"
        },
        {
          "type": "function",
          "name": "transfer_ownership",
          "inputs": [
            {
              "name": "new_owner",
              "type": "core::starknet::contract_address::ContractAddress"
            }
          ],
          "outputs": [],
          "state_mutability": "external"
        },
        {
          "type": "function",
          "name": "renounce_ownership",
          "inputs": [],
          "outputs": [],
          "state_mutability": "external"
        },
        {
          "type": "function",
          "name": "transferOwnership",
          "inputs": [
            {
              "name": "newOwner",
              "type": "core::starknet::contract_address::ContractAddress"
            }
          ],
          "outputs": [],
          "state_mutability": "external"
        },
        {
          "type": "function",
          "name": "renounceOwnership",
          "inputs": [],
          "outputs": [],
          "state_mutability": "external"
        }
      ]
    },
    {
      "type": "constructor",
      "name": "constructor",
      "inputs": [
        {
          "name": "recipient",
          "type": "core::starknet::contract_address::ContractAddress"
        },
        {
          "name": "owner",
          "type": "core::starknet::contract_address::ContractAddress"
        }
      ]
    },
    {
      "type": "event",
      "name": "openzeppelin_token::erc20::erc20::ERC20Component::Transfer",
      "kind": "struct",
      "members": [
        {
          "name": "from",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        },
        {
          "name": "to",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        },
        { "name": "value", "type": "core::integer::u256", "kind": "data" }
      ]
    },
    {
      "type": "event",
      "name": "openzeppelin_token::erc20::erc20::ERC20Component::Approval",
      "kind": "struct",
      "members": [
        {
          "name": "owner",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        },
        {
          "name": "spender",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        },
        { "name": "value", "type": "core::integer::u256", "kind": "data" }
      ]
    },
    {
      "type": "event",
      "name": "openzeppelin_token::erc20::erc20::ERC20Component::Event",
      "kind": "enum",
      "variants": [
        {
          "name": "Transfer",
          "type": "openzeppelin_token::erc20::erc20::ERC20Component::Transfer",
          "kind": "nested"
        },
        {
          "name": "Approval",
          "type": "openzeppelin_token::erc20::erc20::ERC20Component::Approval",
          "kind": "nested"
        }
      ]
    },
    {
      "type": "event",
      "name": "openzeppelin_access::ownable::ownable::OwnableComponent::OwnershipTransferred",
      "kind": "struct",
      "members": [
        {
          "name": "previous_owner",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        },
        {
          "name": "new_owner",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        }
      ]
    },
    {
      "type": "event",
      "name": "openzeppelin_access::ownable::ownable::OwnableComponent::OwnershipTransferStarted",
      "kind": "struct",
      "members": [
        {
          "name": "previous_owner",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        },
        {
          "name": "new_owner",
          "type": "core::starknet::contract_address::ContractAddress",
          "kind": "key"
        }
      ]
    },
    {
      "type": "event",
      "name": "openzeppelin_access::ownable::ownable::OwnableComponent::Event",
      "kind": "enum",
      "variants": [
        {
          "name": "OwnershipTransferred",
          "type": "openzeppelin_access::ownable::ownable::OwnableComponent::OwnershipTransferred",
          "kind": "nested"
        },
        {
          "name": "OwnershipTransferStarted",
          "type": "openzeppelin_access::ownable::ownable::OwnableComponent::OwnershipTransferStarted",
          "kind": "nested"
        }
      ]
    },
    {
      "type": "event",
      "name": "contracts::mock_erc20::MockERC20::Event",
      "kind": "enum",
      "variants": [
        {
          "name": "ERC20Event",
          "type": "openzeppelin_token::erc20::erc20::ERC20Component::Event",
          "kind": "flat"
        },
        {
          "name": "OwnableEvent",
          "type": "openzeppelin_access::ownable::ownable::OwnableComponent::Event",
          "kind": "flat"
        }
      ]
    }
  ] as const;
