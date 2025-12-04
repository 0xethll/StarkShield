import { useState, useEffect } from 'react'
import './App.css'
import { DepositState, Commitment } from './types'
import { init } from 'garaga';
import initNoirC from "@noir-lang/noirc_abi";
import initACVM from "@noir-lang/acvm_js";
import acvm from "@noir-lang/acvm_js/web/acvm_js_bg.wasm?url";
import noirc from "@noir-lang/noirc_abi/web/noirc_abi_wasm_bg.wasm?url";

// Import starknet-react hooks
import { useAccount, useDisconnect, useConnect } from '@starknet-react/core';

// Import custom hooks
import { useTokenBalance } from './hooks/useTokenBalance';
import { useDeposit } from './hooks/useDeposit';
import { useCommitmentCount } from './hooks/usePrivacyPool';
import { useEncryptionKeys } from './hooks/useEncryptionKeys';

// Import helpers
import { loadDepositVk } from './helpers/deposit';
import {
  loadNotes,
  getTotalBalance
} from './helpers/storage';

function App() {
  // Starknet-react hooks
  const { address, isConnected } = useAccount();

  const {connect, connectors} = useConnect();
  const { disconnect } = useDisconnect();

  // Encryption keys hook
  const {
    hasKeys,
    isLoading: keysLoading,
    error: keysError,
    generateKeys,
    clearKeys,
    getPublicKey,
    getPrivateKey
  } = useEncryptionKeys();

  // Token balance
  const { balance: tokenBalance, refetch: refetchBalance } = useTokenBalance(address);

  // Deposit state
  const [depositAmount, setDepositAmount] = useState<string>('1'); // Amount in MTK
  const [depositVk, setDepositVk] = useState<Uint8Array | null>(null);

  // Modal state
  const [showKeysModal, setShowKeysModal] = useState<boolean>(false);

  // Use deposit hook (pass derived encryption public key directly from hasKeys check)
  const { deposit, reset: resetDeposit, state: depositState, error: depositError, txHash: depositTxHash } = useDeposit(depositVk, address, hasKeys ? getPublicKey() : null);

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


  // Deposit handler
  const handleDeposit = async () => {
    // Check if user has encryption keys
    if (!hasKeys) {
      setShowKeysModal(true);
      return;
    }

    // Convert MTK to wei (multiply by 10^18)
    const amountInWei = (parseFloat(depositAmount) * 1e18).toString();
    await deposit(amountInWei);
    // Update UI after deposit
    updateCommitmentList();
    refetchBalance();
    refetchCommitmentCount();
  };

  // Quick amount setter
  const setQuickAmount = (amount: string) => {
    setDepositAmount(amount);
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
      {/* Header / Navbar */}
      <header className="app-header">
        <h1 className="app-title">🔐 StarkShield</h1>

        <div className="header-actions">
          {/* Encryption Keys Button */}
          {isConnected && (
            <button
              className={`keys-status-btn ${hasKeys ? 'has-keys' : 'no-keys'}`}
              onClick={() => setShowKeysModal(true)}
            >
              🔑 {hasKeys ? '✓ Keys Generated' : '⚠️ Generate Keys'}
            </button>
          )}

          {/* Wallet Connection */}
          {isConnected && (
            <div className="wallet-info">
              <span className="wallet-address">
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </span>
              <button className="secondary-button" onClick={() => disconnect()}>
                Disconnect
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {!isConnected ? (
          <div className="main-card">
            <div className="connect-wallet-prompt">
              <div className="wallet-prompt-icon">🔐</div>
              <div>
                <h2 className="wallet-prompt-title">Welcome to StarkShield</h2>
                <p className="wallet-prompt-description">
                  Privacy-preserving payment protocol on Starknet. Connect your wallet to start making anonymous transactions.
                </p>
              </div>

              <div className="wallet-buttons-container">
                {connectors.map((connector) => {
                  if (connector.available()) {
                    return (
                      <button
                        key={connector.id}
                        className="wallet-connect-btn"
                        onClick={() => connect({ connector })}
                      >
                        Connect {connector.name}
                      </button>
                    );
                  }
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="main-card">
            {/* Balance Section */}
            <div className="balance-section">
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600, opacity: 0.95 }}>
                Your Balances
              </h2>
              <div className="balance-grid">
                <div className="balance-item">
                  <div className="balance-label">Total Private Balance</div>
                  <div className="balance-amount">
                    {(Number(totalBalance) / 1e18).toFixed(4)} MTK
                  </div>
                </div>
                <div className="balance-item">
                  <div className="balance-label">Available to Deposit</div>
                  <div className="balance-amount">
                    {(Number(tokenBalance) / 1e18).toFixed(4)} MTK
                  </div>
                </div>
              </div>
            </div>

            {/* Deposit Section */}
            <div className="deposit-section">
              <h2>Deposit Funds</h2>

              {depositState === DepositState.Initial && (
                <div>
                  {!hasKeys && (
                    <div className="deposit-warning">
                      ⚠️ You need to generate encryption keys before depositing.
                      <button
                        className="secondary-button"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => setShowKeysModal(true)}
                      >
                        Generate Keys
                      </button>
                    </div>
                  )}

                  <div className="amount-input-group">
                    <div className="amount-input-wrapper">
                      <input
                        type="number"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        placeholder="0.0"
                        step="0.1"
                        min="0"
                      />
                      <span className="amount-unit">MTK</span>
                    </div>

                    <div className="quick-amount-buttons">
                      <button className="quick-amount-btn" onClick={() => setQuickAmount('0.1')}>
                        0.1 MTK
                      </button>
                      <button className="quick-amount-btn" onClick={() => setQuickAmount('0.5')}>
                        0.5 MTK
                      </button>
                      <button className="quick-amount-btn" onClick={() => setQuickAmount('1')}>
                        1 MTK
                      </button>
                      <button className="quick-amount-btn" onClick={() => setQuickAmount('5')}>
                        5 MTK
                      </button>
                    </div>
                  </div>

                  <button
                    className="primary-button"
                    onClick={handleDeposit}
                    disabled={!depositVk || !depositAmount || parseFloat(depositAmount) <= 0}
                  >
                    Deposit to Privacy Pool
                  </button>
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
                    ✓ Deposit completed successfully!
                    {depositTxHash && (
                      <p style={{ fontSize: '0.85rem', marginTop: '0.5rem', opacity: 0.9 }}>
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

            {/* Commitments Section */}
            <div className="commitments-section">
              <div className="commitments-header">
                <h2>Your Commitments</h2>
                <button className="secondary-button" onClick={handleRefreshCommitments}>
                  🔄 Refresh
                </button>
              </div>

              {commitments.length === 0 ? (
                <p style={{ color: '#718096', fontStyle: 'italic', textAlign: 'center', padding: '2rem' }}>
                  No commitments yet. Make a deposit to get started!
                </p>
              ) : (
                <div className="commitments-grid">
                  {commitments.map((comm, idx) => (
                    <div key={idx} className="commitment-card">
                      <div className="commitment-card-header">
                        <span className="commitment-index">#{comm.index}</span>
                        <span className="commitment-amount">
                          {comm.note ? (Number(comm.note.amount) / 1e18).toFixed(4) : 'Encrypted'} MTK
                        </span>
                      </div>
                      <div className="commitment-details">
                        <div className="commitment-detail-row">
                          <span className="commitment-detail-label">Commitment</span>
                          <span className="commitment-detail-value">
                            {comm.commitment.slice(0, 12)}...{comm.commitment.slice(-10)}
                          </span>
                        </div>
                        {comm.transactionHash && (
                          <div className="commitment-detail-row">
                            <span className="commitment-detail-label">Transaction</span>
                            <span className="commitment-detail-value">
                              {comm.transactionHash.slice(0, 12)}...{comm.transactionHash.slice(-10)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Encryption Keys Modal */}
      {showKeysModal && (
        <div className="modal-overlay" onClick={() => setShowKeysModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🔑 Encryption Keys</h2>
              <button className="modal-close-btn" onClick={() => setShowKeysModal(false)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              {!hasKeys ? (
                <div>
                  <p style={{ marginBottom: '1.5rem', color: '#4a5568' }}>
                    Generate encryption keys by signing a message with your wallet.
                    This does <strong>NOT</strong> give access to your funds.
                  </p>
                  <button
                    className="primary-button"
                    onClick={generateKeys}
                    disabled={keysLoading}
                    style={{ width: '100%' }}
                  >
                    {keysLoading ? 'Generating...' : '🔑 Generate Encryption Keys'}
                  </button>
                  {keysError && (
                    <div className="error-message" style={{ marginTop: '1rem' }}>
                      {keysError}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="success-message" style={{ marginBottom: '1.5rem' }}>
                    ✓ Encryption keys generated successfully
                  </div>

                  <div className="key-field">
                    <label>Public Key (share to receive encrypted notes):</label>
                    <div className="key-input-group">
                      <input type="text" value={getPublicKey() || ''} readOnly />
                      <button
                        className="secondary-button copy-btn"
                        onClick={() => {
                          const pubKey = getPublicKey();
                          if (pubKey) {
                            navigator.clipboard.writeText(pubKey);
                            alert('Public key copied to clipboard!');
                          }
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  </div>

                  <div className="key-field">
                    <label>Private Key (⚠️ KEEP SECRET):</label>
                    <div className="key-input-group">
                      <input type="password" value={getPrivateKey() || ''} readOnly />
                      <button
                        className="secondary-button copy-btn"
                        onClick={() => {
                          const privKey = getPrivateKey();
                          if (privKey) {
                            navigator.clipboard.writeText(privKey);
                            alert('⚠️ Private key copied! Keep it safe!');
                          }
                        }}
                      >
                        Copy
                      </button>
                    </div>
                    <div className="key-warning">
                      ⚠️ Never share your private key. Anyone with this can decrypt your notes.
                    </div>
                  </div>

                  <button
                    className="danger-button"
                    style={{ width: '100%', marginTop: '1rem' }}
                    onClick={() => {
                      if (confirm('Are you sure you want to clear your encryption keys? You will need to regenerate them.')) {
                        clearKeys();
                        setShowKeysModal(false);
                      }
                    }}
                  >
                    Clear Keys
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
