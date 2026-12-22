import { BrandMark } from "@/components/BrandMark";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import {
  LayoutDashboard, Building2, FileBarChart, LogOut, Menu, FileText,
  Trophy, Building, CalendarDays, TrendingUp, UserCog, Contact, Settings, ChevronDown, X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProfileDialog } from "@/components/ProfileDialog";
import { useState, useRef, useEffect } from "react";

const navItems = [
  { name: "Dashboard",         path: "/admin/dashboard",                   icon: LayoutDashboard },
  { name: "Societies",         path: "/admin/societies",                   icon: Building2 },
  { name: "Quarterly Reports", path: "/admin/reports",                     icon: FileBarChart },
  { name: "Achievements",      path: "/admin/achievements",                icon: Trophy },
  { name: "Establishment Year",path: "/admin/establishment-year",          icon: Building },
  { name: "Event Activities",  path: "/admin/event-development-activities",icon: CalendarDays },
  { name: "Society Progress",  path: "/admin/members-progress",            icon: TrendingUp },
  { name: "Grant / Proposal",  path: "/admin/grant-proposal",              icon: FileText },
  { name: "Members List",      path: "/admin/members-list",                icon: UserCog },
];

// ── Sidebar nav list ──────────────────────────────────────────────────────────
// Defined OUTSIDE the layout so its identity is stable across renders.
interface AdminSidebarNavProps {
  isMobile: boolean;
  onMobileNavClick: (path: string) => void;
}

function AdminSidebarNav({ isMobile, onMobileNavClick }: AdminSidebarNavProps) {
  return (
    <nav className="grid items-start px-2 text-sm font-medium lg:px-4 gap-1 py-4">
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          onClick={
            isMobile
              ? (e) => { e.preventDefault(); onMobileNavClick(item.path); }
              : undefined
          }
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:text-primary ${
              isActive ? "bg-muted text-primary" : "text-muted-foreground"
            }`
          }
        >
          <item.icon className="h-4 w-4" />
          {item.name}
        </NavLink>
      ))}
    </nav>
  );
}

// ── Logo / brand header (shared between desktop & mobile) ────────────────────
function SidebarHeader() {
  return (
    <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
      <div className="flex items-center gap-2 font-semibold">
        <BrandMark className="h-10 w-10" />
        <span className="truncate">Admin Portal</span>
      </div>
    </div>
  );
}

// ── Layout ───────────────────────────────────────────────────────────────────
export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen,    setMenuOpen]    = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const mainRef     = useRef<HTMLElement>(null);

  // Academic year label
  const now       = new Date();
  const yr        = now.getFullYear();
  const startYear = now.getMonth() >= 5 ? yr : yr - 1;
  const academicYear = `${startYear}-${String(startYear + 1).slice(-2)}`;

  // Scroll to top on route change
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [location.pathname]);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setDropdownOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close mobile menu with animation, then optionally navigate
  const closeMobileMenu = (afterClose?: () => void) => {
    setMenuClosing(true);
    setTimeout(() => {
      setMenuOpen(false);
      setMenuClosing(false);
      afterClose?.();
    }, 280);
  };

  const handleMobileNavClick = (path: string) => {
    closeMobileMenu(() => navigate(path));
  };

  const handleConfirmSignOut = () => {
    setShowSignOutDialog(false);
    logout();
    navigate("/");
  };

  const showMobileMenu = menuOpen || menuClosing;

  return (
    <div className="grid h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr] overflow-hidden">

      {/* ── Desktop Sidebar ── */}
      <div className="hidden border-r bg-muted/40 md:flex md:flex-col h-full">
        <SidebarHeader />
        <div className="flex-1 overflow-y-auto">
          <AdminSidebarNav isMobile={false} onMobileNavClick={() => {}} />
        </div>
      </div>

      {/* ── Right column ── */}
      <div className="flex flex-col h-full overflow-hidden">

        {/* Top Navbar */}
        <header className="flex h-10 sm:h-14 items-center gap-2 sm:gap-4 border-b bg-muted/40 px-2 sm:px-4 lg:h-[60px] lg:px-6 shrink-0">

          {/* Hamburger – mobile only */}
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 md:hidden h-7 w-7 sm:h-10 sm:w-10"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="sr-only">Open navigation menu</span>
          </Button>

          <div className="w-full flex-1 truncate">
            <span className="text-[9px] sm:text-sm font-medium text-muted-foreground truncate">
              Academic Year: {academicYear}
            </span>
          </div>

          {/* Profile dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((p) => !p)}
              className="flex items-center gap-1.5 sm:gap-2 rounded-lg px-1 sm:px-2 py-1 sm:py-1.5 hover:bg-muted transition-colors cursor-pointer text-left"
              aria-haspopup="true"
              aria-expanded={dropdownOpen}
            >
              <div className="flex items-center justify-center w-6 h-6 sm:w-9 sm:h-9 rounded-full bg-primary/10 text-primary shrink-0 overflow-hidden">
                {user?.photoUrl
                  ? <img src={user.photoUrl} alt="Profile" className="w-full h-full object-cover" />
                  : <Contact className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />}
              </div>
              <div className="flex flex-col items-start text-left truncate">
                <span className="text-[10px] sm:text-sm font-medium leading-none truncate max-w-[80px] sm:max-w-none">
                  {user?.name  || "Admin User"}
                </span>
                <span className="text-[8px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 truncate max-w-[80px] sm:max-w-none">
                  {user?.email || "admin@campushub.local"}
                </span>
              </div>
              <ChevronDown className={`w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground transition-transform shrink-0 ${dropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-44 rounded-lg border bg-card shadow-lg z-50 py-1 animate-in fade-in slide-in-from-top-2 duration-150">
                <button
                  onClick={() => { setDropdownOpen(false); setShowProfileDialog(true); }}
                  className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                >
                  <Settings className="w-4 h-4" /><span>Profile</span>
                </button>
                <button
                  onClick={() => { setDropdownOpen(false); setShowSignOutDialog(true); }}
                  className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors rounded-md"
                >
                  <LogOut className="w-4 h-4 text-destructive" /><span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main content */}
        <main ref={mainRef} className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-2 sm:p-4 lg:p-6 bg-background">
          <Outlet />
        </main>
      </div>

      {/* ── Custom Mobile Sidebar (no Radix Sheet) ── */}
      {showMobileMenu && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50 transition-opacity duration-[280ms]"
            style={{ opacity: menuClosing ? 0 : 1 }}
            onClick={() => closeMobileMenu()}
          />
          {/* Drawer panel */}
          <div
            className="absolute inset-y-0 left-0 w-3/4 max-w-sm bg-background flex flex-col border-r shadow-xl transition-transform duration-[280ms]"
            style={{ transform: menuClosing ? "translateX(-100%)" : "translateX(0)" }}
          >
            <div className="flex h-14 items-center border-b px-4 justify-between">
              <div className="flex items-center gap-2 font-semibold">
                <BrandMark className="h-10 w-10" />
                <span className="truncate">Admin Portal</span>
              </div>
              <button
                onClick={() => closeMobileMenu()}
                className="p-1 rounded-sm opacity-70 hover:opacity-100 transition-opacity"
              >
                <X className="h-5 w-5" />
                <span className="sr-only">Close</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <AdminSidebarNav isMobile={true} onMobileNavClick={handleMobileNavClick} />
            </div>
          </div>
        </div>
      )}

      {/* Dialogs */}
      <ProfileDialog open={showProfileDialog} onOpenChange={setShowProfileDialog} />

      <Dialog open={showSignOutDialog} onOpenChange={setShowSignOutDialog}>
        <DialogContent className="max-w-sm rounded-xl p-0 overflow-hidden">
          <DialogHeader className="bg-[#00629B] px-6 py-4">
            <DialogTitle className="text-white text-lg font-bold">Sign Out</DialogTitle>
          </DialogHeader>
          <div className="px-6 py-8 text-center space-y-6">
            <p className="text-base font-semibold text-foreground">Are you sure want to Sign Out?</p>
            <div className="flex justify-center gap-4">
              <Button variant="outline" className="w-24 border-primary/40 text-foreground hover:bg-muted" onClick={() => setShowSignOutDialog(false)}>No</Button>
              <Button className="w-24 bg-yellow-400 hover:bg-yellow-500 text-black font-bold" onClick={handleConfirmSignOut}>Yes</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
