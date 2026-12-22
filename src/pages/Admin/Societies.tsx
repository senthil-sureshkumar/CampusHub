import { SocietyLogo } from "@/components/SocietyLogo";
import { useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { mockSocieties } from "@/mock/societies";
import { Search, Building2 } from "lucide-react";
import { adminReviewApi, fromEstablishmentDto, useReviewQueue } from "@/lib/adminReview";

export default function Societies() {
  const [searchQuery, setSearchQuery] = useState("");
  const { items: establishmentReports } = useReviewQueue(adminReviewApi.establishment, fromEstablishmentDto, "establishment");

  const reportFor = (societyId: string) => establishmentReports.find((r) => r.societyId === societyId);

  // The year only counts once the administrator has verified it.
  const getEstablishmentYear = (society: typeof mockSocieties[0]) => {
    const report = reportFor(society.id);
    return report?.status === "Verified" ? report.academicYear : "Not updated";
  };

  const filteredSocieties = mockSocieties.filter((society) =>
    society.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center rounded-sm sm:rounded-full border px-1 sm:px-2.5 py-0 sm:py-0.5 text-[9px] sm:text-xs font-semibold text-center leading-tight sm:leading-normal whitespace-nowrap";
    switch (status) {
      case "Completed":
        return <span className={`${baseClasses} bg-green-100 text-green-800 border-green-200`}>Completed</span>;
      case "Pending":
        return <span className={`${baseClasses} bg-yellow-100 text-yellow-800 border-yellow-200`}>Pending</span>;
      case "Not Started":
        return <span className={`${baseClasses} bg-red-100 text-red-800 border-red-200`}>Not Started</span>;
      case "Locked":
        return <span className={`${baseClasses} bg-slate-100 text-slate-800 border-slate-200`}>Locked</span>;
      case "Verified":
        return <span className={`${baseClasses} bg-green-100 text-green-800 border-green-200`}>Verified</span>;
      case "Rejected":
        return <span className={`${baseClasses} bg-red-100 text-red-800 border-red-200`}>Rejected</span>;
      case "Not Submitted":
        return <span className={`${baseClasses} bg-red-100 dark:bg-red-950/30 text-red-800 dark:text-red-400 border border-red-200 dark:border-red-900/50`}>Not Submitted</span>;
      default:
        return <span className={`${baseClasses} bg-slate-100 text-slate-800 border-slate-200`}>{status}</span>;
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:gap-6">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 px-2 sm:px-6 py-3 sm:py-6">
          <div>
            <CardTitle className="text-lg sm:text-2xl font-semibold leading-none tracking-tight flex items-center gap-1.5 sm:gap-3">
              <Building2 className="w-5 h-5 sm:w-8 sm:h-8 text-primary" />
              Clubs & Societies
            </CardTitle>
            <p className="text-[10px] sm:text-sm text-muted-foreground mt-1">Manage and review society activities.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2 top-2 sm:top-2.5 h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search societies..."
              className="pl-7 sm:pl-8 h-8 sm:h-10 text-[10px] sm:text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="px-0 sm:px-6 pb-2 sm:pb-6">
          <div className="border-0 sm:border rounded-none sm:rounded-md overflow-hidden">
            <div className="max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-transparent">
                    <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12">Society Name</TableHead>
                    <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center whitespace-nowrap">Establishment Year</TableHead>
                    <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12 text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSocieties.length > 0 ? (
                    filteredSocieties.map((society) => (
                      <TableRow 
                        key={society.id} 
                        className="hover:bg-muted/50 transition-colors"
                      >
                        <TableCell className="px-1 sm:px-4 py-2 sm:py-4">
                          <div className="flex items-center gap-1 sm:gap-3">
                            {society && (
                              <div className="bg-white border rounded-sm sm:rounded-md p-1 shadow-sm flex-shrink-0">
                                <SocietyLogo society={society} className="w-10 h-10 sm:w-20 sm:h-20 object-contain" />
                              </div>
                            )}
                            <span className="font-semibold text-[10px] sm:text-sm leading-tight whitespace-normal break-words">{society.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-[10px] sm:text-sm text-muted-foreground px-1 sm:px-4 py-2 sm:py-4 text-center whitespace-nowrap">{getEstablishmentYear(society)}</TableCell>
                        <TableCell className="px-1 sm:px-4 py-2 sm:py-4 text-center">
                          {getStatusBadge(reportFor(society.id)?.status ?? "Not Submitted")}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} className="h-24 text-center text-[10px] sm:text-sm">
                        No societies found matching "{searchQuery}".
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
