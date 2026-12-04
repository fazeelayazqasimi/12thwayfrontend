import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, ExternalLink } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import { Tabs, Pagination } from '../components/ui/Misc';
import { useToast } from '../context/ToastContext';
import { formatDateTime, humanize } from '../lib/format';

const DOT = {
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-danger',
  danger: 'bg-danger',
  info: 'bg-primary',
};

export default function Notifications() {
  const toast = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('all');

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (tab === 'unread') params.unread = 'true';
      const { data } = await api.get('/notifications', { params });
      setItems(data.data || []);
      setMeta(data.meta || null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, tab]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const markRead = async (notification) => {
    if (notification.isRead) return;
    try {
      await api.patch(`/notifications/${notification._id}/read`);
      setItems((prev) =>
        prev.map((item) => (item._id === notification._id ? { ...item, isRead: true, readAt: new Date() } : item))
      );
      setMeta((prev) => (prev ? { ...prev, unreadCount: Math.max(0, (prev.unreadCount || 1) - 1) } : prev));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      toast.success('All notifications marked read');
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (notification) => {
    try {
      await api.delete(`/notifications/${notification._id}`);
      fetchList();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const open = (notification) => {
    markRead(notification);
    if (notification.link) navigate(notification.link);
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="System alerts and updates relevant to your work."
        actions={
          <Button variant="secondary" icon={CheckCheck} onClick={markAll} disabled={!meta?.unreadCount}>
            Mark all read
          </Button>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Tabs
          tabs={[
            { key: 'all', label: 'All' },
            { key: 'unread', label: `Unread${meta?.unreadCount ? ` (${meta.unreadCount})` : ''}` },
          ]}
          active={tab}
          onChange={(value) => {
            setTab(value);
            setPage(1);
          }}
        />
        <span className="text-[12px] text-muted">{meta?.total ?? 0} notifications</span>
      </div>

      <div className="rounded border border-line bg-white">
        {loading ? (
          <p className="px-4 py-8 text-center text-[12px] text-muted">Loading notifications...</p>
        ) : items.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Bell size={20} className="mx-auto text-muted" />
            <p className="mt-2 text-[13px] text-ink">You are all caught up</p>
            <p className="text-[12px] text-muted">No notifications to show here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((notification) => (
              <li key={notification._id} className={`group flex items-start gap-3 px-4 py-3 ${notification.isRead ? '' : 'bg-subtle/60'}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-line' : DOT[notification.type] || 'bg-primary'}`} />
                <button type="button" onClick={() => open(notification)} className="min-w-0 flex-1 text-left">
                  <p className={`text-[13px] ${notification.isRead ? 'text-ink' : 'font-medium text-ink'}`}>{notification.title}</p>
                  {notification.message && <p className="mt-0.5 text-[12px] text-muted">{notification.message}</p>}
                  <p className="mt-1 text-[11px] text-muted">
                    {formatDateTime(notification.createdAt)}
                    {notification.module ? ` · ${humanize(notification.module)}` : ''}
                  </p>
                </button>
                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  {notification.link && (
                    <button type="button" onClick={() => open(notification)} className="p-1 text-muted hover:text-ink" aria-label="Open">
                      <ExternalLink size={13} />
                    </button>
                  )}
                  <button type="button" onClick={() => remove(notification)} className="p-1 text-muted hover:text-danger" aria-label="Delete">
                    <Trash2 size={13} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {meta && meta.total > 0 && (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}
