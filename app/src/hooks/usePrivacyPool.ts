/**
 * Custom hooks for Privacy Pool contract interactions using starknet-react
 */

import { useAccount, useReadContract, useContract } from '@starknet-react/core';
import { useMemo } from 'react';
import { PRIVACY_POOL_ADDRESS, PRIVACY_POOL_ABI } from '../helpers/contracts';

/**
 * Hook to get privacy pool contract instance
 */
export function usePrivacyPoolContract() {
  const { contract } = useContract({
    address: PRIVACY_POOL_ADDRESS,
    abi: PRIVACY_POOL_ABI,
  });

  return contract;
}

/**
 * Hook to get current merkle root
 */
export function useMerkleRoot() {
  const { data, isLoading, error, refetch } = useReadContract({
    address: PRIVACY_POOL_ADDRESS,
    abi: PRIVACY_POOL_ABI,
    functionName: 'get_merkle_root',
    args: [],
  });

  return {
    merkleRoot: data ? data.toString() : undefined,
    isLoading,
    error,
    refetch,
  };
}

/**
 * Hook to get commitment count
 */
export function useCommitmentCount() {
  const { data, isLoading, error, refetch } = useReadContract({
    address: PRIVACY_POOL_ADDRESS,
    abi: PRIVACY_POOL_ABI,
    functionName: 'get_commitment_count',
    args: [],
  });

  return {
    count: data ? Number(data) : 0,
    isLoading,
    error,
    refetch,
  };
}

/**
 * Hook to check if nullifier is used
 */
export function useIsNullifierUsed(nullifier: string | undefined) {
  const { data, isLoading, error } = useReadContract({
    address: PRIVACY_POOL_ADDRESS,
    abi: PRIVACY_POOL_ABI,
    functionName: 'is_nullifier_used',
    args: nullifier ? [nullifier] : undefined,
    enabled: !!nullifier,
  });

  return {
    isUsed: data ? Boolean(data) : false,
    isLoading,
    error,
  };
}
