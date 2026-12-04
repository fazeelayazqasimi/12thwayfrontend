import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown, MoreHorizontal, Download, Inbox } from 'lucide-react';
import { EmptyState, LoadingState, Pagination } from './ui/Misc';
import { exportToCsv } from '../lib/exportCsv';

function getValue(row, key) {
  if (!key) return undefined;
  return key.split('.').reduce((acc, part) => (acc ? acc[part] : undefined), row);
}

export default function DataTable({
  columns = [],
  rows = [],
  loading = false,
  meta,
  onPageChange,
  sort,
  onSortChange,
  selectable = false,
  selected = [],
  onSelectChange,
  rowActions,
  onRowClick,
  toolbar,
  exportFilename = 'export',
  showExport = true,
  emptyTitle = 'No records found',
  emptyMessage = 'Records will appear here once they are created.',
  footer,
  tree,
}) {
  const [menu, setMenu] = useState(null);
  const [expanded, setExpanded] = useState(() => new Set());
  const seenRef = useRef(new Set());

  const parentKey = tree ? tree.parentKey || 'parentId' : null;

  useEffect(() => {
    if (!tree || !rows.length) return;
    const seen = seenRef.current;
    const toExpand = [];
    rows.forEach((row) => {
      const id = String(row._id);
      if (seen.has(id)) return;
      seen.add(id);
      const raw = getValue(row, parentKey);
      const parentId = raw && typeof raw === 'object' ? raw._id : raw;
      if (parentId) toExpand.push(String(parentId));
    });
    if (!toExpand.length) return;
    setExpanded((prev) => {
      const next = new Set(prev);
      toExpand.forEach((id) => next.add(id));
      return next;
    });
  }, [rows, tree, parentKey]);

  const toggleExpand = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(String(id))) next.delete(String(id));
      else next.add(String(id));
      return next;
    });
  };

  const displayRows = useMemo(() => {
    if (!tree) return rows.map((row) => ({ row, depth: 0, hasChildren: false }));
    const ids = new Set(rows.map((row) => String(row._id)));
    const children = new Map();
    rows.forEach((row) => {
      const raw = getValue(row, parentKey);
      const parentId = raw && typeof raw === 'object' ? raw._id : raw;
      const key = parentId && ids.has(String(parentId)) ? String(parentId) : '__root__';
      if (!children.has(key)) children.set(key, []);
      children.get(key).push(row);
    });
    const out = [];
    const visited = new Set();
    const walk = (key, depth) => {
      (children.get(key) || []).forEach((row) => {
        const id = String(row._id);
        if (visited.has(id)) return;
        visited.add(id);
        const kids = children.get(id) || [];
        out.push({ row, depth, hasChildren: kids.length > 0 });
        if (kids.length && expanded.has(id)) walk(id, depth + 1);
      });
    };
    walk('__root__', 0);
    return out;
  }, [rows, tree, parentKey, expanded]);

  const allSelected = selectable && rows.length > 0 && rows.every((r) => selected.includes(r._id));
  const someSelected = selectable && selected.length > 0 && !allSelected;

  const exportColumns = useMemo(
    () =>
      columns
        .filter((c) => c.key && c.label)
        .map((c) => ({
          key: c.key,
          label: c.label,
          exportValue: c.exportValue || ((row) => getValue(row, c.key)),
        })),
    [columns]
  );

  const handleSort = (col) => {
    if (!col.sortable || !onSortChange) return;
    const nextDir = sort?.key === col.key && sort?.dir === 'asc' ? 'desc' : 'asc';
    onSortChange({ key: col.key, dir: nextDir });
  };

  const toggleAll = () => {
    if (!onSelectChange) return;
    if (allSelected) onSelectChange(selected.filter((id) => !rows.find((r) => r._id === id)));
    else {
      const merged = new Set([...selected, ...rows.map((r) => r._id)]);
      onSelectChange(Array.from(merged));
    }
  };

  const toggleOne = (id) => {
    if (!onSelectChange) return;
    if (selected.includes(id)) onSelectChange(selected.filter((s) => s !== id));
    else onSelectChange([...selected, id]);
  };

  const handleExport = () => {
    exportToCsv(exportFilename, exportColumns, rows);
  };

  const openMenu = (e, row) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenu({ row, x: rect.right, y: rect.bottom + 4 });
  };

  const actions = menu && rowActions ? rowActions(menu.row) : [];

  return (
    <div className="rounded border border-line bg-white">
      {(toolbar || showExport) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div className="flex flex-1 flex-wrap items-center gap-2">{toolbar}</div>
          {showExport && (
            <button
              onClick={handleExport}
              className="inline-flex h-8 items-center gap-1.5 rounded border border-line bg-white px-2.5 text-[12px] font-medium text-ink hover:bg-subtle"
            >
              <Download size={13} /> Export
            </button>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr className="border-b border-line bg-subtle">
              {selectable && (
                <th className="w-9 px-3 py-2 text-left">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={toggleAll}
                    className="h-3.5 w-3.5 rounded border-line text-primary focus:ring-primary"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col)}
                  className={`whitespace-nowrap px-3 py-2 text-th font-medium text-muted ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  } ${col.sortable ? 'cursor-pointer select-none hover:text-ink' : ''}`}
                >
                  <span className={`inline-flex items-center gap-1 ${col.align === 'right' ? 'flex-row-reverse' : ''}`}>
                    {col.label}
                    {col.sortable &&
                      (sort?.key === col.key ? (
                        sort.dir === 'asc' ? (
                          <ArrowUp size={11} />
                        ) : (
                          <ArrowDown size={11} />
                        )
                      ) : (
                        <ChevronsUpDown size={11} className="text-line" />
                      ))}
                  </span>
                </th>
              ))}
              {rowActions && <th className="w-10 px-2 py-2" />}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)}>
                  <LoadingState />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)}>
                  <EmptyState icon={Inbox} title={emptyTitle} message={emptyMessage} />
                </td>
              </tr>
            ) : (
              displayRows.map(({ row, depth, hasChildren }) => (
                <tr
                  key={row._id}
                  className={`border-b border-line last:border-0 hover:bg-subtle ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                  onClick={() => onRowClick?.(row)}
                >
                  {selectable && (
                    <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.includes(row._id)}
                        onChange={() => toggleOne(row._id)}
                        className="h-3.5 w-3.5 rounded border-line text-primary focus:ring-primary"
                      />
                    </td>
                  )}
                  {columns.map((col, colIndex) => {
                    const isTreeColumn = tree && colIndex === 0;
                    const isOpen = expanded.has(String(row._id));
                    const content = col.render ? col.render(row) : (getValue(row, col.key) ?? '—');
                    return (
                      <td
                        key={col.key}
                        style={isTreeColumn ? { paddingLeft: 12 + depth * 18 } : undefined}
                        className={`px-3 py-2.5 text-[13px] text-ink ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        } ${col.className || ''}`}
                      >
                        {isTreeColumn ? (
                          <div className="flex items-center gap-1">
                            {hasChildren ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleExpand(row._id);
                                }}
                                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted hover:bg-line/50 hover:text-ink"
                                aria-label={isOpen ? 'Collapse' : 'Expand'}
                                aria-expanded={isOpen}
                              >
                                <ChevronRight
                                  size={14}
                                  className={`transition-transform ${isOpen ? 'rotate-90' : ''}`}
                                />
                              </button>
                            ) : (
                              <span className="inline-block w-5 shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">{content}</div>
                          </div>
                        ) : (
                          content
                        )}
                      </td>
                    );
                  })}
                  {rowActions && (
                    <td className="px-2 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => openMenu(e, row)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded text-muted hover:bg-line/50 hover:text-ink"
                        aria-label="Row actions"
                      >
                        <MoreHorizontal size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer}
      {meta && (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          limit={meta.limit}
          onPageChange={onPageChange}
        />
      )}

      {menu &&
        actions.length > 0 &&
        createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />
            <div
              className="fixed z-50 w-40 overflow-hidden rounded border border-line bg-white py-1"
              style={{ top: menu.y, left: Math.max(8, menu.x - 160) }}
            >
              {actions.map((action, index) => (
                <button
                  key={action.label || index}
                  onClick={() => {
                    setMenu(null);
                    action.onClick?.(menu.row);
                  }}
                  disabled={action.disabled}
                  className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-[12px] hover:bg-subtle disabled:opacity-40 ${
                    action.danger ? 'text-danger' : 'text-ink'
                  }`}
                >
                  {action.icon ? <action.icon size={13} /> : null}
                  {action.label}
                </button>
              ))}
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
