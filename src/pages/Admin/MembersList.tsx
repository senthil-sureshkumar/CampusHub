import { SocietyLogo } from "@/components/SocietyLogo";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { UserCog, GraduationCap, BookUser } from "lucide-react";
import { adminApi } from "@/lib/api";
import type { StaffMemberDto, StudentMemberDto } from "@/store/apiMappers";
import { mockSocieties } from "@/mock/societies";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function MembersList() {
  const [activeTab, setActiveTab] = useState<"students" | "faculty">("students");
  const [students, setStudents] = useState<Record<string, StudentMemberDto[]>>({});
  const [staff, setStaff] = useState<Record<string, StaffMemberDto[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.studentMembers(), adminApi.staffMembers()])
      .then(([st, sf]) => { setStudents(st); setStaff(sf); })
      .catch(() => toast.error("Could not load members from the server."))
      .finally(() => setLoading(false));
  }, []);

  const groupedStudents = mockSocieties.map(soc => ({ society: soc, members: students[soc.id] ?? [] }));
  const groupedFaculty = mockSocieties.map(soc => ({ society: soc, members: staff[soc.id] ?? [] }));

  const totalStudents = groupedStudents.reduce((acc, group) => acc + group.members.length, 0);
  const totalFaculty = groupedFaculty.reduce((acc, group) => acc + group.members.length, 0);

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-10 w-full">
      <div>
        <h1 className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
          <UserCog className="w-8 h-8 text-primary" /> Members List
        </h1>
        <p className="text-muted-foreground mt-1">View the global directory of Student and Faculty Members across all societies.</p>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as "students" | "faculty")} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="students" className="px-6 flex items-center gap-2"><GraduationCap className="w-4 h-4" /> Student Members</TabsTrigger>
          <TabsTrigger value="faculty" className="px-6 flex items-center gap-2"><BookUser className="w-4 h-4" /> Faculty Members</TabsTrigger>
        </TabsList>

        <div key={activeTab} className="space-y-8">
          <div className="flex justify-between items-center mb-4 bg-muted/20 p-5 rounded-xl border border-muted shadow-sm">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <span className="text-muted-foreground">
                {activeTab === "students" ? "Student Members Count:" : "Faculty Members Count:"}
              </span> 
              <span className="text-primary text-2xl">
                {loading ? "…" : activeTab === "students" ? totalStudents : totalFaculty}
              </span>
            </h2>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-4">
            {(activeTab === "students" ? groupedStudents : groupedFaculty).map(group => (
              <AccordionItem key={group.society.id} value={group.society.id} className="border bg-card rounded-lg px-2 shadow-sm">
                <AccordionTrigger className="hover:no-underline py-4 px-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full pr-4 text-left gap-2">
                    <span className="font-semibold text-foreground flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 text-sm sm:text-base">
                      <span className="w-1.5 h-5 bg-primary rounded-full hidden sm:block"></span>
                      <div className="flex items-center gap-2">
                        {group.society && (
                          <div className="bg-white border rounded-md p-1 shadow-sm flex-shrink-0">
                            <SocietyLogo society={group.society} className="w-10 h-10 sm:w-20 sm:h-20 object-contain" />
                          </div>
                        )}
                        <span className="whitespace-normal leading-tight text-left break-words">{group.society.name} ({group.society.acronym})</span>
                      </div>
                    </span>
                    <span className="bg-primary/10 text-primary px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold whitespace-nowrap w-fit self-start sm:self-auto">
                      {group.members.length} Members
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  {group.members.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground border border-dashed rounded-lg bg-muted/20">
                      No {activeTab === "students" ? "student" : "faculty"} members have been uploaded for this society yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-[400px] overflow-y-auto border rounded-md">
                      <Table>
                        <TableHeader className="sticky top-0 bg-muted z-10 border-b">
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12">S.No</TableHead>
                            <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12">Name</TableHead>
                            <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12">ID</TableHead>
                            <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12">Member No</TableHead>
                            <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12">College</TableHead>
                            <TableHead className="px-1 sm:px-4 text-[10px] sm:text-sm h-8 sm:h-12">Dept</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(group.members as (StudentMemberDto & StaffMemberDto)[]).map((m, idx) => (
                            <TableRow key={m.id} className="hover:bg-muted/10 transition-colors">
                              <TableCell className="text-[10px] sm:text-sm text-muted-foreground text-center font-medium px-1 sm:px-4 py-2 sm:py-4">{idx + 1}</TableCell>
                              <TableCell className="text-[10px] sm:text-sm font-semibold px-1 sm:px-4 py-2 sm:py-4 whitespace-normal">{activeTab === "students" ? m.studentName : m.staffName}</TableCell>
                              <TableCell className="text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-normal">{activeTab === "students" ? m.studentId : m.staffId}</TableCell>
                              <TableCell className="text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-normal">{m.memberNo}</TableCell>
                              <TableCell className="text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-normal break-words">{m.college}</TableCell>
                              <TableCell className="text-[10px] sm:text-sm px-1 sm:px-4 py-2 sm:py-4 whitespace-normal">{m.dept}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Tabs>
    </div>
  );
}
