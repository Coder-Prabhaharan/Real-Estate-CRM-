import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { isAdmin } = useAuth();

  return (
    <div className="not-found">
      <span className="not-found-icon">
        <Compass size={34} />
      </span>
      <p className="not-found-code">404</p>
      <h1>That page has moved off the market</h1>
      <p>
        The page you are looking for does not exist, was removed, or you may not have access to it.
      </p>
      <div className="flex wrap gap-2 justify-center">
        <Link to="/dashboard" className="btn btn-primary">
          <LayoutDashboard size={16} /> Go to dashboard
        </Link>
        <Link to={isAdmin ? '/reports' : '/leads'} className="btn btn-secondary">
          <ArrowLeft size={16} /> {isAdmin ? 'View reports' : 'Back to leads'}
        </Link>
      </div>
    </div>
  );
}
