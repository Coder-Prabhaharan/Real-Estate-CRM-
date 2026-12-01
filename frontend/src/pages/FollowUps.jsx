import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutList,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react';
import { followUpsApi } from '../api/followUps';
import { leadsApi } from '../api/leads';
import { customersApi } from '../api/customers';
import { propertiesApi } from '../api/properties';
import { employeesApi } from '../api/employees';
import { useToast } from '../context/ToastContext';
import { useQuery, useSubmit } from '../hooks/useQuery';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  StatusBadge
} from '../components/ui';
import { FOLLOW_UP_TYPE_LABELS } from '../utils/constants';
import { formatDate, formatDateTime, formatTime, toInputDateTime, titleCase } from '../utils/format';

const STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const TYPES = Object.keys(FOLLOW_UP_TYPE_LABELS);

function buildEmpty(overrides = {}) {
  const next = new Date();
  next.setDate(next.getDate() + 1);
  next.setHours(10, 0, 0, 0);
  return {
    title: '',
    description: '',
    leadId: '',
    customerId: '',
    propertyId: '',
    assignedToId: '',
    followUpDate: toInputDateTime(next),
    followUpType: 'CALL',
    status: 'PENDING',
    reminder: true,
    outcome: '',
    ...overrides
  };
}

export default function FollowUps() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [view, setView] = useState('list');
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState({ status: '', type: '' });
  const size = 10;

  const [leads, setLeads] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);

  useEffect(() => {
    leadsApi.list({ size: 100, sortBy: 'customerName', direction: 'asc' }).then((r) => setLeads(r?.content || [])).catch(() => setLeads([]));
    customersApi.list({ size: 100, sortBy: 'fullName', direction: 'asc' }).then((r) => setCustomers(r?.content || [])).catch(() => setCustomers([]));
    propertiesApi.list({ size: 100 }).then((r) => setProperties(r?.content || [])).catch(() => setProperties([]));
    employeesApi.agents().then(setAgents).catch(() => setAgents([]));
  }, []);

  const query = useMemo(() => ({ ...filters, page, size, sortBy: 'followUpDate', direction: 'desc' }), [filters, page]);
  const { data, loading, error, reload } = useQuery(() => followUpsApi.list(query), [query]);

  const calendarQuery = useMemo(() => {
    const from = new Date();
    from.setDate(from.getDate() - 7);
    const to = new Date();
    to.setDate(to.getDate() + 30);
    return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
  }, []);
  const calendar = useQuery(() => followUpsApi.calendar(calendarQuery), [calendarQuery]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(buildEmpty());
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [outcome, setOutcome] = useState('');
  const { busy, error: formError, fieldErrors, submit } = useSubmit();

  useEffect(() => {
    const leadId = searchParams.get('leadId');
    const customerId = searchParams.get('customerId');
    if (leadId || customerId) {
      setEditing(null);
      setForm(buildEmpty({ leadId: leadId || '', customerId: customerId || '' }));
      setFormOpen(true);
    }
  }, [searchParams]);

  const openCreate = () => {
    setEditing(null);
    setForm(buildEmpty());
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title || '',
      description: item.description || '',
      leadId: item.leadId || '',
      customerId: item.customerId || '',
      propertyId: item.propertyId || '',
      assignedToId: item.assignedToId || '',
      followUpDate: toInputDateTime(item.followUpDate),
      followUpType: item.followUpType || 'CALL',
      status: item.status || 'PENDING',
      reminder: item.reminder,
      outcome: item.outcome || ''
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const payloadFrom = (state) => ({
    title: state.title,
    description: state.description || null,
    leadId: state.leadId ? Number(state.leadId) : null,
    customerId: state.customerId ? Number(state.customerId) : null,
    propertyId: state.propertyId ? Number(state.propertyId) : null,
    assignedToId: state.assignedToId ? Number(state.assignedToId) : null,
    followUpDate: state.followUpDate,
    followUpType: state.followUpType,
    status: state.status,
    reminder: Boolean(state.reminder),
    outcome: state.outcome || null
  });

  const save = async (event) => {
    event.preventDefault();
    const payload = payloadFrom(form);
    const result = await submit(
      () => (editing ? followUpsApi.update(editing.id, payload) : followUpsApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Follow-up updated' : 'Follow-up scheduled', form.title);
          setFormOpen(false);
          reload();
          calendar.reload();
        }
      }
    );
    if (!result) toast.error('Could not save follow-up');
  };

  const quickStatus = async (item, status) => {
    if (status === 'COMPLETED') {
      setCompleteTarget(item);
      setOutcome(item.outcome || '');
      return;
    }
    try {
      await followUpsApi.updateStatus(item.id, { status });
      toast.success('Follow-up updated', `Marked as ${titleCase(status)}.`);
      reload();
      calendar.reload();
    } catch (err) {
      toast.error('Could not update follow-up', err?.response?.data?.message);
    }
  };

  const completeFollowUp = async () => {
    if (!completeTarget) return;
    const result = await submit(() => followUpsApi.updateStatus(completeTarget.id, { status: 'COMPLETED', outcome }), {
      onSuccess: () => {
        toast.success('Follow-up completed', 'Outcome saved.');
        setCompleteTarget(null);
        setOutcome('');
        reload();
        calendar.reload();
      }
    });
    if (!result) toast.error('Could not complete follow-up');
  };

  const remove = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => followUpsApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Follow-up deleted', 'The follow-up was removed.');
        setDeleteTarget(null);
        reload();
        calendar.reload();
      }
    });
    if (!result) toast.error('Could not delete follow-up');
  };

  const content = data?.content || [];

  const calendarItems = calendar.data || [];
  const grouped = calendarItems.reduce((acc, item) => {
    const key = item.followUpDate ? item.followUpDate.slice(0, 10) : 'Unscheduled';
    (acc[key] = acc[key] || []).push(item);
    return acc;
  }, {});
  const calendarDays = Object.keys(grouped).sort();

  return (
    <>
      <PageHeader
        title="Follow-ups"
        subtitle="Stay on top of calls, meetings and check-ins."
        breadcrumb={['Workspace', 'Follow-ups']}
        actions={
          <>
            <div className="view-toggle" role="group" aria-label="View mode">
              <button type="button" className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-label="List view">
                <LayoutList size={15} />
              </button>
              <button type="button" className={view === 'calendar' ? 'active' : ''} onClick={() => setView('calendar')} aria-label="Calendar view">
                <CalendarDays size={15} />
              </button>
            </div>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Schedule follow-up
            </button>
          </>
        }
      />

      {view === 'list' ? (
        <div className="card">
          <div className="toolbar">
            <select
              className="select"
              value={filters.status}
              onChange={(event) => {
                setFilters((prev) => ({ ...prev, status: event.target.value }));
                setPage(0);
              }}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {titleCase(status)}
                </option>
              ))}
            </select>
            <select
              className="select"
              value={filters.type}
              onChange={(event) => {
                setFilters((prev) => ({ ...prev, type: event.target.value }));
                setPage(0);
              }}
              aria-label="Filter by type"
            >
              <option value="">All types</option>
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {FOLLOW_UP_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          {loading && !data ? (
            <LoadingState label="Loading follow-ups…" />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : !content.length ? (
            <EmptyState
              icon={CalendarClock}
              title="No follow-ups"
              message="Schedule a follow-up to keep leads and customers engaged."
              action={
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  <Plus size={14} /> Schedule follow-up
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Follow-up</th>
                    <th>Related to</th>
                    <th>When</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {content.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="cell-main">{item.title}</span>
                        <span className="cell-sub">
                          {titleCase(item.followUpType)}
                          {item.reminder ? ' · Reminder on' : ''}
                        </span>
                      </td>
                      <td>
                        {item.leadId ? (
                          <Link to={`/leads/${item.leadId}`} className="link-btn">
                            {item.leadCustomerName || item.leadCode}
                          </Link>
                        ) : item.customerId ? (
                          <Link to={`/customers/${item.customerId}`} className="link-btn">
                            {item.customerName}
                          </Link>
                        ) : (
                          <span className="muted tiny">—</span>
                        )}
                        {item.propertyTitle ? <span className="cell-sub">{item.propertyTitle}</span> : null}
                      </td>
                      <td className="nowrap tiny">
                        {formatDateTime(item.followUpDate)}
                        {item.overdue ? (
                          <span className="badge badge-red plain" style={{ marginLeft: 6 }}>
                            Overdue
                          </span>
                        ) : null}
                      </td>
                      <td className="tiny">{item.assignedToName || <span className="muted">Unassigned</span>}</td>
                      <td>
                        <StatusBadge value={item.status} />
                      </td>
                      <td>
                        <div className="cell-actions">
                          {item.status !== 'COMPLETED' ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => quickStatus(item, 'COMPLETED')}
                              aria-label="Mark completed"
                              title="Mark completed"
                            >
                              <CheckCircle2 size={14} />
                            </button>
                          ) : null}
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(item)} aria-label="Edit follow-up">
                            <Pencil size={14} />
                          </button>
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteTarget(item)} aria-label="Delete follow-up">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={data?.page ?? 0}
            totalPages={data?.totalPages ?? 0}
            totalElements={data?.totalElements ?? 0}
            size={data?.size ?? size}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <div className="card">
          <div className="card-head">
            <div>
              <div className="section-title">
                <CalendarDays size={16} /> Agenda · next 30 days
              </div>
              <p className="tiny muted">A rolling window from one week ago to one month ahead.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={calendar.reload}>
              Refresh
            </button>
          </div>
          <div className="card-body">
            {calendar.loading && !calendar.data ? (
              <LoadingState label="Building agenda…" />
            ) : calendar.error ? (
              <ErrorState message={calendar.error} onRetry={calendar.reload} />
            ) : !calendarDays.length ? (
              <EmptyState icon={CalendarDays} title="Nothing on the agenda" message="No follow-ups in this window." />
            ) : (
              <div className="flex-col gap-4">
                {calendarDays.map((day) => (
                  <div key={day}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="badge badge-blue plain">
                        <CalendarDays size={12} /> {formatDate(day)}
                      </span>
                      <span className="tiny muted">{grouped[day].length} item(s)</span>
                    </div>
                    <div className="flex-col gap-2">
                      {grouped[day].map((item) => (
                        <div
                          key={item.id}
                          className="card card-pad"
                          style={{ padding: '11px 13px', display: 'flex', gap: 10, alignItems: 'center' }}
                        >
                          <span className="stat-icon" style={{ width: 34, height: 34, borderRadius: 9 }}>
                            <Clock size={15} />
                          </span>
                          <div className="grow" style={{ minWidth: 0 }}>
                            <div className="flex justify-between gap-2">
                              <strong style={{ fontSize: '0.83rem' }} className="truncate">
                                {item.title}
                              </strong>
                              <StatusBadge value={item.status} />
                            </div>
                            <span className="tiny muted">
                              {formatTime(item.followUpDate)} · {titleCase(item.followUpType)} ·{' '}
                              {item.leadCustomerName || item.customerName || 'General'}
                            </span>
                          </div>
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(item)} aria-label="Edit follow-up">
                            <Pencil size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit follow-up' : 'Schedule follow-up'}
        subtitle="Link it to a lead, a customer or a property."
        size="wide"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="followup-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Schedule follow-up'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="followup-form" onSubmit={save}>
          <div className="form-grid">
            <Field label="Title" required error={fieldErrors.title} full>
              <input className="input" value={form.title} onChange={updateField('title')} placeholder="e.g. Call to confirm site visit" required />
            </Field>
            <Field label="Follow-up type">
              <select className="select" value={form.followUpType} onChange={updateField('followUpType')}>
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {FOLLOW_UP_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date &amp; time" required error={fieldErrors.followUpDate}>
              <input className="input" type="datetime-local" value={form.followUpDate} onChange={updateField('followUpDate')} required />
            </Field>
            <Field label="Lead">
              <select className="select" value={form.leadId} onChange={updateField('leadId')}>
                <option value="">None</option>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.customerName} — {lead.leadCode}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Customer">
              <select className="select" value={form.customerId} onChange={updateField('customerId')}>
                <option value="">None</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.fullName} — {customer.customerCode}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Property">
              <select className="select" value={form.propertyId} onChange={updateField('propertyId')}>
                <option value="">None</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title} — {property.city}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Assigned to">
              <select className="select" value={form.assignedToId} onChange={updateField('assignedToId')}>
                <option value="">Unassigned</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.fullName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select className="select" value={form.status} onChange={updateField('status')}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {titleCase(status)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Reminder">
              <label className="checkbox-row" style={{ height: 40 }}>
                <input type="checkbox" checked={Boolean(form.reminder)} onChange={updateField('reminder')} /> Send me a reminder
              </label>
            </Field>
            <Field label="Description" full>
              <textarea className="textarea" value={form.description} onChange={updateField('description')} rows={2} />
            </Field>
            <Field label="Outcome" full hint="Fill this in when the follow-up is completed.">
              <textarea className="textarea" value={form.outcome} onChange={updateField('outcome')} rows={2} />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title="Complete follow-up"
        subtitle={completeTarget?.title}
        size="narrow"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCompleteTarget(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn-success" onClick={completeFollowUp} disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null} Mark completed
            </button>
          </>
        }
      >
        <Field label="Outcome" hint="What was the result of this follow-up?">
          <textarea className="textarea" value={outcome} onChange={(event) => setOutcome(event.target.value)} rows={3} />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete follow-up?"
        message={`"${deleteTarget?.title}" will be removed permanently.`}
        confirmLabel="Delete follow-up"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </>
  );
}
