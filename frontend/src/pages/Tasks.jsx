import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react';
import { tasksApi } from '../api/tasks';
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
  SearchBox,
  StatusBadge
} from '../components/ui';
import { useDebounced } from '../hooks/useQuery';
import { formatDateTime, toInputDateTime, titleCase } from '../utils/format';

const STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

function buildEmpty() {
  const next = new Date();
  next.setDate(next.getDate() + 1);
  next.setHours(17, 0, 0, 0);
  return {
    title: '',
    description: '',
    assignedToId: '',
    dueDate: toInputDateTime(next),
    priority: 'MEDIUM',
    status: 'PENDING'
  };
}

export default function Tasks() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [page, setPage] = useState(0);
  const size = 10;
  const debounced = useDebounced(search);

  const [agents, setAgents] = useState([]);
  useEffect(() => {
    employeesApi.agents().then(setAgents).catch(() => setAgents([]));
  }, []);

  const query = useMemo(
    () => ({ q: debounced, ...filters, page, size, sortBy: 'dueDate', direction: 'asc' }),
    [debounced, filters, page]
  );
  const { data, loading, error, reload } = useQuery(() => tasksApi.list(query), [query]);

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

  const openEdit = (task) => {
    setEditing(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      assignedToId: task.assignedToId || '',
      dueDate: toInputDateTime(task.dueDate),
      priority: task.priority || 'MEDIUM',
      status: task.status || 'PENDING'
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      assignedToId: form.assignedToId ? Number(form.assignedToId) : null
    };
    const result = await submit(
      () => (editing ? tasksApi.update(editing.id, payload) : tasksApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Task updated' : 'Task created', form.title);
          setFormOpen(false);
          reload();
        }
      }
    );
    if (!result) toast.error('Could not save task');
  };

  const toggleComplete = async (task) => {
    const status = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await tasksApi.updateStatus(task.id, status);
      toast.success('Task updated', `Marked as ${titleCase(status)}.`);
      reload();
    } catch (err) {
      toast.error('Could not update task', err?.response?.data?.message);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => tasksApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Task deleted', 'The task was removed.');
        setDeleteTarget(null);
        reload();
      }
    });
    if (!result) toast.error('Could not delete task');
  };

  const content = data?.content || [];
  const pending = content.filter((task) => task.status !== 'COMPLETED' && task.status !== 'CANCELLED').length;

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle={`${pending} open task${pending === 1 ? '' : 's'} on this page.`}
        breadcrumb={['Workspace', 'Tasks']}
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> New task
          </button>
        }
      />

      <div className="card">
        <div className="toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search tasks…" className="search" />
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
        </div>

        {loading && !data ? (
          <LoadingState label="Loading tasks…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !content.length ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks"
            message="Create a task to keep the team accountable."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={14} /> New task
              </button>
            }
          />
        ) : (
          <div className="card-body" style={{ padding: '10px 0' }}>
            <ul>
              {content.map((task) => {
                const done = task.status === 'COMPLETED';
                return (
                  <li
                    key={task.id}
                    style={{
                      display: 'flex',
                      gap: 12,
                      padding: '13px 20px',
                      borderBottom: '1px solid var(--border)',
                      alignItems: 'flex-start'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleComplete(task)}
                      aria-label={done ? 'Reopen task' : 'Complete task'}
                      style={{
                        border: 'none',
                        background: 'none',
                        cursor: 'pointer',
                        color: done ? 'var(--success)' : 'var(--muted-light)',
                        marginTop: 1,
                        padding: 0
                      }}
                    >
                      {done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                    </button>
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="flex justify-between gap-2 wrap">
                        <strong
                          style={{
                            fontSize: '0.86rem',
                            textDecoration: done ? 'line-through' : 'none',
                            color: done ? 'var(--muted)' : 'var(--text)'
                          }}
                        >
                          {task.title}
                        </strong>
                        <div className="flex gap-1">
                          <StatusBadge value={task.priority} />
                          <StatusBadge value={task.status} />
                        </div>
                      </div>
                      {task.description ? <p className="tiny muted mt-1">{task.description}</p> : null}
                      <div className="flex wrap gap-3 tiny muted mt-1">
                        <span className="flex items-center gap-1">
                          <Clock size={12} /> Due {formatDateTime(task.dueDate)}
                        </span>
                        <span>{task.assignedToName || 'Unassigned'}</span>
                        {task.overdue && !done ? <span className="badge badge-red plain">Overdue</span> : null}
                      </div>
                    </div>
                    <div className="cell-actions">
                      <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(task)} aria-label="Edit task">
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setDeleteTarget(task)} aria-label="Delete task">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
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
        title={editing ? 'Edit task' : 'New task'}
        subtitle="Assign it to a teammate and set a due date."
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="task-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Create task'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="task-form" onSubmit={save}>
          <div className="form-grid">
            <Field label="Title" required error={fieldErrors.title} full>
              <input className="input" value={form.title} onChange={updateField('title')} required />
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
            <Field label="Due date &amp; time" required error={fieldErrors.dueDate}>
              <input className="input" type="datetime-local" value={form.dueDate} onChange={updateField('dueDate')} required />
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
            <Field label="Status">
              <select className="select" value={form.status} onChange={updateField('status')}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {titleCase(status)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Description" full>
              <textarea className="textarea" value={form.description} onChange={updateField('description')} rows={3} />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task?"
        message={`"${deleteTarget?.title}" will be removed permanently.`}
        confirmLabel="Delete task"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </>
  );
}
