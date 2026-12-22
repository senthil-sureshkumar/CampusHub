import { SocietyLogo } from "@/components/SocietyLogo";
import { useState } from "react";
import { adminReviewApi, fromAchievementDto, useReviewQueue } from "@/lib/adminReview";
import { openFile } from "@/lib/files";
import { QueueState } from "@/components/QueueState";
import type { Achievement } from "@/types/adminReview";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Trophy, Download, FileText, ExternalLink } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

export default function Achievements() {
  const { items: achievements, loading, error, reload, decide } = useReviewQueue(adminReviewApi.achievements, fromAchievementDto, "achievements");
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);
  const [remarks, setRemarks] = useState("");
  const [societyFilter, setSocietyFilter] = useState<string>("All Societies");
  const [statusFilter, setStatusFilter] = useState<string>("All Status");
  const [typeFilter, setTypeFilter] = useState<string>("All types");

  const pendingCount = achievements.filter(a => a.status === "Pending").length;
  const verifiedCount = achievements.filter(a => a.status === "Verified").length;
  const rejectedCount = achievements.filter(a => a.status === "Rejected").length;

  const handleRowClick = (achievement: Achievement) => {
    setSelectedAchievement(achievement);
    setRemarks(achievement.remarks);
  };

  const handleAction = async (status: "Verified" | "Rejected") => {
    if (selectedAchievement) {
      if (!(await decide(selectedAchievement.id, status, remarks))) return;
      setSelectedAchievement(null);
      toast.success(`Achievement ${status.toLowerCase()} successfully!`);
    }
  };

  const getSociety = (id: string) => mockSocieties.find(s => s.id === id);

  const filteredAchievements = achievements.filter(achievement => {
    const matchesSociety = societyFilter === "All Societies" || achievement.societyId === societyFilter;
    const matchesStatus = statusFilter === "All Status" || achievement.status === statusFilter;
    const matchesType = typeFilter === "All types" || achievement.type === typeFilter;
    return matchesSociety && matchesStatus && matchesType;
  });

  const exportToCSV = () => {
    const headers = ["Society", "Title", "Type", "Status", "Submitted Date", "Remarks"];
    const rows = filteredAchievements.map(a => [
      getSociety(a.societyId)?.name || 'Unknown',
      a.title,
      a.type,
      a.status,
      formatDate(a.dateSubmitted),
      a.remarks
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(e => e.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `achievements_report_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full">
      <QueueState loading={loading} error={error} onRetry={reload} />
      <div>
        <h1 className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-3">
          <Trophy className="w-8 h-8 text-primary" />
          Achievements
        </h1>
        <p className="text-muted-foreground mt-1">Verify and manage both professional and student achievements submitted by societies.</p>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3 sm:p-6 text-center sm:text-left">
            <p className="text-[10px] sm:text-sm font-medium text-muted-foreground leading-tight">Total<br />achievements</p>
            <h2 className="text-sm sm:text-3xl font-bold mt-1 sm:mt-2 text-foreground">{achievements.length}</h2>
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
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-background h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-3">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All types" className="text-[10px] sm:text-sm">All types</SelectItem>
                <SelectItem value="Professional" className="text-[10px] sm:text-sm">Professional</SelectItem>
                <SelectItem value="Student" className="text-[10px] sm:text-sm">Student</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[200px] bg-background h-8 sm:h-10 text-[10px] sm:text-sm px-2 sm:px-3">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Status" className="text-[10px] sm:text-sm">All Status</SelectItem>
                <SelectItem value="Pending" className="text-[10px] sm:text-sm">Pending</SelectItem>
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
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 sm:min-w-[300px] whitespace-nowrap">Society</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Achievement Title</TableHead>
                  <TableHead className="hidden sm:table-cell px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Type</TableHead>
                  <TableHead className="hidden sm:table-cell px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Submitted</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center sm:text-left whitespace-nowrap">Status</TableHead>
                  <TableHead className="text-right px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 whitespace-nowrap">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAchievements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-16 sm:h-32 text-center text-muted-foreground text-[9px] sm:text-sm">
                      No achievements match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAchievements.map((achievement) => (
                    <TableRow key={achievement.id} className="hover:bg-muted/10 transition-colors">
                      <TableCell className="font-medium text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4">
                        <div className="flex items-center gap-1 sm:gap-3 sm:w-max">
                          {getSociety(achievement.societyId) && (
                            <div className="bg-white border rounded-sm sm:rounded-md p-1 shadow-sm flex-shrink-0">
                              <SocietyLogo society={getSociety(achievement.societyId)!} className="w-7 h-7 sm:w-20 sm:h-20 object-contain" />
                            </div>
                          )}
                          <div className="shrink-0">
                            <div className="font-semibold leading-tight whitespace-normal sm:whitespace-nowrap max-w-[84px] sm:max-w-none block">{getSociety(achievement.societyId)?.name || 'Unknown'}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 text-center">
                        <div className="whitespace-normal sm:whitespace-nowrap max-w-[110px] sm:max-w-none leading-tight">{achievement.title}</div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell px-1 sm:px-4 py-2 sm:py-4 text-center">
                        <div className="flex justify-center">
                          <Badge variant="outline" className={`font-medium px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal border sm:border text-center flex justify-center whitespace-nowrap ${achievement.type === 'Professional' ? 'text-blue-600 bg-blue-50 border-blue-200' : 'text-purple-600 bg-purple-50 border-purple-200'}`}>
                            {achievement.type}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-nowrap text-center">{formatDate(achievement.dateSubmitted)}</TableCell>
                      <TableCell className="px-1 sm:px-4 py-2 sm:py-4 text-center">
                        <div className="flex justify-center">
                          {achievement.status === "Pending" && (
                            <Badge className="bg-[#FFC107] hover:bg-[#FFC107] text-[#5C3A00] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">Pending</Badge>
                          )}
                          {achievement.status === "Verified" && (
                            <Badge className="bg-[#28A745] hover:bg-[#28A745] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">
                              Verified
                            </Badge>
                          )}
                          {achievement.status === "Rejected" && (
                            <Badge className="bg-[#DC3545] hover:bg-[#DC3545] text-[#ffffff] border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs leading-tight sm:leading-normal font-semibold text-center h-auto whitespace-nowrap">
                              Rejected
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right px-1 sm:px-4 py-2 sm:py-4">
                        <div className="flex flex-row justify-end items-center gap-1 sm:gap-2">
                          <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 shrink-0" disabled={!achievement.fileKey} onClick={() => achievement.fileKey && void openFile(achievement.fileKey, achievement.fileName ?? "proof", true)}>
                              <Download className="sm:w-4 sm:h-4 w-3 h-3" />
                            </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleRowClick(achievement)} className="text-primary hover:text-primary hover:bg-primary/10 font-medium px-1 sm:px-3 h-6 sm:h-8 text-[10px] sm:text-sm shrink-0">
                            <span className="leading-none">Review</span> <ExternalLink className="ml-0.5 sm:ml-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5" />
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
      <Dialog open={!!selectedAchievement} onOpenChange={(open) => !open && setSelectedAchievement(null)}>
        <DialogContent className="max-w-md sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              Achievement Details
            </DialogTitle>
            <DialogDescription>Review the achievement submission before verifying.</DialogDescription>
          </DialogHeader>
          
          {selectedAchievement && (
            <div className="space-y-5 py-4">
              <div className="p-4 bg-muted/30 rounded-lg border">
                <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Society</p>
                <p className="text-base font-semibold">{getSociety(selectedAchievement.societyId)?.name || 'Unknown'} ({getSociety(selectedAchievement.societyId)?.acronym || 'N/A'})</p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Title</p>
                  <p className="text-sm font-medium">{selectedAchievement.title}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Type</p>
                  <Badge variant="outline" className={`font-medium ${selectedAchievement.type === 'Professional' ? 'text-blue-600 bg-blue-50 border-blue-200' : 'text-purple-600 bg-purple-50 border-purple-200'}`}>
                    {selectedAchievement.type}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Submitted Date</p>
                  <p className="text-sm font-medium">{formatDate(selectedAchievement.dateSubmitted)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Status</p>
                  <p className={`text-sm font-semibold ${
                    selectedAchievement.status === 'Verified' ? 'text-green-600' :
                    selectedAchievement.status === 'Rejected' ? 'text-red-500' : 'text-amber-500'
                  }`}>
                    {selectedAchievement.status}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase mb-1">Description</p>
                <div className="p-3 bg-muted/20 rounded-md text-sm border">
                  {selectedAchievement.description}
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Proof Document</p>
                <Button variant="outline" className="w-full justify-start text-primary hover:text-primary" disabled={!selectedAchievement.fileKey} onClick={() => selectedAchievement.fileKey && void openFile(selectedAchievement.fileKey, selectedAchievement.fileName ?? "proof", false)}>
                    <FileText className="h-4 w-4 mr-2" /> 
                    View Uploaded Proof
                  </Button>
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
            {selectedAchievement?.status === "Pending" ? (
              <>
                <Button variant="outline" className="border-red-500 text-red-600 hover:bg-red-50 sm:w-1/2" onClick={() => handleAction("Rejected")}>
                  Reject
                </Button>
                <Button className="bg-green-600 hover:bg-green-700 sm:w-1/2 text-white" onClick={() => handleAction("Verified")}>
                  Verify Achievement
                </Button>
              </>
            ) : (
              <Button onClick={() => setSelectedAchievement(null)} className="w-full">Close Panel</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
