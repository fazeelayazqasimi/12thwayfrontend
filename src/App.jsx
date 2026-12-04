import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute, { FeatureGate, Forbidden, PermissionGate, PlatformProtectedRoute } from './routes/guards';
import AppLayout from './components/layout/AppLayout';
import ResourcePage from './components/ResourcePage';
import { resources } from './config/resources';

import Login from './pages/Login';
import PlatformLogin from './pages/platform/PlatformLogin';
import PlatformCompanies from './pages/platform/PlatformCompanies';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Roles from './pages/Roles';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import ActivityLogs from './pages/ActivityLogs';

import Invoices from './pages/finance/Invoices';
import Quotations from './pages/finance/Quotations';
import Payments from './pages/finance/Payments';
import Expenses from './pages/finance/Expenses';
import Payroll from './pages/finance/Payroll';
import JournalEntries from './pages/finance/JournalEntries';
import ProfitDistribution from './pages/finance/ProfitDistribution';
import Pos from './pages/pos/Pos';
import PurchaseOrders from './pages/purchases/PurchaseOrders';

import FinanceOverview from './pages/reports/FinanceOverview';
import TrialBalance from './pages/reports/TrialBalance';
import ProfitLoss from './pages/reports/ProfitLoss';
import BalanceSheet from './pages/reports/BalanceSheet';
import CashFlow from './pages/reports/CashFlow';
import GeneralLedger from './pages/reports/GeneralLedger';
import Receivables from './pages/reports/Receivables';
import Payables from './pages/reports/Payables';

import CompanySettings from './pages/settings/CompanySettings';
import SystemSettings from './pages/settings/SystemSettings';

function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-[44px] font-semibold leading-none text-line">404</p>
      <h1 className="mt-3 text-page text-ink">Page not found</h1>
      <p className="mt-1 max-w-sm text-[13px] text-muted">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="mt-3 text-[13px] font-medium text-primary hover:underline">
        Back to dashboard
      </Link>
    </div>
  );
}

function Guard({ permission, feature, children }) {
  return (
    <FeatureGate feature={feature} fallback={<Forbidden />}>
      <PermissionGate permission={permission} fallback={<Forbidden />}>
        {children}
      </PermissionGate>
    </FeatureGate>
  );
}

function ResourceRoute({ name, permission, feature }) {
  return (
    <Guard permission={permission} feature={feature}>
      <ResourcePage resource={resources[name]} />
    </Guard>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route path="/platform/login" element={<PlatformLogin />} />
      <Route path="/platform/companies" element={<PlatformProtectedRoute><PlatformCompanies /></PlatformProtectedRoute>} />
      <Route path="/platform/*" element={<Navigate to="/platform/companies" replace />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Guard permission="dashboard:read" feature="dashboard"><Dashboard /></Guard>} />

        <Route path="pos" element={<Guard permission="pos:read" feature="pos"><Pos /></Guard>} />

        <Route path="clients" element={<ResourceRoute name="clients" permission="clients:read" feature="clients" />} />
        <Route path="leads" element={<ResourceRoute name="leads" permission="leads:read" feature="leads" />} />
        <Route path="services" element={<ResourceRoute name="services" permission="services:read" feature="services" />} />
        <Route path="projects" element={<ResourceRoute name="projects" permission="projects:read" feature="projects" />} />
        <Route path="tasks" element={<ResourceRoute name="tasks" permission="tasks:read" feature="tasks" />} />
        <Route path="milestones" element={<ResourceRoute name="milestones" permission="milestones:read" feature="milestones" />} />

        <Route path="employees" element={<ResourceRoute name="employees" permission="employees:read" feature="employees" />} />
        <Route path="attendance" element={<ResourceRoute name="attendance" permission="employees:read" feature="attendance" />} />
        <Route path="vendors" element={<ResourceRoute name="vendors" permission="vendors:read" feature="vendors" />} />

        <Route path="purchases" element={<Guard permission="purchases:read" feature="purchases"><PurchaseOrders /></Guard>} />
        <Route path="invoices" element={<Guard permission="invoices:read" feature="sales"><Invoices /></Guard>} />
        <Route path="quotations" element={<Guard permission="quotations:read" feature="quotations"><Quotations /></Guard>} />
        <Route path="payments" element={<Guard permission="payments:read" feature="payments"><Payments /></Guard>} />
        <Route path="expenses" element={<Guard permission="expenses:read" feature="expenses"><Expenses /></Guard>} />
        <Route path="payroll" element={<Guard permission="payroll:read" feature="payroll"><Payroll /></Guard>} />
        <Route path="accounts" element={<ResourceRoute name="accounts" permission="accounts:read" feature="accounts" />} />
        <Route path="account-heads" element={<ResourceRoute name="accountHeads" permission="accounting:read" feature="accounting" />} />
        <Route path="chart-of-accounts" element={<ResourceRoute name="chartOfAccounts" permission="accounting:read" feature="accounting" />} />
        <Route path="accounting/journal-entries" element={<Guard permission="accounting:read" feature="journal-entries"><JournalEntries /></Guard>} />

        <Route path="partners" element={<ResourceRoute name="partners" permission="partners:read" feature="partners" />} />
        <Route path="investors" element={<ResourceRoute name="investors" permission="investors:read" feature="investors" />} />
        <Route path="capital" element={<ResourceRoute name="capital" permission="capital:read" feature="capital" />} />
        <Route path="investments" element={<ResourceRoute name="investments" permission="investments:read" feature="investments" />} />
        <Route path="distributions" element={<Guard permission="distributions:read" feature="distributions"><ProfitDistribution /></Guard>} />
        <Route path="reserve" element={<ResourceRoute name="reserve" permission="reserves:read" feature="reserve" />} />

        <Route path="assets" element={<ResourceRoute name="assets" permission="assets:read" feature="assets" />} />
        <Route path="inventory" element={<ResourceRoute name="inventory" permission="inventory:read" feature="inventory" />} />
        <Route path="documents" element={<ResourceRoute name="documents" permission="documents:read" feature="documents" />} />

        <Route path="reports/finance" element={<Guard permission="accounting:read" feature="report-finance"><FinanceOverview /></Guard>} />
        <Route path="reports/trial-balance" element={<Guard permission="accounting:read" feature="report-trial-balance"><TrialBalance /></Guard>} />
        <Route path="reports/profit-loss" element={<Guard permission="accounting:read" feature="report-profit-loss"><ProfitLoss /></Guard>} />
        <Route path="reports/balance-sheet" element={<Guard permission="accounting:read" feature="report-balance-sheet"><BalanceSheet /></Guard>} />
        <Route path="reports/cash-flow" element={<Guard permission="accounting:read" feature="report-cash-flow"><CashFlow /></Guard>} />
        <Route path="reports/general-ledger" element={<Guard permission="accounting:read" feature="report-general-ledger"><GeneralLedger /></Guard>} />
        <Route path="reports/receivables" element={<Guard permission="accounting:read" feature="report-receivables"><Receivables /></Guard>} />
        <Route path="reports/payables" element={<Guard permission="accounting:read" feature="report-payables"><Payables /></Guard>} />

        <Route path="settings/company" element={<Guard permission="settings:read" feature="settings-company"><CompanySettings /></Guard>} />
        <Route path="settings/users" element={<Guard permission="users:read" feature="users"><Users /></Guard>} />
        <Route path="settings/roles" element={<Guard permission="roles:read" feature="roles"><Roles /></Guard>} />
        <Route path="settings/system" element={<Guard permission="settings:read" feature="settings-system"><SystemSettings /></Guard>} />
        <Route path="settings/activity" element={<Guard permission="activityLogs:read" feature="settings-activity"><ActivityLogs /></Guard>} />

        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />

        <Route path="404" element={<NotFound />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
