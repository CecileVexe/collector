import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

export const TEST_ISSUER = 'http://localhost:8080/realms/collector';

export class TestTokenIssuer {
  private server?: Server;
  private privateKey?: CryptoKey;
  jwksUri = '';

  async start() {
    const keys = await generateKeyPair('RS256');
    this.privateKey = keys.privateKey;
    const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'integration', alg: 'RS256', use: 'sig' };
    this.server = createServer((_req, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ keys: [jwk] }));
    });
    await new Promise<void>((resolve) => this.server?.listen(0, '127.0.0.1', resolve));
    const { port } = this.server.address() as AddressInfo;
    this.jwksUri = `http://127.0.0.1:${port}/certs`;
  }

  token(sub: string, roles: string[], email?: string) {
    if (!this.privateKey) {
      throw new Error('Émetteur de test non démarré');
    }
    return new SignJWT({ preferred_username: sub, email, realm_access: { roles } })
      .setProtectedHeader({ alg: 'RS256', kid: 'integration' })
      .setSubject(sub)
      .setIssuer(TEST_ISSUER)
      .setAudience('collector-api')
      .setIssuedAt()
      .setExpirationTime('10m')
      .sign(this.privateKey);
  }

  async stop() {
    await new Promise<void>((resolve) => (this.server ? this.server.close(() => resolve()) : resolve()));
  }
}
