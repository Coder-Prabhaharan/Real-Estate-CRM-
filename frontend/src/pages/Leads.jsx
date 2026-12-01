import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRightLeft,
  Phone,
  Plus,
  Search as SearchIcon,
  Trash2,
  UserCheck,
  Users
} from 'lucide-react';
import { leadsApi } from '../api/leads';
import { employeesApi } from '../api/employees';
import { propertiesApi } from '../api/properties';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounced, useQuery, useSubmit } from '../hooks/useQuery';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SearchBox,
  StatusBadge
} from '../components/ui';
import { LEAD_SOURCE_LABELS, PROPERTY_TYPE_LABELS } from '../utils/constants';
import { formatDate, formatDateTime, priceShort, titleCase, todayISO } from '../utils/format';

const STATUSES = ['NEW', 'CONTACTED', 'INTERESTED', 'SITE_VISIT_SCHEDULED', 'NEGOTIATION', 'CONVERTED', 'LOST'];
const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];
const SOURCES = Object.keys(LEAD_SOURCE_LABELS);

const EMPTY = {
  customerName: '',
  email: '',
  phone: '',
  alternativePhone: '',
  interestedPropertyId: '',
  propertyType: '',
  budget: '',
  preferredLocation: '',
  leadSource: 'WEBSITE',
  assignedAgentId: '',
  status: 'NEW',
  priority: 'MEDIUM',
  followUpDate: '',
  notes: ''
};

export default function Leads() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAdmin, user } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [filters, setFilters] = useState({
    status: '',
    source: '',
    priority: '',
    agentId: isAdmin ? '' : user?.id ? '' : ''
  });
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const debounced = useDebounced(search);

  const [agents, setAgents] = useState([]);
  const [properties, setProperties] = useState([]);

  useEffect(() => {
    employeesApi.agents().then(setAgents).catch(() => setAgents([]));
    propertiesApi.list({ size: 100 }).then((result) => setProperties(result?.content || [])).catch(() => setProperties([]));
  }, []);

  const query = useMemo(
    () => ({ q: debounced, ...filters, page, size, sortBy: 'createdAt', direction: 'desc' }),
    [debounced, filters, page, size]
  );

  const { data, loading, error, reload } = useQuery(() => leadsApi.list(query), [query]);

  useEffect(() => {
    setPage(0);
  }, [debounced, filters, size]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignAgent, setAssignAgent] = useState('');
  const [convertTarget, setConvertTarget] = useState(null);
  const { busy, error: formError, fieldErrors, submit } = useSubmit();

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, assignedAgentId: '' });
    setFormOpen(true);
  };

  const openEdit = (lead) => {
    setEditing(lead);
    setForm({
      customerName: lead.customerName || '',
      email: lead.email || '',
      phone: lead.phone || '',
      alternativePhone: lead.alternativePhone || '',
      interestedPropertyId: lead.interestedPropertyId || '',
      propertyType: lead.propertyType || '',
      budget: lead.budget ?? '',
      preferredLocation: lead.preferredLocation || '',
      leadSource: lead.leadSource || 'WEBSITE',
      assignedAgentId: lead.assignedAgentId || '',
      status: lead.status || 'NEW',
      priority: lead.priority || 'MEDIUM',
      followUpDate: lead.followUpDate || '',
      notes: lead.notes || ''
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const saveLead = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      interestedPropertyId: form.interestedPropertyId ? Number(form.interestedPropertyId) : null,
      budget: form.budget === '' ? null : Number(form.budget),
      assignedAgentId: form.assignedAgentId ? Number(form.assignedAgentId) : null,
      propertyType: form.propertyType || null,
      followUpDate: form.followUpDate || null,
      alternativePhone: form.alternativePhone || null
    };
    const result = await submit(
      () => (editing ? leadsApi.update(editing.id, payload) : leadsApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Lead updated' : 'Lead created', `${form.customerName} saved successfully.`);
          setFormOpen(false);
          reload();
        }
      }
    );
    if (result && !editing) navigate(`/leads/${result.id}`);
  };

  const changeStatus = async (lead, status) => {
    try {
      await leadsApi.updateStatus(lead.id, { status, remarks: `Status changed to ${status} from the leads list.` });
      toast.success('Lead updated', `${lead.customerName} is now ${titleCase(status)}.`);
      reload();
    } catch (err) {
      toast.error('Could not update lead', err?.response?.data?.message);
    }
  };

  const assignLead = async () => {
    if (!assignTarget || !assignAgent) return;
    const result = await submit(() => leadsApi.assign(assignTarget.id, { agentId: Number(assignAgent) }), {
      onSuccess: () => {
        toast.success('Lead assigned', 'The selected agent will see this lead in their queue.');
        setAssignTarget(null);
        setAssignAgent('');
        reload();
      }
    });
    if (!result) toast.error('Could not assign lead');
  };

  const convertLead = async () => {
    if (!convertTarget) return;
    const result = await submit(() => leadsApi.convert(convertTarget.id, {}), {
      onSuccess: (customer) => {
        toast.success('Converted to customer', `${convertTarget.customerName} is now ${customer.customerCode}.`);
        setConvertTarget(null);
        reload();
      }
    });
    if (!result) toast.error('Could not convert lead');
  };

  const removeLead = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => leadsApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Lead deleted', `${deleteTarget.customerName} was removed.`);
        setDeleteTarget(null);
        reload();
      }
    });
    if (!result) toast.error('Could not delete lead');
  };

  const content = data?.content || [];
  const hasFilters =
    search || filters.status || filters.source || filters.priority || filters.agentId;

  return (
    <>
      <PageHeader
        title="Leads"
        subtitle="Capture enquiries, assign owners and convert buyers."
        breadcrumb={['Pipeline', 'Leads']}
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add lead
          </button>
        }
      />

      <div className="card">
        <div className="toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Name, phone, email or code…" className="search" />
          <select
            className="select"
            value={filters.status}
            onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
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
            value={filters.source}
            onChange={(event) => setFilters((prev) => ({ ...prev, source: event.target.value }))}
            aria-label="Filter by source"
          >
            <option value="">All sources</option>
            {SOURCES.map((source) => (
              <option key={source} value={source}>
                {LEAD_SOURCE_LABELS[source]}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={filters.priority}
            onChange={(event) => setFilters((prev) => ({ ...prev, priority: event.target.value }))}
            aria-label="Filter by priority"
          >
            <option value="">Any priority</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {titleCase(priority)}
              </option>
            ))}
          </select>
          {isAdmin ? (
            <select
              className="select"
              value={filters.agentId}
              onChange={(event) => setFilters((prev) => ({ ...prev, agentId: event.target.value }))}
              aria-label="Filter by agent"
            >
              <option value="">All agents</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.fullName}
                </option>
              ))}
            </select>
          ) : null}
          {hasFilters ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearch('');
                setFilters({ status: '', source: '', priority: '', agentId: '' });
              }}
            >
              Clear
            </button>
          ) : null}
        </div>

        {loading && !data ? (
          <LoadingState label="Loading leads…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !content.length ? (
          <EmptyState
            icon={Users}
            title={hasFilters ? 'No leads match those filters' : 'No leads yet'}
            message={hasFilters ? 'Try a broader search or clear the filters.' : 'Add your first enquiry to start the pipeline.'}
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={14} /> Add lead
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Interest</th>
                  <th>Budget</th>
                  <th>Source</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Follow-up</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {content.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <Link to={`/leads/${lead.id}`} className="cell-main">
                        {lead.customerName}
                      </Link>
                      <span className="cell-sub">
                        {lead.leadCode} · {lead.phone}
                      </span>
                    </td>
                    <td>
                      <span className="cell-main" style={{ fontWeight: 500, fontSize: '0.8rem' }}>
                        {lead.interestedPropertyTitle || (lead.propertyType ? PROPERTY_TYPE_LABELS[lead.propertyType] : '—')}
                      </span>
                      <span className="cell-sub">{lead.preferredLocation || 'No location'}</span>
                    </td>
                    <td className="nowrap">{priceShort(lead.budget)}</td>
                    <td className="tiny">{LEAD_SOURCE_LABELS[lead.leadSource] || titleCase(lead.leadSource)}</td>
                    <td className="tiny">{lead.assignedAgentName || <span className="muted">Unassigned</span>}</td>
                    <td>
                      <select
                        className="select"
                        style={{ height: 30, minWidth: 128, fontSize: '0.72rem' }}
                        value={lead.status}
                        onChange={(event) => changeStatus(lead, event.target.value)}
                        aria-label="Lead status"
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {titleCase(status)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="nowrap tiny">{lead.followUpDate ? formatDate(lead.followUpDate) : '—'}</td>
                    <td>
                      <div className="cell-actions">
                        <Link to={`/leads/${lead.id}`} className="btn btn-ghost btn-icon btn-sm" aria-label="Open lead">
                          <SearchIcon size={14} />
                        </Link>
                        {isAdmin ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => {
                              setAssignTarget(lead);
                              setAssignAgent(lead.assignedAgentId || '');
                            }}
                            aria-label="Assign lead"
                          >
                            <UserCheck size={14} />
                          </button>
                        ) : null}
                        {!lead.hasCustomer && lead.status !== 'CONVERTED' ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setConvertTarget(lead)}
                            aria-label="Convert lead"
                          >
                            <ArrowRightLeft size={14} />
                          </button>
                        ) : null}
                        {isAdmin ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setDeleteTarget(lead)}
                            aria-label="Delete lead"
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : null}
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

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit lead' : 'Add lead'}
        subtitle={editing ? `Updating ${editing.leadCode}` : 'Capture a new enquiry.'}
        size="wide"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="lead-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Create lead'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="lead-form" onSubmit={saveLead}>
          <div className="form-grid">
            <Field label="Customer name" required error={fieldErrors.customerName}>
              <input className="input" value={form.customerName} onChange={updateField('customerName')} required />
            </Field>
            <Field label="Phone" required error={fieldErrors.phone}>
              <input className="input" value={form.phone} onChange={updateField('phone')} placeholder="+91 98765 43210" required />
            </Field>
            <Field label="Email" error={fieldErrors.email}>
              <input className="input" type="email" value={form.email} onChange={updateField('email')} />
            </Field>
            <Field label="Alternative phone" error={fieldErrors.alternativePhone}>
              <input className="input" value={form.alternativePhone} onChange={updateField('alternativePhone')} />
            </Field>
            <Field label="Lead source" required>
              <select className="select" value={form.leadSource} onChange={updateField('leadSource')}>
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {LEAD_SOURCE_LABELS[source]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Priority">
              <select className="select" value={form.priority} onChange={updateField('priority')}>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {titleCase(priority)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Interested property">
              <select className="select" value={form.interestedPropertyId} onChange={updateField('interestedPropertyId')}>
                <option value="">No specific property</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title} — {property.city}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Property type">
              <select className="select" value={form.propertyType} onChange={updateField('propertyType')}>
                <option value="">Any type</option>
                {Object.entries(PROPERTY_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Budget (₹)">
              <input className="input" type="number" min="0" value={form.budget} onChange={updateField('budget')} />
            </Field>
            <Field label="Preferred location">
              <input className="input" value={form.preferredLocation} onChange={updateField('preferredLocation')} />
            </Field>
            <Field label="Assigned agent">
              <select
                className="select"
                value={form.assignedAgentId}
                onChange={updateField('assignedAgentId')}
              >
                <option value="">Unassigned</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.fullName} — {agent.designation}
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
            <Field label="Next follow-up date">
              <input
                className="input"
                type="date"
                value={form.followUpDate}
                min={todayISO()}
                onChange={updateField('followUpDate')}
              />
            </Field>
            <Field label="Notes" full>
              <textarea className="textarea" value={form.notes} onChange={updateField('notes')} rows={3} />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title="Assign lead"
        subtitle={assignTarget ? `${assignTarget.customerName} · ${assignTarget.leadCode}` : ''}
        size="narrow"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setAssignTarget(null)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={assignLead} disabled={busy || !assignAgent}>
              {busy ? <span className="spinner sm light" /> : null} Assign lead
            </button>
          </>
        }
      >
        <Field label="Sales agent" required>
          <select className="select" value={assignAgent} onChange={(event) => setAssignAgent(event.target.value)}>
            <option value="">Select an agent</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.fullName} — {agent.designation}
              </option>
            ))}
          </select>
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(convertTarget)}
        title="Convert to customer?"
        message={`${convertTarget?.customerName} will become a customer record and the lead will be marked CONVERTED.`}
        confirmLabel="Convert lead"
        busy={busy}
        onCancel={() => setConvertTarget(null)}
        onConfirm={convertLead}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete lead?"
        message={`This will permanently remove ${deleteTarget?.customerName} and their history.`}
        confirmLabel="Delete lead"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeLead}
      />
    </>
  );
}
