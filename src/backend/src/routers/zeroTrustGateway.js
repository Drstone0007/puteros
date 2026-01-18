
const express = require('express');
const { generateNonce, verifySignature, issueToken } = require('../services/zeroTrustGateway');

const router = express.Router();

router.post('/zerotrust/nonce', async (req, res) => {
  const { address } = req.body;

  if (!address) {
    return res.status(400).json({ error: 'Missing required parameter: address.' });
  }

  const nonce = await generateNonce(address);
  res.json({ nonce });
});

router.post('/zerotrust/authenticate', async (req, res) => {
  const { address, message, signature } = req.body;

  if (!address || !message || !signature) {
    return res.status(400).json({ error: 'Missing required parameters.' });
  }

  const isSignatureValid = await verifySignature(address, message, signature);

  if (!isSignatureValid) {
    return res.status(401).json({ error: 'Invalid signature.' });
  }

  // TODO: Add logic to fetch role-based claims from a trusted source.
  // This is a placeholder and should be replaced with a real implementation.
  const claims = { isDAO_member: true };

  const { jwtSecret, jwtExpiration } = require('../config').zeroTrustGateway;
  const token = issueToken({ address, claims }, jwtSecret, jwtExpiration);

  res.json({ token });
});

module.exports = router;
