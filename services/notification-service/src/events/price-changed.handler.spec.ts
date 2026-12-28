import { CatalogueRoutingKeys } from '@collector/events';
import { InvalidMessageError, type Database, type Queryable } from '@collector/service-kit';
import type { EmailSender } from '../email/email-sender.js';
import type { NotificationsRepository, Recipient } from '../notifications/notifications.repository.js';
import { PriceChangedHandler } from './price-changed.handler.js';

const event = {
  eventId: '0b8f8c2e-4f4a-4c39-9d43-1f2b0a7f6a11',
  articleId: '6a1c3f0e-2b7d-4f8a-a1e2-3c4d5e6f7a8b',
  sellerId: 'alice-sub',
  categoryId: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
  oldPrice: 1000,
  newPrice: 2500,
  occurredAt: '2026-12-05T12:00:00.000Z',
};

const message = { routingKey: CatalogueRoutingKeys.priceChangedV1, messageId: event.eventId, payload: event };

function setup(recipients: Recipient[], alreadyProcessed = false) {
  const client = {
    query: vi.fn(async () => ({ rowCount: alreadyProcessed ? 0 : 1, rows: [] })),
  } as unknown as Queryable;
  const db = { transaction: vi.fn((work: (c: Queryable) => Promise<unknown>) => work(client)) };
  const notifications = {
    followersOf: vi.fn(async () => recipients),
    insert: vi.fn(async (_c: Queryable, n: { userId: string }) => `notif-${n.userId}`),
    markEmailSent: vi.fn(async () => undefined),
  };
  const email = { send: vi.fn(async () => undefined) };
  const handler = new PriceChangedHandler(
    db as unknown as Database,
    notifications as unknown as NotificationsRepository,
    email as unknown as EmailSender,
  );
  return { handler, notifications, email };
}

describe('PriceChangedHandler', () => {
  it('crée une notification par suiveur et envoie un email seulement à ceux qui l’ont activé', async () => {
    const { handler, notifications, email } = setup([
      { userId: 'bob-sub', email: 'bob@collector.test', emailEnabled: true },
      { userId: 'carol-sub', email: 'carol@collector.test', emailEnabled: false },
    ]);

    await handler.handle(message);

    expect(notifications.followersOf).toHaveBeenCalledWith(expect.anything(), event.articleId, event.sellerId);
    expect(notifications.insert).toHaveBeenCalledTimes(2);
    expect(email.send).toHaveBeenCalledTimes(1);
    expect(email.send).toHaveBeenCalledWith(expect.objectContaining({ to: 'bob@collector.test' }));
    expect(notifications.markEmailSent).toHaveBeenCalledWith('notif-bob-sub');
  });

  it('ignore un événement déjà traité (idempotence)', async () => {
    const { handler, notifications, email } = setup(
      [{ userId: 'bob-sub', email: 'bob@collector.test', emailEnabled: true }],
      true,
    );

    await handler.handle(message);

    expect(notifications.insert).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });

  it('n’échoue pas si l’envoi d’email échoue (notification déjà enregistrée)', async () => {
    const { handler, email, notifications } = setup([{ userId: 'bob-sub', email: 'bob@collector.test', emailEnabled: true }]);
    email.send.mockRejectedValueOnce(new Error('SMTP indisponible'));

    await expect(handler.handle(message)).resolves.toBeUndefined();
    expect(notifications.markEmailSent).not.toHaveBeenCalled();
  });

  it('rejette un message qui ne respecte pas le contrat', async () => {
    const { handler } = setup([]);

    await expect(handler.handle({ ...message, payload: { ...event, eventId: 'pas-un-uuid' } })).rejects.toBeInstanceOf(
      InvalidMessageError,
    );
  });
});
