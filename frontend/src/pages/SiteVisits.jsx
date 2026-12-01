import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { siteVisitsApi } from '../api/siteVisits';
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
import { formatDateTime, toInputDateTime, titleCase } from '../utils/format';

const STATUSES = ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'];

const EMPTY = {
  customerId: '',
  propertyId: '',
  agentId: '',
  visitDate: toInputDateTime(new Date(Date.now() + 86400000)),
  remarks: '',
  status: 'SCHEDULED',
  feedback: '',
  rating: ''
};

export default function SiteVisits() {
  const toast = useToast();
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState({ status: '' });
  const size = 10;

  const [customers, setCustomers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);

  useEffect(() => {
    customersApi.list({ size: 100, sortBy: 'fullName', direction: 'asc' }).then((r) => setCustomers(r?.content || [])).catch(() => setCustomers([]));
    propertiesApi.list({ size: 100 }).then((r) => setProperties(r?.content || [])).catch(() => setProperties([]));
    employeesApi.agents().then(setAgents).catch(() => setAgents([]));
  }, []);

  const query = useMemo(() => ({ ...filters, page, size, sortBy: 'visitDate', direction: 'desc' }), [filters, page]);
  const { data, loading, error, reload } = useQuery(() => siteVisitsApi.list(query), [query]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { busy, error: formError, fieldErrors, submit } = useSubmit();

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, visitDate: toInputDateTime(new Date(Date.now() + 86400000)) });
    setFormOpen(true);
  };

  const openEdit = (visit) => {
    setEditing(visit);
    setForm({
      customerId: visit.customerId || '',
      propertyId: visit.propertyId || '',
      agentId: visit.agentId || '',
      visitDate: toInputDateTime(visit.visitDate),
      remarks: visit.remarks || '',
      status: visit.status || 'SCHEDULED',
      feedback: visit.feedback || '',
      rating: visit.rating || ''
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    const payload = {
      customerId: Number(form.customerId),
      propertyId: Number(form.propertyId),
      agentId: form.agentId ? Number(form.agentId) : null,
      visitDate: form.visitDate,
      remarks: form.remarks || null,
      status: form.status,
      feedback: form.feedback || null,
      rating: form.rating === '' ? null : Number(form.rating)
    };
    const result = await submit(
      () => (editing ? siteVisitsApi.update(editing.id, payload) : siteVisitsApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Site visit updated' : 'Site visit scheduled', 'The visit has been saved.');
          setFormOpen(false);
          reload();
        }
      }
    );
    if (!result) toast.error('Could not save site visit');
  };

  const changeStatus = async (visit, status) => {
    try {
      await siteVisitsApi.updateStatus(visit.id, { status });
      toast.success('Visit updated', `Marked as ${titleCase(status)}.`);
      reload();
    } catch (err) {
      toast.error('Could not update visit', err?.response?.data?.message);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => siteVisitsApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Visit deleted', 'The site visit was removed.');
        setDeleteTarget(null);
        reload();
      }
    });
    if (!result) toast.error('Could not delete visit');
  };

  const content = data?.content || [];

  return (
    <>
      <PageHeader
        title="Site Visits"
        subtitle="Schedule property tours, log feedback and track outcomes."
        breadcrumb={['Pipeline', 'Site Visits']}
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Schedule visit
          </button>
        }
      />

      <div className="card">
        <div className="toolbar">
          <select
            className="select"
            value={filters.status}
            onChange={(event) => {
              setFilters({ status: event.target.value });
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
        </div>

        {loading && !data ? (
          <LoadingState label="Loading site visits…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !content.length ? (
          <EmptyState
            icon={CalendarCheck}
            title="No site visits"
            message="Schedule a visit to a property for a customer."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={14} /> Schedule visit
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Visit</th>
                  <th>Property</th>
                  <th>Agent</th>
                  <th>Date</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {content.map((visit) => (
                  <tr key={visit.id}>
                    <td>
                      <Link to={`/customers/${visit.customerId}`} className="cell-main">
                        {visit.customerName}
                      </Link>
                      <span className="cell-sub">
                        {visit.visitCode} · {visit.customerPhone}
                      </span>
                    </td>
                    <td>
                      <Link to={`/properties/${visit.propertyId}`} className="cell-main" style={{ fontWeight: 500 }}>
                        {visit.propertyTitle}
                      </Link>
                      <span className="cell-sub">{visit.propertyCode}</span>
                    </td>
                    <td className="tiny">{visit.agentName || <span className="muted">Unassigned</span>}</td>
                    <td className="nowrap tiny">{formatDateTime(visit.visitDate)}</td>
                    <td>
                      {visit.rating ? (
                        <span className="flex items-center gap-1 tiny strong">
                          <Star size={12} style={{ color: '#D97706', fill: '#D97706' }} /> {visit.rating}
                        </span>
                      ) : (
                        <span className="muted tiny">—</span>
                      )}
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ height: 30, minWidth: 122, fontSize: '0.73rem' }}
                        value={visit.status}
                        onChange={(event) => changeStatus(visit, event.target.value)}
                        aria-label="Visit status"
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {titleCase(status)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="cell-actions">
                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(visit)} aria-label="Edit visit">
                          <Pencil size={14} />
                        </button>
                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteTarget(visit)} aria-label="Delete visit">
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

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit site visit' : 'Schedule site visit'}
        subtitle={editing ? editing.visitCode : 'Pick a customer and a property.'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="visit-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Schedule visit'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="visit-form" onSubmit={save}>
          <div className="form-grid">
            <Field label="Customer" required error={fieldErrors.customerId}>
              <select className="select" value={form.customerId} onChange={updateField('customerId')} required>
                <option value="">Select customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.fullName} — {customer.customerCode}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Property" required error={fieldErrors.propertyId}>
              <select className="select" value={form.propertyId} onChange={updateField('propertyId')} required>
                <option value="">Select property</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title} — {property.city}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Agent">
              <select className="select" value={form.agentId} onChange={updateField('agentId')}>
                <option value="">Unassigned</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.fullName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Visit date &amp; time" required error={fieldErrors.visitDate}>
              <input className="input" type="datetime-local" value={form.visitDate} onChange={updateField('visitDate')} required />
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
            <Field label="Rating (1–5)">
              <select className="select" value={form.rating} onChange={updateField('rating')}>
                <option value="">Not rated</option>
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value} star{value > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Remarks" full>
              <textarea className="textarea" value={form.remarks} onChange={updateField('remarks')} rows={2} />
            </Field>
            <Field label="Customer feedback" full>
              <textarea className="textarea" value={form.feedback} onChange={updateField('feedback')} rows={2} />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete site visit?"
        message={`This will remove the visit for ${deleteTarget?.customerName}.`}
        confirmLabel="Delete visit"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </>
  );
}
