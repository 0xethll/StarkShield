/**
 * Custom hook for ERC20 token balance using starknet-react
 */

import { useReadContract } from '@starknet-react/core';
import { MOCK_ERC20_ADDRESS, ERC20_ABI } from '../helpers/contracts';
import { useMemo } from 'react';

/**
 * Hook to get ERC20 token balance
 */
export function useTokenBalance(address: string | undefined) {
  const { data, isLoading, error, refetch } = useReadContract({
    address: MOCK_ERC20_ADDRESS,
    abi: ERC20_ABI,
    functionName: 'balance_of',
    args: address ? [address] : undefined,
    enabled: !!address,
    watch: true, // Automatically refetch when block changes
  });

  const balance = useMemo(() => {
    if (!data) return '0';

    // Handle u256 response
    if (typeof data === 'object' && 'low' in data) {
      return (data as any).low.toString();
    }

    return data.toString();
  }, [data]);

  return {
    balance,
    isLoading,
    error,
    refetch,
  };
}
