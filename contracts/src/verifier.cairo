// ZK Proof Verifier Interface
// This interface defines the contract for ZK proof verification
// Implementations can be MockVerifier (for testing) or a real Garaga-based verifier (for production)

use starknet::ContractAddress;

#[starknet::interface]
pub trait IVerifier<TContractState> {
    // Verify a deposit proof
    // Returns true if the proof is valid
    fn verify_deposit_proof(
        self: @TContractState,
        proof: Span<felt252>,
        amount: u256,
        commitment: felt252
    ) -> bool;

    // Verify a transfer proof
    // Returns true if the proof is valid
    // The proof should verify all constraints:
    // 1. Membership check (old notes in merkle tree)
    // 2. Ownership check (caller owns the notes)
    // 3. Value conservation (inputs == outputs)
    // 4. Nullifier integrity
    // 5. Output commitment integrity
    fn verify_transfer_proof(
        self: @TContractState,
        proof: Span<felt252>,
        caller_address: ContractAddress,
        merkle_root: felt252,
        nullifier_1: felt252,
        nullifier_2: felt252,
        new_commitment_1: felt252,
        new_commitment_2: felt252
    ) -> bool;
}
