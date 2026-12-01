import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Database,
  Globe2,
  History,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  SlidersHorizontal,
  Users
} from 'lucide-react';
import { activityApi, metaApi, settingsApi } from '../api/settings';
import { useToast } from '../context/ToastContext';
import { useQuery, useSubmit } from '../hooks/useQuery';
import {
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  PageHeader,
  StatusBadge
} from '../components/ui';
import { formatDateTime, titleCase } from '../utils/format';

const TABS = [
  { id: 'general', label: 'Company', icon: Building2 },
  { id: 'operations', label: 'Operations', icon: SlidersHorizontal },
  { id: 'access', label: 'Access control', icon: ShieldCheck },
  { id: 'activity', label: 'Activity log', icon: History }
];

const CURRENCIES = ['INR', 'USD', 'AED', 'GBP', 'EUR', 'SGD'];
const DATE_FORMATS = ['DD-MM-YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD', 'MMM DD, YYYY'];

const PERMISSIONS = [
  { area: 'Dashboard', superAdmin: 'Full', admin: 'Full', agent: 'Own scoped view' },
  { area: 'Properties', superAdmin: 'Create, edit, delete', admin: 'Create, edit, delete', agent: 'View & update status' },
  { area: 'Leads', superAdmin: 'Full + assign', admin: 'Full + assign', agent: 'Own & unassigned leads' },
  { area: 'Customers', superAdmin: 'Full', admin: 'Full', agent: 'Assigned customers' },
  { area: 'Site visits', superAdmin: 'Full', admin: 'Full', agent: 'Own visits' },
  { area: 'Follow-ups & tasks', superAdmin: 'Full', admin: 'Full', agent: 'Assigned items' },
  { area: 'Deals', superAdmin: 'Full', admin: 'Full', agent: 'Read-only' },
  { area: 'Employees', superAdmin: 'Full', admin: 'Create, edit', agent: 'No access' },
  { area: 'Reports', superAdmin: 'All reports', admin: 'All reports', agent: 'No access' },
  { area: 'Settings', superAdmin: 'Full', admin: 'No access', agent: 'No access' }
];

export default function Settings() {
  const toast = useToast();
  const [tab, setTab] = useState('general');
  const [values, setValues] = useState({});
  const [original, setOriginal] = useState({});
  const { busy, error: saveError, submit } = useSubmit();

  const settings = useQuery(() => settingsApi.all(), []);
  const health = useQuery(() => metaApi.health(), []);
  const activity = useQuery(() => activityApi.recent(), []);

  useEffect(() => {
    if (!settings.data) return;
    const next = {};
    settings.data.forEach((item) => {
      next[item.key] = item.value ?? '';
    });
    setValues(next);
    setOriginal(next);
  }, [settings.data]);

  const dirty = useMemo(
    () => Object.keys(values).some((key) => values[key] !== original[key]),
    [values, original]
  );

  const update = (key) => (event) => setValues((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, String(value ?? '')]));
    const result = await submit(() => settingsApi.update(payload), {
      onSuccess: () => {
        toast.success('Settings saved', 'Changes apply to new sessions immediately.');
        setOriginal(values);
        settings.reload();
      }
    });
    if (!result) toast.error('Could not save settings');
  };

  const reset = () => setValues(original);

  const maintenance = String(values.maintenance_mode) === 'true';

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Workspace preferences, operational rules and audit history."
        breadcrumb={['System', 'Settings']}
        actions={
          dirty ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={reset} disabled={busy}>
                Discard
              </button>
              <button type="submit" form="settings-form" className="btn btn-primary" disabled={busy}>
                {busy ? <span className="spinner sm light" /> : <Save size={16} />} Save changes
              </button>
            </>
          ) : (
            <span className="badge badge-green plain">
              <CheckCircle2 size={13} /> All changes saved
            </span>
          )
        }
      />

      {saveError ? <div className="alert alert-error mb-4">{saveError}</div> : null}
      {maintenance ? (
        <div className="alert alert-warning mb-4">
          Maintenance mode is on. Write operations are disabled for all users until you turn it off.
        </div>
      ) : null}

      <div className="card mb-4">
        <div className="tabs">
          {TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`tab ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
                {item.label}
              </button>
            );
          })}
        </div>

        {settings.loading && !settings.data ? (
          <LoadingState label="Loading settings…" />
        ) : settings.error ? (
          <ErrorState message={settings.error} onRetry={settings.reload} />
        ) : (
          <form id="settings-form" onSubmit={save}>
            {tab === 'general' ? (
              <div className="card-body">
                <div className="section-heading">
                  <div>
                    <h3>Company profile</h3>
                    <p>Shown across the CRM, invoices and printed reports.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <Field label="Company name" required>
                    <input className="input" value={values.company_name || ''} onChange={update('company_name')} required />
                  </Field>
                  <Field label="Contact email">
                    <input
                      className="input"
                      type="email"
                      value={values.company_email || ''}
                      onChange={update('company_email')}
                    />
                  </Field>
                  <Field label="Contact phone">
                    <input className="input" value={values.company_phone || ''} onChange={update('company_phone')} />
                  </Field>
                  <Field label="Currency">
                    <select className="select" value={values.currency || 'INR'} onChange={update('currency')}>
                      {CURRENCIES.map((currency) => (
                        <option key={currency} value={currency}>
                          {currency}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Date format">
                    <select className="select" value={values.date_format || 'DD-MM-YYYY'} onChange={update('date_format')}>
                      {DATE_FORMATS.map((format) => (
                        <option key={format} value={format}>
                          {format}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Head office address" full>
                    <textarea
                      className="textarea"
                      rows={2}
                      value={values.company_address || ''}
                      onChange={update('company_address')}
                    />
                  </Field>
                </div>

                <div className="divider" />
                <div className="settings-preview">
                  <div className="settings-preview-brand">
                    <span className="brand-mark">
                      <Globe2 size={22} />
                    </span>
                    <div>
                      <strong>{values.company_name || 'Your company'}</strong>
                      <span>{values.company_email || 'Add a contact email'}</span>
                    </div>
                  </div>
                  <div className="settings-preview-meta">
                    <div>
                      <span>Phone</span>
                      <strong>{values.company_phone || '—'}</strong>
                    </div>
                    <div>
                      <span>Currency</span>
                      <strong>{values.currency || 'INR'}</strong>
                    </div>
                    <div>
                      <span>Date format</span>
                      <strong>{values.date_format || 'DD-MM-YYYY'}</strong>
                    </div>
                  </div>
                  <p className="tiny muted">{values.company_address || 'Add a head office address.'}</p>
                </div>
              </div>
            ) : null}

            {tab === 'operations' ? (
              <div className="card-body">
                <div className="section-heading">
                  <div>
                    <h3>Operational rules</h3>
                    <p>Defaults that keep the sales floor consistent.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <Field
                    label="Lead first-response SLA (hours)"
                    hint="Agents are expected to make first contact within this window."
                  >
                    <input
                      className="input"
                      type="number"
                      min="1"
                      max="168"
                      value={values.lead_sla_hours || ''}
                      onChange={update('lead_sla_hours')}
                    />
                  </Field>
                  <Field label="Maintenance mode" hint="Blocks all write operations when enabled.">
                    <select
                      className="select"
                      value={String(values.maintenance_mode ?? 'false')}
                      onChange={update('maintenance_mode')}
                    >
                      <option value="false">Off — normal operation</option>
                      <option value="true">On — read only</option>
                    </select>
                  </Field>
                </div>

                <div className="divider" />
                <div className="settings-preview">
                  <div className="flex justify-between gap-3 wrap items-center">
                    <div className="flex items-center gap-3">
                      <span className="stat-icon amber">
                        <Clock size={20} />
                      </span>
                      <div>
                        <strong style={{ fontSize: '0.86rem' }}>First-response SLA</strong>
                        <p className="tiny muted">Applies to every newly created lead.</p>
                      </div>
                    </div>
                    <span className="badge badge-blue plain">{values.lead_sla_hours || '24'} hours</span>
                  </div>
                  <div className="divider" />
                  <div className="flex justify-between gap-3 wrap items-center">
                    <div className="flex items-center gap-3">
                      <span className={`stat-icon ${maintenance ? 'red' : 'green'}`.trim()}>
                        <Database size={20} />
                      </span>
                      <div>
                        <strong style={{ fontSize: '0.86rem' }}>System mode</strong>
                        <p className="tiny muted">
                          {maintenance ? 'Writes are paused for everyone.' : 'All modules are accepting changes.'}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      value={maintenance ? 'LOST' : 'ACTIVE'}
                      label={maintenance ? 'Maintenance' : 'Live'}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {tab === 'access' ? (
              <div className="card-body">
                <div className="section-heading">
                  <div>
                    <h3>Role permissions</h3>
                    <p>Enforced by the API and reflected in the interface for every request.</p>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data no-min">
                    <thead>
                      <tr>
                        <th>Area</th>
                        <th>
                          <span className="badge badge-purple">Super admin</span>
                        </th>
                        <th>
                          <span className="badge badge-blue">Admin</span>
                        </th>
                        <th>
                          <span className="badge badge-cyan">Sales agent</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {PERMISSIONS.map((row) => (
                        <tr key={row.area}>
                          <td className="cell-main">{row.area}</td>
                          <td className="tiny">{row.superAdmin}</td>
                          <td className="tiny">{row.admin}</td>
                          <td className="tiny">{row.agent}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="alert alert-info mt-4">
                  <Users size={16} /> Agent access is scoped to records assigned to their employee profile.
                </div>
              </div>
            ) : null}

            {tab === 'activity' ? (
              <div className="card-body">
                <div className="section-heading">
                  <div>
                    <h3>Recent activity</h3>
                    <p>The last eight audited actions across the workspace.</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={activity.reload}
                    disabled={activity.loading}
                  >
                    Refresh
                  </button>
                </div>
                {activity.loading && !activity.data ? (
                  <LoadingState label="Loading activity…" />
                ) : activity.error ? (
                  <ErrorState message={activity.error} onRetry={activity.reload} />
                ) : !activity.data?.length ? (
                  <EmptyState icon={History} title="No activity logged" message="Audited actions will appear here." />
                ) : (
                  <div className="timeline">
                    {activity.data.map((item) => (
                      <div className="timeline-item" key={item.id}>
                        <span className="timeline-dot">
                          <History size={11} />
                        </span>
                        <div className="timeline-body">
                          <div className="flex items-center gap-2 wrap">
                            <strong>{item.action?.replace(/_/g, ' ') || 'Action'}</strong>
                            <span className="badge badge-gray plain">{titleCase(item.entityType)}</span>
                            <span className="tiny muted">{item.userName || 'System'}</span>
                          </div>
                          <p>{item.description}</p>
                          <time>{formatDateTime(item.createdAt)}</time>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </form>
        )}
      </div>

      <div className="settings-meta-grid">
        <div className="card">
          <div className="card-head">
            <div className="section-title">
              <SettingsIcon size={16} /> System status
            </div>
          </div>
          <div className="card-body">
            {health.loading && !health.data ? (
              <LoadingState label="Checking service…" />
            ) : health.error ? (
              <ErrorState message={health.error} onRetry={health.reload} />
            ) : (
              <div className="detail-list">
                <div className="detail-row">
                  <span>API service</span>
                  <StatusBadge value="ACTIVE" label={health.data?.status || 'UP'} />
                </div>
                <div className="detail-row">
                  <span>Service name</span>
                  <span>{health.data?.service || 'EstateHub CRM API'}</span>
                </div>
                <div className="detail-row">
                  <span>Checked at</span>
                  <span>{health.data?.timestamp ? formatDateTime(health.data.timestamp) : '—'}</span>
                </div>
                <div className="detail-row">
                  <span>Database</span>
                  <span>MySQL · real_estate_crm</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="section-title">
              <Database size={16} /> Data & backups
            </div>
          </div>
          <div className="card-body">
            <p className="tiny muted">
              The CRM stores every record in MySQL. Take regular backups of the{' '}
              <code>real_estate_crm</code> schema before bulk imports or schema changes.
            </p>
            <div className="detail-list mt-3">
              <div className="detail-row">
                <span>Schema</span>
                <span>real_estate_crm</span>
              </div>
              <div className="detail-row">
                <span>Engine</span>
                <span>InnoDB · utf8mb4</span>
              </div>
              <div className="detail-row">
                <span>Uploads</span>
                <span>backend/uploads</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
