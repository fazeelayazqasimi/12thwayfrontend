/**
 * Canonical catalog of company features mirrored from the server
 * (server/src/config/features.js). Each entry corresponds to a sidebar item.
 */
export const featureGroups = [
  {
    group: 'Overview',
    items: [{ key: 'dashboard', label: 'Dashboard', core: true }],
  },
  {
    group: 'Sales & Commerce',
    items: [
      { key: 'pos', label: 'POS' },
      { key: 'sales', label: 'Sales / Invoices' },
      { key: 'quotations', label: 'Quotations' },
      { key: 'payments', label: 'Payments' },
      { key: 'inventory', label: 'Inventory' },
      { key: 'purchases', label: 'Purchase Orders' },
    ],
  },
  {
    group: 'Business',
    items: [
      { key: 'clients', label: 'Clients' },
      { key: 'leads', label: 'Leads' },
      { key: 'services', label: 'Services' },
      { key: 'projects', label: 'Projects' },
      { key: 'tasks', label: 'Tasks' },
      { key: 'milestones', label: 'Milestones' },
    ],
  },
  {
    group: 'Management',
    items: [
      { key: 'employees', label: 'Employees' },
      { key: 'attendance', label: 'Attendance' },
      { key: 'vendors', label: 'Vendors' },
    ],
  },
  {
    group: 'Finance',
    items: [
      { key: 'expenses', label: 'Expenses' },
      { key: 'payroll', label: 'Payroll' },
      { key: 'accounts', label: 'Accounts' },
      { key: 'accounting', label: 'Chart of Accounts' },
      { key: 'journal-entries', label: 'Journal Entries' },
    ],
  },
  {
    group: 'Partnership',
    items: [
      { key: 'partners', label: 'Partners' },
      { key: 'investors', label: 'Investors' },
      { key: 'capital', label: 'Capital' },
      { key: 'investments', label: 'Investments' },
      { key: 'distributions', label: 'Profit Distribution' },
      { key: 'reserve', label: 'Company Reserve' },
    ],
  },
  {
    group: 'Resources',
    items: [
      { key: 'assets', label: 'Assets' },
      { key: 'documents', label: 'Documents' },
    ],
  },
  {
    group: 'Reports',
    items: [
      { key: 'report-finance', label: 'Finance Overview' },
      { key: 'report-trial-balance', label: 'Trial Balance' },
      { key: 'report-profit-loss', label: 'Profit & Loss' },
      { key: 'report-balance-sheet', label: 'Balance Sheet' },
      { key: 'report-cash-flow', label: 'Cash Flow' },
      { key: 'report-general-ledger', label: 'General Ledger' },
      { key: 'report-receivables', label: 'Receivables' },
      { key: 'report-payables', label: 'Payables' },
    ],
  },
  {
    group: 'Settings',
    items: [
      { key: 'settings-company', label: 'Company Profile', core: true },
      { key: 'users', label: 'Users', core: true },
      { key: 'roles', label: 'Roles & Permissions', core: true },
      { key: 'settings-system', label: 'System Settings', core: true },
      { key: 'settings-activity', label: 'Activity Logs', core: true },
    ],
  },
];

export const allFeatureKeys = featureGroups.flatMap((group) =>
  group.items.map((item) => item.key)
);

export const coreFeatureKeys = featureGroups.flatMap((group) =>
  group.items.filter((item) => item.core).map((item) => item.key)
);

export const coreFeatureSet = new Set(coreFeatureKeys);

export default featureGroups;
