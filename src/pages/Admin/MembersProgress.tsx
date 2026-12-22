import { SocietyLogo } from "@/components/SocietyLogo";
import { useState } from "react";
import { adminReviewApi, fromMembersDto, useReviewQueue } from "@/lib/adminReview";
import { openFile } from "@/lib/files";
import { QueueState } from "@/components/QueueState";
import { Textarea } from "@/components/ui/textarea";
import type { MembersReport } from "@/types/adminReview";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Users, Download, FileText, TrendingUp, ExternalLink } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";


export default function MembersProgress() {
  const [activeTab, setActiveTab] = useState<"scope" | "magic">("scope");
  
  // Both queues load up front so switching tabs is instant.
  const scope = useReviewQueue(() => adminReviewApi.memberReports("SCOPE_MEMBERS"), fromMembersDto, "member-reports");
  const magic = useReviewQueue(() => adminReviewApi.memberReports("MAGIC_MEMBERS"), fromMembersDto, "member-reports");
  const active = activeTab === "scope" ? scope : magic;
  const currentReports = active.items;

  const [selectedReport, setSelectedReport] = useState<MembersReport | null>(null);
  const [remarks, setRemarks] = useState("");
  const [societyFilter, setSocietyFilter] = useState<string>("All Societies");
  const [statusFilter, setStatusFilter] = useState<string>("All Status");

  const totalCount = currentReports.length;
  const verifiedCount = currentReports.filter(r => r.status === "Verified").length;
  const rejectedCount = currentReports.filter(r => r.status === "Rejected").length;
  const notSubmittedCount = currentReports.filter(r => r.status === "Pending").length;
  const submittedCount = verifiedCount + rejectedCount;

  const handleRowClick = (report: MembersReport) => {
    setSelectedReport(report);
    setRemarks(report.remarks);
  };

  const handleAction = async (status: "Verified" | "Rejected") => {
    if (selectedReport) {
      if (!(await active.decide(selectedReport.id, status, remarks))) return;
      setSelectedReport(null);
      toast.success(`${activeTab === "scope" ? "SCOPE" : "MAGIC"} members report ${status.toLowerCase()} successfully!`);
    }
  };

  const getSociety = (id: string) => mockSocieties.find(s => s.id === id);

  const filteredReports = currentReports.filter(report => {
    const matchesSociety = societyFilter === "All Societies" || report.societyId === societyFilter;
    const matchesStatus = statusFilter === "All Status" || report.status === statusFilter;
    return matchesSociety && matchesStatus;
  });

  const exportToCSV = () => {
    if (filteredReports.length === 0) {
      toast.error("No data available to export.");
      return;
    }
    
    const headers = ["Society", "Academic Year", "Member Count", "Submitted Date", "Status"];
    
    const rows = filteredReports.map(report => {
      const society = getSociety(report.societyId)?.name || 'Unknown';
      return [
        `"${society}"`,
        `"${report.academicYear}"`,
        report.memberCount,
        `"${formatDate(report.submittedDate)}"`,
        `"${report.status}"`
      ].join(",");
    });
    
    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${activeTab}_members_report_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV report exported successfully!");
  };

  const maxCount = Math.max(1, ...currentReports.map((r) => r.memberCount));

  // Progress Bar Widths
  const verifiedPct = (verifiedCount / totalCount) * 100 || 0;
  const rejectedPct = (rejectedCount / totalCount) * 100 || 0;
  const notSubPct = (notSubmittedCount / totalCount) * 100 || 0;

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full">
      <QueueState loading={scope.loading || magic.loading} error={scope.error ?? magic.error} onRetry={() => { void scope.reload(); void magic.reload(); }} />
      <div>
        <h1 className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-3">
          <TrendingUp className="w-8 h-8 text-primary" />
          Society Progress
        </h1>
        <p className="text-muted-foreground mt-1">Review student membership enrollment statuses (SCOPE and MAGIC groups).</p>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as "scope" | "magic")} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="scope" className="px-6">SCOPE Members</TabsTrigger>
          <TabsTrigger value="magic" className="px-6">MAGIC Members</TabsTrigger>
        </TabsList>

        <div key={activeTab}>
          {/* Top Stats */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-4 lg:grid-cols-4 mb-4 sm:mb-8">
          <Card>
            <CardContent className="p-3 sm:p-6 text-center sm:text-left">
              <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Total<br />Societies</p>
              <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-foreground">{totalCount}</h2>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:p-6 text-center sm:text-left">
              <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Submitted<br />&nbsp;</p>
              <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-primary">{submittedCount}</h2>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:p-6 text-center sm:text-left">
              <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Verified<br />&nbsp;</p>
              <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-green-600">{verifiedCount}</h2>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:p-6 text-center sm:text-left">
              <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Pending<br />&nbsp;</p>
              <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-gray-500">{notSubmittedCount}</h2>
            </CardContent>
          </Card>
        </div>

        {/* Progress Bar */}
        <div className="mb-6 space-y-2">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Overall Upload Progress</p>
          <div className="w-full h-2 rounded-full overflow-hidden flex bg-muted">
            <div style={{ width: `${verifiedPct}%` }} className="bg-green-600 h-full" title="Verified" />
            <div style={{ width: `${rejectedPct}%` }} className="bg-red-500 h-full" title="Rejected" />
            <div style={{ width: `${notSubPct}%` }} className="bg-gray-300 h-full" title="Pending" />
          </div>
          <div className="flex gap-4 text-xs font-medium pt-1">
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-600" /> Verified</div>
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-red-500" /> Rejected</div>
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-gray-300" />Pending</div>
          </div>
        </div>

        {/* Filters and Table */}
        <div className="space-y-2 sm:space-y-4">
          <div className="flex flex-col gap-2 sm:gap-4 items-center justify-between bg-card p-2 sm:p-4 rounded-lg border border-muted shadow-sm">
            <div className="w-full">
              <Select value={societyFilter} onValueChange={setSocietyFilter}>
                <SelectTrigger className="w-full bg-background h-8 sm:h-10 text-[10px] sm:text-sm">
                  <SelectValue placeholder="Search society..." />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  <SelectItem value="All Societies" className="text-[10px] sm:text-sm">All Societies</SelectItem>
                  {mockSocieties.map(society => (
                    <SelectItem key={society.id} value={society.id} className="text-[10px] sm:text-sm">
                      {society.name} ({society.acronym})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex w-full sm:w-auto gap-1.5 sm:gap-4">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[220px] bg-background h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-3">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Status" className="text-[10px] sm:text-sm">All Status</SelectItem>
                  <SelectItem value="Verified" className="text-[10px] sm:text-sm">Verified</SelectItem>
                  <SelectItem value="Rejected" className="text-[10px] sm:text-sm">Rejected</SelectItem>
                  <SelectItem value="Pending" className="text-[10px] sm:text-sm">Pending</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                onClick={exportToCSV} 
                size="sm"
                className="gap-1 sm:gap-2 bg-primary text-primary-foreground hover:bg-primary/90 font-medium shrink-0 h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-4 whitespace-nowrap"
              >
                <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="leading-none">Export CSV</span>
              </Button>
            </div>
          </div>

          <Card className="border-0 sm:border rounded-none sm:rounded-lg overflow-hidden border-muted shadow-sm">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-transparent">
                    <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">#</TableHead>
                    <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 sm:min-w-[300px] whitespace-nowrap">Society</TableHead>
                    <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Progress</TableHead>
                    <TableHead className="hidden sm:table-cell px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Uploaded On</TableHead>
                    <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Status</TableHead>
                    <TableHead className="text-right px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 whitespace-nowrap">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-16 sm:h-32 text-center text-muted-foreground text-[10px] sm:text-sm">
                        No reports match your filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredReports.map((report, index) => {
                      const pct = report.memberCount ? (report.memberCount / maxCount) * 100 : 0;
                      return (
                        <TableRow key={report.id} className="hover:bg-muted/10 transition-colors">
                          <TableCell className="font-semibold text-muted-foreground px-1 sm:px-4 text-[10px] sm:text-sm py-2 sm:py-4 text-center">{index + 1}</TableCell>
                          <TableCell className="font-medium text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4">
                            <div className="flex items-center gap-1 sm:gap-3 sm:w-max">
                              {getSociety(report.societyId) && (
                                <div className="bg-white border rounded-sm sm:rounded-md p-1 shadow-sm flex-shrink-0">
                                  <SocietyLogo society={getSociety(report.societyId)!} className="w-7 h-7 sm:w-20 sm:h-20 object-contain" />
                                </div>
                              )}
                              <div className="shrink-0">
                                <span className="font-semibold leading-tight whitespace-normal sm:whitespace-nowrap max-w-[84px] sm:max-w-none block">{getSociety(report.societyId)?.name || 'Unknown'}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-1 sm:px-4 py-2 sm:py-4">
                            <div className="flex items-center justify-center gap-1 sm:gap-3">
                              <Progress 
                                value={pct} 
                                className={`h-1.5 sm:h-2 w-12 sm:w-24 ${
                                  pct > 80 ? "[&>div]:bg-emerald-500" : pct > 0 ? "[&>div]:bg-amber-500" : "[&>div]:bg-red-500"
                                }`} 
                              />
                              <span className="text-[10px] sm:text-sm font-medium text-muted-foreground whitespace-nowrap">{report.memberCount} members</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-center">{formatDate(report.submittedDate)}</TableCell>
                          <TableCell className="px-1 sm:px-4 py-2 sm:py-4 text-center">
                            <div className="flex justify-center">
                            {report.status === "Pending" && (
                              <Badge className="bg-[#FFC107] hover:bg-[#FFC107] text-[#5C3A00] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">Pending</Badge>
                            )}
                            {report.status === "Verified" && (
                              <Badge className="bg-[#28A745] hover:bg-[#28A745] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">
                                Verified
                              </Badge>
                            )}
                            {report.status === "Rejected" && (
                              <Badge className="bg-[#DC3545] hover:bg-[#DC3545] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">
                                Rejected
                              </Badge>
                            )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right px-1 sm:px-4 py-2 sm:py-4">
                            <div className="flex flex-row justify-end items-center gap-1 sm:gap-2">
                <Button variant="ghost" size="sm" onClick={() => handleRowClick(report)} className="text-primary hover:text-primary hover:bg-primary/10 font-medium px-1 sm:px-3 h-6 sm:h-8 text-[10px] sm:text-sm shrink-0 whitespace-nowrap">
                                  <span className="leading-none">Review</span> <ExternalLink className="ml-0.5 sm:ml-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                                </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
        </div>
      </Tabs>

      {/* Detail Panel Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={(open) => !open && setSelectedReport(null)}>
        <DialogContent className="max-w-md sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              {activeTab === "scope" ? "SCOPE Members" : "MAGIC Members"} Verification
            </DialogTitle>
            <DialogDescription>Review the submitted team roster before verifying it.</DialogDescription>
          </DialogHeader>
          
          {selectedReport && (
            <div className="space-y-5 py-4">
              <div className="p-4 bg-muted/30 rounded-lg border flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Society</p>
                  <p className="text-base font-semibold">{getSociety(selectedReport.societyId)?.name || 'Unknown'} ({getSociety(selectedReport.societyId)?.acronym || 'N/A'})</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Total Members</p>
                  <p className="text-2xl font-bold text-primary">{selectedReport.memberCount}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Academic Year</p>
                  <Badge variant="secondary" className="font-medium text-sm">
                    {selectedReport.academicYear}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Submitted Date</p>
                  <p className="text-sm font-medium">{formatDate(selectedReport.submittedDate)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Team sheet</p>
                  <Button variant="outline" className="w-full justify-start text-primary hover:text-primary" disabled={!selectedReport.fileKey}
                    onClick={() => selectedReport.fileKey && void openFile(selectedReport.fileKey, selectedReport.fileName ?? "team-sheet", false)}>
                    <FileText className="h-4 w-4 mr-2 shrink-0" />
                    <span className="truncate">{selectedReport.fileName ?? "No file attached"}</span>
                  </Button>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Current Status</p>
                  <p className={`text-sm font-semibold ${
                    selectedReport.status === 'Verified' ? 'text-green-600' :
                    selectedReport.status === 'Rejected' ? 'text-red-500' : 'text-amber-500'
                  }`}>
                    {selectedReport.status}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Verification Remarks</p>
                <Textarea placeholder="Enter remarks for verification or rejection..." value={remarks}
                  onChange={(e) => setRemarks(e.target.value)} className="min-h-[100px] resize-none" />
              </div>
            </div>
          )}
          
          <DialogFooter className="flex-col sm:flex-row gap-2 mt-2">
            {selectedReport?.status === "Pending" ? (
              <>
                <Button variant="outline" className="border-red-500 text-red-600 hover:bg-red-50 sm:w-1/2" onClick={() => handleAction("Rejected")}>
                  Reject
                </Button>
                <Button className="bg-green-600 hover:bg-green-700 sm:w-1/2 text-white" onClick={() => handleAction("Verified")}>
                  Verify
                </Button>
              </>
            ) : (
              <Button onClick={() => setSelectedReport(null)} className="w-full">Close Panel</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
