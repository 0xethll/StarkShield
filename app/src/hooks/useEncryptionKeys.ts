/**
 * Custom hook for managing signature-derived encryption keys
 */

import { useState, useCallback, useEffect } from 'react';
import { useAccount } from '@starknet-react/core';
import { TypedData } from 'starknet';
import { deriveKeyPairFromSignature, ENCRYPTION_SIGNATURE_MESSAGE } from '../helpers/crypto';

interface EncryptionKeys {
  privateKey: string;
  publicKey: string;
  derivedAt: number;
}

const STORAGE_KEY = 'starkshield_encryption_keys';

/**
 * Hook for managing signature-derived encryption keys
 * Implements the Web3 standard approach: sign message → derive keys
 */
export function useEncryptionKeys() {
  const { account, address } = useAccount();
  const [keys, setKeys] = useState<EncryptionKeys | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  // Load keys from sessionStorage on mount
  useEffect(() => {
    if (address) {
      loadKeysFromStorage(address);
    } else {
      setKeys(null);
    }
  }, [address]);

  /**
   * Load keys from sessionStorage
   */
  const loadKeysFromStorage = (walletAddress: string) => {
    try {
      const stored = sessionStorage.getItem(`${STORAGE_KEY}_${walletAddress}`);
      if (stored) {
        const parsed = JSON.parse(stored) as EncryptionKeys;
        setKeys(parsed);
      }
    } catch (e) {
      console.error('Failed to load keys from storage:', e);
    }
  };

  /**
   * Save keys to sessionStorage
   */
  const saveKeysToStorage = (walletAddress: string, encryptionKeys: EncryptionKeys) => {
    try {
      sessionStorage.setItem(
        `${STORAGE_KEY}_${walletAddress}`,
        JSON.stringify(encryptionKeys)
      );
    } catch (e) {
      console.error('Failed to save keys to storage:', e);
    }
  };

  /**
   * Generate encryption keys by requesting wallet signature
   */
  const generateKeys = useCallback(async () => {
    if (!account || !address) {
      setError('Wallet not connected');
      return;
    }

    setIsLoading(true);
    setError(undefined);

    try {
      // Create TypedData for signature request
      const messageTypedData: TypedData = {
        domain: {
          name: 'StarkShield',
          version: '1',
          chainId: await account.getChainId(),
        },
        primaryType: 'Message',
        types: {
          StarkNetDomain: [
            { name: 'name', type: 'felt' },
            { name: 'version', type: 'felt' },
            { name: 'chainId', type: 'felt' },
          ],
          Message: [
            { name: 'content', type: 'felt' },
            { name: 'timestamp', type: 'felt' },
          ],
        },
        message: {
          content: ENCRYPTION_SIGNATURE_MESSAGE,
          timestamp: '0', // Fixed timestamp for deterministic signature
        },
      };

      console.log('Requesting signature for encryption key derivation...');

      // Request signature from wallet
      const signature = await account.signMessage(messageTypedData);

      console.log('Signature received:', signature);

      // Convert signature to array format
      // Starknet signatures are arrays of field elements [r, s] or [r, s, v]
      const sigArray = Array.isArray(signature) ? signature : [signature];

      // Convert signature elements to strings for deterministic derivation
      const sigStrings = sigArray.map(s => String(s));

      // Derive keys from signature
      const derivedKeys = await deriveKeyPairFromSignature(sigStrings);

      const encryptionKeys: EncryptionKeys = {
        ...derivedKeys,
        derivedAt: Date.now(),
      };

      // Save to state and storage
      setKeys(encryptionKeys);
      saveKeysToStorage(address, encryptionKeys);

      console.log('Encryption keys generated successfully');
    } catch (err) {
      console.error('Failed to generate keys:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate keys');
    } finally {
      setIsLoading(false);
    }
  }, [account, address]);

  /**
   * Clear keys from memory and storage
   */
  const clearKeys = useCallback(() => {
    if (address) {
      sessionStorage.removeItem(`${STORAGE_KEY}_${address}`);
    }
    setKeys(null);
    setError(undefined);
  }, [address]);

  /**
   * Get public key (safe to share)
   */
  const getPublicKey = useCallback(() => {
    return keys?.publicKey || null;
  }, [keys]);

  /**
   * Get private key (keep secret!)
   */
  const getPrivateKey = useCallback(() => {
    return keys?.privateKey || null;
  }, [keys]);

  return {
    keys,
    isLoading,
    error,
    hasKeys: !!keys,
    generateKeys,
    clearKeys,
    getPublicKey,
    getPrivateKey,
  };
}
