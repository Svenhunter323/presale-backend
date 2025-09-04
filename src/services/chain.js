const { createPublicClient, http } = require('viem');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const CONSTANTS = require('../constants');

// Cache for chain data
const cache = new Map();

// Check if chain features are enabled
const isChainEnabled = !!(env.CHAIN_CONTRACT_ADDRESS && env.CHAIN_ABI_PATH && env.CHAIN_RPC_URL);

let publicClient = null;
let contractConfig = null;

// Initialize chain client if enabled
if (isChainEnabled) {
  try {
    // Load ABI
    const abiPath = path.resolve(process.cwd(), env.CHAIN_ABI_PATH);
    const abi = JSON.parse(fs.readFileSync(abiPath, 'utf8'));
    
    // Create public client
    publicClient = createPublicClient({
      transport: http(env.CHAIN_RPC_URL)
    });
    
    contractConfig = {
      address: env.CHAIN_CONTRACT_ADDRESS,
      abi
    };
  } catch (error) {
    console.warn('Failed to initialize chain client:', error.message);
  }
}

async function getSaleState() {
  if (!isChainEnabled || !publicClient || !contractConfig) {
    throw new Error('Chain features disabled');
  }

  const cacheKey = 'sale-state';
  const cached = cache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CONSTANTS.CHAIN_CACHE_TTL) {
    return cached.data;
  }

  try {
    // Read contract state (adjust method names based on your actual contract)
    const [
      status,
      soldWave,
      capWave,
      startTs,
      endTs,
      unlockTs,
      finalized,
      successful,
      refundsEnabled,
      softCapUsdtUnits,
      raisedUsdtUnits,
      stagesLength,
      currentStageIndex
    ] = await Promise.all([
      publicClient.readContract({ ...contractConfig, functionName: 'status' }),
      publicClient.readContract({ ...contractConfig, functionName: 'soldWave' }),
      publicClient.readContract({ ...contractConfig, functionName: 'capWave' }),
      publicClient.readContract({ ...contractConfig, functionName: 'startTs' }),
      publicClient.readContract({ ...contractConfig, functionName: 'endTs' }),
      publicClient.readContract({ ...contractConfig, functionName: 'unlockTs' }),
      publicClient.readContract({ ...contractConfig, functionName: 'finalized' }),
      publicClient.readContract({ ...contractConfig, functionName: 'successful' }),
      publicClient.readContract({ ...contractConfig, functionName: 'refundsEnabled' }),
      publicClient.readContract({ ...contractConfig, functionName: 'softCapUsdtUnits' }),
      publicClient.readContract({ ...contractConfig, functionName: 'raisedUsdtUnits' }),
      publicClient.readContract({ ...contractConfig, functionName: 'stagesLength' }),
      publicClient.readContract({ ...contractConfig, functionName: 'currentStageIndex' })
    ]);

    const saleState = {
      status: Number(status),
      soldWave: soldWave.toString(),
      capWave: capWave.toString(),
      startTs: Number(startTs),
      endTs: Number(endTs),
      unlockTs: Number(unlockTs),
      finalized,
      successful,
      refundsEnabled,
      softCapUsdtUnits: softCapUsdtUnits.toString(),
      raisedUsdtUnits: raisedUsdtUnits.toString(),
      stagesLength: Number(stagesLength),
      currentStageIndex: Number(currentStageIndex)
    };

    // Cache the result
    cache.set(cacheKey, {
      data: saleState,
      timestamp: Date.now()
    });

    return saleState;
  } catch (error) {
    throw new Error(`Failed to read sale state: ${error.message}`);
  }
}

async function getQuote(kind, amount) {
  if (!isChainEnabled || !publicClient || !contractConfig) {
    throw new Error('Chain features disabled');
  }

  try {
    const saleState = await getSaleState();
    
    // Get current stage info
    const currentStage = await publicClient.readContract({
      ...contractConfig,
      functionName: 'stages',
      args: [saleState.currentStageIndex]
    });

    const stageCapWave = currentStage.capWave.toString();
    const stageSoldWave = currentStage.soldWave.toString();
    const priceNative = currentStage.priceNative.toString();
    const priceUsdt = currentStage.priceUsdt.toString();

    // Calculate available capacity in current stage
    const availableWave = BigInt(stageCapWave) - BigInt(stageSoldWave);
    
    // Select price based on kind
    const price = kind === 'native' ? priceNative : priceUsdt;
    
    // Calculate WAVE output (amount / price)
    const waveOut = BigInt(amount) / BigInt(price);
    
    // Clamp to available capacity
    const clampedWaveOut = waveOut > availableWave ? availableWave : waveOut;
    const clampedAmount = clampedWaveOut * BigInt(price);
    
    let reason = null;
    if (clampedWaveOut < waveOut) {
      reason = 'Clamped to stage capacity';
    }
    if (clampedWaveOut === 0n) {
      reason = 'Stage sold out';
    }

    return {
      stageIndex: saleState.currentStageIndex,
      price,
      waveOut: clampedWaveOut.toString(),
      clampedAmount: clampedAmount.toString(),
      reason
    };
  } catch (error) {
    throw new Error(`Failed to calculate quote: ${error.message}`);
  }
}

module.exports = {
  isChainEnabled,
  getSaleState,
  getQuote
};
