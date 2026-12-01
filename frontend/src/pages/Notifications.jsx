import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  CalendarCheck,
  CheckCheck,
  CheckSquare,
  ClipboardList,
  Handshake,
  Inbox,
  MailOpen,
  Users
} from 'lucide-react';
import { notificationsApi } from '../api/notifications';
import { useToast } from '../context/ToastContext';
import { useQuery, useSubmit } from '../hooks/useQuery';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination
} from '../components/ui';
import { formatDateTime, relativeTime } from '../utils/format';

const TYPE_ICONS = {
  LEAD: Users,
  SITE_VISIT: CalendarCheck,
  FOLLOW_UP: ClipboardList,
  TASK: CheckSquare,
  DEAL: Handshake,
  PROPERTY: Building2,
  INFO: Bell
};

const REFERENCE_ROUTES = {
  LEAD: (id) => `/leads/${id}`,
  CUSTOMER: (id) => `/customers/${id}`,
  PROPERTY: (id) => `/properties/${id}`,
  DEAL: (id) => `/deals/${id}`,
  SITE_VISIT: () => '/site-visits',
  FOLLOW_UP: (id) => `/follow-ups`,
  TASK: () => '/tasks'
};

export default function Notifications() {
  const navigate = useNavigate();
  const toast = useToast();
  const { busy, submit } = useSubmit();

  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const size = 15;

  const query = useMemo(
    () => (filter === 'unread' ? { page: 0, size: 100 } : { page, size }),
    [filter, page]
  );
  const { data, loading, error, reload } = useQuery(() => notificationsApi.list(query), [query]);
  const unread = useQuery(() => notificationsApi.unreadCount(), []);

  const allItems = data?.content || [];
  const items = filter === 'unread' ? allItems.filter((item) => !item.isRead) : allItems;

  const openNotification = async (item) => {
    if (!item.isRead) {
      try {
        await notificationsApi.markRead(item.id);
      } catch {
        // Opening the record is more important than the read flag.
      }
    }
    const route = REFERENCE_ROUTES[item.referenceType];
    if (route && item.referenceId) {
      reload();
      unread.reload();
      navigate(route(item.referenceId));
      return;
    }
    reload();
    unread.reload();
  };

  const markRead = async (item) => {
    if (item.isRead) return;
    try {
      await notificationsApi.markRead(item.id);
      reload();
      unread.reload();
    } catch (err) {
      toast.error('Could not mark as read', err?.response?.data?.message);
    }
  };

  const markAll = async () => {
    const result = await submit(() => notificationsApi.markAllRead(), {
      onSuccess: (result) => {
        toast.success('All caught up', `${result?.count ?? 0} unread notification(s) remaining.`);
        reload();
        unread.reload();
      }
    });
    if (!result) toast.error('Could not mark all as read');
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Assignments, reminders and pipeline alerts in one place."
        breadcrumb={['Workspace', 'Notifications']}
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={markAll}
            disabled={busy || !(unread.data?.count > 0)}
          >
            <CheckCheck size={16} /> Mark all read
          </button>
        }
      />

      <div className="card">
        <div className="toolbar">
          <div className="view-toggle" role="group" aria-label="Notification filter">
            <button
              type="button"
              className={filter === 'all' ? 'active' : ''}
              onClick={() => {
                setFilter('all');
                setPage(0);
              }}
            >
              All
            </button>
            <button
              type="button"
              className={filter === 'unread' ? 'active' : ''}
              onClick={() => setFilter('unread')}
            >
              Unread{unread.data?.count ? ` (${unread.data.count})` : ''}
            </button>
          </div>
          <div className="toolbar-spacer" />
          <span className="tiny muted">
            {unread.data?.count ? `${unread.data.count} unread` : 'You are all caught up'}
          </span>
        </div>

        {loading && !data ? (
          <LoadingState label="Loading notifications…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !items.length ? (
          <EmptyState
            icon={filter === 'unread' ? CheckCheck : Inbox}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            message={
              filter === 'unread'
                ? 'Everything has been read. Nice work.'
                : 'Alerts about leads, visits and deals will appear here.'
            }
          />
        ) : (
          <div className="card-body" style={{ padding: 0 }}>
            <ul className="notif-page-list">
              {items.map((item) => {
                const Icon = TYPE_ICONS[item.type] || Bell;
                return (
                  <li key={item.id} className={`notif-page-item ${item.isRead ? 'read' : 'unread'}`}>
                    <span className={`notif-page-icon ${item.isRead ? '' : 'active'}`.trim()}>
                      <Icon size={17} />
                    </span>
                    <button type="button" className="notif-page-body" onClick={() => openNotification(item)}>
                      <span className="flex justify-between gap-2 wrap">
                        <strong>{item.title}</strong>
                        <time className="tiny muted" title={formatDateTime(item.createdAt)}>
                          {relativeTime(item.createdAt)}
                        </time>
                      </span>
                      <p>{item.message}</p>
                    </button>
                    <div className="notif-page-actions">
                      {!item.isRead ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => markRead(item)}
                          aria-label="Mark as read"
                          title="Mark as read"
                        >
                          <MailOpen size={15} />
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {filter === 'all' ? (
          <Pagination
            page={data?.page ?? 0}
            totalPages={data?.totalPages ?? 0}
            totalElements={data?.totalElements ?? 0}
            size={data?.size ?? size}
            onPageChange={setPage}
          />
        ) : null}
      </div>
    </>
  );
}
