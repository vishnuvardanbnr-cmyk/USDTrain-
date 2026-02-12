# USDT Rain

## Overview
A blockchain-based platform built with Next.js (frontend) and Express.js (backend API). The frontend connects to smart contracts on UCChain for user eligibility, income tracking, and global pool distribution.

## Architecture
- **Frontend**: Next.js 15 with React 19, Tailwind CSS 4, TypeScript
  - Runs on port 5000 (dev and production)
  - Uses ethers.js for blockchain interaction on the client side
- **Backend**: Express.js API server (`/backend`)
  - Runs on port 3001 (localhost only)
  - Manages eligible users and global pool distribution via blockchain
  - Requires blockchain environment variables (RPC_URL, MANAGER_PRIVATE_KEY, CONTRACT_ADDRESS)

## Environment Variables (Backend)
The backend requires these secrets for full functionality:
- `RPC_URL` - Blockchain RPC endpoint
- `MANAGER_PRIVATE_KEY` - Manager wallet private key
- `CONTRACT_ADDRESS` - Smart contract address
- `CHAIN_ID` - Chain ID (default: 1137)
- `CORS_ORIGIN` - Allowed CORS origin

## Running
- Frontend: `npm run dev` (port 5000)
- Backend: `cd backend && npm start` (port 3001)

## Recent Changes
- 2026-02-12: Configured for Replit environment
  - Next.js configured for port 5000 with allowed dev origins
  - Removed static export for dev mode
  - Backend made graceful when blockchain env vars are missing
  - Backend binds to localhost instead of 0.0.0.0
