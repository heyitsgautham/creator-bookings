/** Profile photo limits: the original a creator picks, and the cropped WebP the browser uploads. */
export const AVATAR_LIMITS = {
  originalMaxBytes: 5 * 1024 * 1024,
  /** The square the crop is drawn into before upload. */
  croppedPixels: 256,
  croppedMaxBytes: 200 * 1024,
} as const;

/** How many leading bytes checkAvatarFile needs to tell a PNG from a JPG. */
export const AVATAR_HEADER_BYTES = 8;

export type AvatarFileCheck = { ok: true; type: "png" | "jpeg" } | { ok: false; reason: "too-large" | "wrong-type" };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

/**
 * The 3f rule for an original photo: a PNG or JPG of at most 5 MB. The type comes from the file's first
 * bytes, never its name, so a renamed GIF is refused before the cropper tries to draw it.
 */
export function checkAvatarFile(file: { head: Uint8Array; size: number }): AvatarFileCheck {
  if (file.size > AVATAR_LIMITS.originalMaxBytes) return { ok: false, reason: "too-large" };
  if (startsWith(file.head, PNG_SIGNATURE)) return { ok: true, type: "png" };
  if (startsWith(file.head, JPEG_SIGNATURE)) return { ok: true, type: "jpeg" };
  return { ok: false, reason: "wrong-type" };
}

/** A RIFF container holding WEBP, which is all the avatar upload accepts. */
export function isWebp(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
}
