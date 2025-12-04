# StarkShield

A privacy-preserving payment system built on Starknet using zero-knowledge proofs to enable confidential transactions.

## Overview

StarkShield enables private payments on Starknet by leveraging zero-knowledge proofs (ZKPs) to hide transaction details including amounts, senders, and recipients. Users can deposit tokens into a shared privacy pool and make transfers without revealing their identity or transaction amounts on-chain.

### Problems Solved

- **Private Payroll**: Pay employees without revealing individual salary amounts or employer-employee relationships
- **Anonymous Donations**: Enable confidential charitable contributions without exposing donor identities
- **Confidential Payments**: Transfer value while maintaining privacy of both sender and recipient
- **General Financial Privacy**: Protect transaction details from public blockchain observers

## Architecture

### Technology Stack

- **Zero-Knowledge Circuits**: [Noir](https://noir-lang.org/) - for writing privacy-preserving circuits
- **Smart Contracts**: [Cairo](https://cairo-lang.org/) on [Starknet](https://starknet.io/) - for on-chain verification and state management
- **ZK Verifier Generation**: [Garaga](https://github.com/keep-starknet-strange/garaga) - converts Noir proofs to Starknet-compatible verifiers
- **Frontend**: React + TypeScript with starknet-react for wallet integration
- **Cryptography**:
  - Poseidon hash (BN254) for commitments and merkle trees
  - ECIES encryption for note privacy
  - Signature-derived encryption keys

### Core Components

1. **Noir Circuits** (`/circuit`)
   - `deposit/`: Proves valid commitment creation
   - `transfer/`: Proves valid private transfers with 2-input-2-output design

2. **Starknet Contracts** (`/contracts`)
   - `privacy_pool.cairo`: Main contract managing deposits, transfers, and verification
   - `merkle_tree.cairo`: Component implementing the commitment tree with historical roots
   - `verifier.cairo`: Garaga-generated ZK proof verifier

3. **Client Application** (`/app`)
   - React-based UI for deposits and transfers
   - Encryption key derivation from wallet signatures
   - Local note storage and management
   - Proof generation using Barretenberg

## How It Works

### Core Concepts

#### Note
A note represents ownership of funds in the privacy pool. Each note contains:
```
Note = {
  amount: Field,          // Token amount
  owner_pubkey: Field,    // Owner's Starknet address
  secret: Field           // Random secret value
}
```

#### Commitment
A commitment is a cryptographic hash of a note, making it public without revealing the note's contents:
```
Commitment = Poseidon(amount, owner_pubkey, secret)
```

All commitments are stored in an on-chain Merkle tree, allowing users to prove note membership without revealing which note they own.

#### Nullifier
A nullifier prevents double-spending by marking notes as spent without revealing which note was spent:
```
Nullifier = Poseidon(commitment, secret)
```

When a transfer occurs, nullifiers are published on-chain. Since nullifiers are cryptographically derived but don't reveal the original note, they break the link between sender and recipient.

#### Ciphertext
Each commitment is accompanied by an encrypted version of the note. Only the intended recipient can decrypt it using their private encryption key:
```
Ciphertext = ECIES_Encrypt(note, recipient_public_key)
```

This allows users to monitor the chain for their incoming notes by attempting to decrypt all ciphertexts.

#### Merkle Tree
All commitments are organized in a binary Merkle tree (depth 20, capacity 1,048,576 notes). Users prove note ownership by providing a Merkle path from their commitment to the published root.

### Operations

#### 1. Deposit
Users deposit ERC20 tokens and create a new commitment:

1. User generates a random secret
2. Client computes `commitment = Poseidon(amount, owner_pubkey, secret)`
3. Client generates a ZK proof proving: "I know (owner_pubkey, secret) such that commitment = Poseidon(amount, owner_pubkey, secret)"
4. User submits proof + commitment to contract
5. Contract verifies proof and transfers tokens from user
6. Contract inserts commitment into Merkle tree
7. Contract emits event with commitment + encrypted note

**Circuit**: `/circuit/deposit/src/main.nr`

#### 2. Transfer
Users spend existing notes to create new notes (2-in-2-out UTXO model):

1. User selects 2 input notes (may include a dummy note with 0 value)
2. User creates 2 output notes (recipient note + change note)
3. Client generates ZK proof proving:
   - Both input notes exist in the Merkle tree
   - Caller owns both input notes (owner_pubkey matches caller address)
   - Input sum equals output sum (value conservation)
   - Nullifiers correctly computed
   - Output commitments correctly computed
4. User submits proof + nullifiers + new commitments to contract
5. Contract verifies proof against a known Merkle root (current or historical)
6. Contract marks nullifiers as spent
7. Contract inserts new commitments into Merkle tree
8. Contract emits events with new commitments + encrypted notes

**Circuit**: `/circuit/transfer/src/main.nr`

#### 3. Withdrawal (Planned)
Users will be able to withdraw tokens from the privacy pool by burning a note and proving ownership.

## Technical Challenges & Solutions

### 1. Cross-Platform Poseidon Hash Consistency

**Challenge**: The Poseidon hash function must compute identical results in both Noir circuits and Cairo contracts. Any mismatch would cause valid proofs to fail verification.

**Solution**:
- Noir circuits use `poseidon::bn254::hash_2` and `hash_3` from the standard library
- Cairo contracts use Garaga's `poseidon_hash_2_bn254` function
- Client uses `circomlibjs` for JavaScript-side computation
- All implementations target the BN254 curve with compatible parameters
- Extensive testing ensures consistency across all platforms

**Implementation**: See `merkle_tree.cairo:59-61` and `transfer/main.nr:18-22`

### 2. Historical Merkle Roots

**Challenge**: When a user prepares a transfer, they generate a proof against the current Merkle root. However, by the time their transaction is submitted, other users may have added new commitments, changing the root. This would invalidate the proof.

**Solution**: Implement a circular buffer of historical roots (last 100 roots):
- Before updating the Merkle root, save the old root to history
- During transfer verification, accept proofs against any known root (current or historical)
- Oldest roots are rotated out when the buffer fills

**Implementation**: See `merkle_tree.cairo:180-203` and `privacy_pool.cairo:167-168`

### 3. Privacy Through Nullifiers

**Challenge**: When Alice transfers to Bob, she consumes her old note and creates new notes. If we simply marked commitments as spent, observers could link Alice's old commitment to Bob's new commitment, breaking privacy.

**Solution**: Use cryptographic nullifiers:
- Nullifiers are derived from the commitment and secret: `Poseidon(commitment, secret)`
- Only the note owner can compute the correct nullifier
- Nullifiers are published when spending, not commitments
- Since nullifiers don't reveal the original commitment, the link between input and output notes is broken

**Example**: When Alice (commitment A, balance 3) sends 1 token to Bob:
- Alice creates nullifier N = Poseidon(A, secret_A)
- Alice creates two new notes: B (Bob, amount 1) and C (Alice, amount 2)
- On-chain observers see: nullifier N and commitments B, C
- They cannot determine that B and C came from A

**Implementation**: See `transfer/main.nr:102-107` and `privacy_pool.cairo:170-174`

### 4. Client-Side Event Monitoring with Encryption

**Challenge**: Users need to monitor the blockchain for incoming notes. Since commitments are public but meaningless hashes, users cannot identify which commitments belong to them. Wallets don't expose private keys for decryption.

**Solution**: Signature-derived encryption keys:
1. When first using the app, users sign a standard message: "Generate encryption keys"
2. Client derives a secp256k1 keypair from the signature (SHA-256 hash of signature → private key)
3. Encryption keys are deterministic per wallet (same signature → same keys)
4. Public encryption key is used to encrypt notes on-chain
5. Users can decrypt all ciphertexts locally; successful decryption means "this note is mine"

**Benefits**:
- No need for wallets to expose private keys
- Deterministic key derivation (same keys on any device)
- Compatible with all Starknet wallets
- Keys stored in sessionStorage for convenience

**Implementation**: See `useEncryptionKeys.ts` and `crypto.ts:23-46`

### 5. UTXO Fragmentation Prevention

**Challenge**: If each transfer consumed 1 input and created 2 outputs (like Bitcoin), users would quickly accumulate many small-value notes, making it expensive to combine them later (each note requires a Merkle proof).

**Solution**: 2-input-2-output design:
- Each transfer consumes 2 notes and creates 2 notes
- Users can combine small notes efficiently
- Dummy notes (amount 0, owner = self) can be used when only 1 real input is needed

**Example**:
```
Inputs:
- Note A (amount: 5)
- Note B (amount: 5)

Outputs:
- Note C (recipient, amount: 7)
- Note D (change, amount: 3)
```

**Trade-offs**:
- Slightly higher proving cost (2 Merkle proofs instead of 1)
- Better long-term scalability and lower note fragmentation
- More flexible for combining notes

**Implementation**: See `transfer/main.nr:49-70` (circuit has 2 old_note inputs and 2 new_note outputs)

## Current Status

### ✅ Implemented
- **Circuits**: Deposit and Transfer circuits fully functional
- **Contracts**: Deposit and Transfer verification with Garaga verifiers
- **Merkle Tree**: Full implementation with historical roots
- **Client**: Deposit flow with proof generation and encryption
- **Encryption**: Signature-derived key management

### 🚧 In Progress
- **Frontend**: Transfer interface (circuit and contracts ready)

### 📋 Planned
- **Withdrawal**: Circuit and contract implementation
- **Note Selection**: Automatic UTXO selection algorithm

## Setup & Development

See [SETUP.md](./SETUP.md) for detailed installation and deployment instructions.

### Quick Start

1. **Install dependencies**:
```bash
make install-noir
make install-barretenberg
pip install garaga==0.18.1
```

2. **Compile circuits**:
```bash
cd circuit
nargo build --workspace
```

3. **Generate verifiers**:
```bash
garaga gen --system ultra_starknet_zk_honk --vk ./circuit/target/deposit_vk/vk --project-name verifier_deposit
garaga gen --system ultra_starknet_zk_honk --vk ./circuit/target/transfer_vk/vk --project-name verifier_transfer
```

4. **Deploy contracts**:
```bash
make account-create
# Fund account via faucet
make account-deploy
# Deploy contracts (see SETUP.md)
```

5. **Run frontend**:
```bash
cd app
bun install
bun run dev
```

## Project Structure

```
StarkShield/
├── circuit/              # Noir zero-knowledge circuits
│   ├── deposit/          # Deposit proof circuit
│   └── transfer/         # Transfer proof circuit (2-in-2-out)
├── contracts/            # Cairo smart contracts
│   ├── src/
│   │   ├── privacy_pool.cairo      # Main privacy pool contract
│   │   ├── merkle_tree.cairo       # Merkle tree component
│   │   ├── verifier.cairo          # Verifier interface
│   │   └── mock_erc20.cairo        # Test token
│   └── tests/
├── app/                  # React frontend
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── hooks/        # React hooks (deposit, encryption, etc.)
│   │   └── helpers/      # Crypto, proof generation, storage
│   └── artifacts/        # Compiled circuits and ABIs
├── verifier_deposit/     # Auto-generated Garaga verifier (deposit)
├── verifier_transfer/    # Auto-generated Garaga verifier (transfer)
└── Makefile             # Build and deployment scripts
```


## License

MIT License - see LICENSE file for details

## Acknowledgments

- [Noir](https://noir-lang.org/) for the ZK circuit language
- [Starknet](https://starknet.io/) for the L2 platform
- [Garaga](https://github.com/keep-starknet-strange/garaga) for proof verification tooling
- [Tornado Cash](https://github.com/tornadocash) for privacy pool inspiration
- [Aztec Protocol](https://aztec.network/) for UTXO-based private transactions inspiration

---

**⚠️ Disclaimer**: This is experimental software. Use at your own risk. Do not use in production without thorough auditing.
