import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePlatformAuth } from '../context/PlatformAuthContext';

export function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-subtle">
      <div className="flex items-center gap-2 text-[13px] text-muted">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-primary" />
        Loading workspace...
      </div>
    </div>
  );
}

export function Forbidden() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-[44px] font-semibold leading-none text-line">403</p>
      <h1 className="mt-3 text-page text-ink">Access denied</h1>
      <p className="mt-1 max-w-sm text-[13px] text-muted">
        Your role does not have permission to view this page. Contact your company owner or administrator.
      </p>
    </div>
  );
}

export default function ProtectedRoute({ children, permission, feature }) {
  const { user, loading, hasPermission, hasFeature } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (permission && !hasPermission(permission)) {
    return <Forbidden />;
  }
  if (feature && !hasFeature(feature)) {
    return <Forbidden />;
  }
  return children;
}

export function PermissionGate({ permission, children, fallback = null }) {
  const { hasPermission } = useAuth();
  if (!hasPermission(permission)) return fallback;
  return children;
}

export function FeatureGate({ feature, children, fallback = null }) {
  const { hasFeature } = useAuth();
  if (!hasFeature(feature)) return fallback;
  return children;
}

export function PlatformProtectedRoute({ children }) {
  const { user, loading } = usePlatformAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/platform/login" replace state={{ from: location.pathname }} />;
  return children;
}
