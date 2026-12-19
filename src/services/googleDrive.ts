export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Sesi Google Drive telah berakhir. Silakan masuk kembali dengan Google.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const CAMSMALEO_FOLDER_NAME = 'Camsmaleo';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

/**
 * Pure helper to build a multipart/related upload body for Google Drive v3 API.
 * Exported for deterministic unit testing.
 */
export function buildDriveMultipartPayload(options: {
  metadata: Record<string, unknown>;
  fileBytes: Uint8Array;
  mimeType: string;
  boundary?: string;
}): { body: Uint8Array; contentType: string } {
  const { metadata, fileBytes, mimeType, boundary = 'camsmaleo_drive_boundary_2026' } = options;
  const encoder = new TextEncoder();

  const metaHeader =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n`;

  const mediaHeader =
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`;

  const closing = `\r\n--${boundary}--`;

  const part1 = encoder.encode(metaHeader);
  const part2 = encoder.encode(mediaHeader);
  const part3 = encoder.encode(closing);

  const combined = new Uint8Array(part1.length + part2.length + fileBytes.length + part3.length);
  let offset = 0;
  combined.set(part1, offset);
  offset += part1.length;
  combined.set(part2, offset);
  offset += part2.length;
  combined.set(fileBytes, offset);
  offset += fileBytes.length;
  combined.set(part3, offset);

  return {
    body: combined,
    contentType: `multipart/related; boundary=${boundary}`,
  };
}

async function driveFetch(url: string, accessToken: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(url, {
    ...init,
    headers,
  });

  if (response.status === 401) {
    throw new DriveAuthExpiredError();
  }

  return response;
}

/**
 * Finds or creates the dedicated "Camsmaleo" folder in the user's Google Drive.
 */
export async function ensureCamsmaleoFolder(accessToken: string): Promise<string> {
  const query = `name='${CAMSMALEO_FOLDER_NAME}' and mimeType='${FOLDER_MIME}' and trashed=false`;
  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=1`;

  const searchRes = await driveFetch(searchUrl, accessToken);
  if (!searchRes.ok) {
    throw new Error(`Gagal memeriksa folder Google Drive (${searchRes.status}).`);
  }
  const searchData = (await searchRes.json()) as { files?: { id: string; name: string }[] };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files?fields=id,name`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({
      name: CAMSMALEO_FOLDER_NAME,
      mimeType: FOLDER_MIME,
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Gagal membuat folder Camsmaleo di Google Drive (${createRes.status}).`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

/**
 * Uploads a zero-watermark PDF or JPG blob directly into the user's "Camsmaleo" Google Drive folder.
 */
export async function uploadBlobToGoogleDrive(options: {
  accessToken: string;
  blob: Blob;
  filename: string;
  mimeType: string;
}): Promise<DriveFileItem> {
  const { accessToken, blob, filename, mimeType } = options;
  const folderId = await ensureCamsmaleoFolder(accessToken);
  const arrayBuf = await blob.arrayBuffer();
  const fileBytes = new Uint8Array(arrayBuf);

  const { body, contentType } = buildDriveMultipartPayload({
    metadata: {
      name: filename,
      mimeType,
      parents: [folderId],
    },
    fileBytes,
    mimeType,
  });

  const copy = new Uint8Array(body.length);
  copy.set(body);

  const uploadUrl =
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart` +
    `&fields=id,name,mimeType,size,modifiedTime,webViewLink`;

  const res = await driveFetch(uploadUrl, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: copy.buffer,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gagal mengunggah ke Google Drive (${res.status}): ${errText.slice(0, 120)}`);
  }

  return (await res.json()) as DriveFileItem;
}

/**
 * Lists real files previously exported by Camsmaleo into the user's Google Drive folder.
 */
export async function listCamsmaleoDriveFiles(accessToken: string): Promise<DriveFileItem[]> {
  const folderQuery = `name='${CAMSMALEO_FOLDER_NAME}' and mimeType='${FOLDER_MIME}' and trashed=false`;
  const folderRes = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(folderQuery)}&fields=files(id)&pageSize=1`,
    accessToken
  );
  if (!folderRes.ok) {
    throw new Error(`Gagal memuat folder Google Drive (${folderRes.status}).`);
  }
  const folderData = (await folderRes.json()) as { files?: { id: string }[] };
  const folderId = folderData.files?.[0]?.id;
  if (!folderId) {
    return [];
  }

  const filesQuery = `'${folderId}' in parents and trashed=false`;
  const listUrl =
    `${DRIVE_API_BASE}/files?q=${encodeURIComponent(filesQuery)}` +
    `&orderBy=modifiedTime desc&pageSize=25` +
    `&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)`;

  const listRes = await driveFetch(listUrl, accessToken);
  if (!listRes.ok) {
    throw new Error(`Gagal memuat daftar file Google Drive (${listRes.status}).`);
  }
  const listData = (await listRes.json()) as { files?: DriveFileItem[] };
  return listData.files ?? [];
}

/**
 * Permanently deletes a Camsmaleo-created file from Google Drive.
 * Must only be called after an explicit user confirmation dialog.
 */
export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, accessToken, {
    method: 'DELETE',
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Gagal menghapus file dari Google Drive (${res.status}).`);
  }
}
