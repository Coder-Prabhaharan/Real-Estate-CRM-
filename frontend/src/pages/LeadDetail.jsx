import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  StickyNote,
  Trash2,
  UserCheck,
  Wallet
} from 'lucide-react';
import { leadsApi } from '../api/leads';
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
  StatusBadge
} from '../components/ui';
import { LEAD_SOURCE_LABELS, PROPERTY_TYPE_LABELS } from '../utils/constants';
import { formatDateTime, priceShort, relativeTime, titleCase } from '../utils/format';

const STATUSES = ['NEW', 'CONTACTED', 'INTERESTED', 'SITE_VISIT_SCHEDULED', 'NEGOTIATION', 'CONVERTED', 'LOST'];

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const { busy, submit } = useSubmit();

  const { data, loading, error, reload } = useQuery(() => leadsApi.get(id), [id]);
  const [agents, setAgents] = useState([]);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusForm, setStatusForm] = useState({ status: '', remarks: '' });
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignAgent, setAssignAgent] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState('');
  const [convertOpen, setConvertOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useQuery(() => employeesApi.agents().then(setAgents), []);

  const lead = data?.lead;
  const history = data?.history || [];
  const followUps = data?.followUps || [];

  const changeStatus = async (event) => {
    event.preventDefault();
    const result = await submit(() => leadsApi.updateStatus(id, statusForm), {
      onSuccess: () => {
        toast.success('Status updated', `Lead moved to ${titleCase(statusForm.status)}.`);
        setStatusOpen(false);
        reload();
      }
    });
    if (!result) toast.error('Could not update status');
  };

  const assign = async () => {
    if (!assignAgent) return;
    const result = await submit(() => leadsApi.assign(id, { agentId: Number(assignAgent) }), {
      onSuccess: () => {
        toast.success('Lead assigned', 'The agent has been notified.');
        setAssignOpen(false);
        reload();
      }
    });
    if (!result) toast.error('Could not assign lead');
  };

  const addNote = async (event) => {
    event.preventDefault();
    const result = await submit(() => leadsApi.addNote(id, note), {
      onSuccess: () => {
        toast.success('Note added', 'The note was appended to the lead history.');
        setNote('');
        setNoteOpen(false);
        reload();
      }
    });
    if (!result) toast.error('Could not add note');
  };

  const convert = async () => {
    const result = await submit(() => leadsApi.convert(id, {}), {
      onSuccess: (customer) => {
        toast.success('Converted to customer', `${customer.fullName} is now ${customer.customerCode}.`);
        setConvertOpen(false);
        navigate(`/customers/${customer.id}`);
      }
    });
    if (!result) toast.error('Could not convert lead');
  };

  const remove = async () => {
    const result = await submit(() => leadsApi.remove(id), {
      onSuccess: () => {
        toast.success('Lead deleted', 'The lead was removed.');
        navigate('/leads', { replace: true });
      }
    });
    if (!result) toast.error('Could not delete lead');
  };

  if (loading && !data) {
    return (
      <div className="card">
        <LoadingState label="Loading lead…" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="card">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!lead) return null;

  return (
    <>
      <PageHeader
        title={lead.customerName}
        subtitle={`${lead.leadCode} · ${LEAD_SOURCE_LABELS[lead.leadSource] || lead.leadSource} · Created ${relativeTime(lead.createdAt)}`}
        breadcrumb={[<Link key="leads" to="/leads" style={{ color: 'inherit' }}>Leads</Link>, lead.leadCode]}
        actions={
          <>
            <Link to="/leads" className="btn btn-secondary">
              <ArrowLeft size={16} /> Back
            </Link>
            {!lead.hasCustomer && lead.status !== 'CONVERTED' ? (
              <button type="button" className="btn btn-primary" onClick={() => setConvertOpen(true)}>
                <ArrowRightLeft size={16} /> Convert to customer
              </button>
            ) : lead.hasCustomer ? (
              <span className="badge badge-green plain">Converted</span>
            ) : null}
          </>
        }
      />

      <div className="detail-grid">
        <div className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">Lead details</div>
              <div className="flex gap-2">
                <StatusBadge value={lead.priority} label={`${titleCase(lead.priority)} priority`} />
                <StatusBadge value={lead.status} />
              </div>
            </div>
            <div className="card-body">
              <div className="kv">
                <div className="kv-item">
                  <span>Phone</span>
                  <strong>
                    <a href={`tel:${lead.phone}`}>{lead.phone}</a>
                  </strong>
                </div>
                <div className="kv-item">
                  <span>Email</span>
                  <strong className="truncate">{lead.email || '—'}</strong>
                </div>
                <div className="kv-item">
                  <span>Budget</span>
                  <strong>{priceShort(lead.budget)}</strong>
                </div>
                <div className="kv-item">
                  <span>Preferred location</span>
                  <strong>{lead.preferredLocation || '—'}</strong>
                </div>
                <div className="kv-item">
                  <span>Property interest</span>
                  <strong>{lead.interestedPropertyTitle || '—'}</strong>
                </div>
                <div className="kv-item">
                  <span>Property type</span>
                  <strong>{PROPERTY_TYPE_LABELS[lead.propertyType] || 'Any'}</strong>
                </div>
                <div className="kv-item">
                  <span>Owner</span>
                  <strong>{lead.assignedAgentName || 'Unassigned'}</strong>
                </div>
                <div className="kv-item">
                  <span>Follow-up</span>
                  <strong>{lead.followUpDate ? formatDateTime(lead.followUpDate) : 'Not set'}</strong>
                </div>
              </div>

              {lead.notes ? (
                <>
                  <div className="divider" />
                  <div className="flex gap-2 items-start">
                    <StickyNote size={15} style={{ marginTop: 2, color: 'var(--muted)' }} />
                    <p style={{ fontSize: '0.85rem', whiteSpace: 'pre-line', color: 'var(--text-soft)' }}>{lead.notes}</p>
                  </div>
                </>
              ) : null}

              <div className="flex wrap gap-2 mt-4">
                <a className="btn btn-secondary btn-sm" href={`tel:${lead.phone}`}>
                  <Phone size={14} /> Call
                </a>
                {lead.email ? (
                  <a className="btn btn-secondary btn-sm" href={`mailto:${lead.email}`}>
                    <Mail size={14} /> Email
                  </a>
                ) : null}
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNoteOpen(true)}>
                  <Plus size={14} /> Add note
                </button>
                {isAdmin ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setAssignAgent(lead.assignedAgentId || '');
                      setAssignOpen(true);
                    }}
                  >
                    <UserCheck size={14} /> Assign
                  </button>
                ) : null}
                <Link className="btn btn-secondary btn-sm" to={`/follow-ups?leadId=${lead.id}`}>
                  <CalendarClock size={14} /> Schedule follow-up
                </Link>
                {isAdmin ? (
                  <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => setDeleteOpen(true)}>
                    <Trash2 size={14} /> Delete
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <StickyNote size={16} /> History timeline
              </div>
              <span className="tiny muted">{history.length} events</span>
            </div>
            <div className="card-body">
              {history.length ? (
                <div className="timeline">
                  {history.map((item) => (
                    <div className="timeline-item" key={item.id}>
                      <span className="timeline-dot">
                        <ChevronRight size={11} />
                      </span>
                      <div className="timeline-body">
                        <div className="flex items-center gap-2 wrap">
                          <strong>{titleCase(item.status)}</strong>
                          <span className="tiny muted">{item.changedByName || 'System'}</span>
                        </div>
                        <p>{item.remarks}</p>
                        <time>{formatDateTime(item.createdAt)}</time>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title="No history yet" message="Status changes and notes will show up here." />
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <CalendarDays size={16} /> Follow-ups
              </div>
              <Link to="/follow-ups" className="link-btn">
                View all
              </Link>
            </div>
            <div className="card-body flush">
              {followUps.length ? (
                <ul>
                  {followUps.map((item) => (
                    <li key={item.id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                      <div className="flex justify-between gap-2">
                        <strong style={{ fontSize: '0.83rem' }}>{item.title}</strong>
                        <StatusBadge value={item.status} />
                      </div>
                      <span className="tiny muted">
                        {formatDateTime(item.followUpDate)} · {titleCase(item.followUpType)} · {item.assignedToName || 'Unassigned'}
                      </span>
                      {item.outcome ? <p className="tiny mt-1">Outcome: {item.outcome}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No follow-ups scheduled" message="Create one to keep this lead warm." />
              )}
            </div>
          </div>
        </div>

        <aside className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">Change status</div>
            </div>
            <div className="card-body">
              <div className="flex-col gap-2">
                {STATUSES.map((status) => (
                  <button
                    type="button"
                    key={status}
                    className={`btn ${status === lead.status ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                    style={{ justifyContent: 'space-between' }}
                    onClick={() => {
                      setStatusForm({ status, remarks: '' });
                      setStatusOpen(true);
                    }}
                  >
                    {titleCase(status)}
                    {status === lead.status ? <span className="tiny">Current</span> : null}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">Quick actions</div>
            </div>
            <div className="card-body flex-col gap-2">
              <Link to="/site-visits" className="quick-action">
                <CalendarDays size={16} /> Schedule a site visit
              </Link>
              <Link to="/customers" className="quick-action">
                <Wallet size={16} /> View customers
              </Link>
              <Link to="/deals" className="quick-action">
                <MapPin size={16} /> Open deals
              </Link>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">Metadata</div>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div className="detail-row">
                  <span>Lead code</span>
                  <span>{lead.leadCode}</span>
                </div>
                <div className="detail-row">
                  <span>Created by</span>
                  <span>{lead.createdByName || 'System'}</span>
                </div>
                <div className="detail-row">
                  <span>Created</span>
                  <span>{formatDateTime(lead.createdAt)}</span>
                </div>
                <div className="detail-row">
                  <span>Updated</span>
                  <span>{formatDateTime(lead.updatedAt)}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        title="Update lead status"
        subtitle={statusForm.status ? `Move ${lead.customerName} to ${titleCase(statusForm.status)}` : ''}
        size="narrow"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setStatusOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="status-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null} Save status
            </button>
          </>
        }
      >
        <form id="status-form" onSubmit={changeStatus}>
          <Field label="Remarks" hint="Visible in the lead history timeline.">
            <textarea
              className="textarea"
              value={statusForm.remarks}
              onChange={(event) => setStatusForm((prev) => ({ ...prev, remarks: event.target.value }))}
              rows={3}
              placeholder="What changed?"
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign lead"
        subtitle={lead.customerName}
        size="narrow"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setAssignOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={assign} disabled={busy || !assignAgent}>
              {busy ? <span className="spinner sm light" /> : null} Assign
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

      <Modal
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Add a note"
        subtitle="Notes are appended to the lead history."
        size="narrow"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setNoteOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="note-form" className="btn btn-primary" disabled={busy || !note.trim()}>
              {busy ? <span className="spinner sm light" /> : null} Save note
            </button>
          </>
        }
      >
        <form id="note-form" onSubmit={addNote}>
          <Field label="Note" required>
            <textarea className="textarea" value={note} onChange={(event) => setNote(event.target.value)} rows={4} required />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={convertOpen}
        title="Convert to customer?"
        message={`${lead.customerName} will become a customer record and this lead will be marked CONVERTED.`}
        confirmLabel="Convert lead"
        busy={busy}
        onCancel={() => setConvertOpen(false)}
        onConfirm={convert}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete lead?"
        message={`This will permanently remove ${lead.customerName} and their history.`}
        confirmLabel="Delete lead"
        busy={busy}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={remove}
      />
    </>
  );
}
