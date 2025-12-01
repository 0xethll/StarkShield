// Merkle Tree Component for Starknet
// Implements a binary Merkle tree with depth 20, supporting up to 2^20 = 1,048,576 leaves

use starknet::storage::{Map, StoragePathEntry, StoragePointerReadAccess, StoragePointerWriteAccess};

pub const TREE_DEPTH: u32 = 20;
pub const ROOT_HISTORY_SIZE: u32 = 100;  // Keep last 100 roots (~1-2 hours)

// Interface for Merkle Tree operations
#[starknet::interface]
pub trait IMerkleTree<TContractState> {
    fn insert(ref self: TContractState, leaf: felt252) -> u32;
    fn get_root(self: @TContractState) -> felt252;
    fn get_leaf_count(self: @TContractState) -> u32;
    fn is_known_root(self: @TContractState, root: felt252) -> bool;
    fn verify_proof(
        self: @TContractState,
        leaf: felt252,
        index: u32,
        proof: Span<felt252>
    ) -> bool;
}

#[starknet::component]
pub mod MerkleTreeComponent {
    use super::{TREE_DEPTH, ROOT_HISTORY_SIZE, Map, StoragePathEntry, StoragePointerReadAccess, StoragePointerWriteAccess};
    use core::poseidon::poseidon_hash_span;

    #[storage]
    pub struct Storage {
        pub root: felt252,
        pub next_index: u32,
        // Nested Map: level -> index -> hash
        pub nodes: Map<u32, Map<u32, felt252>>,
        // Root history management (circular buffer)
        pub root_history: Map<felt252, bool>,        // root -> is_valid
        pub historical_roots: Map<u32, felt252>,     // index -> root
        pub root_history_head: u32,                  // circular buffer head pointer
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        LeafInserted: LeafInserted,
    }

    #[derive(Drop, starknet::Event)]
    pub struct LeafInserted {
        #[key]
        pub index: u32,
        pub leaf: felt252,
        pub new_root: felt252,
    }

    // Compute Poseidon hash of two field elements
    fn hash_pair(left: felt252, right: felt252) -> felt252 {
        let mut data = array![left, right];
        poseidon_hash_span(data.span())
    }

    #[embeddable_as(MerkleTreeImpl)]
    impl MerkleTree<
        TContractState, +HasComponent<TContractState>
    > of super::IMerkleTree<ComponentState<TContractState>> {
        /// Insert a new leaf into the Merkle tree and return its index
        fn insert(ref self: ComponentState<TContractState>, leaf: felt252) -> u32 {
            // Save old root to history before updating
            let old_root = self.root.read();

            let index = self.next_index.read();
            self.next_index.write(index + 1);

            // Store the leaf at level 0
            self.nodes.entry(0_u32).entry(index).write(leaf);

            // Update path to root
            let mut current_hash = leaf;
            let mut current_index = index;

            let mut level: u32 = 0;
            loop {
                if level >= TREE_DEPTH {
                    break;
                }

                let is_right_node = (current_index % 2) == 1;
                let sibling_index = if is_right_node {
                    current_index - 1
                } else {
                    current_index + 1
                };

                // Get sibling (or zero if doesn't exist yet)
                let sibling = if sibling_index < self.next_index.read() {
                    self.nodes.entry(level).entry(sibling_index).read()
                } else {
                    0 // Zero value for empty nodes
                };

                // Hash with sibling
                current_hash = if is_right_node {
                    hash_pair(sibling, current_hash)
                } else {
                    hash_pair(current_hash, sibling)
                };

                // Move to parent level
                level += 1;
                current_index = current_index / 2;

                // Store intermediate node
                self.nodes.entry(level).entry(current_index).write(current_hash);
            };

            // Add old root to history before updating to new root
            self.add_root_to_history(old_root);

            // Update root
            self.root.write(current_hash);

            // Emit event
            self.emit(LeafInserted { index, leaf, new_root: current_hash });

            index
        }

        /// Get the current Merkle root
        fn get_root(self: @ComponentState<TContractState>) -> felt252 {
            self.root.read()
        }

        /// Get the total number of leaves in the tree
        fn get_leaf_count(self: @ComponentState<TContractState>) -> u32 {
            self.next_index.read()
        }

        /// Check if a root is known (current or in history)
        fn is_known_root(self: @ComponentState<TContractState>, root: felt252) -> bool {
            // Check if it's the current root
            if root == self.root.read() {
                return true;
            }

            // Check if it's in the history
            self.root_history.entry(root).read()
        }

        /// Verify a Merkle proof
        fn verify_proof(
            self: @ComponentState<TContractState>,
            leaf: felt252,
            index: u32,
            proof: Span<felt252>
        ) -> bool {
            let root = self.root.read();
            let mut current = leaf;
            let mut current_index = index;

            let mut i: u32 = 0;
            loop {
                if i >= TREE_DEPTH {
                    break;
                }

                if i >= proof.len() {
                    break; // Proof too short
                }

                let path_element = *proof.at(i);
                let is_right = (current_index & 1) == 1;

                current = if is_right {
                    hash_pair(path_element, current)
                } else {
                    hash_pair(current, path_element)
                };

                current_index = current_index / 2;
                i += 1;
            };

            current == root
        }
    }

    #[generate_trait]
    pub impl InternalImpl<
        TContractState, +HasComponent<TContractState>,
    > of InternalTrait<TContractState> {
        fn add_root_to_history(ref self: ComponentState<TContractState>, root: felt252) {
            // Don't add zero root (initial state)
            if root == 0 {
                return;
            }

            let head = self.root_history_head.read();

            // If buffer is full, remove the oldest root
            if head >= ROOT_HISTORY_SIZE {
                let oldest_index = head % ROOT_HISTORY_SIZE;
                let oldest_root = self.historical_roots.entry(oldest_index).read();
                if oldest_root != 0 {
                    self.root_history.entry(oldest_root).write(false);  // Mark as invalid
                }
            }

            // Add new root to circular buffer
            let new_index = head % ROOT_HISTORY_SIZE;
            self.historical_roots.entry(new_index).write(root);
            self.root_history.entry(root).write(true);

            self.root_history_head.write(head + 1);
        }
    }
}
