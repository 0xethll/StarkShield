// Privacy Pool Contract
// Implements private payments using ZK proofs on Starknet

use starknet::ContractAddress;

#[starknet::interface]
pub trait IPrivacyPool<TContractState> {
    // Deposit tokens into the privacy pool
    fn deposit(
        ref self: TContractState,
        amount: u256,
        commitment: felt252,
        proof: Array<felt252>,
        ciphertext: ByteArray
    );

    // Private transfer
    fn transfer(
        ref self: TContractState,
        proof: Array<felt252>,
        merkle_root: felt252,
        nullifiers: Array<felt252>,
        new_commitments: Array<felt252>,
        ciphertexts: Array<ByteArray>
    );

    // Get current Merkle root
    fn get_merkle_root(self: @TContractState) -> felt252;

    // Check if a nullifier has been used
    fn is_nullifier_used(self: @TContractState, nullifier: felt252) -> bool;

    // Get total number of commitments
    fn get_commitment_count(self: @TContractState) -> u32;
}

#[starknet::contract]
pub mod PrivacyPool {
    use starknet::{
        ContractAddress, get_caller_address, get_contract_address,
        storage::{Map, StoragePathEntry, StoragePointerReadAccess, StoragePointerWriteAccess}
    };
    use openzeppelin::token::erc20::interface::{IERC20Dispatcher, IERC20DispatcherTrait};
    use super::super::merkle_tree::{MerkleTreeComponent, IMerkleTreeDispatcherTrait};
    use super::super::verifier::{IVerifierDispatcher, IVerifierDispatcherTrait};

    // Declare the MerkleTree component
    component!(path: MerkleTreeComponent, storage: merkle_tree, event: MerkleTreeEvent);

    #[storage]
    struct Storage {
        // ERC20 token contract address
        token: ContractAddress,
        // ZK proof verifier contract address
        verifier: ContractAddress,
        // Merkle tree component storage
        #[substorage(v0)]
        merkle_tree: MerkleTreeComponent::Storage,
        // Used nullifiers (nullifier -> bool)
        nullifiers: Map<felt252, bool>,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        MerkleTreeEvent: MerkleTreeComponent::Event,
        NewCommitment: NewCommitment,
        NullifierUsed: NullifierUsed,
    }

    #[derive(Drop, starknet::Event)]
    pub struct NewCommitment {
        #[key]
        pub commitment: felt252,
        pub index: u32,
        pub ciphertext: ByteArray,
    }

    #[derive(Drop, starknet::Event)]
    pub struct NullifierUsed {
        #[key]
        pub nullifier: felt252,
    }

    // Embed the MerkleTree component implementation
    #[abi(embed_v0)]
    impl MerkleTreeImpl = MerkleTreeComponent::MerkleTreeImpl<ContractState>;

    #[constructor]
    fn constructor(
        ref self: ContractState,
        token_address: ContractAddress,
        verifier_address: ContractAddress
    ) {
        self.token.write(token_address);
        self.verifier.write(verifier_address);
    }

    #[abi(embed_v0)]
    impl PrivacyPoolImpl of super::IPrivacyPool<ContractState> {
        fn deposit(
            ref self: ContractState,
            amount: u256,
            commitment: felt252,
            proof: Array<felt252>,
            ciphertext: ByteArray
        ) {
            let caller = get_caller_address();
            let contract = get_contract_address();

            // Create verifier dispatcher and verify deposit proof
            let verifier = IVerifierDispatcher { contract_address: self.verifier.read() };
            let is_valid = verifier.verify_deposit_proof(
                proof.span(),
                amount,
                commitment
            );
            assert(is_valid, 'Invalid deposit proof');

            // Create token dispatcher and transfer tokens from caller to contract
            let token = IERC20Dispatcher { contract_address: self.token.read() };
            let success = token.transfer_from(caller, contract, amount);
            assert(success, 'Token transfer failed');

            // Insert commitment into Merkle tree using component
            let index = self.merkle_tree.insert(commitment);

            // Emit event with commitment and ciphertext
            self.emit(NewCommitment { commitment, index, ciphertext });
        }

        fn transfer(
            ref self: ContractState,
            proof: Array<felt252>,
            merkle_root: felt252,
            nullifiers: Array<felt252>,
            new_commitments: Array<felt252>,
            ciphertexts: Array<ByteArray>
        ) {
            let caller = get_caller_address();

            // Verify we have exactly 2 nullifiers and 2 new commitments
            assert(nullifiers.len() == 2, 'Must have 2 nullifiers');
            assert(new_commitments.len() == 2, 'Must have 2 new commitments');
            assert(ciphertexts.len() == 2, 'Must have 2 ciphertexts');

            // Verify Merkle root is known (current or in history)
            // This allows users to submit transactions even if the root has been updated
            let is_known = self.merkle_tree.is_known_root(merkle_root);
            assert(is_known, 'Unknown merkle root');

            // Check nullifiers haven't been used
            let nullifier_1 = *nullifiers.at(0);
            let nullifier_2 = *nullifiers.at(1);
            assert(!self.nullifiers.entry(nullifier_1).read(), 'Nullifier 1 already used');
            assert(!self.nullifiers.entry(nullifier_2).read(), 'Nullifier 2 already used');

            // Create verifier dispatcher and verify transfer proof
            let verifier = IVerifierDispatcher { contract_address: self.verifier.read() };
            let is_valid = verifier.verify_transfer_proof(
                proof.span(),
                caller,
                merkle_root,
                nullifier_1,
                nullifier_2,
                *new_commitments.at(0),
                *new_commitments.at(1)
            );
            assert(is_valid, 'Invalid transfer proof');

            // Mark nullifiers as used
            self.nullifiers.entry(nullifier_1).write(true);
            self.nullifiers.entry(nullifier_2).write(true);

            self.emit(NullifierUsed { nullifier: nullifier_1 });
            self.emit(NullifierUsed { nullifier: nullifier_2 });

            // Insert new commitments using component
            let commitment_1 = *new_commitments.at(0);
            let index_1 = self.merkle_tree.insert(commitment_1);
            self.emit(NewCommitment {
                commitment: commitment_1,
                index: index_1,
                ciphertext: ciphertexts.at(0).clone()
            });

            let commitment_2 = *new_commitments.at(1);
            let index_2 = self.merkle_tree.insert(commitment_2);
            self.emit(NewCommitment {
                commitment: commitment_2,
                index: index_2,
                ciphertext: ciphertexts.at(1).clone()
            });
        }

        fn get_merkle_root(self: @ContractState) -> felt252 {
            self.merkle_tree.get_root()
        }

        fn is_nullifier_used(self: @ContractState, nullifier: felt252) -> bool {
            self.nullifiers.entry(nullifier).read()
        }

        fn get_commitment_count(self: @ContractState) -> u32 {
            self.merkle_tree.get_leaf_count()
        }
    }
}
