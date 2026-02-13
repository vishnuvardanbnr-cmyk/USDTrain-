"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import { ethers } from "ethers";

const TARGET_CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '1136', 10);
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc.public.ucchain.org/';
const NETWORK_NAME = process.env.NEXT_PUBLIC_NETWORK || 'UCChain Public';
const BLOCK_EXPLORER = process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL || 'https://explorer.ucchain.org';

type WalletState = {
  provider: ethers.BrowserProvider | ethers.JsonRpcProvider | null;
  readProvider: ethers.JsonRpcProvider;
  signer: ethers.Signer | null;
  address: string | null;
  chainId: number | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  isInjected: boolean;
  isConnecting: boolean;
};

const WalletContext = createContext<WalletState | undefined>(undefined);

async function switchToTargetChain(): Promise<void> {
  if (typeof window === 'undefined' || !window.ethereum) return;

  const chainHex = `0x${TARGET_CHAIN_ID.toString(16)}`;

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainHex }],
    });
  } catch (error: unknown) {
    const switchError = error as { code?: number };
    if (switchError.code === 4902 || switchError.code === -32603) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: chainHex,
          chainName: NETWORK_NAME,
          nativeCurrency: { name: 'UC', symbol: 'UC', decimals: 18 },
          rpcUrls: [RPC_URL],
          blockExplorerUrls: [BLOCK_EXPLORER],
        }],
      });
    } else {
      throw error;
    }
  }
}

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const readProvider = useMemo(() => new ethers.JsonRpcProvider(RPC_URL), []);
  const [provider, setProvider] = useState<ethers.BrowserProvider | ethers.JsonRpcProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const isInjected = typeof window !== "undefined" && !!window.ethereum;

  useEffect(() => {
    setProvider(readProvider);

    let accountsChangedHandler: ((accounts: string[]) => void) | undefined;
    let chainChangedHandler: ((chainHex: string) => void) | undefined;

    if (isInjected && window.ethereum) {
      const injected = new ethers.BrowserProvider(window.ethereum);

      injected.getSigner()
        .then(async s => {
          try {
            const addr = await s.getAddress();
            const network = await injected.getNetwork();
            setSigner(s);
            setAddress(addr);
            setChainId(Number(network.chainId));
            if (Number(network.chainId) === TARGET_CHAIN_ID) {
              setProvider(injected);
            }
          } catch (error) {
            console.warn('Error getting signer address:', error);
          }
        })
        .catch(() => {});

      accountsChangedHandler = async (accounts: string[]) => {
        if (!accounts || accounts.length === 0) {
          setAddress(null);
          setSigner(null);
          setProvider(readProvider);
        } else {
          setAddress(ethers.getAddress(accounts[0]));
          const newInjected = new ethers.BrowserProvider(window.ethereum!);
          setSigner(await newInjected.getSigner());
        }
      };
      chainChangedHandler = (chainHex: string) => {
        const id = Number(chainHex);
        setChainId(id);
        if (id === TARGET_CHAIN_ID && window.ethereum) {
          setProvider(new ethers.BrowserProvider(window.ethereum));
        } else {
          setProvider(readProvider);
        }
      };

      window.ethereum.on?.("accountsChanged", accountsChangedHandler);
      window.ethereum.on?.("chainChanged", chainChangedHandler);
    }

    return () => {
      if (isInjected && window.ethereum) {
        if (accountsChangedHandler) {
          (window.ethereum as unknown as { removeListener?: (event: string, handler: (...args: unknown[]) => void) => void }).removeListener?.("accountsChanged", accountsChangedHandler as (...args: unknown[]) => void);
        }
        if (chainChangedHandler) {
          (window.ethereum as unknown as { removeListener?: (event: string, handler: (...args: unknown[]) => void) => void }).removeListener?.("chainChanged", chainChangedHandler as (...args: unknown[]) => void);
        }
      }
    };
  }, [isInjected, readProvider]);

  const connect = async () => {
    if (!isInjected || !window.ethereum) {
      throw new Error("No injected wallet found (MetaMask). Please install MetaMask to continue.");
    }

    setIsConnecting(true);
    try {
      const injected = new ethers.BrowserProvider(window.ethereum);
      await injected.send("eth_requestAccounts", []);

      try {
        await switchToTargetChain();
      } catch (error) {
        console.warn('Could not switch network automatically:', error);
      }

      const refreshed = new ethers.BrowserProvider(window.ethereum);
      const s = await refreshed.getSigner();
      const network = await refreshed.getNetwork();
      const currentChainId = Number(network.chainId);

      setSigner(s);
      setChainId(currentChainId);

      if (currentChainId === TARGET_CHAIN_ID) {
        setProvider(refreshed);
      }

      try {
        const addr = await s.getAddress();
        setAddress(addr);
        console.log(`Connected to ${addr} on chain ${currentChainId}`);
      } catch (error) {
        console.warn('Error getting signer address:', error);
      }
    } catch (error) {
      console.error("Failed to connect wallet:", error);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    setSigner(null);
    setAddress(null);
    setChainId(null);
    setIsConnecting(false);
    setProvider(readProvider);
  };

  return (
    <WalletContext.Provider value={{
      provider,
      readProvider,
      signer,
      address,
      chainId,
      connect,
      disconnect,
      isInjected,
      isConnecting
    }}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
};