import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/files", () => ({ openFile: vi.fn() }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { get: vi.fn(), post: vi.fn() },
}));

import { api } from "@/lib/api";
import { openFile } from "@/lib/files";
import Achievements from "./Achievements";

const item = (id: number, societyId: number, title: string, extra = {}) => ({
  id, societyId, title, type: "STUDENT", date: "2026-03-03", status: "PENDING", fileKey: "file-" + id, fileName: title + ".pdf", ...extra,
});

describe("Admin achievements queue", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(openFile).mockReset();
  });

  it("lists every club's achievements, counts the pending ones, and verifies one", async () => {
    vi.mocked(api.get).mockResolvedValue([item(1, 1, "Hackathon winner"), item(2, 2, "Robo league"), item(3, 1, "Quiz", { status: "VERIFIED" })]);
    vi.mocked(api.post).mockResolvedValue(item(1, 1, "Hackathon winner", { status: "VERIFIED", remarks: "Checked" }));
    render(<Achievements />);

    expect(await screen.findByText("Hackathon winner")).toBeInTheDocument();
    expect(screen.getByText("Robo league")).toBeInTheDocument();

    const row = screen.getByText("Hackathon winner").closest("tr")!;
    expect(within(row).getByText("Pending")).toBeInTheDocument();
    await userEvent.click(within(row).getByRole("button", { name: /review/i }));

    await userEvent.type(await screen.findByPlaceholderText(/remarks/i), "Checked");
    await userEvent.click(screen.getByRole("button", { name: /verify achievement/i }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/api/admin/reviews/achievements/1", { status: "VERIFIED", remarks: "Checked" }));
    await waitFor(() => expect(within(screen.getByText("Hackathon winner").closest("tr")!).getByText("Verified")).toBeInTheDocument());
  });

  it("opens the attached proof through the authenticated file download", async () => {
    vi.mocked(api.get).mockResolvedValue([item(1, 1, "Hackathon winner")]);
    render(<Achievements />);
    const row = (await screen.findByText("Hackathon winner")).closest("tr")!;

    const buttons = within(row).getAllByRole("button");
    await userEvent.click(buttons[0]); // the download icon
    expect(openFile).toHaveBeenCalledWith("file-1", "Hackathon winner.pdf", true);
  });

  it("shows an error with a retry when the list cannot be loaded", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("offline"));
    render(<Achievements />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load/i);

    vi.mocked(api.get).mockResolvedValueOnce([item(1, 1, "Hackathon winner")]);
    await userEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByText("Hackathon winner")).toBeInTheDocument();
  });
});
