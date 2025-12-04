/**
 * Custom hook for deposit functionality
 */

import { useState, useCallback } from 'react';
import { useAccount, useContract } from '@starknet-react/core';
import { DepositState } from '../types';
import { generateDepositProof } from '../helpers/deposit';
import { PRIVACY_POOL_ADDRESS, PRIVACY_POOL_ABI, MOCK_ERC20_ADDRESS, ERC20_ABI } from '../helpers/contracts';
import { saveNote } from '../helpers/storage';
import { useCommitmentCount } from './usePrivacyPool';

export function useDeposit(depositVk: Uint8Array | null, ownerAddress: string | undefined, pubKey: string | null | undefined) {
  const { account } = useAccount();
  const [state, setState] = useState(DepositState.Initial);
  const [error, setError] = useState<string | undefined>();
  const [txHash, setTxHash] = useState<string | undefined>();
  const { refetch: refetchCommitmentCount } = useCommitmentCount();

  const { contract: privacyPoolContract } = useContract({
    address: PRIVACY_POOL_ADDRESS,
    abi: PRIVACY_POOL_ABI,
  });

  const { contract: tokenContract } = useContract({
    address: MOCK_ERC20_ADDRESS,
    abi: ERC20_ABI,
  });

  const deposit = useCallback(async (amount: string) => {
    if (!account) {
      setError('Wallet not connected');
      return;
    }

    if (!ownerAddress) {
      setError('Owner address not set');
      return;
    }

    if (!pubKey) {
      setError('Encryption keys not generated. Please generate encryption keys first.');
      return;
    }

    if (!depositVk) {
      setError('Deposit verification key not loaded');
      return;
    }

    if (!privacyPoolContract || !tokenContract) {
      setError('Contracts not initialized');
      return;
    }

    try {
      setError(undefined);

      // Generate proof
      setState(DepositState.GeneratingProof);

      const { proof, commitment, ciphertext, secret } = await generateDepositProof(
        amount,
        ownerAddress,
        depositVk,
        pubKey
      );

      console.log('Proof generated:', { proof, commitment, ciphertext });

      // Approve tokens
      setState(DepositState.ApprovingTokens);

      const amountU256 = {
        low: BigInt(amount),
        high: 0n
      };

      const approveTx = await tokenContract.approve(PRIVACY_POOL_ADDRESS, amountU256);
      await account.waitForTransaction(approveTx.transaction_hash);
      console.log('Tokens approved:', approveTx.transaction_hash);

      // Submit deposit
      setState(DepositState.SubmittingDeposit);

      const commitmentU256 = {
        low: BigInt(commitment),
        high: 0n
      };

      const proofFelts = proof.map(p => BigInt(p));

      const depositTx = await privacyPoolContract.deposit(
        amountU256,
        commitmentU256,
        proofFelts,
        ciphertext
      );

      await account.waitForTransaction(depositTx.transaction_hash);
      console.log('Deposit submitted:', depositTx.transaction_hash);

      // Save note to storage
      const { data: countData } = await refetchCommitmentCount();
      const commitmentCount = countData ? Number(countData) : 0;

      saveNote({
        commitment,
        amount,
        ownerPubkey: ownerAddress,
        secret,
        index: commitmentCount - 1,
        transactionHash: depositTx.transaction_hash,
        timestamp: Date.now()
      });

      setTxHash(depositTx.transaction_hash);
      setState(DepositState.Completed);
    } catch (err) {
      console.error('Deposit failed:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  }, [account, ownerAddress, depositVk, privacyPoolContract, tokenContract, refetchCommitmentCount]);

  const reset = useCallback(() => {
    setState(DepositState.Initial);
    setError(undefined);
    setTxHash(undefined);
  }, []);

  return {
    deposit,
    reset,
    state,
    error,
    txHash,
  };
}
