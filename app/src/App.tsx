import { useState, useEffect } from 'react'
import './App.css'
import { DepositState, Commitment } from './types'
import { init } from 'garaga';
import initNoirC from "@noir-lang/noirc_abi";
import initACVM from "@noir-lang/acvm_js";
import acvm from "@noir-lang/acvm_js/web/acvm_js_bg.wasm?url";
import noirc from "@noir-lang/noirc_abi/web/noirc_abi_wasm_bg.wasm?url";

// Import starknet-react hooks
import { useAccount, useDisconnect } from '@starknet-react/core';

// Import custom hooks
import { useTokenBalance } from './hooks/useTokenBalance';
import { useDeposit } from './hooks/useDeposit';
import { useCommitmentCount } from './hooks/usePrivacyPool';

// Import helpers
import { loadDepositVk } from './helpers/deposit';
import {
  loadNotes,
  getTotalBalance
} from './helpers/storage';

function App() {
  // Starknet-react hooks
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();

  // Token balance
  const { balance: tokenBalance, refetch: refetchBalance } = useTokenBalance(address);

  // Deposit state
  const [depositAmount, setDepositAmount] = useState<string>('1000000000000000000'); // 1 token (18 decimals)
  const [depositVk, setDepositVk] = useState<Uint8Array | null>(null);

  // Use deposit hook
  const { deposit, reset: resetDeposit, state: depositState, error: depositError, txHash: depositTxHash } = useDeposit(depositVk, address);

  // Commitment list state
  const [commitments, setCommitments] = useState<Commitment[]>([]);
  const [totalBalance, setTotalBalance] = useState<string>('0');
  const { refetch: refetchCommitmentCount } = useCommitmentCount();

  // Initialize WASM and load data on mount
  useEffect(() => {
    const init_async = async () => {
      try {
        // Initialize WASM modules
        await Promise.all([
          initACVM(fetch(acvm)),
          initNoirC(fetch(noirc)),
          init()
        ]);
        console.log('WASM initialization complete');

        // Load deposit verification key
        const vk = await loadDepositVk();
        setDepositVk(vk);
        console.log('Deposit VK loaded');

        // Load notes and update balance
        updateCommitmentList();
      } catch (error) {
        console.error('Failed to initialize:', error);
      }
    };

    init_async();
  }, []);

  // Update commitment list and balance
  const updateCommitmentList = () => {
    const notes = loadNotes();
    const total = getTotalBalance();

    const commitmentsFromNotes: Commitment[] = notes.map(note => ({
      commitment: note.commitment,
      index: note.index,
      ciphertext: '',
      note: {
        amount: note.amount,
        owner_pubkey: note.ownerPubkey,
        secret: note.secret
      },
      blockNumber: note.blockNumber,
      transactionHash: note.transactionHash
    }));

    setCommitments(commitmentsFromNotes);
    setTotalBalance(total.toString());
  };

  // Disconnect wallet handler
  const handleDisconnectWallet = async () => {
    try {
      await disconnect();
    } catch (error) {
      console.error('Failed to disconnect wallet:', error);
    }
  };

  // Deposit handler
  const handleDeposit = async () => {
    await deposit(depositAmount);
    // Update UI after deposit
    updateCommitmentList();
    refetchBalance();
    refetchCommitmentCount();
  };

  // Refresh commitments from chain
  const handleRefreshCommitments = async () => {
    try {
      // TODO: Implement event fetching and decryption
      updateCommitmentList();
    } catch (error) {
      console.error('Failed to refresh commitments:', error);
    }
  };

  return (
    <div className="container">
      <h1>StarkShield - Privacy Pool</h1>

      {/* Wallet Connection */}
      <div className="section wallet-section">
        <h2>Wallet</h2>
        {isConnected && (
          <div>
            <p>
              <strong>Address:</strong> {address?.slice(0, 10)}...{address?.slice(-8)}
            </p>
            <p>
              <strong>Token Balance:</strong> {(Number(tokenBalance) / 1e18).toFixed(4)} tokens
            </p>
            <button className="secondary-button" onClick={handleDisconnectWallet}>
              Disconnect
            </button>
          </div>
        )}
      </div>

      {/* Deposit Section */}
      <div className="section deposit-section">
        <h2>Deposit</h2>

        {depositState === DepositState.Initial && (
          <div>
            <div className="input-group">
              <label>Amount (wei):</label>
              <input
                type="text"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                disabled={!isConnected}
              />
            </div>

            <button
              className="primary-button"
              onClick={handleDeposit}
              disabled={!isConnected || !depositVk}
            >
              Deposit
            </button>

            {!isConnected && (
              <p style={{ color: '#f44336', fontSize: '14px' }}>
                Please connect wallet first
              </p>
            )}
          </div>
        )}

        {depositState !== DepositState.Initial && depositState !== DepositState.Completed && (
          <div className="state-indicator active">
            <div className="state-dot"></div>
            <div className="state-label">{depositState}</div>
          </div>
        )}

        {depositError && (
          <div className="error-message">
            Error at stage '{depositState}': {depositError}
          </div>
        )}

        {depositState === DepositState.Completed && (
          <div>
            <div className="success-message">
              Deposit completed successfully!
              {depositTxHash && (
                <p style={{ fontSize: '12px', marginTop: '5px' }}>
                  TX: {depositTxHash.slice(0, 10)}...{depositTxHash.slice(-8)}
                </p>
              )}
            </div>
            <button className="reset-button" onClick={resetDeposit}>
              Make Another Deposit
            </button>
          </div>
        )}
      </div>

      {/* Commitment List */}
      <div className="section commitments-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Your Commitments</h2>
          <button className="secondary-button" onClick={handleRefreshCommitments}>
            Refresh
          </button>
        </div>

        <div className="balance-display">
          <strong>Total Balance:</strong> {(Number(totalBalance) / 1e18).toFixed(4)} tokens
        </div>

        {commitments.length === 0 ? (
          <p style={{ color: '#666', fontStyle: 'italic' }}>No commitments yet</p>
        ) : (
          <table className="commitments-table">
            <thead>
              <tr>
                <th>Index</th>
                <th>Commitment</th>
                <th>Amount</th>
                <th>TX Hash</th>
              </tr>
            </thead>
            <tbody>
              {commitments.map((comm, idx) => (
                <tr key={idx}>
                  <td>{comm.index}</td>
                  <td>{comm.commitment.slice(0, 10)}...{comm.commitment.slice(-8)}</td>
                  <td>{comm.note ? (Number(comm.note.amount) / 1e18).toFixed(4) : 'Encrypted'}</td>
                  <td>
                    {comm.transactionHash ? (
                      <span>
                        {comm.transactionHash.slice(0, 6)}...{comm.transactionHash.slice(-4)}
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default App
