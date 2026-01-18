
const ethers = require('ethers');
const jwt = require('jsonwebtoken');
const { createClient } = require('redis');
const { v4: uuidv4 } = require('uuid');

const redisClient = createClient();
redisClient.on('error', (err) => console.log('Redis Client Error', err));
redisClient.connect();

/**
 * Generates a nonce and stores it in Redis.
 * @param {string} address - The wallet address.
 * @returns {string} - The generated nonce.
 */
async function generateNonce(address) {
  const nonce = uuidv4();
  await redisClient.set(`nonce:${address}`, nonce, 'EX', 60 * 5); // 5 minute expiration
  return nonce;
}

/**
 * Verifies an Ethereum wallet signature and nonce.
 * @param {string} address - The wallet address.
 * @param {string} message - The original message that was signed.
 * @param {string} signature - The signature to verify.
 * @returns {boolean} - True if the signature is valid, false otherwise.
 */
async function verifySignature(address, message, signature) {
  try {
    const storedNonce = await redisClient.get(`nonce:${address}`);
    if (!storedNonce || !message.includes(storedNonce)) {
      return false;
    }

    const recoveredAddress = ethers.verifyMessage(message, signature);
    if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
      return false;
    }

    await redisClient.del(`nonce:${address}`);
    return true;
  } catch (error) {
    console.error('Error verifying signature:', error);
    return false;
  }
}

/**
 * Issues a short-lived JWT.
 * @param {object} payload - The payload to include in the token.
 * @param {string} secret - The secret to sign the token with.
 * @param {string} expiresIn - The expiration time for the token.
 * @returns {string} - The signed JWT.
 */
function issueToken(payload, secret, expiresIn) {
  return jwt.sign(payload, secret, { expiresIn });
}

module.exports = {
  verifySignature,
  issueToken,
};
