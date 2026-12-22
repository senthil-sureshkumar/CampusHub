import { SocietyLogo } from "@/components/SocietyLogo";
import { useState } from "react";
import { generateAcademicYears } from "@/lib/utils";
import { type EstablishmentReport } from "@/mock/establishmentReports";
import { useAdminDataStore } from "@/store/adminDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FileText, ExternalLink, CalendarDays, Download, Building } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

export default function EstablishmentYear() {
  const { establishmentReports: reports, updateEstablishmentReport } = useAdminDataStore();
  const [selectedReport, setSelectedReport] = useState<EstablishmentReport | null>(null);
  const [remarks, setRemarks] = useState("");
  const [societyFilter, setSocietyFilter] = useState<string>("All Societies");
  const [statusFilter, setStatusFilter] = useState<string>("All Status");
  const [yearFilter, setYearFilter] = useState<string>("All Years");

  const pendingCount = reports.filter(r => r.status === "Not Submitted").length;
  const verifiedCount = reports.filter(r => r.status === "Verified").length;
  const rejectedCount = reports.filter(r => r.status === "Rejected").length;

  const handleRowClick = (report: EstablishmentReport) => {
    setSelectedReport(report);
    setRemarks(report.remarks);
  };

  const handleAction = (status: "Verified" | "Rejected") => {
    if (selectedReport) {
      updateEstablishmentReport(selectedReport.id, { status, remarks });
      setSelectedReport(null);
      toast.success(`Establishment report ${status.toLowerCase()} successfully!`);
    }
  };

  const getSociety = (id: string) => mockSocieties.find(s => s.id === id);

  const filteredReports = reports.filter(report => {
    const matchesSociety = societyFilter === "All Societies" || report.societyId === societyFilter;
    const matchesStatus = statusFilter === "All Status" || report.status === statusFilter;
    const matchesYear = yearFilter === "All Years" || report.academicYear === yearFilter;
    return matchesSociety && matchesStatus && matchesYear;
  });

  const exportToCSV = () => {
    const headers = ["Society", "Academic Year", "Status", "Submitted Date", "Remarks"];
    const rows = filteredReports.map(r => [
      getSociety(r.societyId)?.name || 'Unknown',
      r.academicYear,
      r.status,
      formatDate(r.submittedDate),
      r.remarks
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(e => e.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `establishment_reports_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full">
      <div>
        <h1 className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-3">
          <Building className="w-8 h-8 text-primary" />
          Establishment Year
        </h1>
        <p className="text-muted-foreground mt-1">Verify and manage the establishment year proofs submitted by societies.</p>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3 sm:p-6 text-center sm:text-left">
            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Total Reports</p>
            <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-foreground">{reports.length}</h2>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-6 text-center sm:text-left">
            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Pending<br />verification</p>
            <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-amber-600">{pendingCount}</h2>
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
          <div className="grid grid-cols-3 sm:flex w-full sm:w-auto gap-1.5 sm:gap-4">
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-background h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-3">
                <SelectValue placeholder="All Years" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Years" className="text-[10px] sm:text-sm">All Years</SelectItem>
                {generateAcademicYears(4).map((year) => (
                  <SelectItem key={year} value={year} className="text-[10px] sm:text-sm">{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[200px] bg-background h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-3">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Status" className="text-[10px] sm:text-sm">All Status</SelectItem>
                <SelectItem value="Not Submitted" className="text-[10px] sm:text-sm">Not Submitted</SelectItem>
                <SelectItem value="Verified" className="text-[10px] sm:text-sm">Verified</SelectItem>
                <SelectItem value="Rejected" className="text-[10px] sm:text-sm">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={exportToCSV} size="sm" className="gap-1 sm:gap-2 bg-primary text-primary-foreground hover:bg-primary/90 font-medium h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-4">
              <Download className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="leading-none whitespace-nowrap">Export CSV</span>
            </Button>
          </div>
        </div>

        <Card className="border-0 sm:border rounded-none sm:rounded-lg overflow-hidden border-muted shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-transparent">
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 min-w-[300px] whitespace-nowrap">Society</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Academic Year</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Submitted On</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Status</TableHead>
                  <TableHead className="text-right px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 whitespace-nowrap">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-16 sm:h-32 text-center text-muted-foreground text-[9px] sm:text-sm">
                      No reports match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredReports.map((report) => (
                    <TableRow key={report.id} className="hover:bg-muted/10 transition-colors">
                      <TableCell className="font-medium text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4">
                        <div className="flex items-center gap-1 sm:gap-3 w-max">
                          {getSociety(report.societyId) && (
                            <div className="bg-white border rounded-sm sm:rounded-md p-1 shadow-sm flex-shrink-0">
                              <SocietyLogo society={getSociety(report.societyId)!} className="w-10 h-10 sm:w-20 sm:h-20 object-contain" />
                            </div>
                          )}
                          <div className="shrink-0">
                            <span className="font-semibold leading-tight whitespace-nowrap">{getSociety(report.societyId)?.name || 'Unknown'}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-1 sm:px-4 py-2 sm:py-4 text-center">
                        <div className="flex justify-center">
                          <Badge variant="secondary" className="font-medium px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal whitespace-nowrap">
                            {report.academicYear}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-center">{formatDate(report.submittedDate)}</TableCell>
                      <TableCell className="px-1 sm:px-4 py-2 sm:py-4 text-center">
                        {report.status === "Not Submitted" && (
                          <Badge className="bg-[#FFC107] hover:bg-[#FFC107] text-[#5C3A00] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">
                            Not Submitted
                          </Badge>
                        )}
                        {report.status === "Verified" && (
                          <Badge className="bg-[#28A745] hover:bg-[#28A745] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto sm:whitespace-nowrap">
                            Verified
                          </Badge>
                        )}
                        {report.status === "Rejected" && (
                          <Badge className="bg-[#DC3545] hover:bg-[#DC3545] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto sm:whitespace-nowrap">
                            Rejected
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right px-1 sm:px-4 py-2 sm:py-4">
                        <div className="flex flex-row justify-end items-center gap-1 sm:gap-2">
                          <Button variant="ghost" size="icon" asChild className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 shrink-0">
                            <a href={report.proofUrl} download target="_blank" rel="noreferrer">
                              <Download className="sm:w-4 sm:h-4 w-3 h-3" />
                            </a>
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleRowClick(report)} className="text-primary hover:text-primary hover:bg-primary/10 font-medium px-1 sm:px-3 h-6 sm:h-8 text-[10px] sm:text-sm shrink-0 whitespace-nowrap">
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
      <Dialog open={!!selectedReport} onOpenChange={(open) => !open && setSelectedReport(null)}>
        <DialogContent className="max-w-md sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Establishment Verification
            </DialogTitle>
            <DialogDescription>Review the submitted documents before verifying the establishment year.</DialogDescription>
          </DialogHeader>
          
          {selectedReport && (
            <div className="space-y-5 py-4">
              <div className="p-4 bg-muted/30 rounded-lg border">
                <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Society</p>
                <p className="text-base font-semibold">{getSociety(selectedReport.societyId)?.name || 'Unknown'} ({getSociety(selectedReport.societyId)?.acronym || 'N/A'})</p>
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
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Current Status</p>
                  <p className={`text-sm font-semibold ${
                    selectedReport.status === 'Verified' ? 'text-green-600' :
                    selectedReport.status === 'Rejected' ? 'text-red-500' : 'text-amber-500'
                  }`}>
                    {selectedReport.status}
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Submitted Report</p>
                  <Button variant="outline" className="w-full justify-start text-primary hover:text-primary" asChild>
                    <a href={selectedReport.reportUrl} target="_blank" rel="noreferrer">
                      <FileText className="h-4 w-4 mr-2 shrink-0" /> 
                      <span className="truncate">View Report</span>
                    </a>
                  </Button>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Proof Document</p>
                  <Button variant="outline" className="w-full justify-start text-primary hover:text-primary" asChild>
                    <a href={selectedReport.proofUrl} target="_blank" rel="noreferrer">
                      <FileText className="h-4 w-4 mr-2 shrink-0" /> 
                      <span className="truncate">View Proof</span>
                    </a>
                  </Button>
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Verification Remarks</p>
                <Textarea 
                  placeholder="Enter remarks for verification or rejection..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="min-h-[100px] resize-none"
                />
              </div>
            </div>
          )}
          
          <DialogFooter className="flex-col sm:flex-row gap-2 mt-2">
            {selectedReport?.status === "Not Submitted" ? (
              <>
                <Button variant="outline" className="border-red-500 text-red-600 hover:bg-red-50 sm:w-1/2" onClick={() => handleAction("Rejected")}>
                  Reject
                </Button>
                <Button className="bg-green-600 hover:bg-green-700 sm:w-1/2 text-white" onClick={() => handleAction("Verified")}>
                  Verify Establishment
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
