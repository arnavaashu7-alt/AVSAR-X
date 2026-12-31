import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const PRIVATE_STORAGE_ROOT = path.resolve(process.cwd(), ".storage", "kyc");

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function savePrivateFile(file: File): Promise<{
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Unsupported file type. Upload PDF, JPEG, PNG, or WebP only.");
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    throw new Error("File size must be between 1 byte and 5 MB.");
  }

  await fs.mkdir(PRIVATE_STORAGE_ROOT, { recursive: true });
  const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "").slice(0, 8) || ".bin";
  const storageKey = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(PRIVATE_STORAGE_ROOT, storageKey);

  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, bytes);

  return {
    storageKey,
    originalName: file.name.replace(/[^\w.\-\s()]/g, "_").slice(0, 120),
    mimeType: file.type,
    sizeBytes: bytes.length,
  };
}

export async function readPrivateFile(storageKey: string): Promise<Buffer> {
  const safeName = path.basename(storageKey);
  if (safeName !== storageKey) {
    throw new Error("Invalid storage key.");
  }
  const fullPath = path.join(PRIVATE_STORAGE_ROOT, safeName);
  return fs.readFile(fullPath);
}
