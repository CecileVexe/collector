import { dispatch } from './dispatch.js';
import { InvalidMessageError } from './invalid-message.error.js';

const content = (value: unknown) => Buffer.from(JSON.stringify(value));

describe('dispatch', () => {
  it('acquitte un message traité avec succès', async () => {
    const handler = vi.fn(async () => undefined);

    await expect(dispatch(handler, 'price.changed.v1', 'id-1', content({ a: 1 }))).resolves.toEqual({ delivery: 'ack' });
    expect(handler).toHaveBeenCalledWith({ routingKey: 'price.changed.v1', messageId: 'id-1', payload: { a: 1 } });
  });

  it('rejette sans remise en file un contenu qui n’est pas du JSON', async () => {
    const handler = vi.fn(async () => undefined);

    const result = await dispatch(handler, 'price.changed.v1', 'id-1', Buffer.from('pas du json'));

    expect(result.delivery).toBe('reject');
    expect(handler).not.toHaveBeenCalled();
  });

  it('rejette sans remise en file un message invalide', async () => {
    const handler = vi.fn(async () => {
      throw new InvalidMessageError('contrat non respecté');
    });

    await expect(dispatch(handler, 'price.changed.v1', 'id-1', content({}))).resolves.toMatchObject({ delivery: 'reject' });
  });

  it('remet en file un message dont le traitement échoue pour une raison passagère', async () => {
    const handler = vi.fn(async () => {
      throw new Error('base indisponible');
    });

    await expect(dispatch(handler, 'price.changed.v1', 'id-1', content({}))).resolves.toMatchObject({ delivery: 'requeue' });
  });
});
