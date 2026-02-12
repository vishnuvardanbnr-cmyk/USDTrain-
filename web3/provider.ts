import { ethers } from 'ethers';
import { ADDRESSES } from '../lib/contracts/addresses';

export async function switchToUCChain() {
  if (!window.ethereum) throw new Error("No Web3 Provider found");
  try {
    console.log("Switching to UCChain Public...");
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: `0x${ADDRESSES.CHAIN_ID.toString(16)}` }],
    });
    console.log("Switched to UCChain Public");
  } catch (error: any) {
    if (error.code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: `0x${ADDRESSES.CHAIN_ID.toString(16)}`,
          chainName: 'UCChain Public',
          nativeCurrency: {
            name: 'UC',
            symbol: 'UC',
            decimals: 18,
          },
          rpcUrls: [ADDRESSES.RPC_URL],
          blockExplorerUrls: [ADDRESSES.BLOCK_EXPLORER]
        }]
      });
    } else {
      throw error;
    }
  }
}

export async function getWeb3Provider() {
  if (!window.ethereum) throw new Error("No Web3 Provider found");

  await switchToUCChain();
  return new ethers.BrowserProvider(window.ethereum);
}
