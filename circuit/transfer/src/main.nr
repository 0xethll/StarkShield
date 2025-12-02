// Transfer Circuit (2-in, 2-out)

use poseidon::poseidon::bn254;

// Merkle tree depth (2^20 = 1,048,576 notes)
global TREE_DEPTH: u32 = 20;

struct Note {
    amount: Field,
    owner_pubkey: Field,
    secret: Field,
}

fn compute_commitment(note: Note) -> Field {
    bn254::hash_3([note.amount, note.owner_pubkey, note.secret])
}

// Compute nullifier using both commitment and secret
// Using commitment and priKey is best but needs different public address derived from prikey
fn compute_nullifier(commitment: Field, secret: Field) -> Field {
    bn254::hash_2([commitment, secret])
}

fn verify_merkle_proof(
    leaf: Field,
    index: Field,
    path: [Field; TREE_DEPTH],
    root: Field
) -> bool {
    let mut current = leaf;
    let mut current_index = index;

    for i in 0..TREE_DEPTH {
        let path_element = path[i];

        // Determine if current node is right child (based on i-th bit of index)
        let is_right = (current_index as u32 >> i as u8) & 1;

        current = if is_right == 1 {
            bn254::hash_2([path_element, current])
        } else {
            bn254::hash_2([current, path_element])
        };
    }

    current == root
}

fn main(
    // ===== Private Inputs =====
    old_note_1: Note,
    old_note_2: Note,

    // Merkle proof
    old_index_1: Field,  // Positon in the Merkle tree
    old_index_2: Field,
    old_path_1: [Field; TREE_DEPTH],
    old_path_2: [Field; TREE_DEPTH],

    new_note_1: Note,
    new_note_2: Note,

    // ===== Public Inputs =====
    caller_address: pub Field,     // Starknet account address of the caller
    merkle_root: pub Field,
    nullifier_1: pub Field,
    nullifier_2: pub Field,
    new_commitment_1: pub Field,
    new_commitment_2: pub Field,
) {
    // ===== 1. Membership Check =====
    let old_commitment_1 = compute_commitment(old_note_1);
    let old_commitment_2 = compute_commitment(old_note_2);

    assert(
        verify_merkle_proof(old_commitment_1, old_index_1, old_path_1, merkle_root),
        "Old note 1 not in tree"
    );
    assert(
        verify_merkle_proof(old_commitment_2, old_index_2, old_path_2, merkle_root),
        "Old note 2 not in tree"
    );

    // ===== 2. Ownership Check =====
    // Verify that the caller is the owner of the notes being spent
    // This is enforced at the contract level via get_caller_address()
    assert(
        old_note_1.owner_pubkey == caller_address,
        "Caller not owner of note 1"
    );
    assert(
        old_note_2.owner_pubkey == caller_address,
        "Caller not owner of note 2"
    );

    // ===== 3. Value Conservation =====
    let input_sum = old_note_1.amount + old_note_2.amount;
    let output_sum = new_note_1.amount + new_note_2.amount;

    assert(input_sum == output_sum, "Value not conserved");

    // ===== 4. Nullifier Integrity =====
    let computed_nullifier_1 = compute_nullifier(old_commitment_1, old_note_1.secret);
    let computed_nullifier_2 = compute_nullifier(old_commitment_2, old_note_2.secret);

    assert(nullifier_1 == computed_nullifier_1, "Nullifier 1 mismatch");
    assert(nullifier_2 == computed_nullifier_2, "Nullifier 2 mismatch");

    // ===== 5. Output Commitment Integrity =====
    let computed_commitment_1 = compute_commitment(new_note_1);
    let computed_commitment_2 = compute_commitment(new_note_2);

    assert(new_commitment_1 == computed_commitment_1, "New commitment 1 mismatch");
    assert(new_commitment_2 == computed_commitment_2, "New commitment 2 mismatch");
}

#[test]
fn test_transfer_valid() {

    let alice_address = 0x123456789abcdef;

    let bob_address = 0x987654321fedcba;

    let old_note = Note {
        amount: 100,
        owner_pubkey: alice_address,
        secret: 11111,
    };

    let dummy_note = Note {
        amount: 0,
        owner_pubkey: alice_address,
        secret: 0,
    };

    let new_note_bob = Note {
        amount: 30,
        owner_pubkey: bob_address,
        secret: 22222,
    };

    let new_note_alice = Note {
        amount: 70,
        owner_pubkey: alice_address,
        secret: 33333,
    };

    let old_commitment = compute_commitment(old_note);
    let dummy_commitment = compute_commitment(dummy_note);

    let nullifier_1 = compute_nullifier(old_commitment, old_note.secret);
    let nullifier_2 = compute_nullifier(dummy_commitment, dummy_note.secret);

    let new_commitment_1 = compute_commitment(new_note_bob);
    let new_commitment_2 = compute_commitment(new_note_alice);

    // Build a simple merkle tree with 2 leaves
    // old_commitment at index 0, dummy_commitment at index 1
    let mut merkle_path_1 = [0; TREE_DEPTH];
    merkle_path_1[0] = dummy_commitment;  // Sibling of old_commitment

    let mut merkle_path_2 = [0; TREE_DEPTH];
    merkle_path_2[0] = old_commitment;  // Sibling of dummy_commitment

    // Compute root: hash(old_commitment, dummy_commitment) then hash with 0s
    let mut merkle_root = bn254::hash_2([old_commitment, dummy_commitment]);
    for _i in 1..TREE_DEPTH {
        merkle_root = bn254::hash_2([merkle_root, 0]);
    }

    main(
        old_note,
        dummy_note,
        0,  // index 0
        1,  // index 1
        merkle_path_1,
        merkle_path_2,
        new_note_bob,
        new_note_alice,
        alice_address,  // caller_address
        merkle_root,
        nullifier_1,
        nullifier_2,
        new_commitment_1,
        new_commitment_2,
    );
}

#[test(should_fail)]
fn test_transfer_value_not_conserved() {
    let alice_address = 0x123456789abcdef;

    let old_note = Note { amount: 100, owner_pubkey: alice_address, secret: 11111 };
    let dummy_note = Note { amount: 0, owner_pubkey: alice_address, secret: 0 };

    let new_note_1 = Note { amount: 50, owner_pubkey: alice_address, secret: 22222 };
    let new_note_2 = Note { amount: 60, owner_pubkey: alice_address, secret: 33333 };

    let old_commitment = compute_commitment(old_note);
    let dummy_commitment = compute_commitment(dummy_note);
    let nullifier_1 = compute_nullifier(old_commitment, old_note.secret);
    let nullifier_2 = compute_nullifier(dummy_commitment, dummy_note.secret);
    let new_commitment_1 = compute_commitment(new_note_1);
    let new_commitment_2 = compute_commitment(new_note_2);

    let merkle_root = old_commitment;
    let merkle_path: [Field; TREE_DEPTH] = [0; TREE_DEPTH];

    main(
        old_note, dummy_note, 0, 0,
        merkle_path, merkle_path,
        new_note_1, new_note_2,
        alice_address,  // caller_address
        merkle_root,
        nullifier_1, nullifier_2,
        new_commitment_1, new_commitment_2,
    );
}

#[test(should_fail)]
fn test_transfer_wrong_caller() {
    let alice_address = 0x123456789abcdef;
    let bob_address = 0x987654321fedcba;

    let old_note = Note { amount: 100, owner_pubkey: alice_address, secret: 11111 };
    let dummy_note = Note { amount: 0, owner_pubkey: alice_address, secret: 0 };

    let new_note_1 = Note { amount: 100, owner_pubkey: bob_address, secret: 22222 };
    let new_note_2 = Note { amount: 0, owner_pubkey: bob_address, secret: 33333 };

    let old_commitment = compute_commitment(old_note);
    let dummy_commitment = compute_commitment(dummy_note);
    let nullifier_1 = compute_nullifier(old_commitment, old_note.secret);
    let nullifier_2 = compute_nullifier(dummy_commitment, dummy_note.secret);
    let new_commitment_1 = compute_commitment(new_note_1);
    let new_commitment_2 = compute_commitment(new_note_2);

    let merkle_path: [Field; TREE_DEPTH] = [0; TREE_DEPTH];

    // Compute correct merkle root
    let mut merkle_root = old_commitment;
    for _ in 0..TREE_DEPTH {
        merkle_root = bn254::hash_2([merkle_root, 0]);
    }

    main(
        old_note, dummy_note, 0, 0,
        merkle_path, merkle_path,
        new_note_1, new_note_2,
        bob_address,
        merkle_root,
        nullifier_1, nullifier_2,
        new_commitment_1, new_commitment_2,
    );
}
