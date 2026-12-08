export interface IncomingMessage {
  routingKey: string;
  messageId?: string;
  payload: unknown;
}

export type MessageHandler = (message: IncomingMessage) => Promise<void>;

export type Delivery = 'ack' | 'reject' | 'requeue';
