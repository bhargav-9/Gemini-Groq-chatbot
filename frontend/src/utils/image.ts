// Mirrors the backend's file_validation_middleware limits.
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

/** Returns what is wrong with the file, or null if it can be sent. */
export function imageProblem(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Only JPG, PNG and WebP pictures work here.";
  if (file.size > MAX_BYTES) {
    return `That picture is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 5 MB.`;
  }
  return null;
}
