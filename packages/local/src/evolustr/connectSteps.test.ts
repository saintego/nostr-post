import { describe, expect, it } from 'vitest';
import { stepTracker, trackedCapable, trackedSigner } from './connectSteps';

const later = <T>(value: T) => {
  let resolve = (_: T) => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve: () => resolve(value) };
};

describe('connect steps', () => {
  it('says which signer request is open, then evolustr’s step', async () => {
    const steps = stepTracker();
    const seen: unknown[] = [];
    steps.subscribe((step) => seen.push(step));
    const signing = later({ id: 'e' });
    const signer = trackedSigner(
      {
        getPublicKey: async () => 'pk',
        signEvent: () => signing.promise as never,
        nip44Encrypt: async () => '',
        nip44Decrypt: async () => '',
      },
      steps
    );
    steps.onProgress('lookingUpVault');
    const signed = signer.signEvent({} as never);
    expect(steps.current()).toBe('signature');
    signing.resolve();
    await signed;
    expect(steps.current()).toBe('lookingUpVault');
    expect(await signer.getPublicKey()).toBe('pk');
    expect(seen).toEqual([
      'lookingUpVault',
      'signature',
      'lookingUpVault',
      'publicKey',
      'lookingUpVault',
    ]);
  });

  it('tracks a capable signer, and a failed request ends its step', async () => {
    const steps = stepTracker();
    const capable = trackedCapable(
      {
        capabilities: async () => ({}) as never,
        getWrapKey: async () => Promise.reject(new Error('no')),
      },
      steps
    );
    const key = capable?.getWrapKey();
    expect(steps.current()).toBe('signerKey');
    await expect(key).rejects.toThrow('no');
    expect(steps.current()).toBeUndefined();
    expect(trackedCapable(undefined, steps)).toBeUndefined();
  });
});
