import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { navigation } from '../../config/navigation';
import { useAuth } from '../../context/AuthContext';

const STORAGE_KEY = 'erp_nav_open_groups';
const ALL_GROUPS = navigation.map((group) => group.group);

function loadOpenGroups() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore malformed storage
  }
  return new Set(ALL_GROUPS);
}

function persistOpenGroups(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage failures
  }
}

function Brand({ collapsed }) {
  return (
    <div className={`flex h-16 items-center border-b border-line ${collapsed ? 'justify-center px-2' : 'px-4'}`}>
      <img
        src="https://12thway.com/logo.png"
        alt="12thway"
        className={`${collapsed ? 'h-8 w-8' : 'h-9 w-auto max-w-[160px]'} shrink-0 object-contain`}
        onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
      />
      <div className={`hidden ${collapsed ? 'h-8 w-8' : 'h-9 px-3'} shrink-0 items-center justify-center rounded bg-primary text-[13px] font-semibold text-white`}>12</div>
    </div>
  );
}

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { hasPermission, hasFeature, company } = useAuth();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState(loadOpenGroups);

  const groups = useMemo(
    () =>
      navigation
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => hasPermission(item.permission) && hasFeature(item.feature)),
        }))
        .filter((group) => group.items.length > 0),
    [hasPermission, hasFeature]
  );

  const activeGroup = useMemo(() => {
    for (const group of navigation) {
      const found = group.items.some((item) =>
        item.to === '/'
          ? location.pathname === '/'
          : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
      );
      if (found) return group.group;
    }
    return null;
  }, [location.pathname]);

  useEffect(() => {
    if (!activeGroup) return;
    setOpenGroups((prev) => {
      if (prev.has(activeGroup)) return prev;
      const next = new Set(prev);
      next.add(activeGroup);
      persistOpenGroups(next);
      return next;
    });
  }, [activeGroup]);

  const toggleGroup = (name) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      persistOpenGroups(next);
      return next;
    });
  };

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" onClick={onCloseMobile} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-line bg-white ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 ${collapsed ? 'lg:w-[68px]' : 'lg:w-[250px]'} w-[250px]`}
      >
        <div className="relative">
          <Brand collapsed={collapsed} />
          <button
            onClick={onCloseMobile}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink lg:hidden"
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {groups.map((group) => {
            const isOpen = openGroups.has(group.group);
            return (
              <div key={group.group} className="mb-2">
                {collapsed ? (
                  <div className="mx-2 mb-1 mt-2 border-t border-line first:mt-0 first:border-t-0" />
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.group)}
                    className="flex w-full items-center justify-between rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted hover:text-ink"
                    aria-expanded={isOpen}
                  >
                    <span>{group.group}</span>
                    {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                )}
                {(collapsed || isOpen) && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.to === '/'}
                          title={collapsed ? item.label : undefined}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 rounded border-l-2 py-1.5 text-[13px] ${
                              collapsed ? 'justify-center px-2' : 'px-2.5'
                            } ${
                              isActive
                                ? 'border-primary bg-subtle font-medium text-primary'
                                : 'border-transparent text-muted hover:bg-subtle hover:text-ink'
                            }`
                          }
                        >
                          <Icon size={16} className="shrink-0" />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-line p-2">
          <button
            onClick={onToggleCollapse}
            className={`hidden w-full items-center gap-2 rounded px-2 py-1.5 text-[12px] text-muted hover:bg-subtle hover:text-ink lg:flex ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            {!collapsed && 'Collapse sidebar'}
          </button>
          {!collapsed && (
            <div className="mt-1 px-2 py-1">
              <p className="truncate text-[11px] font-medium text-ink">{company?.name || 'Company'}</p>
              <p className="text-[10px] text-muted">{company?.currency || 'PKR'} · {company?.slug || 'workspace'}</p>
              <div className="mt-1 flex flex-col gap-0.5 text-[10px]">
                <a href="https://12thway.com" target="_blank" rel="noreferrer" className="text-primary hover:underline">12thway.com</a>
                <a href="mailto:info@12thway.com" className="text-primary hover:underline">info@12thway.com</a>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
