import { loadConfig } from '../config/app-config.js';
import type { Database, Queryable } from '@collector/service-kit';
import type { EventPublisher } from '../messaging/event-publisher.js';
import { OutboxRelay } from './outbox-relay.js';
import type { OutboxMessage, OutboxRepository } from './outbox.repository.js';

const config = loadConfig({
  DB_NAME: 'test',
  DB_USER: 'test',
  DB_PASSWORD: 'test',
  RABBITMQ_USER: 'test',
  RABBITMQ_PASSWORD: 'test',
  OIDC_ISSUER: 'http://localhost:8080/realms/collector',
});

const messages: OutboxMessage[] = [1, 2, 3].map((n) => ({
  id: `id-${n}`,
  routingKey: 'price.changed.v1',
  payload: { n },
}));

function setup() {
  const client = {} as Queryable;
  const db = { transaction: vi.fn((work: (c: Queryable) => Promise<unknown>) => work(client)) };
  const outbox = {
    claimPending: vi.fn(async () => messages),
    markPublished: vi.fn(async () => undefined),
    markFailed: vi.fn(async () => undefined),
  };
  const publisher = { publish: vi.fn(async () => undefined), isConnected: () => true };
  const relay = new OutboxRelay(
    config,
    db as unknown as Database,
    outbox as unknown as OutboxRepository,
    publisher as unknown as EventPublisher,
  );
  return { relay, outbox, publisher };
}

describe('OutboxRelay', () => {
  it('publie les messages dans l’ordre et les marque publiés', async () => {
    const { relay, outbox, publisher } = setup();

    await expect(relay.relayBatch()).resolves.toBe(3);

    expect(publisher.publish.mock.calls.map((call) => (call as unknown[])[1])).toEqual(['id-1', 'id-2', 'id-3']);
    expect(outbox.markPublished).toHaveBeenCalledTimes(3);
  });

  it('s’arrête au premier échec pour conserver l’ordre et enregistre l’erreur', async () => {
    const { relay, outbox, publisher } = setup();
    publisher.publish.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('broker indisponible'));

    await expect(relay.relayBatch()).resolves.toBe(1);

    expect(outbox.markPublished).toHaveBeenCalledTimes(1);
    expect(outbox.markFailed).toHaveBeenCalledWith(expect.anything(), 'id-2', 'broker indisponible');
    expect(publisher.publish).toHaveBeenCalledTimes(2);
  });
});
