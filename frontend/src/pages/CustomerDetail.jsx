import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  ChevronRight,
  Handshake,
  Mail,
  MapPin,
  Phone,
  User
} from 'lucide-react';
import { customersApi } from '../api/customers';
import { useQuery } from '../hooks/useQuery';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge
} from '../components/ui';
import { formatCurrency, formatDate, formatDateTime, priceShort, titleCase } from '../utils/format';

export default function CustomerDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useQuery(() => customersApi.get(id), [id]);

  if (loading && !data) {
    return (
      <div className="card">
        <LoadingState label="Loading customer…" />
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

  const customer = data?.customer;
  if (!customer) return null;

  return (
    <>
      <PageHeader
        title={customer.fullName}
        subtitle={`${customer.customerCode} · ${titleCase(customer.customerType)} · ${customer.city || 'No city'}`}
        breadcrumb={[<Link key="c" to="/customers" style={{ color: 'inherit' }}>Customers</Link>, customer.customerCode]}
        actions={
          <>
            <Link to="/customers" className="btn btn-secondary">
              <ArrowLeft size={16} /> Back
            </Link>
            <Link to="/deals" className="btn btn-primary">
              <Handshake size={16} /> Create deal
            </Link>
          </>
        }
      />

      <div className="detail-grid">
        <div className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">Profile</div>
              <StatusBadge value={customer.status} />
            </div>
            <div className="card-body">
              <div className="kv">
                <div className="kv-item">
                  <span>Phone</span>
                  <strong>
                    <a href={`tel:${customer.phone}`}>{customer.phone}</a>
                  </strong>
                </div>
                <div className="kv-item">
                  <span>Email</span>
                  <strong className="truncate">{customer.email || '—'}</strong>
                </div>
                <div className="kv-item">
                  <span>Budget</span>
                  <strong>{priceShort(customer.budget)}</strong>
                </div>
                <div className="kv-item">
                  <span>City</span>
                  <strong>{customer.city || '—'}</strong>
                </div>
                <div className="kv-item">
                  <span>Interested property</span>
                  <strong>{customer.interestedPropertyTitle || '—'}</strong>
                </div>
                <div className="kv-item">
                  <span>Assigned agent</span>
                  <strong>{customer.assignedAgentName || 'Unassigned'}</strong>
                </div>
                <div className="kv-item">
                  <span>Total deals</span>
                  <strong>{customer.dealCount}</strong>
                </div>
                <div className="kv-item">
                  <span>Site visits</span>
                  <strong>{customer.visitCount}</strong>
                </div>
              </div>

              {customer.address ? (
                <>
                  <div className="divider" />
                  <div className="flex gap-2 items-start">
                    <MapPin size={15} style={{ marginTop: 2, color: 'var(--muted)' }} />
                    <span style={{ fontSize: '0.85rem' }}>{customer.address}</span>
                  </div>
                </>
              ) : null}

              {customer.notes ? (
                <>
                  <div className="divider" />
                  <p style={{ fontSize: '0.85rem', whiteSpace: 'pre-line', color: 'var(--text-soft)' }}>{customer.notes}</p>
                </>
              ) : null}

              <div className="flex wrap gap-2 mt-4">
                <a className="btn btn-secondary btn-sm" href={`tel:${customer.phone}`}>
                  <Phone size={14} /> Call
                </a>
                {customer.email ? (
                  <a className="btn btn-secondary btn-sm" href={`mailto:${customer.email}`}>
                    <Mail size={14} /> Email
                  </a>
                ) : null}
                <Link className="btn btn-secondary btn-sm" to={`/follow-ups?customerId=${customer.id}`}>
                  <CalendarClock size={14} /> Follow-up
                </Link>
                <Link className="btn btn-secondary btn-sm" to="/site-visits">
                  <CalendarCheck size={14} /> Site visit
                </Link>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <Handshake size={16} /> Deals
              </div>
              <span className="tiny muted">{data.deals?.length || 0}</span>
            </div>
            <div className="card-body flush">
              {data.deals?.length ? (
                <div className="table-wrap">
                  <table className="data no-min">
                    <thead>
                      <tr>
                        <th>Deal</th>
                        <th>Value</th>
                        <th>Status</th>
                        <th className="text-right">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.deals.map((deal) => (
                        <tr key={deal.id}>
                          <td>
                            <Link to={`/deals/${deal.id}`} className="cell-main">
                              {deal.title}
                            </Link>
                            <span className="cell-sub">{deal.dealCode}</span>
                          </td>
                          <td className="nowrap">{priceShort(deal.dealValue)}</td>
                          <td>
                            <StatusBadge value={deal.status} />
                          </td>
                          <td className="text-right tiny muted nowrap">{formatDate(deal.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No deals yet" message="Start a deal from this customer." />
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <CalendarCheck size={16} /> Site visits
              </div>
            </div>
            <div className="card-body flush">
              {data.siteVisits?.length ? (
                <ul>
                  {data.siteVisits.map((visit) => (
                    <li key={visit.id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                      <div className="flex justify-between gap-2">
                        <strong style={{ fontSize: '0.83rem' }}>{visit.propertyTitle}</strong>
                        <StatusBadge value={visit.status} />
                      </div>
                      <span className="tiny muted">
                        {formatDateTime(visit.visitDate)} · {visit.agentName || 'Unassigned'}
                      </span>
                      {visit.feedback ? <p className="tiny mt-1">{visit.feedback}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No visits recorded" message="Schedule a site visit to track interest." />
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <CalendarClock size={16} /> Follow-ups
              </div>
            </div>
            <div className="card-body flush">
              {data.followUps?.length ? (
                <ul>
                  {data.followUps.map((item) => (
                    <li key={item.id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                      <div className="flex justify-between gap-2">
                        <strong style={{ fontSize: '0.83rem' }}>{item.title}</strong>
                        <StatusBadge value={item.status} />
                      </div>
                      <span className="tiny muted">
                        {formatDateTime(item.followUpDate)} · {titleCase(item.followUpType)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No follow-ups" message="Keep in touch with this customer." />
              )}
            </div>
          </div>
        </div>

        <aside className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">Source lead</div>
            </div>
            <div className="card-body">
              {customer.leadId ? (
                <>
                  <div className="detail-list">
                    <div className="detail-row">
                      <span>Lead code</span>
                      <span>
                        <Link to={`/leads/${customer.leadId}`}>{customer.leadCode}</Link>
                      </span>
                    </div>
                  </div>
                  {data.leadHistory?.length ? (
                    <div className="timeline mt-3">
                      {data.leadHistory.map((item) => (
                        <div className="timeline-item" key={item.id}>
                          <span className="timeline-dot">
                            <ChevronRight size={11} />
                          </span>
                          <div className="timeline-body">
                            <strong>{titleCase(item.status)}</strong>
                            <p>{item.remarks}</p>
                            <time>{formatDate(item.createdAt)}</time>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="muted tiny">This customer was created directly, without a source lead.</p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">Lifetime value</div>
            </div>
            <div className="card-body">
              <div className="stat-card" style={{ boxShadow: 'none', border: 'none', padding: 0 }}>
                <span className="stat-icon green">
                  <Handshake size={20} />
                </span>
                <div className="stat-meta">
                  <div className="stat-label">Closed-won deals</div>
                  <div className="stat-value">
                    {formatCurrency(
                      (data.deals || [])
                        .filter((deal) => deal.status === 'CLOSED_WON')
                        .reduce((sum, deal) => sum + Number(deal.dealValue || 0), 0)
                    )}
                  </div>
                </div>
              </div>
              <div className="divider" />
              <div className="detail-list">
                <div className="detail-row">
                  <span>Customer code</span>
                  <span>{customer.customerCode}</span>
                </div>
                <div className="detail-row">
                  <span>Created</span>
                  <span>{formatDate(customer.createdAt)}</span>
                </div>
                <div className="detail-row">
                  <span>Created by</span>
                  <span>
                    <User size={12} style={{ display: 'inline', verticalAlign: '-1px' }} /> CRM
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
