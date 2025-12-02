// ZK Proof Verifier Interface
// This interface matches the Garaga-generated verifier contract
// Garaga verifiers implement the UltraStarknet ZK-HONK verification system

#[starknet::interface]
pub trait IUltraStarknetZKHonkVerifier<TContractState> {
    // Verify a ZK-HONK proof with hints
    // Returns Option::Some(public_inputs) if proof is valid, Option::None otherwise
    // The public_inputs array contains the circuit's public inputs
    fn verify_ultra_starknet_zk_honk_proof(
        self: @TContractState,
        full_proof_with_hints: Span<felt252>,
    ) -> Option<Span<u256>>;
}
