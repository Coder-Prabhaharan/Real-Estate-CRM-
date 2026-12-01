import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Contact,
  Handshake,
  Plus,
  TrendingUp,
  Users,
  Wallet
} from 'lucide-react';
import { dashboardApi } from '../api/dashboard';
import { useQuery } from '../hooks/useQuery';
import { useAuth } from '../context/AuthContext';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
  StatusBadge
} from '../components/ui';
import { BarChart, DonutChart, HorizontalBars, LineChart } from '../components/charts';
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  priceShort,
  relativeTime,
  titleCase
} from '../utils/format';

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const { data, loading, error, reload } = useQuery(() => dashboardApi.summary());

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Loading your pipeline…" />
        <div className="card">
          <LoadingState label="Crunching the numbers…" />
        </div>
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Live snapshot of your real estate business." />
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      </>
    );
  }

  const summary = data?.summary || {};
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (user?.fullName || '').split(' ')[0];

  const statCards = [
    { icon: Building2, label: 'Properties', value: formatNumber(summary.totalProperties), hint: `${summary.availableProperties} available · ${summary.soldProperties} sold`, tone: '' },
    { icon: Users, label: 'Active leads', value: formatNumber(summary.openLeads), hint: `${summary.newLeads} new this period · ${summary.convertedLeads} converted`, tone: 'cyan' },
    { icon: Contact, label: 'Customers', value: formatNumber(summary.totalCustomers), hint: `${formatNumber(summary.totalEmployees)} team members`, tone: 'purple' },
    { icon: Handshake, label: 'Pipeline value', value: priceShort(summary.pipelineValue), hint: `${summary.activeDeals} active deals`, tone: 'amber' },
    { icon: Wallet, label: 'Revenue this month', value: priceShort(summary.monthlyRevenue), hint: `${formatCurrency(summary.totalSales)} lifetime`, tone: 'green' },
    { icon: CalendarCheck, label: 'Site visits', value: formatNumber(summary.scheduledSiteVisits), hint: 'Scheduled visits', tone: '' },
    { icon: ClipboardList, label: 'Follow-ups due', value: formatNumber(summary.upcomingFollowUps), hint: `${summary.overdueFollowUps} overdue`, tone: 'red' },
    { icon: TrendingUp, label: 'Lead conversion', value: `${(summary.leadConversionRate || 0).toFixed(1)}%`, hint: `${summary.convertedLeads} of ${summary.totalLeads} leads`, tone: 'green' }
  ];

  return (
    <>
      <PageHeader
        title={`${greeting}, ${firstName || 'there'}`}
        subtitle="Here is what is happening across your properties, leads and deals."
        breadcrumb={['Overview', 'Dashboard']}
        actions={
          <>
            <Link to="/leads" className="btn btn-secondary">
              <Users size={16} /> View leads
            </Link>
            <Link to="/properties" className="btn btn-primary">
              <Plus size={16} /> Add property
            </Link>
          </>
        }
      />

      <div className="stat-grid">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <div className="chart-grid mt-4">
        <div className="card chart-card">
          <div className="card-head">
            <div>
              <div className="section-title">
                <Users size={16} /> Monthly leads
              </div>
              <p className="tiny muted">New enquiries captured over the last 12 months</p>
            </div>
            <Link to="/leads" className="link-btn">
              All leads <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="card-body">
            <BarChart data={data?.monthlyLeads || []} color="#2563EB" height={230} />
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-head">
            <div>
              <div className="section-title">
                <Wallet size={16} /> Revenue trend
              </div>
              <p className="tiny muted">Closed-won value by month</p>
            </div>
            <Link to="/reports" className="link-btn">
              Reports <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="card-body">
            <LineChart data={data?.monthlyRevenue || []} color="#16A34A" height={230} money />
          </div>
        </div>
      </div>

      <div className="chart-grid mt-4">
        <div className="card chart-card">
          <div className="card-head">
            <div className="section-title">
              <Building2 size={16} /> Property status mix
            </div>
          </div>
          <div className="card-body">
            <DonutChart data={data?.propertyStatus || []} centerLabel="Properties" />
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-head">
            <div className="section-title">
              <BarChart3 size={16} /> Leads by source
            </div>
          </div>
          <div className="card-body">
            <HorizontalBars data={data?.leadSources || []} />
          </div>
        </div>
      </div>

      <div className="detail-grid mt-4">
        <div className="card">
          <div className="card-head">
            <div className="section-title">
              <Users size={16} /> Recent leads
            </div>
            <Link to="/leads" className="link-btn">
              View all <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="card-body flush">
            {data?.recentLeads?.length ? (
              <div className="table-wrap">
                <table className="data no-min">
                  <thead>
                    <tr>
                      <th>Lead</th>
                      <th>Source</th>
                      <th>Status</th>
                      <th className="text-right">Budget</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentLeads.map((lead) => (
                      <tr key={lead.id} className="row-click">
                        <td>
                          <Link to={`/leads/${lead.id}`} className="cell-main">
                            {lead.customerName}
                          </Link>
                          <span className="cell-sub">{lead.phone}</span>
                        </td>
                        <td>{titleCase(lead.leadSource)}</td>
                        <td>
                          <StatusBadge value={lead.status} />
                        </td>
                        <td className="text-right nowrap">{priceShort(lead.budget)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No leads yet" message="New enquiries will appear here." />
            )}
          </div>
        </div>

        <div className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <CalendarClock size={16} /> Upcoming follow-ups
              </div>
              <Link to="/follow-ups" className="link-btn">
                All <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="card-body flush">
              {data?.upcomingMeetings?.length ? (
                <ul>
                  {data.upcomingMeetings.slice(0, 5).map((item) => (
                    <li
                      key={item.id}
                      style={{ padding: '11px 18px', borderBottom: '1px solid var(--border)' }}
                    >
                      <div className="flex justify-between gap-2">
                        <strong style={{ fontSize: '0.82rem' }}>{item.title}</strong>
                        <StatusBadge value={item.status} />
                      </div>
                      <span className="tiny muted">
                        {formatDateTime(item.followUpDate)} · {item.assignedToName || 'Unassigned'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={CheckSquare} title="Inbox zero" message="No follow-ups waiting on you." />
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <CalendarCheck size={16} /> Upcoming visits
              </div>
              <Link to="/site-visits" className="link-btn">
                All <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="card-body flush">
              {data?.upcomingVisits?.length ? (
                <ul>
                  {data.upcomingVisits.slice(0, 4).map((visit) => (
                    <li key={visit.id} style={{ padding: '11px 18px', borderBottom: '1px solid var(--border)' }}>
                      <strong style={{ fontSize: '0.82rem' }}>{visit.customerName}</strong>
                      <div className="tiny muted truncate">{visit.propertyTitle}</div>
                      <span className="tiny muted">{formatDateTime(visit.visitDate)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No visits scheduled" message="Schedule a site visit from a lead." />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid mt-4">
        <div className="card">
          <div className="card-head">
            <div className="section-title">
              <ClipboardList size={16} /> Recent activity
            </div>
          </div>
          <div className="card-body">
            {data?.recentActivities?.length ? (
              <div className="timeline">
                {data.recentActivities.slice(0, 8).map((item) => (
                  <div className="timeline-item" key={item.id}>
                    <span className="timeline-dot">
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor' }} />
                    </span>
                    <div className="timeline-body">
                      <strong>{item.description}</strong>
                      <p>
                        {item.userName || 'System'} · {titleCase(item.action)}
                      </p>
                      <time>{relativeTime(item.createdAt)}</time>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No activity yet" message="Actions across the CRM are logged here." />
            )}
          </div>
        </div>

        {isAdmin && data?.topAgents?.length ? (
          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <TrendingUp size={16} /> Top agents
              </div>
              <Link to="/employees" className="link-btn">
                Team <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="card-body">
              <div className="flex-col gap-3">
                {data.topAgents.map((agent, index) => (
                  <div key={agent.employeeId} className="flex items-center gap-3">
                    <span
                      className="avatar sm"
                      style={{ background: index === 0 ? 'linear-gradient(135deg,#F59E0B,#D97706)' : undefined }}
                    >
                      {index + 1}
                    </span>
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="flex justify-between gap-2">
                        <strong style={{ fontSize: '0.82rem' }} className="truncate">
                          {agent.employeeName}
                        </strong>
                        <span className="tiny strong">{priceShort(agent.revenue)}</span>
                      </div>
                      <div className="progress mt-1">
                        <span
                          style={{
                            width: `${Math.min(
                              (agent.revenue /
                                Math.max(...data.topAgents.map((a) => Number(a.revenue) || 0), 1)) *
                                100,
                              100
                            )}%`
                          }}
                        />
                      </div>
                      <span className="tiny muted">
                        {agent.dealsWon} won · {agent.convertedLeads} converted · {agent.conversionRate}% conversion
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <TrendingUp size={16} /> Lead funnel
              </div>
            </div>
            <div className="card-body">
              <HorizontalBars data={data?.leadStatuses || []} color="#7C3AED" />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
