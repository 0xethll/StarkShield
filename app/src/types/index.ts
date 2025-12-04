export enum ProofState {
  Initial = 'Initial',
  GeneratingWitness = 'Generating witness',
  GeneratingProof = 'Generating proof',
  PreparingCalldata = 'Preparing calldata',
  ConnectingWallet = 'Connecting wallet',
  SendingTransaction = 'Sending transaction',
  ProofVerified = 'Proof is verified'
}

export interface ProofStateData {
  state: ProofState;
  error?: string;
}

// Deposit-specific states
export enum DepositState {
  Initial = 'Initial',
  GeneratingProof = 'Generating proof',
  ApprovingTokens = 'Approving tokens',
  SubmittingDeposit = 'Submitting deposit',
  Completed = 'Completed'
}

export interface DepositStateData {
  state: DepositState;
  error?: string;
  txHash?: string;
}

// Note structure matching the Noir circuit
export interface Note {
  amount: string;
  owner_pubkey: string;
  secret: string;
}

// Commitment with metadata
export interface Commitment {
  commitment: string;
  index: number;
  ciphertext: string;
  note?: Note; // Decrypted note if owned by user
  blockNumber?: number;
  transactionHash?: string;
}
