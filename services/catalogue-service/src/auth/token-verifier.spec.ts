import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { loadConfig } from '../config/app-config.js';
import { TokenVerifier } from './token-verifier.js';

const issuer = 'http://localhost:8080/realms/collector';

describe('TokenVerifier', () => {
  let server: Server;
  let verifier: TokenVerifier;
  let privateKey: CryptoKey;

  beforeAll(async () => {
    const keys = await generateKeyPair('RS256');
    privateKey = keys.privateKey;
    const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'test', alg: 'RS256', use: 'sig' };
    server = createServer((_req, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ keys: [jwk] }));
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    verifier = new TokenVerifier(
      loadConfig({
        DATABASE_URL: 'postgres://unused',
        RABBITMQ_URL: 'amqp://unused',
        OIDC_ISSUER: issuer,
        OIDC_JWKS_URI: `http://127.0.0.1:${port}/certs`,
      }),
    );
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const sign = (claims: Record<string, unknown>, options: { issuer?: string; audience?: string } = {}) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .setSubject('alice-sub')
      .setIssuer(options.issuer ?? issuer)
      .setAudience(options.audience ?? 'collector-api')
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(privateKey);

  it('extrait le sujet et les rôles du royaume', async () => {
    const token = await sign({ preferred_username: 'alice', realm_access: { roles: ['utilisateur'] } });

    await expect(verifier.verify(token)).resolves.toEqual({
      sub: 'alice-sub',
      username: 'alice',
      roles: ['utilisateur'],
    });
  });

  it('refuse un jeton émis par un autre émetteur', async () => {
    const token = await sign({}, { issuer: 'http://keycloak:8080/realms/collector' });

    await expect(verifier.verify(token)).rejects.toThrow();
  });

  it('refuse un jeton destiné à une autre audience', async () => {
    const token = await sign({}, { audience: 'account' });

    await expect(verifier.verify(token)).rejects.toThrow();
  });
});
