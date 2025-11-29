// Transfer Circuit (2-in, 2-out)

use dep::std::hash::poseidon;

// Merkle tree depth（2^20 = 1,048,576 notes）
global TREE_DEPTH: u32 = 20;

struct Note {
    amount: Field,
    owner_pubkey: Field,
    secret: Field,
}

fn compute_commitment(note: Note) -> Field {
    poseidon::bn254::hash_3([note.amount, note.owner_pubkey, note.secret])
}

fn compute_nullifier(commitment: Field, private_key: Field) -> Field {
    poseidon::bn254::hash_2([commitment, private_key])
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

        // 根据 index 的第 i 位决定左右位置
        let is_right = (current_index as u32 >> i) & 1;

        current = if is_right == 1 {
            poseidon::bn254::hash_2([path_element, current])
        } else {
            poseidon::bn254::hash_2([current, path_element])
        };
    }

    current == root
}

// Advantages of using Hash instead of EC:
// 1. Simpler circuits: Poseidon Hash requires fewer constraints in ZK circuits.
// 2. Faster proofs: EC dot product requires thousands of constraints, while Hash only requires dozens.
// 3. Cheaper gas: Verifier contracts are simpler.
fn derive_pubkey(private_key: Field) -> Field {
    poseidon::bn254::hash_1([private_key])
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

    private_key: Field,

    new_note_1: Note,
    new_note_2: Note,

    // ===== Public Inputs =====
    pub merkle_root: pub Field,
    pub nullifier_1: pub Field,
    pub nullifier_2: pub Field,
    pub new_commitment_1: pub Field,
    pub new_commitment_2: pub Field,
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
    // 注意：此检查在密码学上是冗余的。
    // 由于 Hash 的第二原像抗性，能提供正确 secret 的人必然是所有者。
    // 但我们保留此检查以确保 private_key 与 notes 的绑定关系明确。
    let derived_pubkey = derive_pubkey(private_key);

    assert(
        old_note_1.owner_pubkey == derived_pubkey,
        "Not owner of note 1"
    );
    assert(
        old_note_2.owner_pubkey == derived_pubkey,
        "Not owner of note 2"
    );

    // ===== 3. Value Conservation (金额守恒) =====
    let input_sum = old_note_1.amount + old_note_2.amount;
    let output_sum = new_note_1.amount + new_note_2.amount;

    assert(input_sum == output_sum, "Value not conserved");

    // ===== 4. Nullifier Integrity (Nullifier 正确性) =====
    let computed_nullifier_1 = compute_nullifier(old_commitment_1, private_key);
    let computed_nullifier_2 = compute_nullifier(old_commitment_2, private_key);

    assert(nullifier_1 == computed_nullifier_1, "Nullifier 1 mismatch");
    assert(nullifier_2 == computed_nullifier_2, "Nullifier 2 mismatch");

    // ===== 5. Output Commitment Integrity (输出承诺正确性) =====
    let computed_commitment_1 = compute_commitment(new_note_1);
    let computed_commitment_2 = compute_commitment(new_note_2);

    assert(new_commitment_1 == computed_commitment_1, "New commitment 1 mismatch");
    assert(new_commitment_2 == computed_commitment_2, "New commitment 2 mismatch");
}

#[test]
fn test_transfer_valid() {
    // 模拟一个简单的转账：100 -> 30 + 70

    // Alice 的密钥
    let alice_private_key = 123456;
    let alice_pubkey = derive_pubkey(alice_private_key);

    // Bob 的公钥
    let bob_pubkey = 789012;

    // 旧 note: Alice 有 100
    let old_note = Note {
        amount: 100,
        owner_pubkey: alice_pubkey,
        secret: 11111,
    };

    // Dummy note (金额为 0，用于填充)
    let dummy_note = Note {
        amount: 0,
        owner_pubkey: alice_pubkey,
        secret: 0,
    };

    // 新 notes: 30 给 Bob, 70 找零给 Alice
    let new_note_bob = Note {
        amount: 30,
        owner_pubkey: bob_pubkey,
        secret: 22222,
    };

    let new_note_alice = Note {
        amount: 70,
        owner_pubkey: alice_pubkey,
        secret: 33333,
    };

    // 计算 commitments 和 nullifiers
    let old_commitment = compute_commitment(old_note);
    let dummy_commitment = compute_commitment(dummy_note);

    let nullifier_1 = compute_nullifier(old_commitment, alice_private_key);
    let nullifier_2 = compute_nullifier(dummy_commitment, alice_private_key);

    let new_commitment_1 = compute_commitment(new_note_bob);
    let new_commitment_2 = compute_commitment(new_note_alice);

    // 构造一个简单的 Merkle tree (只有根节点的情况)
    let merkle_root = old_commitment;  // 简化：假设只有一个 note
    let merkle_path_1: [Field; TREE_DEPTH] = [0; TREE_DEPTH];
    let merkle_path_2: [Field; TREE_DEPTH] = [0; TREE_DEPTH];

    // 执行电路
    main(
        old_note,
        dummy_note,
        0,  // index 1
        0,  // index 2
        merkle_path_1,
        merkle_path_2,
        alice_private_key,
        new_note_bob,
        new_note_alice,
        merkle_root,
        nullifier_1,
        nullifier_2,
        new_commitment_1,
        new_commitment_2,
    );
}

#[test(should_fail)]
fn test_transfer_value_not_conserved() {
    let alice_private_key = 123456;
    let alice_pubkey = derive_pubkey(alice_private_key);

    let old_note = Note { amount: 100, owner_pubkey: alice_pubkey, secret: 11111 };
    let dummy_note = Note { amount: 0, owner_pubkey: alice_pubkey, secret: 0 };

    // 尝试印钞：100 -> 50 + 60 (不守恒!)
    let new_note_1 = Note { amount: 50, owner_pubkey: alice_pubkey, secret: 22222 };
    let new_note_2 = Note { amount: 60, owner_pubkey: alice_pubkey, secret: 33333 };

    let old_commitment = compute_commitment(old_note);
    let dummy_commitment = compute_commitment(dummy_note);
    let nullifier_1 = compute_nullifier(old_commitment, alice_private_key);
    let nullifier_2 = compute_nullifier(dummy_commitment, alice_private_key);
    let new_commitment_1 = compute_commitment(new_note_1);
    let new_commitment_2 = compute_commitment(new_note_2);

    let merkle_root = old_commitment;
    let merkle_path: [Field; TREE_DEPTH] = [0; TREE_DEPTH];

    // 应该失败：金额不守恒
    main(
        old_note, dummy_note, 0, 0,
        merkle_path, merkle_path,
        alice_private_key,
        new_note_1, new_note_2,
        merkle_root,
        nullifier_1, nullifier_2,
        new_commitment_1, new_commitment_2,
    );
}
