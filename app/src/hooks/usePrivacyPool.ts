/**
 * Custom hooks for Privacy Pool contract interactions using starknet-react
 */

import { useReadContract, useContract } from '@starknet-react/core';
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
  const nullifierU256 = nullifier ? {
    low: BigInt(nullifier),
    high: 0n
  } : undefined;

  const { data, isLoading, error } = useReadContract({
    address: PRIVACY_POOL_ADDRESS,
    abi: PRIVACY_POOL_ABI,
    functionName: 'is_nullifier_used',
    args: nullifierU256 ? [nullifierU256] : undefined,
    enabled: !!nullifier,
  });

  return {
    isUsed: data ? Boolean(data) : false,
    isLoading,
    error,
  };
}
