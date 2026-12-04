import {
  LayoutDashboard,
  Users,
  UserPlus,
  Briefcase,
  FolderKanban,
  ListTodo,
  Flag,
  UserCog,
  CalendarDays,
  Truck,
  Boxes,
  Package,
  ShoppingCart,
  ShoppingBag,
  PackagePlus,
  FileText,
  Receipt,
  FileSignature,
  CreditCard,
  Wallet,
  Banknote,
  BookOpen,
  Book,
  HandCoins,
  PiggyBank,
  Landmark,
  Coins,
  PieChart,
  Scale,
  TrendingUp,
  Building2,
  ShieldCheck,
  Settings,
  ScrollText,
  BarChart3,
  LineChart,
  CircleDollarSign,
  Users2,
  FolderTree,
} from 'lucide-react';

export const navigation = [
  {
    group: 'OVERVIEW',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, permission: 'dashboard:read', feature: 'dashboard' },
    ],
  },
  {
    group: 'SALES & COMMERCE',
    items: [
      { label: 'POS', to: '/pos', icon: ShoppingCart, permission: 'pos:read', feature: 'pos' },
      { label: 'Sales / Invoices', to: '/invoices', icon: ShoppingBag, permission: 'invoices:read', feature: 'sales' },
      { label: 'Quotations', to: '/quotations', icon: FileSignature, permission: 'quotations:read', feature: 'quotations' },
      { label: 'Payments', to: '/payments', icon: CreditCard, permission: 'payments:read', feature: 'payments' },
      { label: 'Inventory', to: '/inventory', icon: Package, permission: 'inventory:read', feature: 'inventory' },
      { label: 'Purchase Orders', to: '/purchases', icon: PackagePlus, permission: 'purchases:read', feature: 'purchases' },
    ],
  },
  {
    group: 'BUSINESS',
    items: [
      { label: 'Clients', to: '/clients', icon: Users, permission: 'clients:read', feature: 'clients' },
      { label: 'Leads', to: '/leads', icon: UserPlus, permission: 'leads:read', feature: 'leads' },
      { label: 'Services', to: '/services', icon: Briefcase, permission: 'services:read', feature: 'services' },
      { label: 'Projects', to: '/projects', icon: FolderKanban, permission: 'projects:read', feature: 'projects' },
      { label: 'Tasks', to: '/tasks', icon: ListTodo, permission: 'tasks:read', feature: 'tasks' },
      { label: 'Milestones', to: '/milestones', icon: Flag, permission: 'milestones:read', feature: 'milestones' },
    ],
  },
  {
    group: 'MANAGEMENT',
    items: [
      { label: 'Employees', to: '/employees', icon: UserCog, permission: 'employees:read', feature: 'employees' },
      { label: 'Attendance', to: '/attendance', icon: CalendarDays, permission: 'employees:read', feature: 'attendance' },
      { label: 'Vendors', to: '/vendors', icon: Truck, permission: 'vendors:read', feature: 'vendors' },
    ],
  },
  {
    group: 'MASTER DATA',
    items: [
      {
        label: 'Account Heads',
        to: '/account-heads',
        icon: FolderTree,
        permission: 'accounting:read',
        feature: 'accounting',
      },
    ],
  },
  {
    group: 'FINANCE',
    items: [
      { label: 'Expenses', to: '/expenses', icon: Wallet, permission: 'expenses:read', feature: 'expenses' },
      { label: 'Payroll', to: '/payroll', icon: Banknote, permission: 'payroll:read', feature: 'payroll' },
      { label: 'Accounts', to: '/accounts', icon: Wallet, permission: 'accounts:read', feature: 'accounts' },
      {
        label: 'Chart of Accounts',
        to: '/chart-of-accounts',
        icon: BookOpen,
        permission: 'accounting:read',
        feature: 'accounting',
      },
      {
        label: 'Journal Entries',
        to: '/accounting/journal-entries',
        icon: Book,
        permission: 'accounting:read',
        feature: 'journal-entries',
      },
    ],
  },
  {
    group: 'PARTNERSHIP',
    items: [
      { label: 'Partners', to: '/partners', icon: Users2, permission: 'partners:read', feature: 'partners' },
      { label: 'Investors', to: '/investors', icon: HandCoins, permission: 'investors:read', feature: 'investors' },
      { label: 'Capital', to: '/capital', icon: Coins, permission: 'capital:read', feature: 'capital' },
      { label: 'Investments', to: '/investments', icon: Landmark, permission: 'investments:read', feature: 'investments' },
      {
        label: 'Profit Distribution',
        to: '/distributions',
        icon: PieChart,
        permission: 'distributions:read',
        feature: 'distributions',
      },
      { label: 'Company Reserve', to: '/reserve', icon: PiggyBank, permission: 'reserves:read', feature: 'reserve' },
    ],
  },
  {
    group: 'RESOURCES',
    items: [
      { label: 'Assets', to: '/assets', icon: Boxes, permission: 'assets:read', feature: 'assets' },
      { label: 'Documents', to: '/documents', icon: FileText, permission: 'documents:read', feature: 'documents' },
    ],
  },
  {
    group: 'REPORTS',
    items: [
      { label: 'Finance Overview', to: '/reports/finance', icon: BarChart3, permission: 'accounting:read', feature: 'report-finance' },
      { label: 'Trial Balance', to: '/reports/trial-balance', icon: Scale, permission: 'accounting:read', feature: 'report-trial-balance' },
      { label: 'Profit & Loss', to: '/reports/profit-loss', icon: TrendingUp, permission: 'accounting:read', feature: 'report-profit-loss' },
      { label: 'Balance Sheet', to: '/reports/balance-sheet', icon: FileText, permission: 'accounting:read', feature: 'report-balance-sheet' },
      { label: 'Cash Flow', to: '/reports/cash-flow', icon: LineChart, permission: 'accounting:read', feature: 'report-cash-flow' },
      {
        label: 'General Ledger',
        to: '/reports/general-ledger',
        icon: Book,
        permission: 'accounting:read',
        feature: 'report-general-ledger',
      },
      { label: 'Receivables', to: '/reports/receivables', icon: CircleDollarSign, permission: 'accounting:read', feature: 'report-receivables' },
      { label: 'Payables', to: '/reports/payables', icon: Banknote, permission: 'accounting:read', feature: 'report-payables' },
    ],
  },
  {
    group: 'SETTINGS',
    items: [
      { label: 'Company Profile', to: '/settings/company', icon: Building2, permission: 'settings:read', feature: 'settings-company' },
      { label: 'Users', to: '/settings/users', icon: Users, permission: 'users:read', feature: 'users' },
      { label: 'Roles & Permissions', to: '/settings/roles', icon: ShieldCheck, permission: 'roles:read', feature: 'roles' },
      { label: 'System Settings', to: '/settings/system', icon: Settings, permission: 'settings:read', feature: 'settings-system' },
      { label: 'Activity Logs', to: '/settings/activity', icon: ScrollText, permission: 'activityLogs:read', feature: 'settings-activity' },
    ],
  },
];

export const flatNavigation = navigation.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.group }))
);

export function findNavigation(pathname) {
  return flatNavigation.find((item) =>
    item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(`${item.to}/`)
  ) || null;
}

export function breadcrumbFor(pathname) {
  const item = findNavigation(pathname);
  if (item) {
    return [{ label: 'Dashboard', to: '/' }, { label: item.group, to: null }, { label: item.label, to: item.to }];
  }
  const segments = pathname.split('/').filter(Boolean);
  const crumbs = [{ label: 'Dashboard', to: '/' }];
  segments.forEach((segment, index) => {
    const to = `/${segments.slice(0, index + 1).join('/')}`;
    crumbs.push({
      label: segment.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      to: index === segments.length - 1 ? null : to,
    });
  });
  return crumbs;
}
