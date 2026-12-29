import { Client } from "@libsql/client/web";
import { getDb } from "./db";

export type MediaFolder = "receipts" | "qr" | "hero";

const ALLOWED_FOLDERS = new Set<string>(["receipts", "qr", "hero"]);

export function isValidMediaFolder(folder: string): folder is MediaFolder {
  return ALLOWED_FOLDERS.has(folder);
}

export function isValidMediaFileName(fileName: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(fileName) && !fileName.includes("..");
}

export async function saveMediaFile(params: {
  folder: MediaFolder;
  fileName: string;
  mimeType: string;
  data: Uint8Array;
  db?: Client;
}): Promise<string> {
  const client = params.db ?? (await getDb());
  await client.execute({
    sql: `
      INSERT INTO media_files (folder, file_name, mime_type, data, created_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(folder, file_name) DO UPDATE SET
        mime_type = excluded.mime_type,
        data = excluded.data,
        created_at = excluded.created_at
    `,
    args: [
      params.folder,
      params.fileName,
      params.mimeType,
      params.data,
      new Date().toISOString(),
    ],
  });

  return `/api/uploads/${params.folder}/${params.fileName}`;
}

export async function getMediaFile(
  folder: string,
  fileName: string,
  db?: Client
): Promise<{ mimeType: string; data: Uint8Array } | null> {
  if (!isValidMediaFolder(folder) || !isValidMediaFileName(fileName)) {
    return null;
  }

  const client = db ?? (await getDb());
  const res = await client.execute({
    sql: "SELECT mime_type, data FROM media_files WHERE folder = ? AND file_name = ?",
    args: [folder, fileName],
  });

  const row = res.rows[0];
  if (!row || !row.data) return null;

  const raw = row.data;
  let bytes: Uint8Array;
  if (raw instanceof Uint8Array) {
    bytes = raw;
  } else if (raw instanceof ArrayBuffer) {
    bytes = new Uint8Array(raw);
  } else if (ArrayBuffer.isView(raw)) {
    bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  } else {
    return null;
  }

  return {
    mimeType: String(row.mime_type || "application/octet-stream"),
    data: bytes,
  };
}
