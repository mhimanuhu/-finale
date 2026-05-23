import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import CommandCenter from './pages/CommandCenter';
import VolunteerView from './pages/VolunteerView';
import VisualExperience from './pages/VisualExperience';
import SecurityDashboard from './pages/SecurityDashboard';
import FanExperience from './pages/FanExperience';
import FanEntry from './pages/FanEntry';
import Unauthorized from './pages/Unauthorized';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

function RoleRedirect() {
  const { role, loading } = useAuth();
  if (loading) return null; // or a spinner
  switch (role) {
    case 'superadmin':
    case 'admin':
      return <Navigate to="/admin" replace />;
    case 'security':
      return <Navigate to="/security" replace />;
    case 'volunteer':
      // volunteer zone unknown here; default to placeholder
      return <Navigate to="/volunteer/unknown" replace />;
    case 'fan':
      return <Navigate to="/fan" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
}

function App() {
  return (
    <Router>
      <div className="w-screen h-screen dot-grid relative">
        <Navbar />
        <Routes>
          <Route path="/" element={<RoleRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin','superadmin']}><CommandCenter /></ProtectedRoute>} />
          <Route path="/security" element={<ProtectedRoute allowedRoles={['security','admin']}><SecurityDashboard /></ProtectedRoute>} />
          <Route path="/volunteer/:id" element={<ProtectedRoute allowedRoles={['volunteer']}><VolunteerView /></ProtectedRoute>} />
          <Route path="/stadium" element={<ProtectedRoute allowedRoles={['admin','superadmin']}><VisualExperience /></ProtectedRoute>} />
          <Route path="/fan" element={<FanExperience />} />
          <Route path="/fan/entry" element={<FanEntry />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

