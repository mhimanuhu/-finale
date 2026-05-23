import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Simple loading spinner using Tailwind CSS
function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>
  );
}

/**
 * ProtectedRoute component
 * @param {{allowedRoles: string[], children?: React.ReactNode}} props
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    // Not logged in – redirect to login preserving intended location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(role)) {
    // Logged in but role not permitted
    return <Navigate to="/unauthorized" replace />;
  }

  // Authorized – render children or outlet
  return children ? <>{children}</> : null;
}
