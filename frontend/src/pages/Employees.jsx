import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, TrendingUp, UserCog } from 'lucide-react';
import { employeesApi } from '../api/employees';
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
import { formatCurrency, formatDate, priceShort, titleCase } from '../utils/format';

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'SALES_AGENT'];
const STATUSES = ['ACTIVE', 'INACTIVE'];
const DEPARTMENTS = ['Sales', 'Marketing', 'Operations', 'Finance', 'Management'];

function buildEmpty() {
  return {
    fullName: '',
    email: '',
    phone: '',
    designation: 'Sales Agent',
    department: 'Sales',
    dateOfBirth: '',
    dateOfJoining: '',
    address: '',
    salary: '',
    status: 'ACTIVE',
    role: 'SALES_AGENT',
    password: ''
  };
}

export default function Employees() {
  const { isSuperAdmin } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: '', department: '' });
  const [page, setPage] = useState(0);
  const size = 10;
  const debounced = useDebounced(search);

  const query = useMemo(
    () => ({ q: debounced, ...filters, page, size, sortBy: 'createdAt', direction: 'desc' }),
    [debounced, filters, page]
  );
  const { data, loading, error, reload } = useQuery(() => employeesApi.list(query), [query]);
  const performance = useQuery(() => employeesApi.performance(), []);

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

  const openEdit = (employee) => {
    setEditing(employee);
    setForm({
      fullName: employee.fullName || '',
      email: employee.email || '',
      phone: employee.phone || '',
      designation: employee.designation || '',
      department: employee.department || '',
      dateOfBirth: employee.dateOfBirth || '',
      dateOfJoining: employee.dateOfJoining || '',
      address: employee.address || '',
      salary: employee.salary ?? '',
      status: employee.status || 'ACTIVE',
      role: employee.role || 'SALES_AGENT',
      password: ''
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      dateOfBirth: form.dateOfBirth || null,
      dateOfJoining: form.dateOfJoining || null,
      salary: form.salary === '' ? null : Number(form.salary),
      password: form.password || null
    };
    if (editing) delete payload.password;
    const result = await submit(
      () => (editing ? employeesApi.update(editing.id, payload) : employeesApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Employee updated' : 'Employee created', `${form.fullName} saved successfully.`);
          setFormOpen(false);
          reload();
          performance.reload();
        }
      }
    );
    if (!result) toast.error('Could not save employee');
  };

  const changeStatus = async (employee, status) => {
    try {
      await employeesApi.updateStatus(employee.id, status);
      toast.success('Status updated', `${employee.fullName} is now ${status.toLowerCase()}.`);
      reload();
    } catch (err) {
      toast.error('Could not update status', err?.response?.data?.message);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => employeesApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Employee deleted', `${deleteTarget.fullName} was removed.`);
        setDeleteTarget(null);
        reload();
        performance.reload();
      }
    });
    if (!result) toast.error('Could not delete employee. They may still own leads or deals.');
  };

  const content = data?.content || [];
  const perf = performance.data || [];
  const byEmployee = new Map(perf.map((item) => [item.employeeId, item]));

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle="Manage your team, roles, access and performance."
        breadcrumb={['Insights', 'Employees']}
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add employee
          </button>
        }
      />

      <div className="card mb-4">
        <div className="card-head">
          <div>
            <div className="section-title">
              <TrendingUp size={16} /> Agent performance
            </div>
            <p className="tiny muted">Conversion, visits and revenue for the last 30 days.</p>
          </div>
        </div>
        <div className="card-body">
          {performance.loading && !perf.length ? (
            <LoadingState label="Loading performance…" />
          ) : !perf.length ? (
            <EmptyState title="No performance data" message="Performance appears once agents have leads and deals." />
          ) : (
            <div className="table-wrap">
              <table className="data no-min">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Leads</th>
                    <th>Converted</th>
                    <th>Visits</th>
                    <th>Deals won</th>
                    <th>Conversion</th>
                    <th className="text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {perf.map((item) => (
                    <tr key={item.employeeId}>
                      <td>
                        <span className="cell-main">{item.employeeName}</span>
                        <span className="cell-sub">
                          {item.employeeCode} · {item.designation}
                        </span>
                      </td>
                      <td>{item.totalLeads}</td>
                      <td>{item.convertedLeads}</td>
                      <td>{item.siteVisits}</td>
                      <td>{item.dealsWon}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="tiny strong">{item.conversionRate}%</span>
                          <span className="progress" style={{ width: 54, height: 6 }}>
                            <span style={{ width: `${Math.min(item.conversionRate, 100)}%` }} />
                          </span>
                        </div>
                      </td>
                      <td className="text-right nowrap strong">{priceShort(item.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Name, code, email…" className="search" />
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
            value={filters.department}
            onChange={(event) => setFilters((prev) => ({ ...prev, department: event.target.value }))}
            aria-label="Filter by department"
          >
            <option value="">All departments</option>
            {DEPARTMENTS.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </div>

        {loading && !data ? (
          <LoadingState label="Loading employees…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !content.length ? (
          <EmptyState icon={UserCog} title="No employees" message="Add your first team member." />
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Joined</th>
                  <th>Open leads</th>
                  <th>Closed deals</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {content.map((employee) => {
                  const stat = byEmployee.get(employee.id);
                  return (
                    <tr key={employee.id}>
                      <td>
                        <span className="cell-main">{employee.fullName}</span>
                        <span className="cell-sub">
                          {employee.employeeCode} · {employee.email}
                        </span>
                      </td>
                      <td>
                        <StatusBadge value={employee.role} />
                      </td>
                      <td className="tiny">
                        {employee.department}
                        <span className="cell-sub">{employee.designation}</span>
                      </td>
                      <td className="tiny nowrap">{employee.dateOfJoining ? formatDate(employee.dateOfJoining) : '—'}</td>
                      <td>{stat ? stat.totalLeads - stat.convertedLeads : employee.assignedLeads}</td>
                      <td>{employee.closedDeals}</td>
                      <td>
                        <select
                          className="select"
                          style={{ height: 30, minWidth: 104, fontSize: '0.74rem' }}
                          value={employee.status}
                          onChange={(event) => changeStatus(employee, event.target.value)}
                          aria-label="Employee status"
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
                          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(employee)} aria-label="Edit employee">
                            <Pencil size={14} />
                          </button>
                          {isSuperAdmin ? (
                            <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteTarget(employee)} aria-label="Delete employee">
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
        title={editing ? 'Edit employee' : 'Add employee'}
        subtitle={editing ? editing.employeeCode : 'Create a login and employee record in one step.'}
        size="wide"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="employee-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Create employee'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="employee-form" onSubmit={save}>
          <div className="form-grid">
            <Field label="Full name" required error={fieldErrors.fullName}>
              <input className="input" value={form.fullName} onChange={updateField('fullName')} required />
            </Field>
            <Field label="Email" required error={fieldErrors.email}>
              <input className="input" type="email" value={form.email} onChange={updateField('email')} required />
            </Field>
            <Field label="Phone" required error={fieldErrors.phone}>
              <input className="input" value={form.phone} onChange={updateField('phone')} required />
            </Field>
            <Field label="Role" required>
              <select className="select" value={form.role} onChange={updateField('role')}>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {titleCase(role)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Designation" required error={fieldErrors.designation}>
              <input className="input" value={form.designation} onChange={updateField('designation')} required />
            </Field>
            <Field label="Department" required>
              <select className="select" value={form.department} onChange={updateField('department')}>
                {DEPARTMENTS.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date of joining">
              <input className="input" type="date" value={form.dateOfJoining} onChange={updateField('dateOfJoining')} />
            </Field>
            <Field label="Date of birth">
              <input className="input" type="date" value={form.dateOfBirth} onChange={updateField('dateOfBirth')} />
            </Field>
            <Field label="Salary (₹)">
              <input className="input" type="number" min="0" value={form.salary} onChange={updateField('salary')} />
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
            {!editing ? (
              <Field label="Temporary password" required error={fieldErrors.password} hint="Minimum 8 characters. Shared with the employee.">
                <input
                  className="input"
                  type="text"
                  value={form.password}
                  onChange={updateField('password')}
                  placeholder="e.g. Agent@123"
                  minLength={8}
                  required
                />
              </Field>
            ) : null}
            <Field label="Address" full>
              <input className="input" value={form.address} onChange={updateField('address')} />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete employee?"
        message={`${deleteTarget?.fullName} will lose access. Employees with assigned leads or deals cannot be deleted.`}
        confirmLabel="Delete employee"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </>
  );
}
