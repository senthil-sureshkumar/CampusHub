import { api } from "@/lib/api";

/**
 * Proofs (PDFs, images) are kept in the UI as data URLs so previews and PDF export work
 * unchanged. This module moves them to and from the server's file store:
 * a data URL is uploaded once and gets a key; a key is downloaded once and becomes a data URL.
 */

const EXTENSION_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  csv: "text/csv",
  txt: "text/plain",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const EXTENSIONS_BY_TYPE = Object.fromEntries(
  Object.entries(EXTENSION_TYPES).reverse().map(([ext, type]) => [type, ext]),
);

// What is already on the server, so unchanged files are never uploaded or downloaded twice.
const keyByDataUrl = new Map<string, string>();
const dataUrlByKey = new Map<string, string>();

export const isDataUrl = (v: unknown): v is string => typeof v === "string" && v.startsWith("data:");

/** Records that {@code dataUrl} is the content of the server file {@code key} (used when restoring cached data). */
export function rememberFile(key: string | undefined | null, dataUrl: string | undefined | null) {
  if (key && isDataUrl(dataUrl)) {
    keyByDataUrl.set(dataUrl, key);
    dataUrlByKey.set(key, dataUrl);
  }
}

export function dataUrlToBlob(dataUrl: string, fallbackName = ""): Blob {
  const comma = dataUrl.indexOf(",");
  const meta = dataUrl.slice(5, comma);
  const bytes = atob(dataUrl.slice(comma + 1));
  const data = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) data[i] = bytes.charCodeAt(i);
  let type = meta.split(";")[0];
  // Some browsers label files they do not recognise as octet-stream; the extension is more reliable.
  if (!type || type === "application/octet-stream") {
    type = EXTENSION_TYPES[fallbackName.split(".").pop()?.toLowerCase() ?? ""] ?? type;
  }
  return new Blob([data], { type });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Suggests a file name for a proof that has none, for example "proof.pdf". */
export function proofNameFor(dataUrl: string): string {
  const type = dataUrl.slice(5, dataUrl.indexOf(";"));
  return `proof.${EXTENSIONS_BY_TYPE[type] ?? "bin"}`;
}

/** Uploads a data URL (once) and returns the server key. */
export async function uploadDataUrl(dataUrl: string, name: string): Promise<string> {
  const known = keyByDataUrl.get(dataUrl);
  if (known) return known;
  const fileName = name || proofNameFor(dataUrl);
  const info = await api.upload(dataUrlToBlob(dataUrl, fileName), fileName);
  rememberFile(info.key, dataUrl);
  return info.key;
}

/** Downloads a server file (once) as a data URL. */
export async function downloadAsDataUrl(key: string): Promise<string> {
  const cached = dataUrlByKey.get(key);
  if (cached) return cached;
  const dataUrl = await blobToDataUrl(await api.blob(`/api/files/${key}`));
  rememberFile(key, dataUrl);
  return dataUrl;
}

/**
 * The key to send for a proof field. A new data URL is uploaded; no data URL but a file name means the
 * proof is unchanged (its bytes just have not been downloaded yet) so the old key is kept; neither means removed.
 */
export async function resolveFileKey(
  dataUrl: string | undefined | null,
  name: string | undefined | null,
  existingKey: string | undefined | null,
): Promise<string | null> {
  if (isDataUrl(dataUrl)) return uploadDataUrl(dataUrl, name ?? "");
  return name || dataUrl ? existingKey ?? null : null;
}

/** Fetches a protected file and shows it in a new tab, or saves it when {@code download} is set. */
export async function openFile(key: string, name: string, download = false): Promise<void> {
  const blob = await api.blob(`/api/files/${key}`);
  const url = URL.createObjectURL(blob);
  if (download) {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  } else {
    window.open(url, "_blank", "noopener");
  }
  // Give the new tab time to load the blob before it is released.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
