use starknet::{ContractAddress, contract_address_const};
use snforge_std::{
    declare, ContractClassTrait, DeclareResultTrait, spy_events, EventSpy, EventSpyTrait,
    EventSpyAssertionsTrait, start_cheat_caller_address, stop_cheat_caller_address,
    start_mock_call, stop_mock_call
};

use contracts::privacy_pool::{IPrivacyPoolDispatcher, IPrivacyPoolDispatcherTrait};
use contracts::verifier::{IUltraStarknetZKHonkVerifierDispatcher, IUltraStarknetZKHonkVerifierDispatcherTrait};
use contracts::mock_erc20::{IERC20Dispatcher, IERC20DispatcherTrait};
use contracts::merkle_tree::{IMerkleTreeDispatcher, IMerkleTreeDispatcherTrait};

// Test constants
const INITIAL_SUPPLY: u256 = 1000000_u256;
const DEPOSIT_AMOUNT: u256 = 100_u256;

// Helper function to deploy MockERC20
fn deploy_mock_erc20(initial_holder: ContractAddress) -> ContractAddress {
    let contract = declare("MockERC20").unwrap().contract_class();
    let mut constructor_calldata = array![];
    initial_holder.serialize(ref constructor_calldata);
    INITIAL_SUPPLY.serialize(ref constructor_calldata);
    let (contract_address, _) = contract.deploy(@constructor_calldata).unwrap();
    contract_address
}

// Helper function to deploy MockVerifier
fn deploy_mock_verifier() -> ContractAddress {
    let contract = declare("MockVerifier").unwrap().contract_class();
    let (contract_address, _) = contract.deploy(@array![]).unwrap();
    contract_address
}

// Helper function to deploy PrivacyPool
fn deploy_privacy_pool(
    token_address: ContractAddress,
    deposit_verifier_address: ContractAddress,
    transfer_verifier_address: ContractAddress
) -> ContractAddress {
    let contract = declare("PrivacyPool").unwrap().contract_class();
    let mut constructor_calldata = array![];
    token_address.serialize(ref constructor_calldata);
    deposit_verifier_address.serialize(ref constructor_calldata);
    transfer_verifier_address.serialize(ref constructor_calldata);
    let (contract_address, _) = contract.deploy(@constructor_calldata).unwrap();
    contract_address
}

// Complete test environment setup
fn setup() -> (ContractAddress, ContractAddress, ContractAddress, ContractAddress, ContractAddress) {
    let user = contract_address_const::<'user'>();
    let token_address = deploy_mock_erc20(user);
    let deposit_verifier_address = deploy_mock_verifier();
    let transfer_verifier_address = deploy_mock_verifier();
    let pool_address = deploy_privacy_pool(token_address, deposit_verifier_address, transfer_verifier_address);

    (user, token_address, deposit_verifier_address, transfer_verifier_address, pool_address)
}

// ==================== DEPOSIT TESTS ====================

#[test]
fn test_deposit_success() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: approve pool to spend tokens
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT);
    stop_cheat_caller_address(token_address);

    // Prepare deposit parameters
    let commitment: felt252 = 12345;
    let proof = array![1, 2, 3];
    let ciphertext: ByteArray = "encrypted_note_data";

    // Execute deposit
    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, commitment, proof, ciphertext.clone());
    stop_cheat_caller_address(pool_address);

    // Verify commitment count increased
    let count = pool.get_commitment_count();
    assert(count == 1, 'Commitment count should be 1');

    // Verify merkle root changed
    let root = pool.get_merkle_root();
    assert(root != 0, 'Root should be non-zero');

    // Verify tokens transferred
    let user_balance = token.balance_of(user);
    let pool_balance = token.balance_of(pool_address);
    assert(user_balance == INITIAL_SUPPLY - DEPOSIT_AMOUNT, 'User balance incorrect');
    assert(pool_balance == DEPOSIT_AMOUNT, 'Pool balance incorrect');
}

#[test]
fn test_deposit_emits_new_commitment_event() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: approve pool to spend tokens
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT);
    stop_cheat_caller_address(token_address);

    // Spy on events
    let mut spy = spy_events();

    // Prepare deposit parameters
    let commitment: felt252 = 12345;
    let proof = array![1, 2, 3];
    let ciphertext: ByteArray = "encrypted_note_data";

    // Execute deposit
    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, commitment, proof, ciphertext.clone());
    stop_cheat_caller_address(pool_address);

    // Verify NewCommitment event was emitted
    spy
        .assert_emitted(
            @array![
                (
                    pool_address,
                    contracts::privacy_pool::PrivacyPool::Event::NewCommitment(
                        contracts::privacy_pool::PrivacyPool::NewCommitment {
                            commitment: commitment, index: 0, ciphertext: ciphertext
                        }
                    )
                )
            ]
        );
}

#[test]
fn test_deposit_updates_merkle_root() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: approve pool to spend tokens
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    // Get initial root (should be 0 or default)
    let initial_root = pool.get_merkle_root();

    // First deposit
    let commitment1: felt252 = 11111;
    let proof = array![1, 2, 3];
    let ciphertext: ByteArray = "encrypted_1";

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, commitment1, proof.clone(), ciphertext.clone());
    stop_cheat_caller_address(pool_address);

    let root_after_first = pool.get_merkle_root();
    assert(root_after_first != initial_root, 'Root should change');
    assert(root_after_first != 0, 'Root should be non-zero');

    // Second deposit
    let commitment2: felt252 = 22222;
    let ciphertext2: ByteArray = "encrypted_2";

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, commitment2, proof, ciphertext2);
    stop_cheat_caller_address(pool_address);

    let root_after_second = pool.get_merkle_root();
    assert(root_after_second != root_after_first, 'Root should change again');
}

#[test]
#[should_panic(expected: ('Invalid deposit proof',))]
fn test_deposit_fails_with_invalid_proof() {
    let (user, token_address, deposit_verifier_address, _, pool_address) = setup();

    // Setup: approve pool to spend tokens
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT);
    stop_cheat_caller_address(token_address);

    // Mock verifier to return None (invalid proof)
    let commitment: felt252 = 12345;
    let none_result: Option<Span<u256>> = Option::None;
    start_mock_call(deposit_verifier_address, selector!("verify_ultra_starknet_zk_honk_proof"), none_result);

    // Attempt deposit with invalid proof
    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };
    let proof = array![1, 2, 3];
    let ciphertext: ByteArray = "encrypted_note_data";

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, commitment, proof, ciphertext);
    stop_cheat_caller_address(pool_address);
}

#[test]
#[should_panic(expected: ('Insufficient allowance',))]
fn test_deposit_fails_without_approval() {
    let (user, _, _, _, pool_address) = setup();

    // Do NOT approve tokens

    // Attempt deposit
    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };
    let commitment: felt252 = 12345;
    let proof = array![1, 2, 3];
    let ciphertext: ByteArray = "encrypted_note_data";

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, commitment, proof, ciphertext);
    stop_cheat_caller_address(pool_address);
}

// ==================== TRANSFER TESTS ====================

#[test]
fn test_transfer_success() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    // First deposit
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Execute transfer
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers.clone(), new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);

    // Verify nullifiers are now used
    assert(pool.is_nullifier_used(*nullifiers.at(0)), 'Nullifier 1 should be used');
    assert(pool.is_nullifier_used(*nullifiers.at(1)), 'Nullifier 2 should be used');

    // Verify commitment count increased by 2
    let count = pool.get_commitment_count();
    assert(count == 4, 'Should have 4 commitments');
}

#[test]
fn test_transfer_emits_nullifier_events() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Spy on events
    let mut spy = spy_events();

    // Execute transfer
    let proof = array![10, 20, 30];
    let nullifier_1: felt252 = 111;
    let nullifier_2: felt252 = 222;
    let nullifiers = array![nullifier_1, nullifier_2];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);

    // Verify NullifierUsed events were emitted
    spy
        .assert_emitted(
            @array![
                (
                    pool_address,
                    contracts::privacy_pool::PrivacyPool::Event::NullifierUsed(
                        contracts::privacy_pool::PrivacyPool::NullifierUsed {
                            nullifier: nullifier_1
                        }
                    )
                ),
                (
                    pool_address,
                    contracts::privacy_pool::PrivacyPool::Event::NullifierUsed(
                        contracts::privacy_pool::PrivacyPool::NullifierUsed {
                            nullifier: nullifier_2
                        }
                    )
                )
            ]
        );
}

#[test]
fn test_transfer_emits_new_commitment_events() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Spy on events
    let mut spy = spy_events();

    // Execute transfer
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let commitment_1: felt252 = 333;
    let commitment_2: felt252 = 444;
    let new_commitments = array![commitment_1, commitment_2];
    let ciphertext_1: ByteArray = "new_encrypted_1";
    let ciphertext_2: ByteArray = "new_encrypted_2";
    let ciphertexts = array![ciphertext_1.clone(), ciphertext_2.clone()];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);

    // Verify NewCommitment events were emitted (indices 2 and 3)
    spy
        .assert_emitted(
            @array![
                (
                    pool_address,
                    contracts::privacy_pool::PrivacyPool::Event::NewCommitment(
                        contracts::privacy_pool::PrivacyPool::NewCommitment {
                            commitment: commitment_1, index: 2, ciphertext: ciphertext_1
                        }
                    )
                ),
                (
                    pool_address,
                    contracts::privacy_pool::PrivacyPool::Event::NewCommitment(
                        contracts::privacy_pool::PrivacyPool::NewCommitment {
                            commitment: commitment_2, index: 3, ciphertext: ciphertext_2
                        }
                    )
                )
            ]
        );
}

#[test]
#[should_panic(expected: ('Unknown merkle root',))]
fn test_transfer_fails_with_unknown_root() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    // Use a fake merkle root
    let fake_root: felt252 = 999999;

    // Attempt transfer with unknown root
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, fake_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);
}

#[test]
#[should_panic(expected: ('Nullifier 1 already used',))]
fn test_transfer_fails_with_used_nullifier() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // First transfer
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof.clone(), merkle_root, nullifiers.clone(), new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);

    // Attempt second transfer with same nullifiers (should fail)
    let new_commitments2 = array![555, 666];
    let ciphertexts2 = array!["new_encrypted_3", "new_encrypted_4"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments2, ciphertexts2);
    stop_cheat_caller_address(pool_address);
}

#[test]
#[should_panic(expected: ('Must have 2 nullifiers',))]
fn test_transfer_fails_with_wrong_nullifier_count() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Attempt transfer with only 1 nullifier (should fail)
    let proof = array![10, 20, 30];
    let nullifiers = array![111]; // Wrong count!
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);
}

#[test]
#[should_panic(expected: ('Must have 2 new commitments',))]
fn test_transfer_fails_with_wrong_commitment_count() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Attempt transfer with only 1 commitment (should fail)
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333]; // Wrong count!
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);
}

#[test]
#[should_panic(expected: ('Must have 2 ciphertexts',))]
fn test_transfer_fails_with_wrong_ciphertext_count() {
    let (user, token_address, _, _, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Attempt transfer with only 1 ciphertext (should fail)
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1"]; // Wrong count!

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);
}

#[test]
#[should_panic(expected: ('Invalid transfer proof',))]
fn test_transfer_fails_with_invalid_proof() {
    let (user, token_address, _, transfer_verifier_address, pool_address) = setup();

    // Setup: deposit first
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Mock verifier to return None (invalid proof)
    let none_result: Option<Span<u256>> = Option::None;
    start_mock_call(transfer_verifier_address, selector!("verify_ultra_starknet_zk_honk_proof"), none_result);

    // Attempt transfer with invalid proof
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);
}

// ==================== VIEW FUNCTION TESTS ====================

#[test]
fn test_get_merkle_root() {
    let (user, token_address, _, _, pool_address) = setup();

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    // Initial root should be 0
    let initial_root = pool.get_merkle_root();
    assert(initial_root == 0, 'Initial root should be 0');

    // Setup: deposit
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT);
    stop_cheat_caller_address(token_address);

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    stop_cheat_caller_address(pool_address);

    // Root should be non-zero after deposit
    let new_root = pool.get_merkle_root();
    assert(new_root != 0, 'Root should be non-zero');
    assert(new_root != initial_root, 'Root should have changed');
}

#[test]
fn test_is_nullifier_used() {
    let (user, token_address, _, _, pool_address) = setup();

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    let nullifier: felt252 = 111;

    // Initially, nullifier should not be used
    assert(!pool.is_nullifier_used(nullifier), 'Should not be used initially');

    // Setup: deposit and transfer
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    let merkle_root = pool.get_merkle_root();

    // Execute transfer
    let proof = array![10, 20, 30];
    let nullifiers = array![nullifier, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, merkle_root, nullifiers, new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);

    // After transfer, nullifier should be used
    assert(pool.is_nullifier_used(nullifier), 'Should be used after transfer');
}

#[test]
fn test_get_commitment_count() {
    let (user, token_address, _, _, pool_address) = setup();

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };

    // Initial count should be 0
    assert(pool.get_commitment_count() == 0, 'Initial count should be 0');

    // Setup: approve tokens
    let token = IERC20Dispatcher { contract_address: token_address };
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 3);
    stop_cheat_caller_address(token_address);

    // First deposit
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    stop_cheat_caller_address(pool_address);

    assert(pool.get_commitment_count() == 1, 'Count should be 1');

    // Second deposit
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    assert(pool.get_commitment_count() == 2, 'Count should be 2');

    // Third deposit
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 33333, array![1, 2, 3], "encrypted_3");
    stop_cheat_caller_address(pool_address);

    assert(pool.get_commitment_count() == 3, 'Count should be 3');
}

// ==================== INTEGRATION TESTS ====================

#[test]
fn test_multiple_deposits() {
    let (user, token_address, _, _, pool_address) = setup();

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };
    let token = IERC20Dispatcher { contract_address: token_address };

    // Setup: approve tokens for 5 deposits
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 5);
    stop_cheat_caller_address(token_address);

    // Make 5 deposits
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    pool.deposit(DEPOSIT_AMOUNT, 33333, array![1, 2, 3], "encrypted_3");
    pool.deposit(DEPOSIT_AMOUNT, 44444, array![1, 2, 3], "encrypted_4");
    pool.deposit(DEPOSIT_AMOUNT, 55555, array![1, 2, 3], "encrypted_5");
    stop_cheat_caller_address(pool_address);

    // Verify commitment count
    assert(pool.get_commitment_count() == 5, 'Should have 5 commitments');

    // Verify token balances
    let user_balance = token.balance_of(user);
    let pool_balance = token.balance_of(pool_address);
    assert(
        user_balance == INITIAL_SUPPLY - (DEPOSIT_AMOUNT * 5), 'User balance should decrease'
    );
    assert(pool_balance == DEPOSIT_AMOUNT * 5, 'Pool balance should increase');

    // Verify root is non-zero
    let root = pool.get_merkle_root();
    assert(root != 0, 'Root should be non-zero');
}

#[test]
fn test_deposit_then_transfer_flow() {
    let (user, token_address, _, _, pool_address) = setup();

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };
    let token = IERC20Dispatcher { contract_address: token_address };

    // Setup: approve tokens
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 2);
    stop_cheat_caller_address(token_address);

    // Step 1: Make 2 deposits
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    assert(pool.get_commitment_count() == 2, 'Should have 2 commitments');

    let root_after_deposits = pool.get_merkle_root();

    // Step 2: Execute transfer
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool.transfer(proof, root_after_deposits, nullifiers.clone(), new_commitments, ciphertexts);
    stop_cheat_caller_address(pool_address);

    // Verify state after transfer
    assert(pool.get_commitment_count() == 4, 'Should have 4 commitments');
    assert(pool.is_nullifier_used(*nullifiers.at(0)), 'Nullifier 1 should be used');
    assert(pool.is_nullifier_used(*nullifiers.at(1)), 'Nullifier 2 should be used');

    let root_after_transfer = pool.get_merkle_root();
    assert(root_after_transfer != root_after_deposits, 'Root should change');

    // Verify no token balance changes (transfer is internal)
    let pool_balance = token.balance_of(pool_address);
    assert(pool_balance == DEPOSIT_AMOUNT * 2, 'Pool balance unchanged');
}

#[test]
fn test_transfer_with_historical_root() {
    let (user, token_address, _, _, pool_address) = setup();

    let pool = IPrivacyPoolDispatcher { contract_address: pool_address };
    let token = IERC20Dispatcher { contract_address: token_address };

    // Setup: approve tokens
    start_cheat_caller_address(token_address, user);
    token.approve(pool_address, DEPOSIT_AMOUNT * 3);
    stop_cheat_caller_address(token_address);

    // Step 1: Make 2 deposits
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 11111, array![1, 2, 3], "encrypted_1");
    pool.deposit(DEPOSIT_AMOUNT, 22222, array![1, 2, 3], "encrypted_2");
    stop_cheat_caller_address(pool_address);

    // Save historical root
    let historical_root = pool.get_merkle_root();

    // Step 2: Make another deposit (changes root)
    start_cheat_caller_address(pool_address, user);
    pool.deposit(DEPOSIT_AMOUNT, 33333, array![1, 2, 3], "encrypted_3");
    stop_cheat_caller_address(pool_address);

    let current_root = pool.get_merkle_root();
    assert(current_root != historical_root, 'Root should have changed');

    // Step 3: Transfer using historical root (should succeed)
    let proof = array![10, 20, 30];
    let nullifiers = array![111, 222];
    let new_commitments = array![333, 444];
    let ciphertexts = array!["new_encrypted_1", "new_encrypted_2"];

    start_cheat_caller_address(pool_address, user);
    pool
        .transfer(
            proof, historical_root, nullifiers.clone(), new_commitments, ciphertexts
        ); // Using historical root!
    stop_cheat_caller_address(pool_address);

    // Verify transfer succeeded
    assert(pool.is_nullifier_used(*nullifiers.at(0)), 'Nullifier 1 should be used');
    assert(pool.is_nullifier_used(*nullifiers.at(1)), 'Nullifier 2 should be used');
}
