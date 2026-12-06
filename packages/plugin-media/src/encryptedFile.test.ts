import { describe, expect, it } from 'vitest';
import { decryptFile, encryptFile, fileSecretOf, fileSecretTags } from './encryptedFile';

describe('encrypted files', () => {
  const file = new TextEncoder().encode('a photo');

  it('are read with what the message carries', async () => {
    const { encrypted, secret } = await encryptFile(file);
    expect(new TextDecoder().decode(encrypted)).not.toContain('a photo');
    const read = fileSecretOf(fileSecretTags(secret));
    if (!read) throw new Error('no secret');
    expect(new TextDecoder().decode(await decryptFile(encrypted, read))).toBe('a photo');
  });

  it('are refused when changed', async () => {
    const { encrypted, secret } = await encryptFile(file);
    encrypted[0] = (encrypted[0] ?? 0) ^ 1;
    await expect(decryptFile(encrypted, secret)).rejects.toThrow('changed');
    await expect(decryptFile(encrypted, { ...secret, x: '' })).rejects.toThrow();
  });
});
