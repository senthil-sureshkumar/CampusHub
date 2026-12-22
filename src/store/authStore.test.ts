import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "./authStore";

const session = {
  token: "access",
  refreshToken: "refresh",
  role: "FACULTY" as const,
  email: "faculty.csc@campushub.local",
  name: "CSC Coordinator",
  societyId: 1,
};

describe("auth store", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    useAuthStore.setState({ isAuthenticated: false, token: null, refreshToken: null, user: null });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("stores the session returned by the API", () => {
    useAuthStore.getState().login(session);
    const s = useAuthStore.getState();
    expect(s.isAuthenticated).toBe(true);
    expect(s.token).toBe("access");
    expect(s.refreshToken).toBe("refresh");
    expect(s.user).toMatchObject({ role: "faculty", societyId: "1", name: "CSC Coordinator" });
  });

  it("maps the admin role and a missing society", () => {
    useAuthStore.getState().login({ ...session, role: "ADMIN", societyId: null });
    expect(useAuthStore.getState().user).toMatchObject({ role: "admin", societyId: undefined });
  });

  it("replaces both tokens after a refresh", () => {
    useAuthStore.getState().login(session);
    useAuthStore.getState().setTokens("a2", "r2");
    expect(useAuthStore.getState()).toMatchObject({ token: "a2", refreshToken: "r2" });
  });

  it("clears the session and revokes the refresh token on logout", () => {
    useAuthStore.getState().login(session);
    useAuthStore.getState().logout();

    const s = useAuthStore.getState();
    expect(s).toMatchObject({ isAuthenticated: false, token: null, refreshToken: null, user: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/auth\/logout$/);
    expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: "refresh" });
  });

  it("still signs out locally when the server cannot be reached", () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    useAuthStore.getState().login(session);
    expect(() => useAuthStore.getState().logout()).not.toThrow();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("does not call the server when there is nothing to revoke", () => {
    useAuthStore.getState().logout();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
