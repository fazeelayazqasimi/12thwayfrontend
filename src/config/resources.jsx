import StatusBadge from '../components/ui/StatusBadge';
import { formatCurrency, formatDate, humanize } from '../lib/format';

const status = (row) => <StatusBadge status={row.status} />;
const active = (row) => (
  <StatusBadge status={row.isActive === false ? 'inactive' : 'active'} label={row.isActive === false ? 'Inactive' : 'Active'} />
);
const money = (key) => ({
  key,
  label: humanize(key),
  align: 'right',
  render: (row) => formatCurrency(row[key]),
  exportValue: (row) => row[key],
});
const date = (key, label) => ({
  key,
  label: label || humanize(key),
  render: (row) => formatDate(row[key]),
  exportValue: (row) => (row[key] ? new Date(row[key]).toISOString().slice(0, 10) : ''),
});

const PAYMENT_METHODS = ['cash', 'bank_transfer', 'card', 'cheque', 'online', 'other'].map((value) => ({
  value,
  label: humanize(value),
}));

const headDisplay = (row) => {
  const head = row.headId?.name;
  const sub = row.subHeadId?.name;
  if (!head && !sub) return '—';
  return [head, sub].filter(Boolean).join(' › ');
};

const USER_LOOKUP = '/users?limit=200';

export const resources = {
  clients: {
    title: 'Clients',
    description: 'Manage the companies and individuals you work with.',
    endpoint: '/clients',
    module: 'clients',
    searchPlaceholder: 'Search clients by name or email...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
      ],
    },
    columns: [
      {
        key: 'name',
        label: 'Client',
        sortable: true,
        exportValue: (row) => row.name,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            {row.companyName && <p className="text-[11px] text-muted">{row.companyName}</p>}
          </div>
        ),
      },
      { key: 'email', label: 'Email', sortable: true },
      { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status', render: status },
      date('createdAt', 'Added'),
    ],
    fields: [
      { name: 'name', label: 'Contact name', required: true },
      { name: 'companyName', label: 'Company name' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone' },
      { name: 'website', label: 'Website' },
      { name: 'taxId', label: 'Tax ID / NTN' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
        defaultValue: 'active',
      },
      { name: 'creditLimit', label: 'Credit limit', type: 'money' },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { status: 'active', creditLimit: 0 },
  },

  leads: {
    title: 'Leads',
    description: 'Track prospective clients through your sales pipeline.',
    endpoint: '/leads',
    module: 'leads',
    searchPlaceholder: 'Search leads by name, company or email...',
    filterField: {
      name: 'status',
      label: 'Stage',
      options: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'].map((value) => ({
        value,
        label: humanize(value),
      })),
    },
    columns: [
      {
        key: 'name',
        label: 'Lead',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            {row.companyName && <p className="text-[11px] text-muted">{row.companyName}</p>}
          </div>
        ),
      },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'source', label: 'Source', render: (row) => humanize(row.source || '—') },
      money('value'),
      { key: 'status', label: 'Stage', render: status },
      {
        key: 'assignedTo',
        label: 'Owner',
        render: (row) => row.assignedTo?.name || '—',
      },
    ],
    fields: [
      { name: 'name', label: 'Contact name', required: true },
      { name: 'companyName', label: 'Company name' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone' },
      {
        name: 'source',
        label: 'Source',
        type: 'select',
        options: ['website', 'referral', 'cold_call', 'social_media', 'email', 'event', 'other'].map(
          (value) => ({ value, label: humanize(value) })
        ),
        defaultValue: 'other',
      },
      {
        name: 'status',
        label: 'Stage',
        type: 'select',
        options: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'].map((value) => ({
          value,
          label: humanize(value),
        })),
        defaultValue: 'new',
      },
      { name: 'value', label: 'Potential value', type: 'money' },
      { name: 'probability', label: 'Probability (%)', type: 'number', min: 0, max: 100 },
      { name: 'assignedTo', label: 'Owner', type: 'relation', endpoint: USER_LOOKUP },
      { name: 'expectedCloseDate', label: 'Expected close date', type: 'date' },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { status: 'new', source: 'other', value: 0, probability: 0 },
    extraActions: (row) =>
      row.convertedClientId
        ? []
        : [
            {
              label: 'Convert to client',
              onClick: (ctx) => ctx.post(`/leads/${row._id}/convert`),
            },
          ],
  },

  services: {
    title: 'Services',
    description: 'Define the services that your company offers.',
    endpoint: '/services',
    module: 'services',
    searchPlaceholder: 'Search services...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
      ],
    },
    columns: [
      { key: 'name', label: 'Service', sortable: true },
      { key: 'category', label: 'Category' },
      { key: 'subHeadId', label: 'Head / Sub', render: headDisplay },
      money('price'),
      { key: 'unit', label: 'Unit' },
      { key: 'taxRate', label: 'Tax %', align: 'right', render: (row) => `${row.taxRate || 0}%` },
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'name', label: 'Service name', required: true },
      { name: 'category', label: 'Category' },
      { type: 'headSub', name: 'headId', subName: 'subHeadId', label: 'Head of account', subLabel: 'Sub account' },
      { name: 'price', label: 'Price', type: 'money' },
      { name: 'unit', label: 'Unit', type: 'unit', defaultValue: 'unit' },
      { name: 'taxRate', label: 'Tax rate (%)', type: 'number', min: 0, max: 100 },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
        defaultValue: 'active',
      },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
    ],
    defaultValues: { price: 0, taxRate: 0, status: 'active', unit: 'unit' },
  },

  projects: {
    title: 'Projects',
    description: 'Plan, deliver and monitor client projects.',
    endpoint: '/projects',
    module: 'projects',
    searchPlaceholder: 'Search projects...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: ['planning', 'active', 'on_hold', 'completed', 'cancelled'].map((value) => ({
        value,
        label: humanize(value),
      })),
    },
    columns: [
      {
        key: 'name',
        label: 'Project',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            {row.code && <p className="text-[11px] text-muted">{row.code}</p>}
          </div>
        ),
      },
      { key: 'clientId', label: 'Client', render: (row) => row.clientId?.name || '—' },
      { key: 'status', label: 'Status', render: status },
      { key: 'priority', label: 'Priority', render: (row) => humanize(row.priority || '—') },
      money('budget'),
      {
        key: 'progress',
        label: 'Progress',
        render: (row) => (
          <div className="flex items-center gap-2">
            <div className="h-1 w-16 overflow-hidden rounded bg-line">
              <div className="h-full bg-primary" style={{ width: `${row.progress || 0}%` }} />
            </div>
            <span className="text-[11px] text-muted">{row.progress || 0}%</span>
          </div>
        ),
      },
      date('endDate', 'Due'),
    ],
    fields: [
      { name: 'name', label: 'Project name', required: true },
      { name: 'code', label: 'Project code' },
      { name: 'clientId', label: 'Client', type: 'relation', endpoint: '/clients?limit=200' },
      { name: 'serviceId', label: 'Service', type: 'relation', endpoint: '/services?limit=200' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: ['planning', 'active', 'on_hold', 'completed', 'cancelled'].map((value) => ({
          value,
          label: humanize(value),
        })),
        defaultValue: 'planning',
      },
      {
        name: 'priority',
        label: 'Priority',
        type: 'select',
        options: ['low', 'medium', 'high', 'urgent'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'medium',
      },
      { name: 'budget', label: 'Budget', type: 'money' },
      { name: 'managerId', label: 'Project manager', type: 'relation', endpoint: USER_LOOKUP },
      { name: 'startDate', label: 'Start date', type: 'date' },
      { name: 'endDate', label: 'End date', type: 'date' },
      { name: 'progress', label: 'Progress (%)', type: 'number', min: 0, max: 100 },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { status: 'planning', priority: 'medium', budget: 0, progress: 0 },
  },

  tasks: {
    title: 'Tasks',
    description: 'Break down project work into manageable tasks.',
    endpoint: '/tasks',
    module: 'tasks',
    searchPlaceholder: 'Search tasks...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: ['todo', 'in_progress', 'review', 'done', 'blocked'].map((value) => ({
        value,
        label: humanize(value),
      })),
    },
    columns: [
      { key: 'title', label: 'Task', sortable: true },
      { key: 'projectId', label: 'Project', render: (row) => row.projectId?.name || '—' },
      { key: 'assignedTo', label: 'Assignee', render: (row) => row.assignedTo?.name || '—' },
      { key: 'priority', label: 'Priority', render: (row) => humanize(row.priority || '—') },
      date('dueDate', 'Due'),
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'title', label: 'Task title', required: true, span: 2 },
      { name: 'projectId', label: 'Project', type: 'relation', endpoint: '/projects?limit=200' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: ['todo', 'in_progress', 'review', 'done', 'blocked'].map((value) => ({
          value,
          label: humanize(value),
        })),
        defaultValue: 'todo',
      },
      {
        name: 'priority',
        label: 'Priority',
        type: 'select',
        options: ['low', 'medium', 'high', 'urgent'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'medium',
      },
      { name: 'assignedTo', label: 'Assignee', type: 'relation', endpoint: USER_LOOKUP },
      { name: 'dueDate', label: 'Due date', type: 'date' },
      { name: 'estimatedHours', label: 'Estimated hours', type: 'number', min: 0 },
      { name: 'actualHours', label: 'Actual hours', type: 'number', min: 0 },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
    ],
    defaultValues: { status: 'todo', priority: 'medium', estimatedHours: 0, actualHours: 0 },
  },

  milestones: {
    title: 'Milestones',
    description: 'Key checkpoints and deliverables across projects.',
    endpoint: '/milestones',
    module: 'milestones',
    searchPlaceholder: 'Search milestones...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: [
        { value: 'pending', label: 'Pending' },
        { value: 'completed', label: 'Completed' },
      ],
    },
    columns: [
      { key: 'title', label: 'Milestone', sortable: true },
      { key: 'projectId', label: 'Project', render: (row) => row.projectId?.name || '—' },
      date('dueDate', 'Due'),
      money('amount'),
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'title', label: 'Title', required: true, span: 2 },
      { name: 'projectId', label: 'Project', type: 'relation', endpoint: '/projects?limit=200', required: true },
      { name: 'amount', label: 'Amount', type: 'money' },
      { name: 'dueDate', label: 'Due date', type: 'date' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'pending', label: 'Pending' },
          { value: 'completed', label: 'Completed' },
        ],
        defaultValue: 'pending',
      },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
    ],
    defaultValues: { status: 'pending', amount: 0 },
  },

  employees: {
    title: 'Employees',
    description: 'Your team directory and employment records.',
    endpoint: '/employees',
    module: 'employees',
    summaryEndpoint: '/employees/summary',
    summaryCards: ({ summary, meta }) => [
      { label: 'Total employees', value: summary?.total ?? meta?.total ?? 0 },
      { label: 'Active', value: summary?.active ?? 0 },
      { label: 'On leave', value: summary?.onLeave ?? 0 },
      { label: 'Terminated', value: summary?.terminated ?? 0 },
    ],
    searchPlaceholder: 'Search employees...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: ['active', 'on_leave', 'terminated'].map((value) => ({ value, label: humanize(value) })),
    },
    columns: [
      {
        key: 'firstName',
        label: 'Employee',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">
              {row.firstName} {row.lastName}
            </p>
            <p className="text-[11px] text-muted">{row.employeeNumber}</p>
          </div>
        ),
        exportValue: (row) => `${row.firstName} ${row.lastName}`,
      },
      { key: 'position', label: 'Position' },
      { key: 'department', label: 'Department' },
      money('salary'),
      { key: 'payFrequency', label: 'Pay cycle', render: (row) => humanize(row.payFrequency || '—') },
      { key: 'status', label: 'Status', render: status },
      date('hireDate', 'Hired'),
    ],
    fields: [
      { name: 'employeeNumber', label: 'Employee number', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'firstName', label: 'First name', required: true },
      { name: 'lastName', label: 'Last name', required: true },
      { name: 'phone', label: 'Phone' },
      { name: 'position', label: 'Position' },
      { name: 'department', label: 'Department' },
      { name: 'salary', label: 'Salary', type: 'money' },
      {
        name: 'payFrequency',
        label: 'Pay frequency',
        type: 'select',
        options: ['monthly', 'biweekly', 'weekly'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'monthly',
      },
      { name: 'hireDate', label: 'Hire date', type: 'date' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: ['active', 'on_leave', 'terminated'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'active',
      },
      { name: 'bankAccount', label: 'Bank account' },
      { name: 'address', label: 'Address', type: 'textarea', span: 2 },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { salary: 0, payFrequency: 'monthly', status: 'active' },
  },

  attendance: {
    title: 'Attendance',
    description: 'Daily attendance and time records for employees.',
    endpoint: '/attendance',
    module: 'employees',
    summaryEndpoint: '/attendance/summary',
    summaryCards: ({ summary, meta }) => [
      { label: 'Total records', value: summary?.total ?? meta?.total ?? 0 },
      { label: 'Present', value: summary?.present ?? 0 },
      { label: 'Absent', value: summary?.absent ?? 0 },
      { label: 'Leave / Half day', value: summary?.leave ?? 0 },
    ],
    searchPlaceholder: 'Search attendance...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: ['present', 'absent', 'late', 'leave', 'half_day'].map((value) => ({
        value,
        label: humanize(value),
      })),
    },
    columns: [
      {
        key: 'employeeId',
        label: 'Employee',
        render: (row) =>
          row.employeeId ? `${row.employeeId.firstName} ${row.employeeId.lastName}` : '—',
      },
      date('date', 'Date'),
      { key: 'checkIn', label: 'Check in', render: (row) => row.checkIn || '—' },
      { key: 'checkOut', label: 'Check out', render: (row) => row.checkOut || '—' },
      { key: 'hoursWorked', label: 'Hours', align: 'right', render: (row) => row.hoursWorked ?? 0 },
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      {
        name: 'employeeId',
        label: 'Employee',
        type: 'relation',
        endpoint: '/employees?limit=200',
        optionLabel: (e) => `${e.firstName} ${e.lastName}`,
        required: true,
      },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'checkIn', label: 'Check in', type: 'time' },
      { name: 'checkOut', label: 'Check out', type: 'time' },
      { name: 'hoursWorked', label: 'Hours worked', type: 'number', step: '0.5', min: 0 },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: ['present', 'absent', 'late', 'leave', 'half_day'].map((value) => ({
          value,
          label: humanize(value),
        })),
        defaultValue: 'present',
      },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { status: 'present', hoursWorked: 0 },
  },

  vendors: {
    title: 'Vendors',
    description: 'Suppliers and service providers you pay.',
    endpoint: '/vendors',
    module: 'vendors',
    searchPlaceholder: 'Search vendors...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
      ],
    },
    columns: [
      { key: 'name', label: 'Vendor', sortable: true },
      { key: 'contactPerson', label: 'Contact' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'category', label: 'Category' },
      money('payableBalance'),
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'name', label: 'Vendor name', required: true },
      { name: 'contactPerson', label: 'Contact person' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone' },
      { name: 'category', label: 'Category' },
      { name: 'taxId', label: 'Tax ID / NTN' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
        defaultValue: 'active',
      },
      { name: 'address', label: 'Address', type: 'textarea', span: 2 },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { status: 'active' },
  },

  assets: {
    title: 'Assets',
    description: 'Company assets, equipment and depreciation tracking.',
    endpoint: '/assets',
    module: 'assets',
    searchPlaceholder: 'Search assets...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: ['active', 'maintenance', 'disposed'].map((value) => ({ value, label: humanize(value) })),
    },
    columns: [
      {
        key: 'name',
        label: 'Asset',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            {row.code && <p className="text-[11px] text-muted">{row.code}</p>}
          </div>
        ),
      },
      { key: 'category', label: 'Category' },
      { key: 'subHeadId', label: 'Head / Sub', render: headDisplay },
      date('purchaseDate', 'Purchased'),
      money('purchaseCost'),
      money('currentValue'),
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'name', label: 'Asset name', required: true },
      { name: 'code', label: 'Asset code' },
      { name: 'category', label: 'Category' },
      { type: 'headSub', name: 'headId', subName: 'subHeadId', label: 'Head of account', subLabel: 'Sub account' },
      { name: 'purchaseDate', label: 'Purchase date', type: 'date' },
      { name: 'purchaseCost', label: 'Purchase cost', type: 'money' },
      { name: 'salvageValue', label: 'Salvage value', type: 'money' },
      { name: 'usefulLifeYears', label: 'Useful life (years)', type: 'number', min: 0 },
      { name: 'currentValue', label: 'Current value', type: 'money' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: ['active', 'maintenance', 'disposed'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'active',
      },
      { name: 'location', label: 'Location' },
      { name: 'assignedTo', label: 'Assigned to' },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: {
      status: 'active',
      purchaseCost: 0,
      salvageValue: 0,
      currentValue: 0,
      usefulLifeYears: 5,
    },
  },

  inventory: {
    title: 'Inventory',
    description: 'Track stock levels, costs and pricing.',
    endpoint: '/inventory',
    module: 'inventory',
    searchPlaceholder: 'Search inventory by name or SKU...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'discontinued', label: 'Discontinued' },
      ],
    },
    columns: [
      {
        key: 'name',
        label: 'Item',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            <p className="text-[11px] text-muted">{row.sku}</p>
          </div>
        ),
      },
      { key: 'category', label: 'Category' },
      { key: 'subHeadId', label: 'Head / Sub', render: headDisplay },
      { key: 'quantity', label: 'Qty', align: 'right', render: (row) => `${row.quantity} ${row.unit || ''}` },
      { key: 'reorderLevel', label: 'Reorder at', align: 'right' },
      money('unitCost'),
      money('unitPrice'),
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'name', label: 'Item name', required: true },
      { name: 'sku', label: 'SKU', required: true },
      { name: 'category', label: 'Category' },
      { type: 'headSub', name: 'headId', subName: 'subHeadId', label: 'Head of account', subLabel: 'Sub account' },
      { name: 'unit', label: 'Unit', type: 'unit', defaultValue: 'unit' },
      { name: 'quantity', label: 'Quantity', type: 'number', min: 0 },
      { name: 'reorderLevel', label: 'Reorder level', type: 'number', min: 0 },
      { name: 'unitCost', label: 'Unit cost', type: 'money' },
      { name: 'unitPrice', label: 'Unit price', type: 'money' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'discontinued', label: 'Discontinued' },
        ],
        defaultValue: 'active',
      },
      { name: 'location', label: 'Location' },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { quantity: 0, reorderLevel: 0, unitCost: 0, unitPrice: 0, status: 'active', unit: 'unit' },
  },

  documents: {
    title: 'Documents',
    description: 'Company files, contracts and reference documents.',
    endpoint: '/documents',
    module: 'documents',
    searchPlaceholder: 'Search documents...',
    filterField: {
      name: 'visibility',
      label: 'Visibility',
      options: [
        { value: 'company', label: 'Company' },
        { value: 'private', label: 'Private' },
      ],
    },
    columns: [
      { key: 'name', label: 'Document', sortable: true },
      { key: 'type', label: 'Type', render: (row) => humanize(row.type || '—') },
      { key: 'relatedModel', label: 'Related to', render: (row) => row.relatedModel || '—' },
      { key: 'visibility', label: 'Visibility', render: (row) => humanize(row.visibility) },
      date('createdAt', 'Added'),
    ],
    fields: [
      { name: 'name', label: 'Document name', required: true, span: 2 },
      { name: 'type', label: 'Type' },
      { name: 'visibility', label: 'Visibility', type: 'select', options: [
        { value: 'company', label: 'Company' },
        { value: 'private', label: 'Private' },
      ], defaultValue: 'company' },
      { name: 'fileUrl', label: 'File URL', span: 2 },
      { name: 'relatedModel', label: 'Related model' },
      { name: 'tags', label: 'Tags', type: 'tags', hint: 'Separate tags with commas' },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { visibility: 'company', tags: [] },
  },

  partners: {
    title: 'Partners',
    description: 'Partnership structure, ownership and profit sharing.',
    endpoint: '/partners',
    module: 'partners',
    searchPlaceholder: 'Search partners...',
    columns: [
      {
        key: 'name',
        label: 'Partner',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            <p className="text-[11px] text-muted">{row.title || humanize(row.role)}</p>
          </div>
        ),
      },
      { key: 'role', label: 'Role', render: (row) => humanize(row.role) },
      {
        key: 'ownershipPercentage',
        label: 'Ownership',
        align: 'right',
        render: (row) => `${row.ownershipPercentage || 0}%`,
      },
      {
        key: 'profitSharePercentage',
        label: 'Profit share',
        align: 'right',
        render: (row) => `${row.profitSharePercentage || 0}%`,
      },
      {
        key: 'votingRightsPercentage',
        label: 'Voting',
        align: 'right',
        render: (row) => `${row.votingRightsPercentage || 0}%`,
      },
      money('capitalContributed'),
      { key: 'isActive', label: 'Status', render: active },
    ],
    fields: [
      { name: 'name', label: 'Partner name', required: true },
      {
        name: 'role',
        label: 'Role',
        type: 'select',
        options: ['investor', 'partner', 'partner_ceo', 'silent_partner'].map((value) => ({
          value,
          label: humanize(value),
        })),
        required: true,
      },
      { name: 'title', label: 'Title' },
      { name: 'userId', label: 'Linked user', type: 'relation', endpoint: USER_LOOKUP },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone' },
      { name: 'ownershipPercentage', label: 'Ownership (%)', type: 'number', min: 0, max: 100 },
      { name: 'profitSharePercentage', label: 'Profit share (%)', type: 'number', min: 0, max: 100 },
      { name: 'votingRightsPercentage', label: 'Voting rights (%)', type: 'number', min: 0, max: 100 },
      { name: 'investmentCommitment', label: 'Investment commitment', type: 'money' },
      { name: 'joinedAt', label: 'Joined date', type: 'date' },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
      { name: 'isActive', label: 'Active partner', type: 'checkbox', defaultValue: true },
    ],
    defaultValues: {
      role: 'partner',
      ownershipPercentage: 0,
      profitSharePercentage: 0,
      votingRightsPercentage: 0,
      investmentCommitment: 0,
      isActive: true,
    },
  },

  investors: {
    title: 'Investors',
    description: 'External and internal investors in the company.',
    endpoint: '/investors',
    module: 'investors',
    searchPlaceholder: 'Search investors...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: ['pending', 'active', 'closed'].map((value) => ({ value, label: humanize(value) })),
    },
    columns: [
      { key: 'name', label: 'Investor', sortable: true },
      { key: 'type', label: 'Type', render: (row) => humanize(row.type) },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      money('totalInvested'),
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'name', label: 'Investor name', required: true },
      {
        name: 'type',
        label: 'Type',
        type: 'select',
        options: ['individual', 'institutional', 'angel', 'other'].map((value) => ({
          value,
          label: humanize(value),
        })),
        defaultValue: 'individual',
      },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone' },
      { name: 'partnerId', label: 'Linked partner', type: 'relation', endpoint: '/partners?limit=200' },
      { name: 'totalInvested', label: 'Total invested', type: 'money' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: ['pending', 'active', 'closed'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'active',
      },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { type: 'individual', status: 'active', totalInvested: 0 },
  },

  capital: {
    title: 'Capital Contributions',
    description: 'Partner capital paid into the company.',
    endpoint: '/capital-contributions',
    module: 'capital',
    searchPlaceholder: 'Search contributions...',
    canUpdate: false,
    bulkDelete: false,
    columns: [
      { key: 'partnerId', label: 'Partner', render: (row) => row.partnerId?.name || '—' },
      money('amount'),
      { key: 'method', label: 'Method', render: (row) => humanize(row.method) },
      date('date', 'Date'),
      { key: 'reference', label: 'Reference', render: (row) => row.reference || '—' },
    ],
    fields: [
      { name: 'partnerId', label: 'Partner', type: 'relation', endpoint: '/partners?limit=200', required: true },
      { name: 'amount', label: 'Amount', type: 'money', required: true },
      { name: 'date', label: 'Date', type: 'date' },
      { name: 'method', label: 'Method', type: 'select', options: PAYMENT_METHODS, defaultValue: 'bank_transfer' },
      { name: 'reference', label: 'Reference' },
      { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
    ],
    defaultValues: { method: 'bank_transfer' },
  },

  investments: {
    title: 'Investments',
    description: 'Equity, debt and convertible investments into the company.',
    endpoint: '/investments',
    module: 'investments',
    searchPlaceholder: 'Search investments...',
    canUpdate: false,
    bulkDelete: false,
    filterField: {
      name: 'type',
      label: 'Type',
      options: ['equity', 'debt', 'convertible'].map((value) => ({ value, label: humanize(value) })),
    },
    columns: [
      { key: 'investorId', label: 'Investor', render: (row) => row.investorId?.name || '—' },
      { key: 'partnerId', label: 'Partner', render: (row) => row.partnerId?.name || '—' },
      money('amount'),
      { key: 'type', label: 'Type', render: (row) => humanize(row.type) },
      date('date', 'Date'),
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'investorId', label: 'Investor', type: 'relation', endpoint: '/investors?limit=200' },
      { name: 'partnerId', label: 'Partner', type: 'relation', endpoint: '/partners?limit=200' },
      { name: 'amount', label: 'Amount', type: 'money', required: true },
      {
        name: 'type',
        label: 'Type',
        type: 'select',
        options: ['equity', 'debt', 'convertible'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'equity',
      },
      { name: 'date', label: 'Date', type: 'date' },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
    ],
    defaultValues: { type: 'equity' },
  },

  reserve: {
    title: 'Company Reserve',
    description: 'Reserve funds retained before partner distributions.',
    endpoint: '/reserves',
    module: 'reserves',
    searchPlaceholder: 'Search reserves...',
    columns: [
      { key: 'name', label: 'Reserve', sortable: true },
      { key: 'type', label: 'Type', render: (row) => humanize(row.type) },
      money('balance'),
      money('targetAmount'),
      {
        key: 'reservePercentage',
        label: 'Reserve %',
        align: 'right',
        render: (row) => `${row.reservePercentage || 0}%`,
      },
      { key: 'isActive', label: 'Status', render: active },
    ],
    fields: [
      { name: 'name', label: 'Reserve name', required: true },
      {
        name: 'type',
        label: 'Type',
        type: 'select',
        options: ['general', 'statutory', 'expansion', 'emergency'].map((value) => ({
          value,
          label: humanize(value),
        })),
        defaultValue: 'general',
      },
      { name: 'balance', label: 'Balance', type: 'money' },
      { name: 'targetAmount', label: 'Target amount', type: 'money' },
      { name: 'reservePercentage', label: 'Reserve percentage', type: 'number', min: 0, max: 100 },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
      { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
    defaultValues: { type: 'general', balance: 0, targetAmount: 0, reservePercentage: 40, isActive: true },
  },

  accounts: {
    title: 'Cash & Bank Accounts',
    description: 'Financial accounts used for payments and receipts.',
    endpoint: '/accounts',
    module: 'accounts',
    searchPlaceholder: 'Search accounts...',
    bulkDelete: false,
    columns: [
      { key: 'name', label: 'Account', sortable: true },
      { key: 'type', label: 'Type', render: (row) => humanize(row.type) },
      { key: 'bankName', label: 'Bank' },
      { key: 'accountNumber', label: 'Number' },
      money('currentBalance'),
      {
        key: 'isDefault',
        label: 'Default',
        render: (row) => (row.isDefault ? <StatusBadge status="active" label="Default" /> : '—'),
      },
      { key: 'isActive', label: 'Status', render: active },
    ],
    fields: [
      { name: 'name', label: 'Account name', required: true },
      {
        name: 'type',
        label: 'Type',
        type: 'select',
        options: ['bank', 'cash', 'wallet', 'credit_card'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'bank',
      },
      { name: 'bankName', label: 'Bank name' },
      { name: 'accountNumber', label: 'Account number' },
      { name: 'openingBalance', label: 'Opening balance', type: 'money' },
      { name: 'chartOfAccountId', label: 'Chart of account', type: 'relation', endpoint: '/accounting/references', optionLabel: (a) => `${a.code} · ${a.name}` },
      { name: 'isDefault', label: 'Default account', type: 'checkbox' },
      { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
    defaultValues: { type: 'bank', openingBalance: 0, isActive: true },
  },

  chartOfAccounts: {
    title: 'Chart of Accounts',
    description: 'The accounting structure behind your financial statements.',
    endpoint: '/accounting/chart-of-accounts',
    module: 'accounting',
    searchPlaceholder: 'Search accounts by code or name...',
    bulkDelete: false,
    tree: { parentKey: 'parentId' },
    filterField: {
      name: 'type',
      label: 'Type',
      options: ['asset', 'liability', 'equity', 'revenue', 'expense'].map((value) => ({
        value,
        label: humanize(value),
      })),
    },
    columns: [
      {
        key: 'code',
        label: 'Code',
        sortable: true,
        render: (row) => <span className="font-mono text-[12px] text-muted">{row.code}</span>,
      },
      { key: 'name', label: 'Account name', sortable: true },
      { key: 'parentId', label: 'Parent head', render: (row) => row.parentId?.name || '—' },
      { key: 'type', label: 'Type', render: (row) => humanize(row.type) },
      { key: 'subtype', label: 'Subtype', render: (row) => humanize(row.subtype || '—') },
      {
        key: 'normalBalance',
        label: 'Normal balance',
        render: (row) => humanize(row.normalBalance || '—'),
      },
      {
        key: 'isSystem',
        label: 'System',
        render: (row) => (row.isSystem ? <StatusBadge status="active" label="System" /> : '—'),
      },
      { key: 'isActive', label: 'Status', render: active },
    ],
    fields: [
      { name: 'code', label: 'Account code', required: true },
      { name: 'name', label: 'Account name', required: true },
      {
        name: 'parentId',
        label: 'Parent head',
        type: 'relation',
        endpoint: '/accounting/chart-of-accounts/roots',
        optionLabel: 'code',
        hint: 'Leave empty for a top-level head account',
      },
      {
        name: 'type',
        label: 'Account type',
        type: 'select',
        options: ['asset', 'liability', 'equity', 'revenue', 'expense'].map((value) => ({
          value,
          label: humanize(value),
        })),
        required: true,
      },
      { name: 'subtype', label: 'Subtype' },
      { name: 'normalBalance', label: 'Normal balance', type: 'select', options: [
        { value: 'debit', label: 'Debit' },
        { value: 'credit', label: 'Credit' },
      ] },
      { name: 'openingBalance', label: 'Opening balance', type: 'money' },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
      { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
    defaultValues: { type: 'expense', openingBalance: 0, isActive: true },
  },

  accountHeads: {
    title: 'Account Heads',
    description: 'Define the head and sub accounts shared across every module.',
    endpoint: '/account-heads',
    module: 'accounting',
    searchPlaceholder: 'Search heads by name or code...',
    bulkDelete: false,
    tree: { parentKey: 'parentId' },
    columns: [
      {
        key: 'name',
        label: 'Head / Sub account',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            {row.code && <p className="text-[11px] text-muted">{row.code}</p>}
          </div>
        ),
        exportValue: (row) => row.name,
      },
      {
        key: 'parentId',
        label: 'Parent head',
        render: (row) => row.parentId?.name || '—',
        exportValue: (row) => row.parentId?.name || '',
      },
      { key: 'sortOrder', label: 'Order', align: 'right' },
      { key: 'isActive', label: 'Status', render: active },
    ],
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'code', label: 'Code', hint: 'Leave blank to auto-generate a code like #001' },
      {
        name: 'parentId',
        label: 'Parent head',
        type: 'relation',
        endpoint: '/account-heads/roots',
        optionLabel: 'name',
        hint: 'Leave empty to create a top-level head account',
      },
      { name: 'sortOrder', label: 'Sort order', type: 'number' },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
      { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true },
    ],
    defaultValues: { sortOrder: 0, isActive: true },
  },

  users: {
    title: 'Users',
    description: 'People with access to this company workspace.',
    endpoint: '/users',
    module: 'users',
    searchPlaceholder: 'Search users by name or email...',
    filterField: {
      name: 'status',
      label: 'Status',
      options: ['active', 'inactive', 'suspended'].map((value) => ({ value, label: humanize(value) })),
    },
    columns: [
      {
        key: 'name',
        label: 'User',
        sortable: true,
        render: (row) => (
          <div>
            <p className="font-medium text-ink">{row.name}</p>
            <p className="text-[11px] text-muted">{row.email}</p>
          </div>
        ),
      },
      { key: 'designation', label: 'Designation' },
      { key: 'roleId', label: 'Role', render: (row) => row.roleId?.name || '—' },
      { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status', render: status },
    ],
    fields: [
      { name: 'name', label: 'Full name', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'password', label: 'Password', type: 'password', createOnly: true, hint: 'Minimum 6 characters' },
      { name: 'roleId', label: 'Role', type: 'relation', endpoint: '/roles', optionLabel: 'name' },
      { name: 'designation', label: 'Designation' },
      { name: 'phone', label: 'Phone' },
      {
        name: 'status',
        label: 'Status',
        type: 'select',
        options: ['active', 'inactive', 'suspended'].map((value) => ({ value, label: humanize(value) })),
        defaultValue: 'active',
      },
    ],
    defaultValues: { status: 'active' },
  },
};

export default resources;
