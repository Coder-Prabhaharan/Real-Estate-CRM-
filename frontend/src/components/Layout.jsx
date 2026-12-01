import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  CheckSquare,
  ChevronDown,
  ClipboardList,
  Contact,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { notificationsApi } from '../api/notifications';
import { apiMessage } from '../api/client';
import { relativeTime } from '../utils/format';
import { Avatar } from './ui';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }]
  },
  {
    label: 'Pipeline',
    items: [
      { to: '/properties', label: 'Properties', icon: Building2 },
      { to: '/leads', label: 'Leads', icon: Users },
      { to: '/customers', label: 'Customers', icon: Contact },
      { to: '/site-visits', label: 'Site Visits', icon: CalendarCheck }
    ]
  },
  {
    label: 'Workspace',
    items: [
      { to: '/follow-ups', label: 'Follow-ups', icon: ClipboardList },
      { to: '/tasks', label: 'Tasks', icon: CheckSquare },
      { to: '/deals', label: 'Deals', icon: Handshake }
    ]
  },
  {
    label: 'Insights',
    adminOnly: true,
    items: [
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/employees', label: 'Employees', icon: UserCog }
    ]
  },
  {
    label: 'System',
    superAdminOnly: true,
    items: [{ to: '/settings', label: 'Settings', icon: Settings }]
  }
];

export default function Layout() {
  const { user, logout, isAdmin, isSuperAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [search, setSearch] = useState('');

  const notifRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  const loadNotifications = useCallback(async () => {
    try {
      const [latest, count] = await Promise.all([
        notificationsApi.latest(),
        notificationsApi.unreadCount()
      ]);
      setNotifications(latest || []);
      setUnread(count?.count || 0);
    } catch {
      // Silent: the bell is non-critical chrome.
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 60000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const onClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(event.target)) setUserOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out', 'You have been securely signed out.');
    navigate('/login', { replace: true });
  };

  const openNotifications = async () => {
    setNotifOpen((value) => !value);
    if (!notifOpen) await loadNotifications();
  };

  const markAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      await loadNotifications();
      toast.success('All caught up', 'All notifications are marked as read.');
    } catch (error) {
      toast.error('Could not update notifications', apiMessage(error));
    }
  };

  const markRead = async (notification) => {
    if (notification.isRead) return;
    try {
      await notificationsApi.markRead(notification.id);
      setNotifications((items) =>
        items.map((item) => (item.id === notification.id ? { ...item, isRead: true } : item))
      );
      setUnread((count) => Math.max(count - 1, 0));
    } catch {
      // Ignore read-state failures.
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    if (!search.trim()) return;
    navigate(`/leads?q=${encodeURIComponent(search.trim())}`);
    setSearch('');
  };

  const visibleGroups = NAV_GROUPS.filter((group) => {
    if (group.adminOnly && !isAdmin) return false;
    if (group.superAdminOnly && !isSuperAdmin) return false;
    return true;
  });

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <ShieldCheck size={22} />
          </span>
          <div className="brand-text">
            <strong>EstateHub</strong>
            <span>Real Estate CRM</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ marginLeft: 'auto', color: '#94A3B8', display: sidebarOpen ? 'grid' : 'none' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {visibleGroups.map((group) => (
            <div key={group.label}>
              <div className="nav-section-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/profile" className="sidebar-user">
            <Avatar name={user?.fullName} size="sm" />
            <div className="sidebar-user-info">
              <strong>{user?.fullName}</strong>
              <span>{user?.role?.replace(/_/g, ' ')}</span>
            </div>
          </NavLink>
        </div>
      </aside>

      <div
        className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`}
        onClick={() => setSidebarOpen(false)}
        role="presentation"
      />

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <form className="topbar-search" onSubmit={submitSearch}>
            <Search size={16} />
            <input
              type="search"
              placeholder="Search leads by name, code or phone…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search leads"
            />
          </form>

          <div className="topbar-actions">
            <div style={{ position: 'relative' }} ref={notifRef}>
              <button
                type="button"
                className={`icon-btn ${unread > 0 ? 'has-dot' : ''}`}
                onClick={openNotifications}
                aria-label="Notifications"
              >
                <Bell size={19} />
                {unread > 0 ? <span className="notif-count">{unread > 9 ? '9+' : unread}</span> : null}
              </button>

              {notifOpen ? (
                <div className="notif-panel">
                  <div className="notif-head">
                    <strong style={{ fontSize: '0.86rem' }}>Notifications</strong>
                    {unread > 0 ? (
                      <button type="button" className="link-btn" onClick={markAllRead}>
                        Mark all read
                      </button>
                    ) : null}
                  </div>
                  <div className="notif-list">
                    {notifications.length ? (
                      notifications.map((item) => (
                        <button
                          type="button"
                          key={item.id}
                          className={`notif-item ${item.isRead ? 'read' : 'unread'}`}
                          onClick={() => markRead(item)}
                          style={{ width: '100%', border: 'none', textAlign: 'left', font: 'inherit' }}
                        >
                          <span className="notif-dot" />
                          <span className="notif-content">
                            <strong>{item.title}</strong>
                            <p>{item.message}</p>
                            <time>{relativeTime(item.createdAt)}</time>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="muted tiny" style={{ padding: '18px 15px' }}>No notifications yet.</p>
                    )}
                  </div>
                  <div className="notif-foot">
                    <NavLink to="/notifications" className="link-btn">View all notifications</NavLink>
                  </div>
                </div>
              ) : null}
            </div>

            <div style={{ position: 'relative' }} ref={userRef}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setUserOpen((value) => !value)}
                aria-label="Account menu"
                style={{ width: 'auto', padding: '0 6px', gap: 6, display: 'flex' }}
              >
                <Avatar name={user?.fullName} size="sm" />
                <ChevronDown size={14} />
              </button>

              {userOpen ? (
                <div className="notif-panel" style={{ width: 230 }}>
                  <div style={{ padding: '13px 15px', borderBottom: '1px solid var(--border)' }}>
                    <strong style={{ fontSize: '0.84rem', display: 'block' }}>{user?.fullName}</strong>
                    <span className="muted tiny">{user?.email}</span>
                  </div>
                  <div style={{ padding: 6 }}>
                    <NavLink to="/profile" className="nav-item" style={{ color: 'var(--text-soft)' }}>
                      <UserRound size={16} />
                      My profile
                    </NavLink>
                    <NavLink to="/notifications" className="nav-item" style={{ color: 'var(--text-soft)' }}>
                      <Bell size={16} />
                      Notifications
                    </NavLink>
                    {isSuperAdmin ? (
                      <NavLink to="/settings" className="nav-item" style={{ color: 'var(--text-soft)' }}>
                        <Settings size={16} />
                        Settings
                      </NavLink>
                    ) : null}
                    <button
                      type="button"
                      className="nav-item"
                      onClick={handleLogout}
                      style={{ color: 'var(--danger)', width: '100%', border: 'none', background: 'none' }}
                    >
                      <LogOut size={16} />
                      Sign out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
