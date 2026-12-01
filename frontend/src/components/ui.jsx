import { useEffect } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  X
} from 'lucide-react';
import { STATUS_TONES } from '../utils/constants';
import { initials, titleCase } from '../utils/format';

export function PageHeader({ title, subtitle, breadcrumb, actions, children }) {
  return (
    <header className="page-head">
      <div className="grow">
        {breadcrumb?.length ? (
          <div className="breadcrumb">
            {breadcrumb.map((item, index) => (
              <span key={`${item}-${index}`}>{item}</span>
            ))}
          </div>
        ) : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
        {children}
      </div>
      {actions ? <div className="page-head-actions">{actions}</div> : null}
    </header>
  );
}

export function StatusBadge({ value, label }) {
  if (!value) return null;
  const tone = STATUS_TONES[value] || 'gray';
  return <span className={`badge badge-${tone}`}>{label || titleCase(value)}</span>;
}

export function Avatar({ name, size = '' }) {
  return <span className={`avatar ${size}`.trim()}>{initials(name)}</span>;
}

export function StatCard({ icon: Icon, label, value, hint, tone = '' }) {
  return (
    <div className="stat-card">
      {Icon ? (
        <span className={`stat-icon ${tone}`.trim()}>
          <Icon size={20} />
        </span>
      ) : null}
      <div className="stat-meta">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint ? <div className="stat-hint">{hint}</div> : null}
      </div>
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="state" role="status">
      <span className="spinner" />
      <p>{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <div className="state">
      <span className="state-icon">
        <Icon size={24} />
      </span>
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state">
      <span className="state-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
        <AlertTriangle size={24} />
      </span>
      <h3>Unable to load data</h3>
      <p>{message || 'Please check your connection and try again.'}</p>
      {onRetry ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function Pagination({ page, totalPages, totalElements, size = 10, onPageChange }) {
  if (!totalElements) return null;
  const current = page + 1;
  const total = Math.max(totalPages, 1);
  const from = totalElements === 0 ? 0 : page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);

  const pages = [];
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <div className="pagination">
      <span className="pagination-info">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{totalElements}</strong>
      </span>
      <div className="pagination-buttons">
        <button
          type="button"
          className="page-btn"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>
        {pages.map((item) => (
          <button
            type="button"
            key={item}
            className={`page-btn ${item === current ? 'active' : ''}`}
            onClick={() => onPageChange(item - 1)}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          className="page-btn"
          disabled={page >= total - 1}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = '' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className={`modal ${size}`.trim()}>
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Delete',
  busy = false,
  onCancel,
  onConfirm
}) {
  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onCancel}
      title={title}
      subtitle="This action cannot be undone."
      size="narrow"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? <span className="spinner sm light" /> : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="muted" style={{ fontSize: '0.87rem' }}>{message}</p>
    </Modal>
  );
}

export function Field({ label, required, error, hint, full, children, htmlFor }) {
  return (
    <div className={`field ${full ? 'full' : ''}`.trim()}>
      {label ? (
        <label htmlFor={htmlFor}>
          {label}
          {required ? <span className="req">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`input-icon ${className}`.trim()}>
      <Search size={16} />
      <input
        className="input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}

export function InlineStat({ label, value }) {
  return (
    <div className="kv-item">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
