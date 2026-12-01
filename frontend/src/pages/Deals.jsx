import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Handshake, Pencil, Plus, Trash2 } from 'lucide-react';
import { dealsApi } from '../api/deals';
import { customersApi } from '../api/customers';
import { propertiesApi } from '../api/properties';
import { employeesApi } from '../api/employees';
import { useAuth } from '../context/AuthContext';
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
  SearchBox,
  StatusBadge
} from '../components/ui';
import { useDebounced } from '../hooks/useQuery';
import { formatDate, priceShort, titleCase, todayISO } from '../utils/format';

const STATUSES = ['NEW', 'NEGOTIATION', 'AGREEMENT', 'CLOSED_WON', 'CLOSED_LOST'];

function buildEmpty() {
  return {
    title: '',
    customerId: '',
    propertyId: '',
    agentId: '',
    dealValue: '',
    advancePayment: '',
    status: 'NEW',
    expectedCloseDate: '',
    notes: ''
  };
}

export default function Deals() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: '' });
  const [page, setPage] = useState(0);
  const size = 10;
  const debounced = useDebounced(search);

  const [customers, setCustomers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);

  useEffect(() => {
    customersApi.list({ size: 100, sortBy: 'fullName', direction: 'asc' }).then((r) => setCustomers(r?.content || [])).catch(() => setCustomers([]));
    propertiesApi.list({ size: 100 }).then((r) => setProperties(r?.content || [])).catch(() => setProperties([]));
    employeesApi.agents().then(setAgents).catch(() => setAgents([]));
  }, []);

  const query = useMemo(
    () => ({ q: debounced, ...filters, page, size, sortBy: 'createdAt', direction: 'desc' }),
    [debounced, filters, page]
  );
  const { data, loading, error, reload } = useQuery(() => dealsApi.list(query), [query]);

  useEffect(() => {
    setPage(0);
  }, [debounced, filters]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(buildEmpty());
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { busy, error: formError, fieldErrors, submit } = useSubmit();

  const openCreate = () => {
    setEditing(null);
    setForm(buildEmpty());
    setFormOpen(true);
  };

  const openEdit = (deal) => {
    setEditing(deal);
    setForm({
      title: deal.title || '',
      customerId: deal.customerId || '',
      propertyId: deal.propertyId || '',
      agentId: deal.agentId || '',
      dealValue: deal.dealValue ?? '',
      advancePayment: deal.advancePayment ?? '',
      status: deal.status || 'NEW',
      expectedCloseDate: deal.expectedCloseDate || '',
      notes: deal.notes || ''
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    const payload = {
      title: form.title,
      customerId: Number(form.customerId),
      propertyId: Number(form.propertyId),
      agentId: form.agentId ? Number(form.agentId) : null,
      dealValue: Number(form.dealValue),
      advancePayment: form.advancePayment === '' ? 0 : Number(form.advancePayment),
      status: form.status,
      expectedCloseDate: form.expectedCloseDate || null,
      notes: form.notes || null
    };
    const result = await submit(
      () => (editing ? dealsApi.update(editing.id, payload) : dealsApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Deal updated' : 'Deal created', form.title);
          setFormOpen(false);
          reload();
        }
      }
    );
    if (result && !editing) navigate(`/deals/${result.id}`);
  };

  const changeStatus = async (deal, status) => {
    try {
      await dealsApi.updateStatus(deal.id, { status });
      toast.success('Deal updated', `${deal.dealCode} is now ${titleCase(status)}.`);
      reload();
    } catch (err) {
      toast.error('Could not update deal', err?.response?.data?.message);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => dealsApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Deal deleted', 'The deal was removed.');
        setDeleteTarget(null);
        reload();
      }
    });
    if (!result) toast.error('Could not delete deal');
  };

  const content = data?.content || [];

  return (
    <>
      <PageHeader
        title="Deals"
        subtitle="Track negotiations, agreements, payments and closures."
        breadcrumb={['Workspace', 'Deals']}
        actions={
          isAdmin ? (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Create deal
            </button>
          ) : null
        }
      />

      <div className="card">
        <div className="toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Deal code, title or customer…" className="search" />
          <select
            className="select"
            value={filters.status}
            onChange={(event) => setFilters({ status: event.target.value })}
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
          <LoadingState label="Loading deals…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !content.length ? (
          <EmptyState
            icon={Handshake}
            title="No deals"
            message={isAdmin ? 'Create a deal to start tracking a transaction.' : 'Deals created by your team will appear here.'}
            action={
              isAdmin ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  <Plus size={14} /> Create deal
                </button>
              ) : null
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Deal</th>
                  <th>Customer</th>
                  <th>Property</th>
                  <th>Value</th>
                  <th>Collected</th>
                  <th>Closing</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {content.map((deal) => {
                  const progress = deal.dealValue ? Math.min((Number(deal.collectedAmount) / Number(deal.dealValue)) * 100, 100) : 0;
                  return (
                    <tr key={deal.id}>
                      <td>
                        <Link to={`/deals/${deal.id}`} className="cell-main">
                          {deal.title}
                        </Link>
                        <span className="cell-sub">{deal.dealCode}</span>
                      </td>
                      <td className="tiny">
                        <Link to={`/customers/${deal.customerId}`} className="link-btn">
                          {deal.customerName}
                        </Link>
                      </td>
                      <td className="tiny">
                        <Link to={`/properties/${deal.propertyId}`} className="link-btn">
                          {deal.propertyTitle}
                        </Link>
                      </td>
                      <td className="nowrap">{priceShort(deal.dealValue)}</td>
                      <td style={{ minWidth: 120 }}>
                        <span className="tiny strong">{priceShort(deal.collectedAmount)}</span>
                        <div className="progress mt-1">
                          <span style={{ width: `${progress}%` }} />
                        </div>
                      </td>
                      <td className="nowrap tiny">{deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : '—'}</td>
                      <td>
                        <select
                          className="select"
                          style={{ height: 30, minWidth: 122, fontSize: '0.73rem' }}
                          value={deal.status}
                          onChange={(event) => changeStatus(deal, event.target.value)}
                          aria-label="Deal status"
                          disabled={!isAdmin && deal.status === 'CLOSED_WON'}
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
                          {isAdmin ? (
                            <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(deal)} aria-label="Edit deal">
                              <Pencil size={14} />
                            </button>
                          ) : null}
                          {isAdmin ? (
                            <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteTarget(deal)} aria-label="Delete deal">
                              <Trash2 size={14} />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
        title={editing ? 'Edit deal' : 'Create deal'}
        subtitle={editing ? editing.dealCode : 'Link a customer to a property and set the value.'}
        size="wide"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="deal-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Create deal'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="deal-form" onSubmit={save}>
          <div className="form-grid">
            <Field label="Deal title" required error={fieldErrors.title} full>
              <input className="input" value={form.title} onChange={updateField('title')} placeholder="e.g. Lakeview 3BHK — Jane Doe" required />
            </Field>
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
            <Field label="Deal value (₹)" required error={fieldErrors.dealValue}>
              <input className="input" type="number" min="1" value={form.dealValue} onChange={updateField('dealValue')} required />
            </Field>
            <Field label="Advance payment (₹)">
              <input className="input" type="number" min="0" value={form.advancePayment} onChange={updateField('advancePayment')} />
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
            <Field label="Status">
              <select className="select" value={form.status} onChange={updateField('status')}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {titleCase(status)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Expected close date">
              <input
                className="input"
                type="date"
                value={form.expectedCloseDate}
                min={todayISO()}
                onChange={updateField('expectedCloseDate')}
              />
            </Field>
            <Field label="Notes" full>
              <textarea className="textarea" value={form.notes} onChange={updateField('notes')} rows={3} />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete deal?"
        message={`${deleteTarget?.dealCode} and its payment history will be removed. This cannot be undone.`}
        confirmLabel="Delete deal"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </>
  );
}
