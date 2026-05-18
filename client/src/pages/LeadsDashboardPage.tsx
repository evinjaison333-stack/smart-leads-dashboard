import { useCallback, useEffect, useState, type FormEvent } from 'react';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { handleExport } from '../lib/exportLeads';
import {
  ILead,
  LeadSource,
  LeadStatus,
  PaginatedLeadsResponse,
} from '../types/lead.types';
import AppHeader from '../components/AppHeader';

const statusOptions = Object.values(LeadStatus);
const sourceOptions = Object.values(LeadSource);

export default function LeadsDashboardPage() {
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [sort, setSort] = useState<'latest' | 'oldest'>('latest');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [leads, setLeads] = useState<ILead[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<
    | { mode: 'create' }
    | { mode: 'edit'; lead: ILead }
    | null
  >(null);

  const debouncedSearch = useDebounce(search, 400);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<PaginatedLeadsResponse>('/leads', {
        params: {
          search: debouncedSearch || undefined,
          status: status || undefined,
          source: source || undefined,
          sort,
          page,
          limit,
        },
      });
      setLeads(data.data);
      setPagination(data.pagination);
    } catch {
      setError('Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, source, sort, page, limit]);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, source, sort]);

  const deleteLead = async (id: string) => {
    if (!confirm('Delete this lead?')) return;
    try {
      await api.delete(`/leads/${id}`);
      void fetchLeads();
    } catch {
      setError('Could not delete lead');
    }
  };

  const filterParams = {
    search: debouncedSearch || undefined,
    status: status || undefined,
    source: source || undefined,
  };

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Leads</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Filter, manage, and export your pipeline.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => void handleExport(filterParams)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Export CSV
              </button>
            )}
            <button
              type="button"
              onClick={() => setModal({ mode: 'create' })}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              New lead
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            placeholder="Search name or email…"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="">All sources</option>
            {sourceOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'latest' | 'oldest')}
          >
            <option value="latest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-900/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">
                  Name
                </th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">
                  Email
                </th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">
                  Status
                </th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">
                  Source
                </th>
                <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">
                  Created
                </th>
                <th className="px-4 py-3 text-right font-medium text-slate-600 dark:text-slate-300">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-950">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Loading…
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No leads match your filters.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id}>
                    <td className="px-4 py-3 font-medium">{lead.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {lead.email}
                    </td>
                    <td className="px-4 py-3">{lead.status}</td>
                    <td className="px-4 py-3">{lead.source}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {new Date(lead.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        className="mr-2 text-emerald-600 hover:underline dark:text-emerald-400"
                        onClick={() => setModal({ mode: 'edit', lead })}
                      >
                        Edit
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          className="text-red-600 hover:underline dark:text-red-400"
                          onClick={() => void deleteLead(lead._id)}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
              total)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 px-3 py-1 disabled:opacity-40 dark:border-slate-600"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 px-3 py-1 disabled:opacity-40 dark:border-slate-600"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>

      {modal && (
        <LeadFormModal
          mode={modal.mode}
          lead={modal.mode === 'edit' ? modal.lead : undefined}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            void fetchLeads();
          }}
        />
      )}
    </div>
  );
}

function LeadFormModal({
  mode,
  lead,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  lead?: ILead;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(lead?.name ?? '');
  const [email, setEmail] = useState(lead?.email ?? '');
  const [status, setStatus] = useState<LeadStatus>(lead?.status ?? LeadStatus.NEW);
  const [source, setSource] = useState<LeadSource>(
    lead?.source ?? LeadSource.WEBSITE
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr('');
    try {
      if (mode === 'create') {
        await api.post('/leads', { name, email, status, source });
      } else if (lead) {
        await api.put(`/leads/${lead._id}`, { name, email, status, source });
      }
      onSaved();
    } catch {
      setErr('Save failed. Check fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-lg font-semibold">
          {mode === 'create' ? 'New lead' : 'Edit lead'}
        </h3>
        <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
          {err && (
            <p className="text-sm text-red-600 dark:text-red-400">{err}</p>
          )}
          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Name
            </label>
            <input
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-950"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Email
            </label>
            <input
              type="email"
              required
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-950"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Status
            </label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-950"
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStatus)}
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Source
            </label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-950"
              value={source}
              onChange={(e) => setSource(e.target.value as LeadSource)}
            >
              {sourceOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
