import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { upload: vi.fn() },
  facultyApi: { quarters: vi.fn(), submitQuarter: vi.fn() },
}));
vi.mock("@/lib/files", () => ({ openFile: vi.fn() }));

import { toast } from "sonner";
import { api, facultyApi, type QuarterSubmissionDto } from "@/lib/api";
import Quarterly from "./Quarterly";

const row = (quarter: QuarterSubmissionDto["quarter"], extra: Partial<QuarterSubmissionDto> = {}): QuarterSubmissionDto => ({
  id: 1, quarter, status: "NOT_SUBMITTED", ...extra,
});

const card = (name: RegExp) => screen.getByRole("heading", { name }).closest("div.border-2") as HTMLElement;

describe("Quarterly review page (faculty)", () => {
  beforeEach(() => {
    vi.mocked(facultyApi.quarters).mockReset();
    vi.mocked(facultyApi.submitQuarter).mockReset();
    vi.mocked(api.upload).mockReset();
    vi.mocked(toast.success).mockReset();
    vi.mocked(toast.error).mockReset();
  });

  it("shows each quarter's state and only offers uploads where they make sense", async () => {
    vi.mocked(facultyApi.quarters).mockResolvedValue([
      row("Q1", { status: "APPROVED", fileName: "q1.pdf", reviewerName: "College Admin", reviewedAt: "2026-05-01T10:00:00" }),
      row("Q2", { status: "REJECTED", fileName: "q2.pdf", comment: "Add the attendance sheet" }),
      row("Q3", { status: "PENDING", fileName: "q3.pdf" }),
    ]);
    render(<Quarterly />);

    await screen.findByText("Quarter 1");
    expect(within(card(/Quarter 1/)).getByText("Approved")).toBeInTheDocument();
    expect(within(card(/Quarter 1/)).queryByRole("button", { name: /upload|replace/i })).toBeNull(); // locked once approved

    expect(within(card(/Quarter 2/)).getByText("Add the attendance sheet")).toBeInTheDocument();
    expect(within(card(/Quarter 2/)).getByRole("button", { name: /upload revised report/i })).toBeEnabled();

    expect(within(card(/Quarter 3/)).getByText("Waiting for review")).toBeInTheDocument();
    expect(within(card(/Quarter 3/)).getByRole("button", { name: /replace file/i })).toBeEnabled();

    // Q4 has no row on the server at all: it is simply not submitted yet.
    expect(within(card(/Quarter 4/)).getByRole("button", { name: /upload report/i })).toBeEnabled();
  });

  it("uploads the file, submits it, and shows the quarter as waiting for review", async () => {
    vi.mocked(facultyApi.quarters).mockResolvedValue([]);
    vi.mocked(api.upload).mockResolvedValue({ key: "file-key", name: "q1.pdf", contentType: "application/pdf", size: 8 });
    vi.mocked(facultyApi.submitQuarter).mockResolvedValue(
      row("Q1", { status: "PENDING", fileName: "q1.pdf", fileKey: "file-key", uploadedAt: "2026-05-01T10:00:00" }),
    );
    const { container } = render(<Quarterly />);
    await screen.findByText("Quarter 1");

    await userEvent.click(within(card(/Quarter 1/)).getByRole("button", { name: /upload report/i }));
    const file = new File(["%PDF-1.4"], "q1.pdf", { type: "application/pdf" });
    await userEvent.upload(container.querySelector("input[type=file]") as HTMLInputElement, file);

    await waitFor(() => expect(facultyApi.submitQuarter).toHaveBeenCalledWith("Q1", "q1.pdf", "file-key"));
    expect(api.upload).toHaveBeenCalledWith(file, "q1.pdf");
    expect(await within(card(/Quarter 1/)).findByText("Waiting for review")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalled();
  });

  it("refuses files over 10 MB without contacting the server", async () => {
    vi.mocked(facultyApi.quarters).mockResolvedValue([]);
    const { container } = render(<Quarterly />);
    await screen.findByText("Quarter 1");

    await userEvent.click(within(card(/Quarter 1/)).getByRole("button", { name: /upload report/i }));
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.pdf", { type: "application/pdf" });
    await userEvent.upload(container.querySelector("input[type=file]") as HTMLInputElement, big);

    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/10 MB/));
    expect(api.upload).not.toHaveBeenCalled();
  });

  it("explains when the reports cannot be loaded", async () => {
    vi.mocked(facultyApi.quarters).mockRejectedValue(new Error("offline"));
    render(<Quarterly />);
    expect(await screen.findByText(/could not load your quarterly reports/i)).toBeInTheDocument();
  });
});
