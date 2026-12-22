import { SocietyLogo } from "@/components/SocietyLogo";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle, CircleDashed, FileText, Download, User, Calendar, MessageSquare, BadgeCheck } from "lucide-react";
import { mockSocieties } from "@/mock/societies";
import { toast } from "sonner";
import { adminApi, ApiError, type QuarterSubmissionDto } from "@/lib/api";
import { openFile } from "@/lib/files";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

export default function SocietyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const society = mockSocieties.find(s => s.id === id);

  const [rows, setRows] = useState<QuarterSubmissionDto[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [comments, setComments] = useState<Record<string, string>>({});
  const coordinator = null as { name: string } | null; // team (SCOPE) data is not in the API yet

  useEffect(() => {
    if (!society) return;
    adminApi.quarters(society.id).then(setRows).catch(() => setLoadError(true));
  }, [society]);

  // Missing quarters (faculty never opened them) are shown as "not submitted".
  const submissions = Object.fromEntries(
    (["Q1", "Q2", "Q3", "Q4"] as const).map((q) => {
      const r = rows?.find((x) => x.quarter === q);
      return [q, {
        quarter: q,
        status: (r?.status ?? "NOT_SUBMITTED").toLowerCase() as "approved" | "rejected" | "pending" | "not_submitted",
        fileName: r?.fileName,
        fileKey: r?.fileKey,
        uploadedAt: r?.uploadedAt,
        reviewerName: r?.reviewerName,
        reviewedAt: r?.reviewedAt,
        comment: r?.comment,
      }];
    }),
  );

  if (!society || loadError || !rows) {
    if (society && !loadError) return <div className="flex h-[60vh] items-center justify-center text-muted-foreground">Loading…</div>;
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <h2 className="text-2xl font-bold mb-2">Society Not Found</h2>
        <Button onClick={() => navigate("/admin/reports")}>Return to Reports</Button>
      </div>
    );
  }

  const quartersList = ["Q4", "Q3", "Q2", "Q1"].map(q => ({
    ...submissions[q as keyof typeof submissions],
    quarter: q
  }));

  const metrics = {
    approved: quartersList.filter(q => q.status === "approved").length,
    pending: quartersList.filter(q => q.status === "pending").length,
    rejected: quartersList.filter(q => q.status === "rejected").length,
    submitted: quartersList.filter(q => q.status !== "not_submitted").length,
  };

  const getOverallStatus = () => {
    if (metrics.approved === 4) return { label: "Complete", color: "bg-emerald-100 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-400 border-emerald-200" };
    if (metrics.submitted > 0) return { label: "Partial", color: "bg-amber-100 dark:bg-amber-950/30 text-amber-800 dark:text-amber-400 border-amber-200" };
    return { label: "Not Submitted", color: "bg-red-100 dark:bg-red-950/30 text-red-800 dark:text-red-400 border-red-200" };
  };
  const overallStatus = getOverallStatus();

  const review = async (quarter: string, status: "APPROVED" | "REJECTED", comment: string) => {
    try {
      const updated = await adminApi.review(society.id, quarter, status, comment);
      setRows((prev) => [...(prev ?? []).filter((r) => r.quarter !== quarter), updated]);
      setComments((prev) => ({ ...prev, [quarter]: "" }));
      if (status === "APPROVED") toast.success(`${quarter} has been approved.`);
      else toast.error(`${quarter} has been rejected.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not reach the server.");
    }
  };

  const showFile = (key: string | undefined, name: string | undefined, download: boolean) => {
    if (key) openFile(key, name ?? "report", download).catch(() => toast.error("Could not open the file."));
  };

  const handleApprove = (quarter: string) => review(quarter, "APPROVED", comments[quarter] || "");

  const handleReject = (quarter: string) => {
    if (!comments[quarter]?.trim()) {
      toast.error("You must provide a comment when rejecting a submission.");
      return;
    }
    return review(quarter, "REJECTED", comments[quarter]);
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case "approved": return { icon: CheckCircle2, color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-950/20 border-green-200", label: "Approved" };
      case "rejected": return { icon: XCircle, color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-950/20 border-red-200", label: "Rejected" };
      case "pending": return { icon: AlertTriangle, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/20 border-amber-200", label: "Pending Review" };
      case "-": return { icon: CircleDashed, color: "text-muted-foreground", bg: "bg-muted/30 border-dashed", label: "-" };
      default: return { icon: CircleDashed, color: "text-muted-foreground", bg: "bg-muted/30 border-dashed", label: "Not Submitted" };
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-5xl mx-auto pb-12">
      {/* Header Area */}
      <div>
        <Button 
          variant="ghost" 
          className="mb-4 pl-0 hover:bg-transparent hover:underline text-muted-foreground" 
          onClick={() => navigate("/admin/reports")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Reports
        </Button>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 bg-card p-6 rounded-xl border shadow-sm">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              {society && (
                <div className="p-2.5 bg-white rounded-xl shadow-md border-2">
                  <SocietyLogo society={society} className="w-32 h-32 object-contain" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-semibold leading-none tracking-tight text-primary flex items-center gap-3">
                  {society.acronym}
                  <Badge variant="outline" className={`text-sm py-1 px-3 ${overallStatus.color}`}>
                    {overallStatus.label}
                  </Badge>
                </h1>
                <p className="text-muted-foreground text-lg">{society.name}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-6 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Academic Year: {society.academicYear}
              </div>
              {coordinator && (
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Coordinator: <span className="font-medium text-foreground">{coordinator.name}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-blue-50/50 border-blue-100 dark:bg-blue-950/10 dark:border-blue-900/30">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-blue-600 dark:text-blue-400">{metrics.submitted}</span>
            <span className="text-xs font-semibold uppercase text-blue-800/70 dark:text-blue-300 mt-1">Total Submitted</span>
          </CardContent>
        </Card>
        <Card className="bg-amber-50/50 border-amber-100 dark:bg-amber-950/10 dark:border-amber-900/30">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-amber-600 dark:text-amber-400">{metrics.pending}</span>
            <span className="text-xs font-semibold uppercase text-amber-800/70 dark:text-amber-300 mt-1">Pending Review</span>
          </CardContent>
        </Card>
        <Card className="bg-green-50/50 border-green-100 dark:bg-green-950/10 dark:border-green-900/30">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-green-600 dark:text-green-400">{metrics.approved}</span>
            <span className="text-xs font-semibold uppercase text-green-800/70 dark:text-green-300 mt-1">Approved</span>
          </CardContent>
        </Card>
        <Card className="bg-red-50/50 border-red-100 dark:bg-red-950/10 dark:border-red-900/30">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-red-600 dark:text-red-400">{metrics.rejected}</span>
            <span className="text-xs font-semibold uppercase text-red-800/70 dark:text-red-300 mt-1">Rejected</span>
          </CardContent>
        </Card>
      </div>

      {/* Quarter Cards */}
      <div className="flex flex-col gap-6">
        <h2 className="text-2xl font-bold tracking-tight">Quarterly Reviews</h2>
        
        {quartersList.map((q) => {
          const display = getStatusDisplay(q.status);
          const Icon = display.icon;

          return (
            <Card key={q.quarter} className={`overflow-hidden border-2 ${display.bg} transition-all`}>
              <div className="flex flex-col md:flex-row">
                
                {/* Left Side: Info */}
                <div className="flex-1 p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full bg-background/50 shadow-sm border ${display.color}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-foreground">Quarter {q.quarter.substring(1)}</h3>
                        <p className={`text-sm font-semibold ${display.color}`}>{display.label}</p>
                      </div>
                    </div>
                  </div>

                  {q.status !== "not_submitted" ? (
                    <div className="flex flex-col gap-4 mt-2">
                      <div className="flex items-center gap-3 bg-background/60 p-3 rounded-lg border">
                        <FileText className="w-8 h-8 text-blue-500" />
                        <div className="flex-1 overflow-hidden">
                          <p className="text-sm font-medium truncate" title={q.fileName}>{q.fileName}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                            Uploaded {new Date(q.uploadedAt!).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <Button variant="outline" size="sm" className="h-8" disabled={!q.fileKey} onClick={() => showFile(q.fileKey, q.fileName, false)}>View</Button>
                          <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled={!q.fileKey} aria-label="Download" onClick={() => showFile(q.fileKey, q.fileName, true)}><Download className="w-4 h-4" /></Button>
                        </div>
                      </div>

                      {q.status === "rejected" && q.comment && (
                        <div className="bg-red-100/50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg p-4 text-red-900 dark:text-red-200">
                          <div className="flex items-center gap-2 font-semibold mb-1 text-sm">
                            <MessageSquare className="w-4 h-4" /> Rejection Notes:
                          </div>
                          <p className="text-sm">{q.comment}</p>
                        </div>
                      )}

                      {(q.status === "approved" || q.status === "rejected") && q.reviewerName && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2 border-t pt-4 border-black/5 dark:border-white/5">
                          <BadgeCheck className="w-4 h-4" />
                          Reviewed by {q.reviewerName} on {new Date(q.reviewedAt!).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 p-4 bg-background/40 rounded-lg border border-dashed mt-2 text-muted-foreground">
                      <AlertTriangle className="w-5 h-5 opacity-50" />
                      <p className="text-sm">Awaiting document upload from the faculty coordinator.</p>
                    </div>
                  )}
                </div>

                {/* Right Side: Actions (Only for Pending) */}
                {q.status === "pending" && (
                  <div className="md:w-80 border-t md:border-t-0 md:border-l bg-background/40 p-6 flex flex-col gap-4">
                    <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Admin Review</h4>
                    
                    <div className="flex-1">
                      <Textarea 
                        placeholder="Add review comments (required for rejection)..."
                        className="min-h-[100px] resize-none text-sm bg-background"
                        value={comments[q.quarter] || ""}
                        onChange={(e) => setComments(prev => ({ ...prev, [q.quarter]: e.target.value }))}
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button 
                        onClick={() => handleApprove(q.quarter)}
                        className="w-full bg-green-600 hover:bg-green-700 text-white"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" /> Approve
                      </Button>
                      <Button 
                        onClick={() => handleReject(q.quarter)}
                        variant="outline"
                        className="w-full border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        <XCircle className="w-4 h-4 mr-2" /> Reject & Request Changes
                      </Button>
                    </div>
                  </div>
                )}
                
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
