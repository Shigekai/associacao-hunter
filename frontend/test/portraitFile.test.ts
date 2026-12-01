import { describe, expect, it } from 'vitest';
import {
  detectPortraitType,
  formatFileSize,
  isAcceptedPortrait,
  maxPortraitBytes,
  readPortraitFile,
} from '@/lib/portraitFile';

const jpegBytes = [0xff, 0xd8, 0xff, 0xe0];
const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const webpBytes = [...'RIFF']
  .map((c) => c.charCodeAt(0))
  .concat(
    [0, 0, 0, 0],
    [...'WEBP'].map((c) => c.charCodeAt(0)),
  );

describe('detectPortraitType', () => {
  it.each([
    ['image/jpeg', jpegBytes],
    ['image/png', pngBytes],
    ['image/webp', webpBytes],
  ])('recognizes %s by its signature', (type, bytes) => {
    expect(detectPortraitType(new Uint8Array(bytes))).toBe(type);
  });

  it('rejects text and truncated signatures', () => {
    expect(
      detectPortraitType(new TextEncoder().encode('not really a png')),
    ).toBeNull();
    expect(detectPortraitType(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });
});

describe('readPortraitFile', () => {
  it('reads the type from the bytes, not from the name or declared type', async () => {
    const disguised = new File(['plain text'], 'kite.png', {
      type: 'image/png',
    });
    const real = new File([new Uint8Array(pngBytes)], 'kite.bin');

    expect((await readPortraitFile(disguised)).mimeType).toBeNull();
    expect((await readPortraitFile(real)).mimeType).toBe('image/png');
  });
});

describe('isAcceptedPortrait', () => {
  it('accepts a known type up to 2 MB', () => {
    const file = new File([new Uint8Array(maxPortraitBytes)], 'a.jpg');
    expect(isAcceptedPortrait({ file, mimeType: 'image/jpeg' })).toBe(true);
  });

  it('refuses an unknown type or a file over 2 MB', () => {
    const big = new File([new Uint8Array(maxPortraitBytes + 1)], 'a.jpg');
    const small = new File(['x'], 'a.txt');
    expect(isAcceptedPortrait({ file: big, mimeType: 'image/jpeg' })).toBe(
      false,
    );
    expect(isAcceptedPortrait({ file: small, mimeType: null })).toBe(false);
  });
});

describe('formatFileSize', () => {
  it('shows KB below 1 MB and MB with a Portuguese decimal above', () => {
    expect(formatFileSize(840 * 1024)).toBe('840 KB');
    expect(formatFileSize(200)).toBe('1 KB');
    expect(formatFileSize(3.4 * 1024 * 1024)).toBe('3,4 MB');
  });
});
