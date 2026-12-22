import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import AdminLogin from "./pages/Login/AdminLogin";
import FacultyLogin from "./pages/Login/FacultyLogin";
import { Toaster } from "@/components/ui/sonner";
import { useAuthStore } from "./store/authStore";

import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/Admin/Dashboard";
import Societies from "./pages/Admin/Societies";
import SocietyDetail from "./pages/Admin/SocietyDetail";
import AdminReports from "./pages/Admin/Reports";
import AdminGrantProposal from "./pages/Admin/GrantProposal";
import AdminAchievements from "./pages/Admin/Achievements";
import EstablishmentYear from "./pages/Admin/EstablishmentYear";
import EventDevelopmentActivities from "./pages/Admin/EventDevelopmentActivities";
import MembersProgress from "./pages/Admin/MembersProgress";
import AdminMembersList from "./pages/Admin/MembersList";
import FacultyLayout from "./layouts/FacultyLayout";
import FacultyDashboard from "./pages/Faculty/Dashboard";
import Insights from "./pages/Faculty/Insights";
import Scope from "./pages/Faculty/Scope";
import Magic from "./pages/Faculty/Magic";
import Activities from "./pages/Faculty/Activities";
import DevelopmentActivities from "./pages/Faculty/DevelopmentActivities";
import Reports from "./pages/Faculty/Reports";
import Quarterly from "./pages/Faculty/Quarterly";
import Meetings from "./pages/Faculty/Meetings";
import GrantProposal from "./pages/Faculty/GrantProposal";
import Achievements from "./pages/Faculty/Achievements";
import MembersList from "./pages/Faculty/MembersList";
import Records from "./pages/Faculty/Records";

const ProtectedRoute = ({ children, allowedRole }: { children: React.ReactNode, allowedRole: 'admin' | 'faculty' }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== allowedRole) return <Navigate to={user?.role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard'} replace />;
  return <>{children}</>;
};

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login/admin" element={<AdminLogin />} />
        <Route path="/login/faculty" element={<FacultyLogin />} />
        
        {/* Admin Routes */}
        <Route path="/admin" element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="societies" element={<Societies />} />
          <Route path="quarterly-reviews/:id" element={<SocietyDetail />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="grant-proposal" element={<AdminGrantProposal />} />
          <Route path="achievements" element={<AdminAchievements />} />
          <Route path="establishment-year" element={<EstablishmentYear />} />
          <Route path="event-development-activities" element={<EventDevelopmentActivities />} />
          <Route path="members-progress" element={<MembersProgress />} />
          <Route path="members-list" element={<AdminMembersList />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* Faculty Routes */}
        <Route path="/faculty" element={
          <ProtectedRoute allowedRole="faculty">
            <FacultyLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<FacultyDashboard />} />
          <Route path="insights" element={<Insights />} />
          <Route path="scope" element={<Scope />} />
          <Route path="magic" element={<Magic />} />
          <Route path="activities" element={<Activities />} />
          <Route path="development-activities" element={<DevelopmentActivities />} />
          <Route path="reports" element={<Reports />} />
          <Route path="quarterly" element={<Quarterly />} />
          <Route path="meetings" element={<Meetings />} />
          <Route path="proposals" element={<GrantProposal />} />
          <Route path="achievements" element={<Achievements />} />
          <Route path="members" element={<MembersList />} />
          <Route path="records" element={<Records />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="bottom-right" />
    </Router>
  );
}
