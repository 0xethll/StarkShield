// Deposit Circuit

use poseidon::poseidon::bn254;

fn compute_commitment(amount: Field, owner_pubkey: Field, secret: Field) -> Field {
    bn254::hash_3([amount, owner_pubkey, secret])
}

fn main(
    // Private inputs
    owner_pubkey: Field,
    secret: Field,

    // Public inputs
    amount: pub Field,
    commitment: pub Field
) {
    let computed_commitment = compute_commitment(amount, owner_pubkey, secret);

    assert(computed_commitment == commitment, "Commitment mismatch");
}

#[test]
fn test_deposit_to_self() {
    let amount = 100;
    let alice_pubkey = 12345;
    let secret = 67890;

    let commitment = compute_commitment(amount, alice_pubkey, secret);

    main(alice_pubkey, secret, amount, commitment);
}

#[test]
fn test_deposit_to_others() {
    let amount = 100;
    let bob_pubkey = 99999;
    let secret = 67890;

    let commitment = compute_commitment(amount, bob_pubkey, secret);

    main(bob_pubkey, secret, amount, commitment);
}

#[test(should_fail)]
fn test_deposit_wrong_amount() {
    let amount = 100;
    let alice_pubkey = 12345;
    let secret = 67890;

    let commitment = compute_commitment(200, alice_pubkey, secret);

    main(alice_pubkey, secret, amount, commitment);
}

#[test]
fn print_commitment() {
    let amount = 1000000000000000000;
    let owner_pubkey = 0x44c4aac32ccb5351ef6f70c08b472c794cee7501a6b88a2a1d76eb4038e7948;
    let secret = 678901;

    let commitment = compute_commitment(amount, owner_pubkey, secret);

    std::println(commitment);
}