import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  GitBranch,
  Star,
  FileText,
  Trash2,
  ArrowUpRight,
  FolderGit2,
  BarChart3,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { formatRelativeDate, isJobRunning, LANG_COLORS } from '../lib/utils.js';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionError, setActionError] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects');
      return res.data;
    },
    refetchInterval: (query) => {
      const projects = query.state.data?.projects || [];
      return projects.some((p) => isJobRunning(p.lastStatus)) ? 2500 : false;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (projectId) => {
      await api.delete(`/projects/${projectId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setActionError('');
    },
    onError: (err) => {
      setActionError(getApiErrorMessage(err, 'Failed to delete project.'));
    },
  });

  const projects = data?.projects || [];
  const stats = data?.stats || {
    totalProjects: 0,
    completedProjects: 0,
    totalAnalyses: 0,
    totalDocuments: 0,
  };

  const filtered = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.repoOwner.toLowerCase().includes(q) ||
      (p.primaryLang || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'RUNNING' ? isJobRunning(p.lastStatus) : p.lastStatus === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const handleDelete = (e, project) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm(`Remove "${project.repoOwner}/${project.repoName}" and all saved analyses?`)) {
      deleteMutation.mutate(project.id);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            {user?.name?.split(' ')[0]}&apos;s Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your imported GitHub repositories, analysis versions, and exported documentation.
          </p>
        </div>
        <Link to="/projects/new" className="pp-btn-primary">
          <Plus className="h-4 w-4" />
          Add GitHub Repository
        </Link>
      </div>

      {/* Stats */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="pp-card p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Projects</span>
            <FolderGit2 className="h-4 w-4 text-[#0F766E]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{stats.totalProjects}</p>
        </div>
        <div className="pp-card p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Analyzed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{stats.completedProjects}</p>
        </div>
        <div className="pp-card p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Analysis Runs</span>
            <BarChart3 className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{stats.totalAnalyses}</p>
        </div>
        <div className="pp-card p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Docs Saved</span>
            <FileText className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900">{stats.totalDocuments}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name, owner, or language..."
            className="pp-input pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'COMPLETED', label: 'Completed' },
            { id: 'RUNNING', label: 'Processing' },
            { id: 'FAILED', label: 'Failed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {(actionError || isError) && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError || getApiErrorMessage(error)}</span>
        </div>
      )}

      {/* Project Grid */}
      {isLoading ? (
        <LoadingSpinner label="Loading your repositories..." />
      ) : filtered.length === 0 ? (
        <div className="pp-card mt-6 flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <GitBranch className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
            {projects.length === 0 ? 'No repositories analyzed yet' : 'No matching projects found'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-600">
            {projects.length === 0
              ? 'Paste any public GitHub repository URL to inspect its stack, architecture, documentation, and improvement areas.'
              : 'Try adjusting your search query or status filter.'}
          </p>
          {projects.length === 0 && (
            <Link to="/projects/new" className="pp-btn-primary mt-6">
              <Plus className="h-4 w-4" />
              Analyze Your First Repository
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const latestAnalysis = project.analyses?.[0];
            const latestJob = project.jobs?.[0];
            const overallScore = latestAnalysis?.scoreBreakdown?.overall;
            const langColor = LANG_COLORS[project.primaryLang] || '#64748B';

            return (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="pp-card group flex flex-col justify-between p-5 transition-all hover:border-slate-300 hover:shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[11px] text-slate-500">
                        {project.repoOwner}
                      </p>
                      <h2 className="mt-0.5 flex items-center gap-1.5 truncate font-display text-lg font-bold text-slate-900 group-hover:text-[#0F766E]">
                        <span className="truncate">{project.name}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                      </h2>
                    </div>
                    <StatusBadge status={project.lastStatus} />
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {project.description || 'Repository imported and queued for structured analysis.'}
                  </p>

                  {isJobRunning(project.lastStatus) && latestJob && (
                    <div className="mt-4">
                      <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="truncate">{latestJob.currentStep || 'Processing...'}</span>
                        <span className="font-mono">{latestJob.progress || 0}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                          style={{ width: `${latestJob.progress || 10}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    {project.primaryLang && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: langColor }} />
                        {project.primaryLang}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5" />
                      {project.stars}
                    </span>
                    {typeof overallScore === 'number' && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">
                        {overallScore}/100
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span>{formatRelativeDate(project.lastAnalyzedAt || project.updatedAt)}</span>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, project)}
                      title="Delete project"
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
