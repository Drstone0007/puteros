
const { expect } = require('chai');
const ethers = require('ethers');
const sinon = require('sinon');
const proxyquire = require('proxyquire').noCallThru();

const redisClientMock = {
    on: sinon.stub(),
    connect: sinon.stub().resolves(),
    get: sinon.stub(),
    set: sinon.stub().resolves(),
    del: sinon.stub().resolves(),
};
const redisMock = {
  createClient: sinon.stub().returns(redisClientMock),
};

const { generateNonce, verifySignature, issueToken } = proxyquire('./zeroTrustGateway', {
  'redis': redisMock,
});

describe('ZeroTrustGateway Service', () => {
    beforeEach(() => {
        redisClientMock.get.resetHistory();
        redisClientMock.set.resetHistory();
        redisClientMock.del.resetHistory();
    });

  describe('generateNonce', () => {
    it('should generate a nonce and store it in Redis', async () => {
      const address = '0x123';
      const nonce = await generateNonce(address);
      expect(redisClientMock.set.calledOnce).to.be.true;
      expect(redisClientMock.set.getCall(0).args[0]).to.equal(`nonce:${address}`);
      expect(redisClientMock.set.getCall(0).args[1]).to.equal(nonce);
    });
  });

  describe('verifySignature', () => {
    it('should return true for a valid signature and nonce', async () => {
      const wallet = ethers.Wallet.createRandom();
      const nonce = 'test-nonce';
      const message = `Hello, world! Nonce: ${nonce}`;
      const signature = await wallet.signMessage(message);

      redisClientMock.get.withArgs(`nonce:${wallet.address}`).resolves(nonce);

      const isValid = await verifySignature(wallet.address, message, signature);
      expect(isValid).to.be.true;
      expect(redisClientMock.del.calledWith(`nonce:${wallet.address}`)).to.be.true;
    });

    it('should return false for an invalid nonce', async () => {
        const wallet = ethers.Wallet.createRandom();
        const nonce = 'test-nonce';
        const message = `Hello, world! Nonce: ${nonce}`;
        const signature = await wallet.signMessage(message);

        redisClientMock.get.withArgs(`nonce:${wallet.address}`).resolves('wrong-nonce');

        const isValid = await verifySignature(wallet.address, message, signature);
        expect(isValid).to.be.false;
      });

    it('should return false for an invalid signature', async () => {
      const wallet = ethers.Wallet.createRandom();
      const nonce = 'test-nonce';
      const message = `Hello, world! Nonce: ${nonce}`;
      await wallet.signMessage(message);

      redisClientMock.get.withArgs(`nonce:${wallet.address}`).resolves(nonce);

      const wrongMessage = 'Goodbye, world! Nonce: test-nonce';
      const signatureForWrongMessage = await ethers.Wallet.createRandom().signMessage(wrongMessage);


      const isValid = await verifySignature(wallet.address, wrongMessage, signatureForWrongMessage);
      expect(isValid).to.be.false;
    });
  });

  describe('issueToken', () => {
    it('should issue a valid JWT', () => {
      const payload = { address: '0x123', claims: { isDAO_member: true } };
      const secret = 'your-secret-key';
      const expiresIn = '15m';
      const token = issueToken(payload, secret, expiresIn);
      const decoded = require('jsonwebtoken').verify(token, secret);
      expect(decoded.address).to.equal(payload.address);
      expect(decoded.claims.isDAO_member).to.be.true;
    });
  });
});
