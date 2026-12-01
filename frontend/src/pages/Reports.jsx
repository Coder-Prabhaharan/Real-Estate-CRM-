import { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarRange,
  Download,
  FileSpreadsheet,
  LineChart as LineChartIcon,
  Printer,
  TrendingUp
} from 'lucide-react';
import { reportsApi } from '../api/reports';
import { useQuery } from '../hooks/useQuery';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge
} from '../components/ui';
import { BarChart, DonutChart, HorizontalBars, LineChart } from '../components/charts';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  priceShort,
  titleCase,
  todayISO,
  daysAgoISO,
  startOfMonthISO
} from '../utils/format';

const SUMMARY_LABELS = {
  totalProperties: 'Properties',
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
  rented: 'Rented',
  inactive: 'Inactive',
  totalListedValue: 'Listed value',
  averagePrice: 'Average price',
  totalLeads: 'Total leads',
  converted: 'Converted',
  lost: 'Lost',
  open: 'Open',
  conversionRate: 'Conversion rate',
  totalBudget: 'Total budget',
  totalDeals: 'Total deals',
  won: 'Deals won',
  closedValue: 'Closed value',
  collected: 'Collected',
  pipelineValue: 'Pipeline value',
  totalAgents: 'Agents',
  convertedLeads: 'Converted leads',
  siteVisits: 'Site visits',
  dealsWon: 'Deals won',
  totalRevenue: 'Revenue',
  totalCustomers: 'Customers',
  active: 'Active',
  totalVisits: 'Total visits',
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rescheduled: 'Rescheduled',
  averageRating: 'Average rating',
  totalFollowUps: 'Follow-ups',
  pending: 'Pending',
  inProgress: 'In progress',
  overdue: 'Overdue',
  totalTasks: 'Tasks'
};

const MONEY_KEYS = new Set([
  'totalListedValue',
  'averagePrice',
  'totalBudget',
  'closedValue',
  'collected',
  'pipelineValue',
  'totalRevenue'
]);

const PERCENT_KEYS = new Set(['conversionRate']);
const RATING_KEYS = new Set(['averageRating']);

const COLUMNS = {
  properties: [
    { key: 'propertyCode', label: 'Code' },
    { key: 'title', label: 'Property', wide: true },
    { key: 'type', label: 'Type' },
    { key: 'listingType', label: 'Listing' },
    { key: 'city', label: 'City' },
    { key: 'price', label: 'Price', type: 'currency' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'createdAt', label: 'Created', type: 'date' }
  ],
  leads: [
    { key: 'leadCode', label: 'Code' },
    { key: 'customerName', label: 'Customer', wide: true },
    { key: 'phone', label: 'Phone' },
    { key: 'source', label: 'Source' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'priority', label: 'Priority', type: 'status' },
    { key: 'agent', label: 'Agent' },
    { key: 'budget', label: 'Budget', type: 'currency' },
    { key: 'createdAt', label: 'Created', type: 'date' }
  ],
  sales: [
    { key: 'dealCode', label: 'Code' },
    { key: 'title', label: 'Deal', wide: true },
    { key: 'customer', label: 'Customer' },
    { key: 'property', label: 'Property' },
    { key: 'agent', label: 'Agent' },
    { key: 'dealValue', label: 'Value', type: 'currency' },
    { key: 'collected', label: 'Collected', type: 'currency' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'expectedCloseDate', label: 'Expected close' },
    { key: 'closedDate', label: 'Closed' }
  ],
  agents: [
    { key: 'employeeCode', label: 'Code' },
    { key: 'employeeName', label: 'Agent', wide: true },
    { key: 'designation', label: 'Designation' },
    { key: 'department', label: 'Department' },
    { key: 'totalLeads', label: 'Leads', type: 'number' },
    { key: 'convertedLeads', label: 'Converted', type: 'number' },
    { key: 'siteVisits', label: 'Visits', type: 'number' },
    { key: 'dealsWon', label: 'Won', type: 'number' },
    { key: 'conversionRate', label: 'Conversion', type: 'percent' },
    { key: 'revenue', label: 'Revenue', type: 'currency' }
  ],
  customers: [
    { key: 'customerCode', label: 'Code' },
    { key: 'fullName', label: 'Customer', wide: true },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'city', label: 'City' },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'agent', label: 'Agent' },
    { key: 'budget', label: 'Budget', type: 'currency' },
    { key: 'createdAt', label: 'Created', type: 'date' }
  ],
  'site-visits': [
    { key: 'visitCode', label: 'Code' },
    { key: 'customer', label: 'Customer', wide: true },
    { key: 'property', label: 'Property' },
    { key: 'agent', label: 'Agent' },
    { key: 'visitDate', label: 'Visit date' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'rating', label: 'Rating', type: 'rating' },
    { key: 'feedback', label: 'Feedback', wide: true }
  ],
  'follow-ups': [
    { key: 'title', label: 'Follow-up', wide: true },
    { key: 'lead', label: 'Lead' },
    { key: 'customer', label: 'Customer' },
    { key: 'assignedTo', label: 'Owner' },
    { key: 'followUpDate', label: 'When' },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'overdue', label: 'Overdue', type: 'boolean' },
    { key: 'outcome', label: 'Outcome', wide: true }
  ],
  tasks: [
    { key: 'title', label: 'Task', wide: true },
    { key: 'assignedTo', label: 'Owner' },
    { key: 'dueDate', label: 'Due' },
    { key: 'priority', label: 'Priority', type: 'status' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'overdue', label: 'Overdue', type: 'boolean' }
  ]
};

const PRESETS = [
  { label: '7 days', from: () => daysAgoISO(6), to: () => todayISO() },
  { label: '30 days', from: () => daysAgoISO(29), to: () => todayISO() },
  { label: 'This month', from: () => startOfMonthISO(), to: () => todayISO() },
  { label: '90 days', from: () => daysAgoISO(89), to: () => todayISO() }
];

function enumKey(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_');
}

function summaryValue(key, value) {
  if (PERCENT_KEYS.has(key)) return `${formatNumber(value)}%`;
  if (RATING_KEYS.has(key)) return `${formatNumber(value)} / 5`;
  if (MONEY_KEYS.has(key)) return priceShort(value);
  return formatNumber(value);
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/"/g, '""');
  return /[",\n]/.test(text) ? `"${text}"` : text;
}

export default function Reports() {
  const catalogue = useQuery(() => reportsApi.catalogue(), []);
  const [type, setType] = useState('properties');
  const [range, setRange] = useState({ from: daysAgoISO(29), to: todayISO() });
  const [showTable, setShowTable] = useState(true);

  const report = useQuery(() => reportsApi.get(type, range), [type, range.from, range.to]);

  const data = report.data;
  const columns = COLUMNS[type] || [];
  const rows = data?.rows || [];
  const series = data?.series || [];
  const summary = data?.summary || {};
  const breakdown = data?.breakdown || {};
  const breakdownGroups = Object.entries(breakdown).filter(([, items]) => Array.isArray(items) && items.length);
  const activeCatalogue = (catalogue.data || []).find((item) => item.id === type);
  const chartMoney = MONEY_KEYS.has(
    type === 'sales' ? 'closedValue' : type === 'agents' ? 'totalRevenue' : type === 'properties' ? 'totalListedValue' : ''
  );

  const summaryEntries = useMemo(
    () =>
      Object.entries(summary).filter(([key]) => SUMMARY_LABELS[key]).slice(0, 8),
    [summary]
  );

  const setQuickRange = (preset) => {
    setRange({ from: preset.from(), to: preset.to() });
  };

  const exportCsv = () => {
    if (!rows.length) return;
    const header = columns.map((column) => csvCell(column.label)).join(',');
    const body = rows
      .map((row) => columns.map((column) => csvCell(row[column.key])).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${type}-report-${range.from}-to-${range.to}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const renderCell = (row, column) => {
    const value = row[column.key];
    if (value === null || value === undefined || value === '') {
      return <span className="muted">—</span>;
    }
    switch (column.type) {
      case 'currency':
        return <span className="nowrap">{formatCurrency(value)}</span>;
      case 'number':
        return formatNumber(value);
      case 'percent':
        return `${formatNumber(value)}%`;
      case 'rating':
        return `${formatNumber(value)} / 5`;
      case 'date':
        return <span className="nowrap tiny">{value}</span>;
      case 'status':
        return <StatusBadge value={enumKey(value)} label={titleCase(value)} />;
      case 'boolean':
        return value ? <StatusBadge value="LOST" label="Overdue" /> : <span className="muted">—</span>;
      default:
        return <span className={column.wide ? '' : 'nowrap'}>{value}</span>;
    }
  };

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Operational insight across the portfolio, pipeline and team."
        breadcrumb={['Insights', 'Reports']}
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowTable((value) => !value)}
            >
              <FileSpreadsheet size={16} /> {showTable ? 'Hide table' : 'Show table'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={!rows.length}>
              <Download size={16} /> CSV
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
              <Printer size={16} /> Print
            </button>
          </>
        }
      />

      <div className="card mb-4">
        <div className="tabs">
          {(catalogue.data || []).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`tab ${item.id === type ? 'active' : ''}`}
              onClick={() => setType(item.id)}
            >
              {item.title}
            </button>
          ))}
          {!catalogue.data?.length && !catalogue.loading ? <span className="tab">No reports</span> : null}
        </div>
        <div className="card-body">
          <div className="flex wrap items-end gap-3">
            <div className="field" style={{ minWidth: 150 }}>
              <label htmlFor="report-from">From</label>
              <input
                id="report-from"
                className="input"
                type="date"
                value={range.from}
                max={range.to}
                onChange={(event) => setRange((prev) => ({ ...prev, from: event.target.value }))}
              />
            </div>
            <div className="field" style={{ minWidth: 150 }}>
              <label htmlFor="report-to">To</label>
              <input
                id="report-to"
                className="input"
                type="date"
                value={range.to}
                min={range.from}
                max={todayISO()}
                onChange={(event) => setRange((prev) => ({ ...prev, to: event.target.value }))}
              />
            </div>
            <div className="flex wrap gap-2" style={{ paddingBottom: 1 }}>
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setQuickRange(preset)}
                >
                  <CalendarRange size={13} /> {preset.label}
                </button>
              ))}
            </div>
            <div className="grow" />
            <span className="tiny muted" style={{ paddingBottom: 12 }}>
              {range.from && range.to
                ? `${formatDate(range.from)} — ${formatDate(range.to)}`
                : 'Select a date range'}
            </span>
          </div>
          {activeCatalogue ? <p className="tiny muted mt-2">{activeCatalogue.description}</p> : null}
        </div>
      </div>

      {report.loading && !data ? (
        <div className="card">
          <LoadingState label="Building report…" />
        </div>
      ) : report.error ? (
        <div className="card">
          <ErrorState message={report.error} onRetry={report.reload} />
        </div>
      ) : !data ? (
        <div className="card">
          <EmptyState icon={BarChart3} title="No report selected" message="Pick a report from the tabs above." />
        </div>
      ) : (
        <div className={report.loading ? 'report-body is-loading' : 'report-body'}>
          <div className="stat-grid mb-4">
            {summaryEntries.map(([key, value]) => (
              <div className="stat-card" key={key}>
                <span className={`stat-icon ${key === 'overdue' || key === 'lost' ? 'red' : key === 'conversionRate' ? 'purple' : ''}`.trim()}>
                  {key === 'conversionRate' ? <TrendingUp size={20} /> : <BarChart3 size={20} />}
                </span>
                <div className="stat-meta">
                  <div className="stat-label">{SUMMARY_LABELS[key]}</div>
                  <div className="stat-value">{summaryValue(key, value)}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="report-charts mb-4">
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="section-title">
                    <LineChartIcon size={16} /> {series[0]?.series || 'Trend'}
                  </div>
                  <p className="tiny muted">Monthly totals for the selected period.</p>
                </div>
              </div>
              <div className="card-body">
                {type === 'agents' ? (
                  <BarChart data={series} height={260} />
                ) : (
                  <LineChart data={series} height={260} money={chartMoney} />
                )}
              </div>
            </div>

            {breakdownGroups[0] ? (
              <div className="card">
                <div className="card-head">
                  <div className="section-title">
                    {titleCase(breakdownGroups[0][0].replace(/^by/, ''))}
                  </div>
                </div>
                <div className="card-body">
                  <DonutChart
                    data={breakdownGroups[0][1]}
                    centerLabel={titleCase(breakdownGroups[0][0].replace(/^by/, ''))}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {breakdownGroups.length > 1 ? (
            <div className="report-breakdowns mb-4">
              {breakdownGroups.slice(1).map(([group, items]) => (
                <div className="card" key={group}>
                  <div className="card-head">
                    <div className="section-title">{titleCase(group.replace(/^by/, ''))}</div>
                  </div>
                  <div className="card-body">
                    <HorizontalBars data={items} />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {showTable ? (
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="section-title">
                    <FileSpreadsheet size={16} /> {data.title}
                  </div>
                  <p className="tiny muted">
                    {rows.length} row{rows.length === 1 ? '' : 's'} · {formatDate(data.from)} to {formatDate(data.to)}
                  </p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv} disabled={!rows.length}>
                  <Download size={14} /> Export CSV
                </button>
              </div>
              {!rows.length ? (
                <EmptyState
                  icon={BarChart3}
                  title="No records in this period"
                  message="Try a wider date range to see results."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data">
                    <thead>
                      <tr>
                        {columns.map((column) => (
                          <th key={column.key}>{column.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, index) => (
                        <tr key={row.id || `${type}-${index}`}>
                          {columns.map((column) => (
                            <td key={column.key} className={column.type === 'currency' ? 'text-right' : ''}>
                              {renderCell(row, column)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}
