import { useEffect, useState } from 'react';
import {
  Activity,
  Database,
  Flag,
  Play,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatISTDateTime } from '../utils/listings';

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [reports, setReports] = useState([]);
  const [ingestion, setIngestion] = useState({ logs: [], qualityBreakdown: [], sourceBreakdown: [] });
  const [auditLogs, setAuditLogs] = useState([]);
  const [etlRunning, setEtlRunning] = useState(false);
  const [etlMsg, setEtlMsg] = useState('');

  const loadAll = async () => {
    const [statsRes, usersRes, listingsRes, reportsRes, ingRes, auditRes] = await Promise.all([
      api.get('/admin/stats').catch(() => ({ data: null })),
      api.get('/admin/users').catch(() => ({ data: { items: [] } })),
      api.get('/admin/listings').catch(() => ({ data: { items: [] } })),
      api.get('/admin/reports').catch(() => ({ data: [] })),
      api.get('/admin/ingestion/logs').catch(() => ({ data: { logs: [], qualityBreakdown: [], sourceBreakdown: [] } })),
      api.get('/admin/audit-logs').catch(() => ({ data: [] })),
    ]);
    setStats(statsRes.data);
    setUsers(usersRes.data?.items || usersRes.data || []);
    setListings(listingsRes.data?.items || listingsRes.data || []);
    setReports(reportsRes.data || []);
    setIngestion(ingRes.data || { logs: [], qualityBreakdown: [], sourceBreakdown: [] });
    setAuditLogs(auditRes.data || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRunDemoEtl = async () => {
    setEtlRunning(true);
    setEtlMsg('');
    try {
      const { data } = await api.post(
        '/admin/ingestion/run',
        { adapterType: 'demo', count: 720 },
        { timeout: 90000 }
      );
      setEtlMsg(
        `Sync ${data.status}: ${data.created} created, ${data.updated} updated, ${data.duplicates} duplicates, ${data.failed} failed (${data.durationMs} ms).`
      );
      await loadAll();
    } catch (err) {
      setEtlMsg(err.userMessage || 'ETL run failed.');
    } finally {
      setEtlRunning(false);
    }
  };

  const handleModerate = async (id, patch) => {
    await api.patch(`/admin/listings/${id}/moderate`, patch);
    await loadAll();
  };

  const handleDeleteListing = async (id) => {
    if (!window.confirm('Delete this listing?')) return;
    await api.delete(`/admin/listings/${id}`);
    await loadAll();
  };

  const handleVerifyUser = async (id, nextVal) => {
    await api.patch(`/admin/users/${id}/verify`, { isVerified: nextVal });
    await loadAll();
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Delete user "${targetUser.name}" (${targetUser.email}) and their listings/conversations?`)) return;
    try {
      await api.delete(`/admin/users/${targetUser._id}`);
      await loadAll();
    } catch (err) {
      window.alert(err.userMessage || 'Could not delete user.');
    }
  };

  const handleResolveReport = async (id, status) => {
    await api.patch(`/admin/reports/${id}`, { status });
    await loadAll();
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'ingestion', label: 'ETL & Data Quality' },
    { id: 'listings', label: `Moderation (${listings.length})` },
    { id: 'reports', label: `Reports (${reports.filter((r) => r.status === 'open').length})` },
    { id: 'users', label: `Users (${users.length})` },
    { id: 'audit', label: 'Audit Logs' },
  ];

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">
              Platform Operations
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Moderation, ETL ingestion monitoring, data quality, reports, and system health.
            </p>
          </div>
          {stats?.health && (
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
              <Activity className="h-3.5 w-3.5" />
              DB: {stats.health.database} · AI: {stats.health.aiConfigured ? 'Gemini' : 'Fallback'}
            </span>
          )}
        </div>

        {/* Tabs */}
        <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                tab === t.id
                  ? 'border-brand-700 text-brand-800'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === 'overview' && stats && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Users', value: stats.users, sub: `${stats.tenants} tenants · ${stats.landlords} landlords`, icon: Users },
                { label: 'Total Listings', value: stats.listings, sub: `${stats.activeListings} active · ${stats.demoListings} demo`, icon: Database },
                { label: 'Open Reports', value: stats.openReports, sub: `${stats.staleListings} stale listings`, icon: Flag },
                { label: 'Scheduled Visits', value: stats.visits, sub: `${stats.savedListings} saved entries`, icon: ShieldCheck },
              ].map(({ label, value, sub, icon: Icon }) => (
                <div key={label} className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <Icon className="h-4 w-4 text-brand-700" />
                  </div>
                  <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">{value}</p>
                  <p className="mt-1 text-xs text-slate-500">{sub}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'ingestion' && (
            <div className="space-y-6">
              <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-6">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Manual ETL Synchronization
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Run the idempotent demonstration dataset adapter (720 Indian rental properties across 28 Tier-1 & Tier-2 cities). Native listings are untouched.
                  </p>
                  {etlMsg && <p className="mt-2 text-xs font-semibold text-brand-800">{etlMsg}</p>}
                </div>
                <button
                  type="button"
                  disabled={etlRunning}
                  onClick={handleRunDemoEtl}
                  className="btn-primary"
                >
                  <Play className="h-4 w-4" />
                  {etlRunning ? 'Running ETL...' : 'Run Demo Sync (720)'}
                </button>
              </div>

              <div className="surface-card overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="p-3.5">Source</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Fetched / Created / Updated</th>
                      <th className="p-3.5">Dupes / Failed</th>
                      <th className="p-3.5">Duration</th>
                      <th className="p-3.5">Started</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ingestion.logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No ETL ingestion runs recorded yet.
                        </td>
                      </tr>
                    ) : (
                      ingestion.logs.map((log) => (
                        <tr key={log._id}>
                          <td className="p-3.5 font-semibold text-slate-900">
                            {log.sourceName} <span className="text-slate-400">({log.adapterType})</span>
                          </td>
                          <td className="p-3.5 capitalize">{log.status}</td>
                          <td className="p-3.5">
                            {log.fetched} / {log.created} / {log.updated}
                          </td>
                          <td className="p-3.5">
                            {log.duplicates} / {log.failed}
                          </td>
                          <td className="p-3.5">{log.durationMs} ms</td>
                          <td className="p-3.5 text-slate-500">{formatISTDateTime(log.startedAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'listings' && (
            <div className="surface-card overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-3.5">Title</th>
                    <th className="p-3.5">Source</th>
                    <th className="p-3.5">Rent</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Verification</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {listings.map((l) => (
                    <tr key={l._id}>
                      <td className="p-3.5">
                        <p className="font-semibold text-slate-900">{l.title}</p>
                        <p className="text-slate-500">{l.locality}, {l.city}</p>
                      </td>
                      <td className="p-3.5 capitalize">{l.sourceType}</td>
                      <td className="p-3.5 font-semibold">{formatCurrency(l.rent)}</td>
                      <td className="p-3.5">
                        <select
                          value={l.status}
                          onChange={(e) => handleModerate(l._id, { status: e.target.value })}
                          className="input-field w-28 py-1 text-xs"
                        >
                          <option value="active">Active</option>
                          <option value="pending">Pending</option>
                          <option value="rejected">Rejected</option>
                          <option value="stale">Stale</option>
                        </select>
                      </td>
                      <td className="p-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleModerate(l._id, {
                              verificationStatus:
                                l.verificationStatus === 'verified' ? 'unverified' : 'verified',
                            })
                          }
                          className={`rounded-full px-2.5 py-1 font-semibold ${
                            l.verificationStatus === 'verified'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {l.verificationStatus === 'verified' ? 'Verified' : 'Mark verified'}
                        </button>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteListing(l._id)}
                          className="btn-ghost p-1.5 text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <p className="surface-card p-10 text-center text-sm text-slate-500">
                  No listing reports submitted.
                </p>
              ) : (
                reports.map((r) => (
                  <div key={r._id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {r.listingId?.title || 'Deleted listing'} — <span className="capitalize text-rose-700">{r.reason.replace('_', ' ')}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{r.details || 'No details provided'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize">
                        {r.status}
                      </span>
                      {r.status === 'open' && (
                        <>
                          <button type="button" onClick={() => handleResolveReport(r._id, 'resolved')} className="btn-primary py-1 text-xs">
                            Resolve
                          </button>
                          <button type="button" onClick={() => handleResolveReport(r._id, 'dismissed')} className="btn-secondary py-1 text-xs">
                            Dismiss
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="surface-card overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-3.5">User</th>
                    <th className="p-3.5">Role</th>
                    <th className="p-3.5">Verification</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u._id || currentUser?._id === u._id;
                    return (
                    <tr key={u._id}>
                      <td className="p-3.5">
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        <p className="text-slate-500">{u.email}</p>
                      </td>
                      <td className="p-3.5 capitalize">{u.role}</td>
                      <td className="p-3.5">
                        <button
                          type="button"
                          onClick={() => handleVerifyUser(u._id, !u.isVerified)}
                          className={`rounded-full px-2.5 py-1 font-semibold ${
                            u.isVerified
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {u.isVerified ? 'Verified' : 'Unverified'}
                        </button>
                      </td>
                      <td className="p-3.5 text-right">
                        {isSelf ? (
                          <span className="text-[11px] font-medium text-slate-400">You</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            title={`Delete ${u.email}`}
                            aria-label={`Delete ${u.email}`}
                            className="btn-ghost p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'audit' && (
            <div className="surface-card divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-500">No audit entries yet.</p>
              ) : (
                auditLogs.map((a) => (
                  <div key={a._id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
                    <div>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-800">
                        {a.action}
                      </span>
                      <span className="ml-2 text-slate-700">{a.summary}</span>
                    </div>
                    <span className="text-slate-400">{formatISTDateTime(a.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
