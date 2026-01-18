
const { expect } = require('chai');
const request = require('supertest');
const express = require('express');
const bodyParser = require('body-parser');
const sinon = require('sinon');
const proxyquire = require('proxyquire');

const zeroTrustGatewayServiceMock = {
    generateNonce: sinon.stub(),
    verifySignature: sinon.stub(),
    issueToken: require('./zeroTrustGateway').issueToken,
  };

  const zeroTrustGatewayRouter = proxyquire('../routers/zeroTrustGateway', {
    '../services/zeroTrustGateway': zeroTrustGatewayServiceMock,
  });

const app = express();
app.use(bodyParser.json());
app.use(zeroTrustGatewayRouter);

describe('ZeroTrustGateway Router', () => {
    beforeEach(() => {
        zeroTrustGatewayServiceMock.generateNonce.resetHistory();
        zeroTrustGatewayServiceMock.verifySignature.resetHistory();
    });

  describe('POST /zerotrust/nonce', () => {
    it('should return a nonce for a valid address', async () => {
      const address = '0x123';
      const nonce = 'test-nonce';
      zeroTrustGatewayServiceMock.generateNonce.withArgs(address).resolves(nonce);

      const res = await request(app)
        .post('/zerotrust/nonce')
        .send({ address });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.property('nonce', nonce);
    });

    it('should return a 400 for a missing address', async () => {
        const res = await request(app)
          .post('/zerotrust/nonce')
          .send({});

        expect(res.status).to.equal(400);
        expect(res.body).to.have.property('error', 'Missing required parameter: address.');
      });
  });

  describe('POST /zerotrust/authenticate', () => {
    it('should return a JWT for a valid signature', async () => {
      const address = '0x123';
      const message = 'Hello, world!';
      const signature = 'test-signature';
      zeroTrustGatewayServiceMock.verifySignature.withArgs(address, message, signature).resolves(true);

      const res = await request(app)
        .post('/zerotrust/authenticate')
        .send({ address, message, signature });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.property('token');
    });

    it('should return a 401 for an invalid signature', async () => {
        const address = '0x123';
        const message = 'Hello, world!';
        const signature = 'test-signature';
        zeroTrustGatewayServiceMock.verifySignature.withArgs(address, message, signature).resolves(false);

        const res = await request(app)
          .post('/zerotrust/authenticate')
          .send({ address, message, signature });

        expect(res.status).to.equal(401);
        expect(res.body).to.have.property('error', 'Invalid signature.');
      });

    it('should return a 400 for missing parameters', async () => {
      const res = await request(app)
        .post('/zerotrust/authenticate')
        .send({});

      expect(res.status).to.equal(400);
      expect(res.body).to.have.property('error', 'Missing required parameters.');
    });
  });
});
