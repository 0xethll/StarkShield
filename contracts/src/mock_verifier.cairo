// Mock ZK Proof Verifier for Testing
// This implementation simulates Garaga verifier behavior for testing
// Use this for testing and development only - NOT for production

use super::verifier::IUltraStarknetZKHonkVerifier;

#[starknet::contract]
pub mod MockVerifier {
    use super::IUltraStarknetZKHonkVerifier;

    #[storage]
    struct Storage {}

    #[abi(embed_v0)]
    impl MockVerifierImpl of IUltraStarknetZKHonkVerifier<ContractState> {
        // Mock implementation - always returns Some with empty public inputs
        // This simulates a successful proof verification
        // In production, use real Garaga-generated verifier contracts
        fn verify_ultra_starknet_zk_honk_proof(
            self: @ContractState,
            full_proof_with_hints: Span<felt252>,
        ) -> Option<Span<u256>> {
            // For testing: Return Some to indicate proof is valid
            // The empty array means we're not checking public inputs in mock mode
            // In production, the real verifier would return actual public inputs
            Option::Some(array![].span())
        }
    }
}
