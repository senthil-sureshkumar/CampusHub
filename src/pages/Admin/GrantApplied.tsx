import { SocietyLogo } from "@/components/SocietyLogo";
import { useState } from "react";
import { adminReviewApi, fromAppliedGrantDto, useReviewQueue } from "@/lib/adminReview";
import { openFile } from "@/lib/files";
import { QueueState } from "@/components/QueueState";
import type { GrantApplication } from "@/types/adminReview";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FileText, ExternalLink, Download } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

export default function GrantApplied({ hideHeader }: { hideHeader?: boolean }) {
  const { items: grants, loading, error, reload, decide } = useReviewQueue(() => adminReviewApi.grants("APPLIED"), fromAppliedGrantDto, "grants");
  const [selectedGrant, setSelectedGrant] = useState<GrantApplication | null>(null);
  const [remarks, setRemarks] = useState("");
  const [societyFilter, setSocietyFilter] = useState<string>("All Societies");
  const [statusFilter, setStatusFilter] = useState<string>("All Status");

  const pendingCount = grants.filter(g => g.status === "Pending").length;
  const approvedCount = grants.filter(g => g.status === "Approved").length;
  const rejectedCount = grants.filter(g => g.status === "Rejected").length;

  const handleRowClick = (grant: GrantApplication) => {
    setSelectedGrant(grant);
    setRemarks(grant.remarks);
  };

  const handleAction = async (status: "Approved" | "Rejected") => {
    if (selectedGrant) {
      if (!(await decide(selectedGrant.id, status, remarks))) return;
      setSelectedGrant(null);
      toast.success(`Grant ${status.toLowerCase()} successfully!`);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  const getSociety = (id: string) => mockSocieties.find(s => s.id === id);

  const filteredGrants = grants.filter(grant => {
    const matchesSociety = societyFilter === "All Societies" || grant.societyId === societyFilter;
    const matchesStatus = statusFilter === "All Status" || grant.status === statusFilter;
    return matchesSociety && matchesStatus;
  });

  const exportToCSV = () => {
    const headers = ["Society", "Grant Title", "Amount", "Date Applied", "Status", "Remarks"];
    const rows = filteredGrants.map(g => [
      getSociety(g.societyId)?.name || 'Unknown',
      g.title,
      g.amount,
      formatDate(g.dateApplied),
      g.status,
      g.remarks
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(e => e.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `applied_grants_report_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full">
      <QueueState loading={loading} error={error} onRetry={reload} />
      {!hideHeader && (
        <div>
          <h1 className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-3">
            <FileText className="w-8 h-8 text-primary" />
            Grant / Proposal Applied
          </h1>
          <p className="text-muted-foreground mt-1">Verify and manage the proofs for grants and proposals submitted by societies.</p>
        </div>
      )}

      {/* Top Stats */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3 sm:p-6 text-center sm:text-left">
            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Total<br />applications</p>
            <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-blue-600 dark:text-blue-400">{grants.length}</h2>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-6 text-center sm:text-left">
            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Pending<br />&nbsp;</p>
            <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-amber-600">{pendingCount}</h2>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-6 text-center sm:text-left">
            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Approved<br />&nbsp;</p>
            <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-green-600">{approvedCount}</h2>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-6 text-center sm:text-left">
            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Rejected<br />&nbsp;</p>
            <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-red-600">{rejectedCount}</h2>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Table */}
      <div className="space-y-2 sm:space-y-4">
        <div className="flex flex-col gap-2 sm:gap-4 items-center justify-between bg-card p-2 sm:p-4 rounded-lg border border-muted shadow-sm">
          <div className="w-full">
            <Select value={societyFilter} onValueChange={setSocietyFilter}>
              <SelectTrigger className="w-full bg-background h-8 sm:h-10 text-[10px] sm:text-sm">
                <SelectValue placeholder="All Societies" />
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
            <div className="flex gap-1.5 sm:gap-2 w-full sm:w-auto">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[220px] bg-background h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-3">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All Status" className="text-[10px] sm:text-sm">All Status</SelectItem>
                  <SelectItem value="Pending" className="text-[10px] sm:text-sm">Pending</SelectItem>
                  <SelectItem value="Approved" className="text-[10px] sm:text-sm">Approved</SelectItem>
                  <SelectItem value="Rejected" className="text-[10px] sm:text-sm">Rejected</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={exportToCSV} size="sm" className="gap-1 sm:gap-2 bg-primary text-primary-foreground hover:bg-primary/90 font-medium h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-4 shrink-0 whitespace-nowrap">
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
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 sm:min-w-[300px] whitespace-nowrap">Society</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Grant Title</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Amount</TableHead>
                  <TableHead className="hidden sm:table-cell px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Applied On</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Status</TableHead>
                  <TableHead className="text-right px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 whitespace-nowrap">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGrants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-16 sm:h-32 text-center text-muted-foreground text-[10px] sm:text-sm">
                      No applied grants match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredGrants.map((grant) => (
                    <TableRow key={grant.id} className="hover:bg-muted/10 transition-colors">
                      <TableCell className="font-medium text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4">
                        <div className="flex items-center gap-1 sm:gap-3 sm:w-max">
                          {getSociety(grant.societyId) && (
                            <div className="bg-white border rounded-sm sm:rounded-md p-1 shadow-sm flex-shrink-0">
                              <SocietyLogo society={getSociety(grant.societyId)!} className="w-7 h-7 sm:w-20 sm:h-20 object-contain" />
                            </div>
                          )}
                          <div className="shrink-0">
                            <div className="font-semibold leading-tight whitespace-normal sm:whitespace-nowrap max-w-[84px] sm:max-w-none block">{getSociety(grant.societyId)?.name || 'Unknown'}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 min-w-[200px] text-center">
                        <div className="whitespace-normal leading-tight">{grant.title}</div>
                      </TableCell>
                      <TableCell className="text-[10px] sm:text-sm font-semibold text-primary px-1 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-center">{formatCurrency(grant.amount)}</TableCell>
                      <TableCell className="hidden sm:table-cell text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-center">{formatDate(grant.dateApplied)}</TableCell>
                      <TableCell className="px-1 sm:px-4 py-2 sm:py-4 text-center">
                        <div className="flex justify-center">
                          {grant.status === "Pending" && (
                          <Badge className="bg-[#FFC107] hover:bg-[#FFC107] text-[#5C3A00] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">Pending</Badge>
                        )}
                        {grant.status === "Approved" && (
                          <Badge className="bg-[#28A745] hover:bg-[#28A745] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">
                            Approved
                          </Badge>
                        )}
                        {grant.status === "Rejected" && (
                          <Badge className="bg-[#DC3545] hover:bg-[#DC3545] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">
                            Rejected
                          </Badge>
                        )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right px-1 sm:px-4 py-2 sm:py-4">
                        <div className="flex flex-row justify-end items-center gap-1 sm:gap-2">
                          <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 shrink-0" disabled={!grant.fileKey} onClick={() => grant.fileKey && void openFile(grant.fileKey, grant.fileName ?? "proof", true)}>
                              <Download className="sm:w-4 sm:h-4 w-3 h-3" />
                            </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleRowClick(grant)} className="text-primary hover:text-primary hover:bg-primary/10 font-medium px-1 sm:px-3 h-6 sm:h-8 text-[10px] sm:text-sm shrink-0 whitespace-nowrap">
                            <span className="leading-none">Review</span> <ExternalLink className="ml-0.5 sm:ml-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {/* Detail Panel Dialog */}
      <Dialog open={!!selectedGrant} onOpenChange={(open) => !open && setSelectedGrant(null)}>
        <DialogContent className="max-w-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Grant Details</DialogTitle>
            <DialogDescription>Review application information below.</DialogDescription>
          </DialogHeader>
          
          {selectedGrant && (
            <div className="space-y-5 py-4">
              <div className="p-4 bg-muted/30 rounded-lg border">
                <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Society</p>
                <p className="text-base font-semibold">{getSociety(selectedGrant.societyId)?.name || 'Unknown Society'} ({getSociety(selectedGrant.societyId)?.acronym || 'N/A'})</p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Grant Name</p>
                  <p className="text-sm font-medium">{selectedGrant.title}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Amount</p>
                  <p className="text-sm font-medium text-primary">{formatCurrency(selectedGrant.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Date Applied</p>
                  <p className="text-sm font-medium">{formatDate(selectedGrant.dateApplied)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Status</p>
                  <p className={`text-sm font-semibold ${
                    selectedGrant.status === 'Approved' ? 'text-green-600' :
                    selectedGrant.status === 'Rejected' ? 'text-red-500' : 'text-amber-500'
                  }`}>
                    {selectedGrant.status}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Proof Document</p>
                <Button variant="outline" className="w-full justify-start text-primary hover:text-primary" disabled={!selectedGrant.fileKey} onClick={() => selectedGrant.fileKey && void openFile(selectedGrant.fileKey, selectedGrant.fileName ?? "proof", false)}>
                    <FileText className="h-4 w-4 mr-2" /> 
                    View Uploaded Document
                  </Button>
              </div>

              <div className="pt-2">
                <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Remarks / Feedback</p>
                <Textarea 
                  placeholder="Enter remarks for approval or rejection..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="min-h-[100px] resize-none"
                />
              </div>
            </div>
          )}
          
          <DialogFooter className="flex-col sm:flex-row gap-2 mt-2">
            {selectedGrant?.status === "Pending" ? (
              <>
                <Button variant="outline" className="border-red-500 text-red-600 hover:bg-red-50 sm:w-1/2" onClick={() => handleAction("Rejected")}>
                  Reject Application
                </Button>
                <Button className="bg-green-600 hover:bg-green-700 sm:w-1/2 text-white" onClick={() => handleAction("Approved")}>
                  Approve Application
                </Button>
              </>
            ) : (
              <Button onClick={() => setSelectedGrant(null)} className="w-full">Close Panel</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
