import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "./api";
import { useAuthStore } from "@/store/authStore";

const reply = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const signIn = (token = "old-access", refreshToken = "old-refresh") =>
  useAuthStore.setState({
    isAuthenticated: true,
    token,
    refreshToken,
    user: { role: "faculty", email: "f@x.local", societyId: "1" },
  });

const authHeader = (init?: RequestInit) => (init?.headers as Record<string, string> | undefined)?.Authorization;

describe("api client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    useAuthStore.setState({ isAuthenticated: false, token: null, refreshToken: null, user: null });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends the bearer token and parses JSON", async () => {
    signIn("abc");
    fetchMock.mockResolvedValueOnce(reply(200, [{ id: 1 }]));
    expect(await api.get("/api/faculty/activities")).toEqual([{ id: 1 }]);
    expect(authHeader(fetchMock.mock.calls[0][1])).toBe("Bearer abc");
  });

  it("returns undefined for 204 responses", async () => {
    signIn();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await api.delete("/api/faculty/activities/1")).toBeUndefined();
  });

  it("surfaces the server's message and field errors", async () => {
    signIn();
    fetchMock.mockResolvedValueOnce(reply(400, { detail: "Validation failed", errors: { title: "must not be blank" } }));
    const err: unknown = await api.post("/api/faculty/activities", {}).catch((e: unknown) => e);
    if (!(err instanceof ApiError)) throw new Error("expected an ApiError");
    expect(err.status).toBe(400);
    expect(err.message).toBe("Validation failed");
    expect(err.fieldErrors).toEqual({ title: "must not be blank" });
  });

  it("renews an expired access token once and retries the request", async () => {
    signIn();
    fetchMock.mockImplementation(async (url, init) => {
      if (String(url).endsWith("/api/auth/refresh")) {
        return reply(200, { token: "new-access", refreshToken: "new-refresh", role: "FACULTY", email: "f@x.local" });
      }
      return authHeader(init) === "Bearer new-access" ? reply(200, { ok: true }) : reply(401);
    });

    expect(await api.get("/api/faculty/meetings")).toEqual({ ok: true });
    expect(useAuthStore.getState().token).toBe("new-access");
    expect(useAuthStore.getState().refreshToken).toBe("new-refresh");
    // original (401), refresh, retry
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("shares one refresh between simultaneous requests", async () => {
    signIn();
    let refreshCalls = 0;
    fetchMock.mockImplementation(async (url, init) => {
      if (String(url).endsWith("/api/auth/refresh")) {
        refreshCalls++;
        return reply(200, { token: "new-access", refreshToken: "new-refresh", role: "FACULTY", email: "f@x.local" });
      }
      return authHeader(init) === "Bearer new-access" ? reply(200, []) : reply(401);
    });

    await Promise.all([api.get("/api/a"), api.get("/api/b"), api.get("/api/c")]);
    // A refresh token works only once, so a second refresh would have signed the user out.
    expect(refreshCalls).toBe(1);
  });

  it("signs out when the refresh token is rejected", async () => {
    signIn();
    fetchMock.mockImplementation(async (url) =>
      String(url).endsWith("/api/auth/refresh") ? reply(401, { detail: "Refresh token already used" }) : reply(401),
    );

    await expect(api.get("/api/faculty/grants")).rejects.toBeInstanceOf(ApiError);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("keeps the session when the server cannot be reached for the refresh", async () => {
    signIn();
    fetchMock.mockImplementation(async (url) => {
      if (String(url).endsWith("/api/auth/refresh")) throw new TypeError("Failed to fetch");
      return reply(401);
    });

    await expect(api.get("/api/faculty/grants")).rejects.toBeInstanceOf(ApiError);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().refreshToken).toBe("old-refresh");
  });

  it("does not try to refresh a failed login", async () => {
    signIn();
    fetchMock.mockResolvedValueOnce(reply(401, { detail: "Invalid credentials" }));
    await expect(api.post("/api/auth/login", { email: "a", password: "b" })).rejects.toThrow("Invalid credentials");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uploads multipart without forcing a JSON content type", async () => {
    signIn();
    fetchMock.mockResolvedValueOnce(reply(201, { key: "k", name: "a.pdf", contentType: "application/pdf", size: 3 }));
    const info = await api.upload(new Blob(["abc"], { type: "application/pdf" }), "a.pdf");
    expect(info.key).toBe("k");
    const init = fetchMock.mock.calls[0][1]!;
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.headers as Record<string, string>)["Content-Type"]).toBeUndefined();
  });
});
