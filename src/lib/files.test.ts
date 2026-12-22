import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({ api: { upload: vi.fn(), blob: vi.fn() } }));

import { api } from "@/lib/api";
import {
  blobToDataUrl, dataUrlToBlob, downloadAsDataUrl, isDataUrl, proofNameFor, rememberFile, resolveFileKey,
  uploadDataUrl,
} from "./files";

const pdf = `data:application/pdf;base64,${btoa("%PDF-1.4 sample")}`;

describe("data URL helpers", () => {
  it("recognises data URLs", () => {
    expect(isDataUrl(pdf)).toBe(true);
    expect(isDataUrl("https://example.com/a.pdf")).toBe(false);
    expect(isDataUrl(undefined)).toBe(false);
  });

  it("converts to a blob and back without changing the content", async () => {
    const blob = dataUrlToBlob(pdf);
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBe("%PDF-1.4 sample".length);
    expect(await blobToDataUrl(blob)).toBe(pdf);
  });

  it("falls back to the file extension when the browser reports octet-stream", () => {
    const url = `data:application/octet-stream;base64,${btoa("a,b")}`;
    expect(dataUrlToBlob(url, "members.csv").type).toBe("text/csv");
    expect(dataUrlToBlob(url, "report.PDF").type).toBe("application/pdf");
  });

  it("names a nameless proof after its type", () => {
    expect(proofNameFor(pdf)).toBe("proof.pdf");
    expect(proofNameFor("data:image/png;base64,AAAA")).toBe("proof.png");
    expect(proofNameFor("data:application/x-unknown;base64,AAAA")).toBe("proof.bin");
  });
});

describe("uploading and downloading", () => {
  beforeEach(() => {
    vi.mocked(api.upload).mockReset();
    vi.mocked(api.blob).mockReset();
  });

  it("uploads a data URL only once", async () => {
    const url = `data:application/pdf;base64,${btoa("%PDF-once")}`;
    vi.mocked(api.upload).mockResolvedValue({ key: "key-1", name: "a.pdf", contentType: "application/pdf", size: 9 });

    expect(await uploadDataUrl(url, "a.pdf")).toBe("key-1");
    expect(await uploadDataUrl(url, "a.pdf")).toBe("key-1");
    expect(api.upload).toHaveBeenCalledTimes(1);
  });

  it("never uploads content it already knows the key for", async () => {
    const url = `data:application/pdf;base64,${btoa("%PDF-cached")}`;
    rememberFile("cached-key", url);
    expect(await uploadDataUrl(url, "x.pdf")).toBe("cached-key");
    expect(api.upload).not.toHaveBeenCalled();
  });

  it("downloads a file once and serves repeats from memory", async () => {
    vi.mocked(api.blob).mockResolvedValue(new Blob(["%PDF-down"], { type: "application/pdf" }));
    const first = await downloadAsDataUrl("down-key");
    expect(first).toMatch(/^data:application\/pdf;base64,/);
    expect(await downloadAsDataUrl("down-key")).toBe(first);
    expect(api.blob).toHaveBeenCalledTimes(1);
  });
});

describe("resolveFileKey", () => {
  beforeEach(() => vi.mocked(api.upload).mockReset());

  it("uploads new content", async () => {
    vi.mocked(api.upload).mockResolvedValue({ key: "new-key", name: "p.pdf", contentType: "application/pdf", size: 1 });
    const url = `data:application/pdf;base64,${btoa("%PDF-new")}`;
    expect(await resolveFileKey(url, "p.pdf", "old-key")).toBe("new-key");
  });

  it("keeps the existing key when the file name is set but its bytes are not loaded yet", async () => {
    expect(await resolveFileKey(undefined, "p.pdf", "old-key")).toBe("old-key");
    expect(api.upload).not.toHaveBeenCalled();
  });

  it("drops the key when the proof was removed", async () => {
    expect(await resolveFileKey("", "", "old-key")).toBeNull();
    expect(await resolveFileKey(undefined, undefined, undefined)).toBeNull();
  });
});
