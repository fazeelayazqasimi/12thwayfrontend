import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  HelpCircle,
  ChevronDown,
  LogOut,
  User,
  Building2,
  PanelLeftClose,
  PanelLeftOpen,
  Check,
} from 'lucide-react';
import api from '../../lib/api';
import { formatDateTime, initials, humanize } from '../../lib/format';
import { breadcrumbFor, flatNavigation } from '../../config/navigation';
import { Breadcrumbs } from '../ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Topbar({ collapsed, onToggleCollapse, onOpenMobile }) {
  const { user, company, hasPermission, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef(null);

  const [openMenu, setOpenMenu] = useState(null);
  const [query, setQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const breadcrumbs = useMemo(() => breadcrumbFor(location.pathname), [location.pathname]);

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return flatNavigation
      .filter((item) => hasPermission(item.permission) && item.label.toLowerCase().includes(q))
      .slice(0, 7);
  }, [query, hasPermission]);

  const loadUnread = async () => {
    try {
      const { data } = await api.get('/notifications', { params: { limit: 1 } });
      setUnread(data.meta?.unreadCount || 0);
    } catch {
      setUnread(0);
    }
  };

  useEffect(() => {
    loadUnread();
  }, []);

  const openNotifications = async () => {
    if (openMenu === 'notifications') {
      setOpenMenu(null);
      return;
    }
    setOpenMenu('notifications');
    setLoadingNotifications(true);
    try {
      const { data } = await api.get('/notifications', { params: { limit: 8 } });
      setNotifications(data.data || []);
      setUnread(data.meta?.unreadCount || 0);
    } catch {
      setNotifications([]);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {
      toast.error('Unable to mark notifications as read');
    }
  };

  const openNotification = async (notification) => {
    try {
      if (!notification.isRead) {
        await api.patch(`/notifications/${notification._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n))
        );
        setUnread((u) => Math.max(0, u - 1));
      }
    } catch {
      // ignore
    }
    setOpenMenu(null);
    if (notification.link) navigate(notification.link);
  };

  const handleSearchSubmit = (event) => {
    if (event.key === 'Enter' && searchResults.length > 0) {
      navigate(searchResults[0].to);
      setQuery('');
      searchRef.current?.blur();
    }
  };

  const go = (to) => {
    setOpenMenu(null);
    setQuery('');
    navigate(to);
  };

  const overlayVisible = openMenu !== null || query.length > 0;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-white px-3 sm:px-4">
      <button
        onClick={onOpenMobile}
        className="inline-flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-subtle hover:text-ink lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={18} />
      </button>
      <button
        onClick={onToggleCollapse}
        className="hidden h-8 w-8 items-center justify-center rounded text-muted hover:bg-subtle hover:text-ink lg:inline-flex"
        aria-label="Toggle sidebar"
      >
        {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
      </button>

      <div className="hidden min-w-0 sm:block">
        <Breadcrumbs items={breadcrumbs} />
      </div>

      <div className="ml-auto flex items-center gap-1">
        <div className="relative hidden md:block">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpenMenu(null);
            }}
            onKeyDown={handleSearchSubmit}
            placeholder="Search modules..."
            className="h-8 w-56 rounded border border-line bg-white pl-8 pr-2 text-[12px] text-ink placeholder:text-muted focus:border-primary focus:outline-none"
          />
          {query && (
            <div className="absolute right-0 top-full z-40 mt-1 w-72 rounded border border-line bg-white py-1">
              {searchResults.length === 0 ? (
                <p className="px-3 py-2 text-[12px] text-muted">No modules found</p>
              ) : (
                searchResults.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      onClick={() => go(item.to)}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] text-ink hover:bg-subtle"
                    >
                      <Icon size={14} className="text-muted" />
                      <span className="flex-1">{item.label}</span>
                      <span className="text-[10px] uppercase tracking-wide text-muted">{item.group}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')}
            className="inline-flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-subtle hover:text-ink"
            aria-label="Help"
          >
            <HelpCircle size={17} />
          </button>
          {openMenu === 'help' && (
            <div className="absolute right-0 top-full z-40 mt-1 w-64 rounded border border-line bg-white p-3">
              <p className="text-[13px] font-medium text-ink">Need help?</p>
              <p className="mt-1 text-[12px] text-muted">
                Reach the 12thway team at{' '}
                <a href="mailto:support@12thway.com" className="text-primary hover:underline">
                  support@12thway.com
                </a>
                .
              </p>
              <div className="mt-2 border-t border-line pt-2 text-[11px] text-muted">
                <p>Tip: press <span className="rounded border border-line px-1">Enter</span> to open the first search result.</p>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={openNotifications}
            className="relative inline-flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-subtle hover:text-ink"
            aria-label="Notifications"
          >
            <Bell size={17} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
          {openMenu === 'notifications' && (
            <div className="absolute right-0 top-full z-40 mt-1 w-80 rounded border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line px-3 py-2">
                <p className="text-[13px] font-medium text-ink">Notifications</p>
                <button onClick={markAllRead} className="text-[11px] text-primary hover:underline">
                  Mark all read
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {loadingNotifications ? (
                  <p className="px-3 py-6 text-center text-[12px] text-muted">Loading...</p>
                ) : notifications.length === 0 ? (
                  <p className="px-3 py-6 text-center text-[12px] text-muted">You are all caught up.</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n._id}
                      onClick={() => openNotification(n)}
                      className={`flex w-full items-start gap-2 border-b border-line px-3 py-2 text-left last:border-0 hover:bg-subtle ${
                        n.isRead ? '' : 'bg-subtle/60'
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                          n.type === 'warning'
                            ? 'bg-warning'
                            : n.type === 'error'
                              ? 'bg-danger'
                              : n.type === 'success'
                                ? 'bg-success'
                                : 'bg-primary'
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-medium text-ink">{n.title}</span>
                        <span className="mt-0.5 block text-[11px] text-muted">{n.message}</span>
                        <span className="mt-0.5 block text-[10px] text-muted">{formatDateTime(n.createdAt)}</span>
                      </span>
                    </button>
                  ))
                )}
              </div>
              {notifications.length > 0 && (
                <div className="border-t border-line px-3 py-1.5">
                  <button onClick={() => go('/notifications')} className="text-[11px] text-primary hover:underline">
                    View all notifications
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mx-1 hidden h-6 border-l border-line sm:block" />

        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
            className="flex items-center gap-2 rounded px-1.5 py-1 hover:bg-subtle"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-subtle text-[11px] font-semibold text-ink">
              {initials(user?.name)}
            </div>
            <div className="hidden text-left sm:block">
              <p className="max-w-[120px] truncate text-[12px] font-medium leading-4 text-ink">{user?.name}</p>
              <p className="max-w-[120px] truncate text-[10px] leading-3 text-muted">
                {user?.roleId?.name || user?.designation || 'Member'}
              </p>
            </div>
            <ChevronDown size={14} className="hidden text-muted sm:block" />
          </button>
          {openMenu === 'profile' && (
            <div className="absolute right-0 top-full z-40 mt-1 w-60 rounded border border-line bg-white py-1">
              <div className="border-b border-line px-3 py-2">
                <p className="truncate text-[13px] font-medium text-ink">{user?.name}</p>
                <p className="truncate text-[11px] text-muted">{user?.email}</p>
                {company?.name && <p className="mt-0.5 truncate text-[10px] uppercase tracking-wide text-muted">{company.name}</p>}
              </div>
              <button
                onClick={() => go('/profile')}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] text-ink hover:bg-subtle"
              >
                <User size={14} /> My profile
              </button>
              {hasPermission('settings:read') && (
                <button
                  onClick={() => go('/settings/company')}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] text-ink hover:bg-subtle"
                >
                  <Building2 size={14} /> Company profile
                </button>
              )}
              <div className="my-1 border-t border-line" />
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] text-danger hover:bg-subtle"
              >
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      {overlayVisible && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => {
            setOpenMenu(null);
            setQuery('');
          }}
        />
      )}
    </header>
  );
}
