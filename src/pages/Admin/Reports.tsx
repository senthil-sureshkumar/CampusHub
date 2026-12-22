import { SocietyLogo } from "@/components/SocietyLogo";
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Building2, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Search, 
  ArrowUpRight, 
  ExternalLink,
  FileBarChart
} from "lucide-react";
import { toast } from "sonner";

interface ReportSociety {
  id: string;
  name: string;
  acronym: string;
  logo?: string;
  status: "Complete" | "Partial" | "Not Submitted";
  submissions: {
    Q1: boolean;
    Q2: boolean;
    Q3: boolean;
    Q4: boolean;
  };
}

export default function Reports() {
  const navigate = useNavigate();
  
  // State variables
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [quarterFilter, setQuarterFilter] = useState("All Quarters");

  // Generate the list of 44 societies from mockSocieties
  const societies = useMemo<ReportSociety[]>(() => {
    const baseList = [...mockSocieties];

    return baseList.map((s) => {
      // Partition into Complete (18), Partial (19), and Not Submitted (7)
      const status: "Complete" | "Partial" | "Not Submitted" = "Not Submitted";
      const submissions = { Q1: false, Q2: false, Q3: false, Q4: false };

      return {
        id: s.id,
        name: s.name,
        acronym: s.acronym,
        logo: s.logo,
        status,
        submissions,
      };
    });
  }, []);

  // Filter logic
  const filteredSocieties = useMemo(() => {
    return societies.filter((s) => {
      const matchesSearch = 
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.acronym.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = 
        statusFilter === "All Status" || s.status === statusFilter;

      let matchesQuarter = true;
      if (quarterFilter === "Q1 Submitted") matchesQuarter = s.submissions.Q1;
      else if (quarterFilter === "Q2 Submitted") matchesQuarter = s.submissions.Q2;
      else if (quarterFilter === "Q3 Submitted") matchesQuarter = s.submissions.Q3;
      else if (quarterFilter === "Q4 Submitted") matchesQuarter = s.submissions.Q4;

      return matchesSearch && matchesStatus && matchesQuarter;
    });
  }, [societies, searchQuery, statusFilter, quarterFilter]);

  // Overall Statistics (Always shows overall numbers for the 44 societies unless filtered)
  const stats = useMemo(() => {
    const isFiltered = searchQuery !== "" || statusFilter !== "All Status" || quarterFilter !== "All Quarters";
    const sourceList = isFiltered ? filteredSocieties : societies;

    const total = sourceList.length;
    const complete = sourceList.filter(s => s.status === "Complete").length;
    const partial = sourceList.filter(s => s.status === "Partial").length;
    const notSubmitted = sourceList.filter(s => s.status === "Not Submitted").length;

    return { total, complete, partial, notSubmitted };
  }, [filteredSocieties, societies, searchQuery, statusFilter, quarterFilter]);

  // Status Badge styling
  const getStatusBadge = (status: "Complete" | "Partial" | "Not Submitted") => {
    switch(status) {
      case "Complete":
        return <Badge className="bg-emerald-100 hover:bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[7px] sm:text-xs leading-none sm:leading-normal font-semibold h-auto">Complete</Badge>;
      case "Partial":
        return <Badge className="bg-amber-100 hover:bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-0 shadow-none px-1 sm:px-2.5 py-0 sm:py-0.5 text-[7px] sm:text-xs leading-none sm:leading-normal font-semibold h-auto">Partial</Badge>;
      case "Not Submitted":
        return <Badge className="bg-red-100 hover:bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-0 shadow-none px-0.5 sm:px-2.5 py-0 sm:py-0.5 text-[7px] sm:text-xs leading-tight sm:leading-normal font-semibold h-auto text-center whitespace-nowrap">Not Submitted</Badge>;
    }
  };

  // Export to CSV
  const handleExport = () => {
    const headers = ["Society Name", "Acronym", "Status", "Q1", "Q2", "Q3", "Q4", "Done"];
    const rows = filteredSocieties.map(s => [
      s.name,
      s.acronym,
      s.status,
      s.submissions.Q1 ? "Submitted" : "Missing",
      s.submissions.Q2 ? "Submitted" : "Missing",
      s.submissions.Q3 ? "Submitted" : "Missing",
      s.submissions.Q4 ? "Submitted" : "Missing",
      `${Object.values(s.submissions).filter(Boolean).length}/4`
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Quarterly_Consolidation_Report_2025-26.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV consolidation report exported successfully!");
  };

  return (
    <div className="flex flex-col gap-3 sm:gap-6">
      {/* Title block */}
      <div className="px-2 sm:px-0">
        <h1 className="text-lg sm:text-2xl font-semibold leading-none tracking-tight flex items-center gap-1.5 sm:gap-3">
          <FileBarChart className="w-5 h-5 sm:w-8 sm:h-8 text-primary" />
          Quarterly Reports
        </h1>
        <p className="text-[9px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 leading-snug">
          Consolidated submissions and quarterly reviews across all {societies.length} registered societies.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-1 sm:gap-4 lg:grid-cols-4">
        <Card className="bg-sky-500/5 border-sky-500/15">
          <CardHeader className="flex flex-row items-center justify-between pb-1 sm:pb-2 space-y-0 px-2 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium leading-tight">Total Societies</CardTitle>
            <Building2 className="h-4 w-4 text-sky-500 hidden sm:block" />
          </CardHeader>
          <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
            <div className="text-lg sm:text-2xl font-bold text-sky-500">{stats.total}</div>
            <p className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 leading-tight">Registered this year</p>
          </CardContent>
        </Card>

        <Card className="bg-emerald-500/5 border-emerald-500/15">
          <CardHeader className="flex flex-row items-center justify-between pb-1 sm:pb-2 space-y-0 px-2 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium leading-tight">Fully Submitted</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500 hidden sm:block" />
          </CardHeader>
          <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
            <div className="text-lg sm:text-2xl font-bold text-emerald-500">{stats.complete}</div>
            <p className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 leading-tight">All 4 quarters done</p>
          </CardContent>
        </Card>

        <Card className="bg-amber-500/5 border-amber-500/15">
          <CardHeader className="flex flex-row items-center justify-between pb-1 sm:pb-2 space-y-0 px-2 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium leading-tight">Partial</CardTitle>
            <Clock className="h-4 w-4 text-amber-500 hidden sm:block" />
          </CardHeader>
          <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
            <div className="text-lg sm:text-2xl font-bold text-amber-500">{stats.partial}</div>
            <p className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 leading-tight">1-3 quarters submitted</p>
          </CardContent>
        </Card>

        <Card className="bg-red-500/5 border-red-500/15">
          <CardHeader className="flex flex-row items-center justify-between pb-1 sm:pb-2 space-y-0 px-2 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium leading-tight">Not Submitted</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500 hidden sm:block" />
          </CardHeader>
          <CardContent className="px-2 sm:px-6 pb-3 sm:pb-6">
            <div className="text-lg sm:text-2xl font-bold text-red-500">{stats.notSubmitted}</div>
            <p className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 leading-tight">No quarters submitted</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader className="space-y-2 sm:space-y-4 pb-2 sm:pb-4 px-2 sm:px-6 pt-3 sm:pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
            <div>
              <CardTitle className="text-sm sm:text-lg">Quarterly Consolidation</CardTitle>
              <p className="text-[9px] sm:text-xs text-muted-foreground mt-0.5">
                Showing {filteredSocieties.length} of {societies.length} societies
              </p>
            </div>
            <div>
              <Button onClick={handleExport} size="sm" className="gap-1 sm:gap-2 bg-primary text-primary-foreground hover:bg-primary/90 font-medium h-7 sm:h-9 text-[9px] sm:text-sm px-2 sm:px-4">
                <ArrowUpRight className="h-3 w-3 sm:h-4 sm:w-4" />
                Export CSV
              </Button>
            </div>
          </div>

          {/* Filters Toolbar */}
          <div className="grid grid-cols-3 gap-1 sm:gap-3">
            <div className="relative">
              <Search className="absolute left-1.5 sm:left-2.5 top-1.5 sm:top-3.5 h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search..."
                className="pl-5 sm:pl-8 h-7 sm:h-11 text-[7px] sm:text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-background border border-input text-foreground rounded-md px-1 sm:px-3 h-7 sm:h-11 text-[7px] sm:text-sm outline-none focus:border-primary cursor-pointer w-full"
            >
              <option value="All Status">All Status</option>
              <option value="Complete">Complete</option>
              <option value="Partial">Partial</option>
              <option value="Not Submitted">Not Submitted</option>
            </select>

            <select
              value={quarterFilter}
              onChange={(e) => setQuarterFilter(e.target.value)}
              className="bg-background border border-input text-foreground rounded-md px-1 sm:px-3 h-7 sm:h-11 text-[7px] sm:text-sm outline-none focus:border-primary cursor-pointer w-full"
            >
              <option value="All Quarters">All Quarters</option>
              <option value="Q1">Q1 Submitted</option>
              <option value="Q2">Q2 Submitted</option>
              <option value="Q3">Q3 Submitted</option>
              <option value="Q4">Q4 Submitted</option>
            </select>
          </div>
        </CardHeader>
        
        <CardContent className="px-0 sm:px-6 pb-2 sm:pb-6">
          <div className="border-0 sm:border rounded-none sm:rounded-md overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-4 sm:w-12 px-0.5 sm:px-4 text-[9px] sm:text-sm h-8 sm:h-12">#</TableHead>
                  <TableHead className="px-1 sm:px-4 text-[9px] sm:text-sm h-8 sm:h-12 w-[120px] sm:w-auto">Society Name</TableHead>
                  <TableHead className="text-center px-0.5 w-5 sm:px-4 sm:w-16 text-[9px] sm:text-sm h-8 sm:h-12">Q1</TableHead>
                  <TableHead className="text-center px-0.5 w-5 sm:px-4 sm:w-16 text-[9px] sm:text-sm h-8 sm:h-12">Q2</TableHead>
                  <TableHead className="text-center px-0.5 w-5 sm:px-4 sm:w-16 text-[9px] sm:text-sm h-8 sm:h-12">Q3</TableHead>
                  <TableHead className="text-center px-0.5 w-5 sm:px-4 sm:w-16 text-[9px] sm:text-sm h-8 sm:h-12">Q4</TableHead>
                  <TableHead className="text-center px-0.5 sm:px-4 w-8 sm:w-20 text-[9px] sm:text-sm h-8 sm:h-12 leading-[1.1]">Done</TableHead>
                  <TableHead className="px-1 sm:px-4 w-12 sm:w-36 text-[9px] sm:text-sm h-8 sm:h-12">Progress</TableHead>
                  <TableHead className="px-1 sm:px-4 w-12 sm:w-32 text-[9px] sm:text-sm h-8 sm:h-12 text-center">Status</TableHead>
                  <TableHead className="text-right px-1 sm:px-4 w-12 sm:w-24 text-[9px] sm:text-sm h-8 sm:h-12">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSocieties.length > 0 ? (
                  filteredSocieties.map((society, index) => {
                    const doneCount = Object.values(society.submissions).filter(Boolean).length;
                    const pct = (doneCount / 4) * 100;
                    
                    return (
                      <TableRow key={society.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-semibold text-muted-foreground px-0.5 sm:px-4 text-[9px] sm:text-sm py-2 sm:py-4">{index + 1}</TableCell>
                        <TableCell className="font-semibold px-1 sm:px-4 max-w-[120px] sm:max-w-[320px] py-2 sm:py-4" title={society.name}>
                          <div className="flex items-center gap-1 sm:gap-3">
                            {society && (
                              <div className="bg-white border rounded-sm sm:rounded-md p-1 shadow-sm flex-shrink-0">
                                <SocietyLogo society={society} className="w-6 h-6 sm:w-20 sm:h-20 object-contain" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-[9px] sm:text-sm leading-tight whitespace-normal break-words">{society.name}</div>
                              <div className="text-[8px] sm:text-xs text-muted-foreground font-normal mt-0.5">{society.acronym}</div>
                            </div>
                          </div>
                        </TableCell>
                        
                        {/* Q1-Q4 Status */}
                        {(["Q1", "Q2", "Q3", "Q4"] as const).map((q) => (
                          <TableCell key={q} className="text-center px-0.5 sm:px-4 py-2 sm:py-4">
                            {society.submissions[q] ? (
                              <span className="inline-flex items-center justify-center w-3 h-3 sm:w-6 sm:h-6 rounded bg-emerald-100 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-[10px] sm:text-xs font-bold leading-none mx-auto">
                                ✓
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center w-3 h-3 sm:w-6 sm:h-6 rounded bg-muted/60 text-muted-foreground/80 text-[10px] sm:text-xs font-bold leading-none mx-auto">
                                –
                              </span>
                            )}
                          </TableCell>
                        ))}
                        
                        <TableCell className="text-center font-bold px-0.5 sm:px-4 text-[9px] sm:text-sm py-2 sm:py-4">
                          {doneCount}/4
                        </TableCell>
                        <TableCell className="px-1 sm:px-4 py-2 sm:py-4">
                          <Progress 
                            value={pct} 
                            className={`h-1.5 sm:h-2 w-8 sm:w-auto ${
                              pct === 100 ? "[&>div]:bg-emerald-500" : pct > 0 ? "[&>div]:bg-amber-500" : "[&>div]:bg-red-500"
                            }`} 
                          />
                        </TableCell>
                        <TableCell className="px-1 sm:px-4 py-2 sm:py-4 text-center">{getStatusBadge(society.status)}</TableCell>
                        <TableCell className="text-right px-0 sm:px-4 py-2 sm:py-4">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => navigate(`/admin/quarterly-reviews/${society.id}`)}
                            className="text-primary hover:underline hover:bg-transparent gap-0.5 sm:gap-1 px-1 h-5 sm:h-8 text-[9px] sm:text-sm flex items-center justify-end ml-auto shrink-0"
                          >
                            <span className="leading-none">Details</span>
                            <ExternalLink className="w-2.5 h-2.5 sm:h-4 sm:w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={10} className="h-16 sm:h-24 text-center text-muted-foreground text-[10px] sm:text-sm">
                      No societies found matching your search filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
