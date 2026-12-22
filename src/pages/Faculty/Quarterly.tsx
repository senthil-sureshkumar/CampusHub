import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle, BadgeCheck, CheckCircle2, CircleDashed, ClipboardCheck, Download, FileText, Loader2,
  MessageSquare, Upload, XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api, ApiError, facultyApi, type QuarterStatus, type QuarterSubmissionDto } from "@/lib/api";
import { openFile } from "@/lib/files";

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"] as const;
const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg";

const STATUS: Record<QuarterStatus, { label: string; icon: typeof CheckCircle2; tone: string; card: string }> = {
  APPROVED: { label: "Approved", icon: CheckCircle2, tone: "text-green-600", card: "bg-green-50 border-green-200" },
  REJECTED: { label: "Changes requested", icon: XCircle, tone: "text-red-600", card: "bg-red-50 border-red-200" },
  PENDING: { label: "Waiting for review", icon: AlertTriangle, tone: "text-amber-600", card: "bg-amber-50 border-amber-200" },
  NOT_SUBMITTED: { label: "Not submitted", icon: CircleDashed, tone: "text-muted-foreground", card: "bg-muted/30 border-dashed" },
};

export default function Quarterly() {
  const [rows, setRows] = useState<QuarterSubmissionDto[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const target = useRef<string>("");

  useEffect(() => {
    facultyApi.quarters().then(setRows).catch(() => setFailed(true));
  }, []);

  const startUpload = (quarter: string) => {
    target.current = quarter;
    picker.current?.click();
  };

  const onFile = async (file: File | undefined) => {
    const quarter = target.current;
    if (picker.current) picker.current.value = "";
    if (!file || !quarter) return;
    if (file.size > MAX_BYTES) {
      toast.error("That file is larger than 10 MB.");
      return;
    }
    setBusy(quarter);
    try {
      const info = await api.upload(file, file.name);
      const saved = await facultyApi.submitQuarter(quarter, file.name, info.key);
      setRows((prev) => [...(prev ?? []).filter((r) => r.quarter !== quarter), saved]);
      toast.success(`${quarter} report submitted for review.`);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not reach the server.");
    } finally {
      setBusy(null);
    }
  };

  const view = (q: QuarterSubmissionDto, download: boolean) =>
    q.fileKey &&
    openFile(q.fileKey, q.fileName ?? `${q.quarter}-report`, download).catch(() =>
      toast.error("Could not open the file."),
    );

  if (failed) {
    return <div className="py-20 text-center text-muted-foreground">Could not load your quarterly reports from the server.</div>;
  }
  if (!rows) {
    return <div className="py-20 text-center text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-10">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold leading-none tracking-tight">
          <ClipboardCheck className="h-8 w-8 text-primary" /> Quarterly Review
        </h1>
        <p className="mt-1 text-muted-foreground">
          Upload one report per quarter (PDF, Word, Excel or an image, up to 10 MB). The administrator will approve it or
          ask for changes.
        </p>
      </div>

      <input ref={picker} type="file" accept={ACCEPT} className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      {QUARTERS.map((quarter) => {
        const q = rows.find((r) => r.quarter === quarter);
        const status = q?.status ?? "NOT_SUBMITTED";
        const display = STATUS[status];
        const Icon = display.icon;
        const locked = status === "APPROVED";
        const uploading = busy === quarter;

        return (
          <Card key={quarter} className={`border-2 p-6 ${display.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`rounded-full border bg-background/60 p-2 ${display.tone}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Quarter {quarter.slice(1)}</h2>
                  <p className={`text-sm font-semibold ${display.tone}`}>{display.label}</p>
                </div>
              </div>
              {!locked && (
                <Button onClick={() => startUpload(quarter)} disabled={uploading} className="gap-2">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {status === "NOT_SUBMITTED" ? "Upload report" : status === "REJECTED" ? "Upload revised report" : "Replace file"}
                </Button>
              )}
            </div>

            {q?.fileName && (
              <div className="mt-4 flex items-center gap-3 rounded-lg border bg-background/60 p-3">
                <FileText className="h-8 w-8 text-blue-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={q.fileName}>{q.fileName}</p>
                  {q.uploadedAt && (
                    <p className="text-xs text-muted-foreground">Uploaded {new Date(q.uploadedAt).toLocaleDateString()}</p>
                  )}
                </div>
                <Button variant="outline" size="sm" onClick={() => view(q, false)}>View</Button>
                <Button variant="outline" size="sm" className="w-8 p-0" aria-label="Download" onClick={() => view(q, true)}>
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            )}

            {status === "REJECTED" && q?.comment && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-100/50 p-4 text-red-900">
                <p className="mb-1 flex items-center gap-2 text-sm font-semibold">
                  <MessageSquare className="h-4 w-4" /> What to change
                </p>
                <p className="text-sm">{q.comment}</p>
              </div>
            )}

            {q?.reviewerName && q.reviewedAt && (status === "APPROVED" || status === "REJECTED") && (
              <p className="mt-4 flex items-center gap-2 border-t border-black/5 pt-3 text-xs text-muted-foreground">
                <BadgeCheck className="h-4 w-4" />
                Reviewed by {q.reviewerName} on {new Date(q.reviewedAt).toLocaleDateString()}
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
