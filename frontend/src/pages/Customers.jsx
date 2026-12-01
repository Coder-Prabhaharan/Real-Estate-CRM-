import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Contact, Pencil, Plus, Trash2 } from 'lucide-react';
import { customersApi } from '../api/customers';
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
import { formatDate, priceShort, titleCase } from '../utils/format';

const TYPES = ['BUYER', 'SELLER', 'TENANT', 'LANDLORD'];
const STATUSES = ['ACTIVE', 'INACTIVE', 'CONVERTED'];

const EMPTY = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  customerType: 'BUYER',
  interestedPropertyId: '',
  budget: '',
  assignedAgentId: '',
  status: 'ACTIVE',
  notes: ''
};

export default function Customers() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ type: '', status: '', city: '' });
  const [page, setPage] = useState(0);
  const size = 10;
  const debounced = useDebounced(search);

  const [agents, setAgents] = useState([]);
  const [properties, setProperties] = useState([]);

  useEffect(() => {
    employeesApi.agents().then(setAgents).catch(() => setAgents([]));
    propertiesApi.list({ size: 100 }).then((result) => setProperties(result?.content || [])).catch(() => setProperties([]));
  }, []);

  const query = useMemo(
    () => ({ q: debounced, ...filters, page, size, sortBy: 'createdAt', direction: 'desc' }),
    [debounced, filters, page]
  );
  const { data, loading, error, reload } = useQuery(() => customersApi.list(query), [query]);

  useEffect(() => {
    setPage(0);
  }, [debounced, filters]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { busy, error: formError, fieldErrors, submit } = useSubmit();

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormOpen(true);
  };

  const openEdit = (customer) => {
    setEditing(customer);
    setForm({
      fullName: customer.fullName || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
      city: customer.city || '',
      customerType: customer.customerType || 'BUYER',
      interestedPropertyId: customer.interestedPropertyId || '',
      budget: customer.budget ?? '',
      assignedAgentId: customer.assignedAgentId || '',
      status: customer.status || 'ACTIVE',
      notes: customer.notes || ''
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      interestedPropertyId: form.interestedPropertyId ? Number(form.interestedPropertyId) : null,
      budget: form.budget === '' ? null : Number(form.budget),
      assignedAgentId: form.assignedAgentId ? Number(form.assignedAgentId) : null
    };
    const result = await submit(
      () => (editing ? customersApi.update(editing.id, payload) : customersApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Customer updated' : 'Customer created', `${form.fullName} saved successfully.`);
          setFormOpen(false);
          reload();
        }
      }
    );
    if (result && !editing) navigate(`/customers/${result.id}`);
  };

  const changeStatus = async (customer, status) => {
    try {
      await customersApi.updateStatus(customer.id, status);
      toast.success('Status updated', `${customer.fullName} is now ${status.toLowerCase()}.`);
      reload();
    } catch (err) {
      toast.error('Could not update status', err?.response?.data?.message);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => customersApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Customer deleted', `${deleteTarget.fullName} was removed.`);
        setDeleteTarget(null);
        reload();
      }
    });
    if (!result) toast.error('Could not delete customer');
  };

  const content = data?.content || [];

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle="Your converted buyers, sellers, tenants and landlords."
        breadcrumb={['Pipeline', 'Customers']}
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add customer
          </button>
        }
      />

      <div className="card">
        <div className="toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Name, email, phone or code…" className="search" />
          <select className="select" value={filters.type} onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))} aria-label="Filter by type">
            <option value="">All types</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {titleCase(type)}
              </option>
            ))}
          </select>
          <select className="select" value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {titleCase(status)}
              </option>
            ))}
          </select>
          <input
            className="input"
            placeholder="City"
            value={filters.city}
            onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))}
            aria-label="Filter by city"
          />
        </div>

        {loading && !data ? (
          <LoadingState label="Loading customers…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !content.length ? (
          <EmptyState
            icon={Contact}
            title="No customers found"
            message="Convert a lead or add a customer manually to get started."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={14} /> Add customer
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>City</th>
                  <th>Budget</th>
                  <th>Agent</th>
                  <th>Deals</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {content.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <Link to={`/customers/${customer.id}`} className="cell-main">
                        {customer.fullName}
                      </Link>
                      <span className="cell-sub">
                        {customer.customerCode} · {customer.phone}
                      </span>
                    </td>
                    <td className="tiny">{titleCase(customer.customerType)}</td>
                    <td>{customer.city || '—'}</td>
                    <td className="nowrap">{priceShort(customer.budget)}</td>
                    <td className="tiny">{customer.assignedAgentName || <span className="muted">Unassigned</span>}</td>
                    <td>{customer.dealCount}</td>
                    <td>
                      {isAdmin ? (
                        <select
                          className="select"
                          style={{ height: 30, minWidth: 110, fontSize: '0.74rem' }}
                          value={customer.status}
                          onChange={(event) => changeStatus(customer, event.target.value)}
                          aria-label="Customer status"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {titleCase(status)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge value={customer.status} />
                      )}
                    </td>
                    <td>
                      <div className="cell-actions">
                        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(customer)} aria-label="Edit customer">
                          <Pencil size={14} />
                        </button>
                        {isAdmin ? (
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteTarget(customer)} aria-label="Delete customer">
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
        title={editing ? 'Edit customer' : 'Add customer'}
        subtitle={editing ? `Updating ${editing.customerCode}` : 'Create a customer record manually.'}
        size="wide"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="customer-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Create customer'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="customer-form" onSubmit={save}>
          <div className="form-grid">
            <Field label="Full name" required error={fieldErrors.fullName}>
              <input className="input" value={form.fullName} onChange={updateField('fullName')} required />
            </Field>
            <Field label="Phone" required error={fieldErrors.phone}>
              <input className="input" value={form.phone} onChange={updateField('phone')} required />
            </Field>
            <Field label="Email" error={fieldErrors.email}>
              <input className="input" type="email" value={form.email} onChange={updateField('email')} />
            </Field>
            <Field label="Customer type" required>
              <select className="select" value={form.customerType} onChange={updateField('customerType')}>
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {titleCase(type)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="City">
              <input className="input" value={form.city} onChange={updateField('city')} />
            </Field>
            <Field label="Budget (₹)">
              <input className="input" type="number" min="0" value={form.budget} onChange={updateField('budget')} />
            </Field>
            <Field label="Interested property">
              <select className="select" value={form.interestedPropertyId} onChange={updateField('interestedPropertyId')}>
                <option value="">None</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title} — {property.city}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Assigned agent">
              <select className="select" value={form.assignedAgentId} onChange={updateField('assignedAgentId')}>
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
            <Field label="Address" full>
              <input className="input" value={form.address} onChange={updateField('address')} />
            </Field>
            <Field label="Notes" full>
              <textarea className="textarea" value={form.notes} onChange={updateField('notes')} rows={3} />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete customer?"
        message={`This will permanently remove ${deleteTarget?.fullName}. Linked deals or visits may prevent deletion.`}
        confirmLabel="Delete customer"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </>
  );
}
