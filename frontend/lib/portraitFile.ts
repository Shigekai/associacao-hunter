export type PortraitMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export type PortraitValue = {
  file: File;
  mimeType: PortraitMimeType | null;
};

export const maxPortraitBytes = 2 * 1024 * 1024;

export const portraitAccept = 'image/jpeg,image/png,image/webp';

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function readAscii(bytes: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...bytes.subarray(start, end));
}

export function detectPortraitType(bytes: Uint8Array): PortraitMimeType | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= pngSignature.length &&
    pngSignature.every((byte, index) => bytes[index] === byte)
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === 'RIFF' &&
    readAscii(bytes, 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export async function readPortraitFile(file: File): Promise<PortraitValue> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  return { file, mimeType: detectPortraitType(bytes) };
}

export function isAcceptedPortrait(portrait: PortraitValue) {
  return portrait.mimeType !== null && portrait.file.size <= maxPortraitBytes;
}

const megabyte = 1024 * 1024;

const sizeFormat = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 1,
});

export function formatFileSize(bytes: number) {
  if (bytes < megabyte) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${sizeFormat.format(bytes / megabyte)} MB`;
}
