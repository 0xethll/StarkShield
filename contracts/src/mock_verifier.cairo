// Mock ZK Proof Verifier for Testing
// This implementation always returns true for all proofs
// Use this for testing and development only - NOT for production

use super::verifier::IVerifier;

#[starknet::contract]
pub mod MockVerifier {
    use starknet::ContractAddress;
    use super::IVerifier;

    #[storage]
    struct Storage {}

    #[abi(embed_v0)]
    impl MockVerifierImpl of IVerifier<ContractState> {
        // Mock implementation - always returns true
        // In production, replace with real Garaga verifier
        fn verify_deposit_proof(
            self: @ContractState,
            proof: Span<felt252>,
            amount: u256,
            commitment: felt252
        ) -> bool {
            // For POC: skip actual verification
            // In production, this would verify the ZK proof using Garaga
            true
        }

        fn verify_transfer_proof(
            self: @ContractState,
            proof: Span<felt252>,
            caller_address: ContractAddress,
            merkle_root: felt252,
            nullifier_1: felt252,
            nullifier_2: felt252,
            new_commitment_1: felt252,
            new_commitment_2: felt252
        ) -> bool {
            // For POC: skip actual verification
            // In production, this would verify the ZK proof using Garaga
            true
        }
    }
}
