import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarDays,
  Handshake,
  Plus,
  Receipt,
  Trash2,
  User
} from 'lucide-react';
import { dealsApi } from '../api/deals';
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
import { PAYMENT_MODE_LABELS, TRANSACTION_TYPE_LABELS } from '../utils/constants';
import { formatCurrency, formatDate, formatDateTime, priceShort, titleCase, todayISO } from '../utils/format';

const STATUSES = ['NEW', 'NEGOTIATION', 'AGREEMENT', 'CLOSED_WON', 'CLOSED_LOST'];

export default function DealDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const { busy, submit } = useSubmit();

  const { data: deal, loading, error, reload } = useQuery(() => dealsApi.get(id), [id]);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState({
    amount: '',
    transactionType: 'INSTALLMENT',
    paymentMode: 'BANK_TRANSFER',
    transactionDate: todayISO(),
    referenceNo: '',
    notes: ''
  });

  const updateField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const addPayment = async (event) => {
    event.preventDefault();
    const result = await submit(
      () =>
        dealsApi.addTransaction(id, {
          ...form,
          amount: Number(form.amount),
          referenceNo: form.referenceNo || null,
          notes: form.notes || null
        }),
      {
        onSuccess: () => {
          toast.success('Payment recorded', 'The transaction has been added to this deal.');
          setPaymentOpen(false);
          setForm({
            amount: '',
            transactionType: 'INSTALLMENT',
            paymentMode: 'BANK_TRANSFER',
            transactionDate: todayISO(),
            referenceNo: '',
            notes: ''
          });
          reload();
        }
      }
    );
    if (!result) toast.error('Could not record payment');
  };

  const changeStatus = async (status) => {
    try {
      await dealsApi.updateStatus(id, { status });
      toast.success('Deal updated', `Marked as ${titleCase(status)}.`);
      reload();
    } catch (err) {
      toast.error('Could not update deal', err?.response?.data?.message);
    }
  };

  const remove = async () => {
    const result = await submit(() => dealsApi.remove(id), {
      onSuccess: () => {
        toast.success('Deal deleted', 'The deal was removed.');
        navigate('/deals', { replace: true });
      }
    });
    if (!result) toast.error('Could not delete deal');
  };

  if (loading && !deal) {
    return (
      <div className="card">
        <LoadingState label="Loading deal…" />
      </div>
    );
  }

  if (error && !deal) {
    return (
      <div className="card">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!deal) return null;

  const collected = Number(deal.collectedAmount || 0);
  const value = Number(deal.dealValue || 0);
  const remaining = Number(deal.remainingAmount || Math.max(value - collected, 0));
  const progress = value ? Math.min((collected / value) * 100, 100) : 0;

  return (
    <>
      <PageHeader
        title={deal.title}
        subtitle={`${deal.dealCode} · ${deal.customerName} · ${deal.propertyTitle}`}
        breadcrumb={[<Link key="d" to="/deals" style={{ color: 'inherit' }}>Deals</Link>, deal.dealCode]}
        actions={
          <>
            <Link to="/deals" className="btn btn-secondary">
              <ArrowLeft size={16} /> Back
            </Link>
            {isAdmin && deal.status !== 'CLOSED_WON' ? (
              <button type="button" className="btn btn-success" onClick={() => changeStatus('CLOSED_WON')}>
                <Handshake size={16} /> Mark won
              </button>
            ) : null}
          </>
        }
      />

      <div className="stat-grid mb-4">
        <div className="stat-card">
          <span className="stat-icon">
            <Handshake size={20} />
          </span>
          <div className="stat-meta">
            <div className="stat-label">Deal value</div>
            <div className="stat-value">{priceShort(value)}</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon green">
            <Banknote size={20} />
          </span>
          <div className="stat-meta">
            <div className="stat-label">Collected</div>
            <div className="stat-value">{priceShort(collected)}</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon amber">
            <Receipt size={20} />
          </span>
          <div className="stat-meta">
            <div className="stat-label">Remaining</div>
            <div className="stat-value">{priceShort(remaining)}</div>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon purple">
            <CalendarDays size={20} />
          </span>
          <div className="stat-meta">
            <div className="stat-label">Status</div>
            <div className="stat-value" style={{ fontSize: '1rem', marginTop: 5 }}>
              <StatusBadge value={deal.status} />
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <Receipt size={16} /> Payment history
              </div>
              {isAdmin ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setPaymentOpen(true)}>
                  <Plus size={14} /> Record payment
                </button>
              ) : null}
            </div>
            <div className="card-body">
              <div className="flex justify-between tiny muted mb-2">
                <span>{progress.toFixed(0)}% collected</span>
                <span>
                  {formatCurrency(collected)} of {formatCurrency(value)}
                </span>
              </div>
              <div className="progress" style={{ height: 9 }}>
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="card-body flush">
              {deal.transactions?.length ? (
                <div className="table-wrap">
                  <table className="data no-min">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Mode</th>
                        <th>Reference</th>
                        <th>Date</th>
                        <th className="text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deal.transactions.map((transaction) => (
                        <tr key={transaction.id}>
                          <td>
                            <span className="badge plain badge-blue">
                              {TRANSACTION_TYPE_LABELS[transaction.transactionType] || titleCase(transaction.transactionType)}
                            </span>
                          </td>
                          <td className="tiny">{PAYMENT_MODE_LABELS[transaction.paymentMode] || titleCase(transaction.paymentMode)}</td>
                          <td className="tiny muted">{transaction.referenceNo || '—'}</td>
                          <td className="tiny nowrap">{formatDate(transaction.transactionDate)}</td>
                          <td className="text-right nowrap strong">{formatCurrency(transaction.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={Receipt}
                  title="No payments recorded"
                  message={isAdmin ? 'Record an advance or installment to get started.' : 'Payments recorded by your team will appear here.'}
                />
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">Deal notes</div>
            </div>
            <div className="card-body">
              <p style={{ fontSize: '0.86rem', color: 'var(--text-soft)', whiteSpace: 'pre-line' }}>
                {deal.notes || 'No notes were added for this deal.'}
              </p>
            </div>
          </div>
        </div>

        <aside className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">Deal details</div>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div className="detail-row">
                  <span>Deal code</span>
                  <span>{deal.dealCode}</span>
                </div>
                <div className="detail-row">
                  <span>Customer</span>
                  <span>
                    <Link to={`/customers/${deal.customerId}`}>{deal.customerName}</Link>
                  </span>
                </div>
                <div className="detail-row">
                  <span>Property</span>
                  <span>
                    <Link to={`/properties/${deal.propertyId}`}>{deal.propertyTitle}</Link>
                  </span>
                </div>
                <div className="detail-row">
                  <span>Agent</span>
                  <span>{deal.agentName || 'Unassigned'}</span>
                </div>
                <div className="detail-row">
                  <span>Advance</span>
                  <span>{formatCurrency(deal.advancePayment)}</span>
                </div>
                <div className="detail-row">
                  <span>Expected close</span>
                  <span>{deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : '—'}</span>
                </div>
                <div className="detail-row">
                  <span>Closed on</span>
                  <span>{deal.closedDate ? formatDate(deal.closedDate) : '—'}</span>
                </div>
                <div className="detail-row">
                  <span>Created by</span>
                  <span>{deal.createdByName || 'System'}</span>
                </div>
                <div className="detail-row">
                  <span>Created</span>
                  <span>{formatDateTime(deal.createdAt)}</span>
                </div>
              </div>
            </div>
          </div>

          {isAdmin ? (
            <div className="card">
              <div className="card-head">
                <div className="section-title">Update status</div>
              </div>
              <div className="card-body flex-col gap-2">
                {STATUSES.map((status) => (
                  <button
                    type="button"
                    key={status}
                    className={`btn ${status === deal.status ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                    style={{ justifyContent: 'space-between' }}
                    onClick={() => changeStatus(status)}
                    disabled={status === deal.status}
                  >
                    {titleCase(status)}
                    {status === deal.status ? <span className="tiny">Current</span> : null}
                  </button>
                ))}
                <div className="divider" />
                <button type="button" className="btn btn-danger-soft btn-block" onClick={() => setDeleteOpen(true)}>
                  <Trash2 size={15} /> Delete deal
                </button>
              </div>
            </div>
          ) : null}

          <div className="card">
            <div className="card-head">
              <div className="section-title">Links</div>
            </div>
            <div className="card-body flex-col gap-2">
              <Link to={`/properties/${deal.propertyId}`} className="quick-action">
                <Building2 size={16} /> View property
              </Link>
              <Link to={`/customers/${deal.customerId}`} className="quick-action">
                <User size={16} /> View customer
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        title="Record payment"
        subtitle={`${deal.dealCode} · remaining ${formatCurrency(remaining)}`}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setPaymentOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="payment-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null} Record payment
            </button>
          </>
        }
      >
        <form id="payment-form" onSubmit={addPayment}>
          <div className="form-grid">
            <Field label="Amount (₹)" required>
              <input className="input" type="number" min="1" step="0.01" value={form.amount} onChange={updateField('amount')} required />
            </Field>
            <Field label="Transaction type" required>
              <select className="select" value={form.transactionType} onChange={updateField('transactionType')}>
                {Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Payment mode">
              <select className="select" value={form.paymentMode} onChange={updateField('paymentMode')}>
                {Object.entries(PAYMENT_MODE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Transaction date" required>
              <input className="input" type="date" value={form.transactionDate} onChange={updateField('transactionDate')} required />
            </Field>
            <Field label="Reference number" full>
              <input className="input" value={form.referenceNo} onChange={updateField('referenceNo')} placeholder="Cheque / UTR / receipt no." />
            </Field>
            <Field label="Notes" full>
              <textarea className="textarea" value={form.notes} onChange={updateField('notes')} rows={2} />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete deal?"
        message={`${deal.dealCode} and its payment history will be removed permanently.`}
        confirmLabel="Delete deal"
        busy={busy}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={remove}
      />
    </>
  );
}
