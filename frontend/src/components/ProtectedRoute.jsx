import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingState, PageHeader } from './ui';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
        <LoadingState label="Checking your session…" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (roles?.length && !roles.includes(user.role)) {
    return (
      <div>
        <PageHeader title="Access restricted" subtitle="Your role does not have permission to view this page." />
        <div className="card">
          <div className="state">
            <span className="state-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
              <ShieldAlert size={24} />
            </span>
            <h3>403 — Forbidden</h3>
            <p>
              You are signed in as <strong>{user.role.replace(/_/g, ' ')}</strong>. Ask an administrator if you
              believe you should have access.
            </p>
            <a className="btn btn-secondary btn-sm" href="/dashboard">Back to dashboard</a>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
