const { recoverMessageAddress } = require('viem/utils');
const { nanoid } = require('nanoid');
const env = require('../config/env');
const Nonce = require('../models/Nonce');
const CONSTANTS = require('../constants');

async function createAuthChallenge(address) {
  const normalizedAddress = address.toLowerCase();
  
  // Generate new nonce
  const nonce = nanoid(16);
  const expiresAt = new Date(Date.now() + CONSTANTS.NONCE_EXPIRY_MINUTES * 60 * 1000);
  
  // Create exact challenge message (use \n, not \r\n)
  const message = `Wave Presale Admin Login
Address: ${normalizedAddress}
Nonce: ${nonce}
ChainId: ${env.CHAIN_ID}`;

  // Upsert nonce record (replace any existing challenge for this address)
  await Nonce.findOneAndUpdate(
    { address: normalizedAddress },
    { address: normalizedAddress, nonce, message, expiresAt },
    { upsert: true, setDefaultsOnInsert: true }
  );

  return { nonce, message, expiresAt };
}

async function verifySignature(address, signature) {
  const normalizedAddress = address.toLowerCase();
  
  // Find active nonce record
  const nonceDoc = await Nonce.findOne({ 
    address: normalizedAddress,
    expiresAt: { $gt: new Date() }
  });
  
  if (!nonceDoc) {
    throw new Error('Challenge expired');
  }
  
  try {
    // Use stored message exactly as it was created
    const recoveredAddress = await recoverMessageAddress({
      message: nonceDoc.message,
      signature
    });
    
    // Verify the recovered address matches (normalize to lowercase)
    if (recoveredAddress.toLowerCase() !== normalizedAddress) {
      throw new Error('Invalid signature');
    }
    
    // Verify this is the owner address
    if (normalizedAddress !== env.OWNER_ADDRESS.toLowerCase()) {
      throw new Error('Not owner');
    }
    
    // Delete the nonce record to prevent reuse
    await Nonce.deleteOne({ _id: nonceDoc._id });
    
    return true;
  } catch (error) {
    // Re-throw with original message or default
    throw new Error(error.message || 'Invalid signature');
  }
}

async function recoverAddressFromMessage(message, signature) {
  // Helper function for signature recovery using viem
  return recoverMessageAddress({ message, signature });
}

module.exports = {
  createAuthChallenge,
  verifySignature,
  recoverAddressFromMessage
};
