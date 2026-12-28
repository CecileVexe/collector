import { Injectable, Logger } from '@nestjs/common';
import { CatalogueRoutingKeys, priceChangedV1Schema, type PriceChangedV1 } from '@collector/events';
import { Database, InvalidMessageError, markEventProcessed, type IncomingMessage } from '@collector/service-kit';
import { EmailSender } from '../email/email-sender.js';
import { NotificationsRepository, type Recipient } from '../notifications/notifications.repository.js';

interface PendingEmail {
  notificationId: string;
  recipient: Recipient & { email: string };
}

@Injectable()
export class PriceChangedHandler {
  private readonly logger = new Logger(PriceChangedHandler.name);

  constructor(
    private readonly db: Database,
    private readonly notifications: NotificationsRepository,
    private readonly email: EmailSender,
  ) {}

  async handle(message: IncomingMessage): Promise<void> {
    if (message.routingKey !== CatalogueRoutingKeys.priceChangedV1) {
      throw new InvalidMessageError(`Clé de routage inattendue : ${message.routingKey}`);
    }
    const parsed = priceChangedV1Schema.safeParse(message.payload);
    if (!parsed.success) {
      throw new InvalidMessageError('Contrat price.changed.v1 non respecté', { cause: parsed.error });
    }
    const event = parsed.data;

    const pending = await this.db.transaction(async (client) => {
      if (!(await markEventProcessed(client, event.eventId))) {
        return [];
      }
      const recipients = await this.notifications.followersOf(client, event.articleId, event.sellerId);
      const emails: PendingEmail[] = [];
      for (const recipient of recipients) {
        const notificationId = await this.notifications.insert(client, {
          eventId: event.eventId,
          userId: recipient.userId,
          articleId: event.articleId,
          oldPrice: event.oldPrice,
          newPrice: event.newPrice,
        });
        if (notificationId && recipient.emailEnabled && recipient.email) {
          emails.push({ notificationId, recipient: { ...recipient, email: recipient.email } });
        }
      }
      return emails;
    });

    for (const item of pending) {
      await this.sendEmail(event, item);
    }
  }

  private async sendEmail(event: PriceChangedV1, item: PendingEmail) {
    try {
      await this.email.send({
        to: item.recipient.email,
        subject: 'Collector : le prix d’un article que vous suivez a changé',
        text: `Le prix de l'article ${event.articleId} est passé de ${euros(event.oldPrice)} à ${euros(event.newPrice)}.`,
      });
      await this.notifications.markEmailSent(item.notificationId);
    } catch (error) {
      this.logger.warn(`Email vers ${item.recipient.userId} non envoyé : ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

function euros(cents: number): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`;
}
