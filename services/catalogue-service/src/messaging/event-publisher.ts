export abstract class EventPublisher {
  abstract publish(routingKey: string, messageId: string, payload: Record<string, unknown>): Promise<void>;
  abstract isConnected(): boolean;
}
