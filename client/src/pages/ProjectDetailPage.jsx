import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  Star,
  GitFork,
  AlertCircle,
  Layers,
  FolderTree,
  Sparkles,
  FileText,
  ShieldAlert,
  History,
  Save,
  Download,
  Copy,
  Check,
  Database,
  Server,
  Monitor,
  FlaskConical,
  Wrench,
  BookOpen,
  Info,
  Loader2,
  Plus,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api.js';
import {
  CATEGORY_LABELS,
  downloadTextFile,
  formatDuration,
  formatRelativeDate,
  isJobRunning,
  LANG_COLORS,
} from '../lib/utils.js';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import MermaidDiagram from '../components/MermaidDiagram.jsx';
import MarkdownView from '../components/MarkdownView.jsx';
import FileTree from '../components/FileTree.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Layers },
  { id: 'files', label: 'File Structure', icon: FolderTree },
  { id: 'ai', label: 'AI Analysis', icon: Sparkles },
  { id: 'docs', label: 'Documentation', icon: FileText },
  { id: 'improvements', label: 'Improvements', icon: ShieldAlert },
  { id: 'jobs', label: 'Job History', icon: History },
];

const SEVERITY_STYLES = {
  HIGH: 'bg-rose-50 text-rose-700 border-rose-200',
  MEDIUM: 'bg-amber-50 text-amber-800 border-amber-200',
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function ProjectDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('overview');
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [docTitle, setDocTitle] = useState('');
  const [docContent, setDocContent] = useState('');
  const [docViewMode, setDocViewMode] = useState('split'); // edit | split | preview
  const [saveNotice, setSaveNotice] = useState('');
  const [suggestionFilter, setSuggestionFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [copiedId, setCopiedId] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const res = await api.get(`/projects/${id}`);
      return res.data.project;
    },
    refetchInterval: (query) => {
      const project = query.state.data;
      if (!project) return false;
      const latestJob = project.jobs?.[0];
      return isJobRunning(project.lastStatus) || (latestJob && isJobRunning(latestJob.status)) ? 2000 : false;
    },
  });

  const project = data;
  const latestAnalysis = project?.analyses?.[0] || null;
  const documents = project?.documents || [];
  const jobs = project?.jobs || [];
  const latestJob = jobs[0] || null;
  const running = isJobRunning(project?.lastStatus) || (latestJob && isJobRunning(latestJob.status));

  // Sync selected document into editor state
  useEffect(() => {
    if (!documents.length) return;
    const current = documents.find((d) => d.id === selectedDocId) || documents[0];
    if (current.id !== selectedDocId) {
      setSelectedDocId(current.id);
      setDocTitle(current.title);
      setDocContent(current.content);
    }
  }, [documents, selectedDocId]);

  const reanalyzeMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/projects/${id}/analyze`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const saveDocMutation = useMutation({
    mutationFn: async ({ docId, title, content }) => {
      const res = await api.put(`/documents/${docId}`, { title, content });
      return res.data.document;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setSaveNotice('Saved to database');
      setTimeout(() => setSaveNotice(''), 2500);
    },
  });

  const newVersionDocMutation = useMutation({
    mutationFn: async ({ title, content }) => {
      const res = await api.post(`/projects/${id}/documents`, {
        title,
        content,
        analysisId: latestAnalysis?.id || null,
        mermaidDiagram: latestAnalysis?.architectureMermaid || null,
      });
      return res.data.document;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      setSelectedDocId(created.id);
      setSaveNotice(`Saved as v${created.version}`);
      setTimeout(() => setSaveNotice(''), 2500);
    },
  });

  const updateSuggestionMutation = useMutation({
    mutationFn: async ({ suggestionId, status }) => {
      const res = await api.patch(`/suggestions/${suggestionId}`, { status });
      return res.data.suggestion;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
    },
  });

  const handleCopy = (text, key) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(''), 1800);
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading repository intelligence..." />;
  }

  if (isError || !project) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <div className="pp-card p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <h1 className="mt-3 font-display text-xl font-bold text-slate-900">Unable to load project</h1>
          <p className="mt-1.5 text-sm text-slate-600">{getApiErrorMessage(error, 'Project not found.')}</p>
          <Link to="/dashboard" className="pp-btn-secondary mt-5">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const meta = latestAnalysis?.metadata || {};
  const languages = latestAnalysis?.languages || {};
  const frameworks = latestAnalysis?.frameworks || [];
  const dependencies = latestAnalysis?.dependencies || [];
  const layers = latestAnalysis?.architectureLayers || {};
  const aiReport = latestAnalysis?.aiReport || null;
  const scores = latestAnalysis?.scoreBreakdown || null;
  const suggestions = latestAnalysis?.suggestions || [];
  const blobBase = `${project.repoUrl}/blob/${project.defaultBranch || meta.defaultBranch || 'main'}`;

  const filteredSuggestions = suggestions.filter((s) => {
    const matchCat = suggestionFilter === 'ALL' || s.category === suggestionFilter;
    const matchSev = severityFilter === 'ALL' || s.severity === severityFilter;
    return matchCat && matchSev;
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top breadcrumb & header */}
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {project.repoOwner}/{project.repoName}
            </h1>
            <StatusBadge status={project.lastStatus} />
            {latestAnalysis && (
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-xs text-slate-600">
                Analysis v{latestAnalysis.version}
              </span>
            )}
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
            {project.description || 'Public GitHub repository managed inside ProjectProof.'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#0F766E] hover:underline"
            >
              View on GitHub <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5" /> {project.stars} stars
            </span>
            <span className="inline-flex items-center gap-1">
              <GitFork className="h-3.5 w-3.5" /> {project.forks} forks
            </span>
            {project.primaryLang && (
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: LANG_COLORS[project.primaryLang] || '#64748B' }}
                />
                {project.primaryLang}
              </span>
            )}
            <span>Last analyzed: {formatRelativeDate(project.lastAnalyzedAt)}</span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {documents[0] && (
            <button
              type="button"
              onClick={() => downloadTextFile(`${project.repoName}-docs.md`, docContent || documents[0].content)}
              className="pp-btn-secondary py-2"
            >
              <Download className="h-4 w-4" />
              Export .md
            </button>
          )}
          <button
            type="button"
            disabled={running || reanalyzeMutation.isPending}
            onClick={() => reanalyzeMutation.mutate()}
            className="pp-btn-primary py-2"
          >
            <RefreshCw className={`h-4 w-4 ${running || reanalyzeMutation.isPending ? 'animate-spin' : ''}`} />
            {running ? 'Analyzing...' : 'Re-run Analysis'}
          </button>
        </div>
      </div>

      {/* Live Job Progress Banner */}
      {running && latestJob && (
        <div className="mt-5 rounded-xl border border-teal-200 bg-[#F0FDFA] p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-teal-900">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
              <span>{latestJob.currentStep || 'Processing repository...'}</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0F766E]">{latestJob.progress || 0}%</span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-teal-100">
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
              style={{ width: `${Math.max(8, latestJob.progress || 8)}%` }}
            />
          </div>
        </div>
      )}

      {/* Failed Job Error Banner */}
      {!running && project.lastStatus === 'FAILED' && latestJob?.errorMessage && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Latest analysis job failed</p>
            <p className="mt-0.5 text-xs text-rose-700">{latestJob.errorMessage}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'border-[#0F766E] text-[#0F766E]'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.id === 'improvements' && suggestions.length > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {suggestions.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Empty state if no analysis completed yet */}
      {!latestAnalysis && activeTab !== 'jobs' ? (
        <div className="pp-card mt-6 p-12 text-center">
          {running ? (
            <LoadingSpinner label="Analyzing repository structure, dependencies, and generating documentation..." />
          ) : (
            <>
              <p className="font-display text-lg font-bold text-slate-900">No completed analysis yet</p>
              <p className="mt-1.5 text-sm text-slate-600">
                Click &ldquo;Re-run Analysis&rdquo; above to scan this GitHub repository and generate your report.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="mt-6">
          {/* ============ OVERVIEW TAB ============ */}
          {activeTab === 'overview' && latestAnalysis && (
            <div className="space-y-6">
              {/* Summary + Score */}
              <div className="grid gap-5 lg:grid-cols-3">
                <div className="pp-card p-6 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900">Executive Summary</h2>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      Source: {latestAnalysis.aiProvider === 'openai' ? `OpenAI (${latestAnalysis.aiModel})` : latestAnalysis.aiProvider}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    {latestAnalysis.summary || aiReport?.projectSummary}
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-slate-400">Files Scanned</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                        {meta.totalFilesScanned ?? '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Directories</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                        {meta.totalDirectories ?? '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Dependencies</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                        {dependencies.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Test Files</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                        {latestAnalysis.testFiles?.length ?? 0}
                      </p>
                    </div>
                  </div>
                </div>

                {scores && (
                  <div className="pp-card p-6">
                    <div className="flex items-baseline justify-between">
                      <h2 className="font-display text-lg font-bold text-slate-900">Readiness Score</h2>
                      <span className="font-display text-3xl font-extrabold text-[#0F766E]">
                        {scores.overall}
                        <span className="text-sm font-medium text-slate-400">/100</span>
                      </span>
                    </div>
                    <div className="mt-4 space-y-3">
                      {[
                        { label: 'Structure', val: scores.structure },
                        { label: 'Documentation', val: scores.documentation },
                        { label: 'Testing', val: scores.testing },
                        { label: 'Repo Hygiene', val: scores.hygiene },
                      ].map((metric) => (
                        <div key={metric.label}>
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="font-medium text-slate-600">{metric.label}</span>
                            <span className="font-mono font-semibold text-slate-800">{metric.val}%</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#0F766E]"
                              style={{ width: `${metric.val}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Languages + Frameworks */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="pp-card p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">Programming Languages</h2>
                  {Object.keys(languages).length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">No language breakdown reported.</p>
                  ) : (
                    <>
                      <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        {Object.entries(languages).map(([lang, info]) => (
                          <div
                            key={lang}
                            title={`${lang}: ${info.percentage}%`}
                            style={{
                              width: `${info.percentage}%`,
                              backgroundColor: LANG_COLORS[lang] || '#64748B',
                            }}
                          />
                        ))}
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                        {Object.entries(languages).map(([lang, info]) => (
                          <div key={lang} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: LANG_COLORS[lang] || '#64748B' }}
                              />
                              {lang}
                            </span>
                            <span className="font-mono text-slate-500">{info.percentage}%</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="pp-card p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">Detected Frameworks & Tools</h2>
                  {frameworks.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">No major frameworks detected in manifests.</p>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {frameworks.map((fw) => (
                        <span
                          key={fw.name}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
                        >
                          <span>{fw.name}</span>
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-500">
                            {fw.layer}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Architecture Layers */}
              <div>
                <h2 className="mb-3 font-display text-base font-bold text-slate-900">Architecture Components</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    { key: 'frontend', label: 'Frontend', icon: Monitor, detected: layers.frontend?.detected, detail: layers.frontend?.frameworks?.join(', ') || `${layers.frontend?.fileCount || 0} files` },
                    { key: 'backend', label: 'Backend', icon: Server, detected: layers.backend?.detected, detail: layers.backend?.frameworks?.join(', ') || `${layers.backend?.fileCount || 0} files` },
                    { key: 'database', label: 'Database', icon: Database, detected: layers.database?.detected, detail: layers.database?.technologies?.join(', ') || 'None detected' },
                    { key: 'testing', label: 'Testing', icon: FlaskConical, detected: layers.testing?.detected, detail: layers.testing?.fileCount ? `${layers.testing.fileCount} test file(s)` : 'No tests found' },
                    { key: 'devops', label: 'Config / DevOps', icon: Wrench, detected: layers.devops?.detected || (layers.devops?.configCount || 0) > 0, detail: layers.devops?.tools?.join(', ') || `${layers.devops?.configCount || 0} config files` },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.key} className="pp-card p-4">
                        <div className="flex items-center justify-between">
                          <Icon className={`h-4 w-4 ${item.detected ? 'text-[#0F766E]' : 'text-slate-300'}`} />
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              item.detected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {item.detected ? 'Detected' : 'Missing'}
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm font-bold text-slate-900">{item.label}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{item.detail}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Architecture Diagram */}
              {latestAnalysis.architectureMermaid && (
                <MermaidDiagram
                  chart={latestAnalysis.architectureMermaid}
                  title="Generated Architecture Diagram"
                />
              )}

              {/* Dependencies table */}
              {dependencies.length > 0 && (
                <div className="pp-card overflow-hidden">
                  <div className="border-b border-slate-200 px-6 py-4">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Parsed Dependencies ({dependencies.length})
                    </h2>
                  </div>
                  <div className="max-h-72 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-slate-500 uppercase tracking-wide">
                        <tr>
                          <th className="px-6 py-2.5 font-semibold">Package</th>
                          <th className="px-6 py-2.5 font-semibold">Version</th>
                          <th className="px-6 py-2.5 font-semibold">Scope</th>
                          <th className="px-6 py-2.5 font-semibold">Manifest</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dependencies.slice(0, 60).map((dep, idx) => (
                          <tr key={`${dep.source}-${dep.name}-${idx}`} className="hover:bg-slate-50">
                            <td className="px-6 py-2.5 font-mono font-medium text-slate-800">{dep.name}</td>
                            <td className="px-6 py-2.5 font-mono text-slate-500">{dep.version}</td>
                            <td className="px-6 py-2.5">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600">
                                {dep.scope}
                              </span>
                            </td>
                            <td className="px-6 py-2.5 font-mono text-slate-500">{dep.source}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============ FILE STRUCTURE TAB ============ */}
          {activeTab === 'files' && latestAnalysis && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="pp-card p-6 lg:col-span-7">
                <h2 className="font-display text-base font-bold text-slate-900">Repository File Tree</h2>
                <p className="mt-1 mb-4 text-xs text-slate-500">
                  Browse scanned folders and click any file icon to open it directly on GitHub.
                </p>
                <FileTree
                  tree={latestAnalysis.fileTree}
                  repoUrl={project.repoUrl}
                  branch={project.defaultBranch || meta.defaultBranch || 'main'}
                />
              </div>

              <div className="space-y-5 lg:col-span-5">
                <div className="pp-card p-5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Important Source Files ({latestAnalysis.importantFiles?.length || 0})
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs">
                    {(latestAnalysis.importantFiles || []).slice(0, 12).map((f) => (
                      <li key={f.path} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                        <a
                          href={`${blobBase}/${f.path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate font-mono text-slate-700 hover:text-[#0F766E] hover:underline"
                        >
                          {f.path}
                        </a>
                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-500">
                          {f.category}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pp-card p-5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Configuration Files ({latestAnalysis.configFiles?.length || 0})
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(latestAnalysis.configFiles || []).map((cf) => (
                      <a
                        key={cf}
                        href={`${blobBase}/${cf}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-[#0F766E] hover:text-[#0F766E]"
                      >
                        {cf}
                      </a>
                    ))}
                  </div>
                </div>

                <div className="pp-card p-5">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Documentation Gaps ({latestAnalysis.docGaps?.length || 0})
                  </h3>
                  {latestAnalysis.docGaps?.length ? (
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700">
                      {latestAnalysis.docGaps.map((gap, i) => (
                        <li key={i} className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span>{gap}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-emerald-700">No major documentation gaps detected.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============ AI ANALYSIS TAB ============ */}
          {activeTab === 'ai' && aiReport && (
            <div className="space-y-6">
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <p>
                  Generated using <strong>{latestAnalysis.aiProvider}</strong> ({latestAnalysis.aiModel}).
                  {latestAnalysis.aiProvider === 'deterministic-fallback' &&
                    ' Add an OPENAI_API_KEY in server/.env to enable deeper LLM-generated explanations.'}
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="pp-card p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">Problem Statement</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{aiReport.problemStatement}</p>
                  <h3 className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">Key Objectives</h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                    {(aiReport.objectives || []).map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pp-card p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">Architecture Explanation</h2>
                  <p className="mt-1 inline-block rounded bg-[#F0FDFA] px-2 py-0.5 text-xs font-semibold text-[#0F766E]">
                    {aiReport.architectureStyle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    {aiReport.architectureExplanation?.replace(/\*\*/g, '')}
                  </p>
                </div>
              </div>

              {/* Key Features */}
              <div className="pp-card p-6">
                <h2 className="font-display text-base font-bold text-slate-900">Important Features & Linked Files</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {(aiReport.keyFeatures || []).map((feat, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                      <h3 className="font-display text-sm font-bold text-slate-900">{feat.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{feat.description}</p>
                      {feat.relatedFiles?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {feat.relatedFiles.map((fp) => (
                            <a
                              key={fp}
                              href={`${blobBase}/${fp}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-[#0F766E] hover:underline"
                            >
                              {fp}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* API & Database Overview */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="pp-card p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">API Overview</h2>
                  <p className="mt-2 text-sm text-slate-600">{aiReport.apiAndDatabaseOverview?.apiSummary}</p>
                  {aiReport.apiAndDatabaseOverview?.endpoints?.length > 0 && (
                    <div className="mt-4 space-y-2">
                      {aiReport.apiAndDatabaseOverview.endpoints.map((ep, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs">
                          <span className="shrink-0 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                            {ep.method}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-mono font-semibold text-slate-800">{ep.path}</p>
                            <p className="mt-0.5 text-slate-500">{ep.purpose}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pp-card p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">Database & Installation</h2>
                  <p className="mt-2 text-sm text-slate-600">{aiReport.apiAndDatabaseOverview?.databaseSummary}</p>
                  {aiReport.apiAndDatabaseOverview?.modelsOrTables?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {aiReport.apiAndDatabaseOverview.modelsOrTables.map((model) => (
                        <span key={model} className="rounded-md bg-amber-50 px-2 py-1 font-mono text-xs font-medium text-amber-800 border border-amber-200">
                          {model}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Setup & Execution Commands
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy((aiReport.installationSteps || []).join('\n'), 'install')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                      >
                        {copiedId === 'install' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedId === 'install' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded-lg bg-[#0B1220] p-3.5 font-mono text-xs leading-relaxed text-slate-200">
                      {(aiReport.installationSteps || []).join('\n')}
                    </pre>
                  </div>
                </div>
              </div>

              {/* Important files explained */}
              <div className="pp-card p-6">
                <h2 className="font-display text-base font-bold text-slate-900">Important Files Explained</h2>
                <div className="mt-4 divide-y divide-slate-100">
                  {(aiReport.importantFilesExplained || []).map((f, idx) => (
                    <div key={idx} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <a
                        href={`${blobBase}/${f.path}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 font-mono text-xs font-semibold text-[#0F766E] hover:underline"
                      >
                        {f.path}
                      </a>
                      <div className="sm:text-right">
                        <p className="text-xs font-semibold text-slate-800">{f.role}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{f.details}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Limitations & Talking Points */}
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="pp-card p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">Limitations & Future Scope</h2>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Current Limitations</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                    {(aiReport.limitations || []).map((l, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span>{l}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Future Improvements</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                    {(aiReport.futureImprovements || []).map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pp-card p-6">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#0F766E]" />
                    <h2 className="font-display text-base font-bold text-slate-900">Viva & Interview Talking Points</h2>
                  </div>
                  <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700">
                    {(aiReport.presentationTalkingPoints || []).map((pt, i) => (
                      <li key={i} className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs">
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ============ DOCUMENTATION TAB ============ */}
          {activeTab === 'docs' && (
            <div className="space-y-4">
              <div className="pp-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedDocId || ''}
                    onChange={(e) => {
                      const doc = documents.find((d) => d.id === e.target.value);
                      if (doc) {
                        setSelectedDocId(doc.id);
                        setDocTitle(doc.title);
                        setDocContent(doc.content);
                      }
                    }}
                    className="pp-input w-auto py-1.5 text-xs"
                  >
                    {documents.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        v{doc.version} — {doc.title} {doc.isEdited ? '(Edited)' : ''}
                      </option>
                    ))}
                  </select>

                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                    {[
                      { id: 'edit', label: 'Edit' },
                      { id: 'split', label: 'Split' },
                      { id: 'preview', label: 'Preview' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDocViewMode(m.id)}
                        className={`rounded-md px-2.5 py-1 font-medium ${
                          docViewMode === m.id ? 'bg-white text-slate-900 shadow-hairline' : 'text-slate-500'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {saveNotice && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                      {saveNotice}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!selectedDocId || saveDocMutation.isPending}
                    onClick={() =>
                      saveDocMutation.mutate({
                        docId: selectedDocId,
                        title: docTitle,
                        content: docContent,
                      })
                    }
                    className="pp-btn-primary py-1.5 text-xs"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saveDocMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    disabled={!docContent.trim() || newVersionDocMutation.isPending}
                    onClick={() =>
                      newVersionDocMutation.mutate({
                        title: docTitle || `${project.repoName} Documentation`,
                        content: docContent,
                      })
                    }
                    className="pp-btn-secondary py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Version
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile(`${project.repoName}-documentation.md`, docContent)}
                    className="pp-btn-secondary py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export .md
                  </button>
                </div>
              </div>

              <div className="pp-card p-4">
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Document Title"
                  className="pp-input mb-4 font-display text-base font-bold"
                />

                <div className={`grid gap-4 ${docViewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
                  {(docViewMode === 'edit' || docViewMode === 'split') && (
                    <textarea
                      value={docContent}
                      onChange={(e) => setDocContent(e.target.value)}
                      spellCheck={false}
                      className="min-h-[540px] w-full rounded-lg border border-slate-200 bg-[#0B1220] p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-[#0F766E] focus:outline-none"
                    />
                  )}
                  {(docViewMode === 'preview' || docViewMode === 'split') && (
                    <div className="max-h-[600px] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6">
                      <MarkdownView content={docContent} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============ IMPROVEMENTS TAB ============ */}
          {activeTab === 'improvements' && (
            <div className="space-y-5">
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p>
                  <strong>Important disclaimer:</strong> These are automated recommendations based on static heuristics and/or AI review. They are intended to guide further inspection — <strong>not</strong> guarantees that a security vulnerability or software defect exists.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {['ALL', 'DOCUMENTATION', 'TESTING', 'ERROR_HANDLING', 'SECURITY', 'CODE_QUALITY', 'DEPENDENCIES', 'PERFORMANCE'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSuggestionFilter(cat)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                        suggestionFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {cat === 'ALL' ? 'All Categories' : CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>

                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="pp-input w-auto py-1.5 text-xs"
                >
                  <option value="ALL">All Priorities</option>
                  <option value="HIGH">High Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="LOW">Low Priority</option>
                </select>
              </div>

              {filteredSuggestions.length === 0 ? (
                <div className="pp-card p-10 text-center text-sm text-slate-500">
                  No recommendations match your selected filters.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSuggestions.map((s) => (
                    <div key={s.id} className="pp-card p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SEVERITY_STYLES[s.severity]}`}>
                              {s.severity}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                              {CATEGORY_LABELS[s.category] || s.category}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400">
                              {s.source === 'ai-review' ? 'AI Review' : 'Static Check'}
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-base font-bold text-slate-900">{s.title}</h3>
                        </div>

                        <select
                          value={s.status}
                          onChange={(e) =>
                            updateSuggestionMutation.mutate({ suggestionId: s.id, status: e.target.value })
                          }
                          className="pp-input w-auto shrink-0 py-1 text-xs font-medium"
                        >
                          <option value="OPEN">Open</option>
                          <option value="ACKNOWLEDGED">Acknowledged</option>
                          <option value="RESOLVED">Resolved</option>
                          <option value="DISMISSED">Dismissed</option>
                        </select>
                      </div>

                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.explanation}</p>

                      <div className="mt-3 rounded-lg bg-[#F0FDFA] p-3 text-xs leading-relaxed text-teal-950">
                        <span className="font-semibold text-[#0F766E]">Suggested Action: </span>
                        {s.recommendation}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        {s.filePath && (
                          <a
                            href={`${blobBase}/${s.filePath}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono font-medium text-[#0F766E] hover:underline"
                          >
                            {s.filePath}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {s.evidence && <span className="italic text-slate-400">{s.evidence}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============ JOB HISTORY TAB ============ */}
          {activeTab === 'jobs' && (
            <div className="pp-card overflow-hidden">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="font-display text-base font-bold text-slate-900">Analysis Job History</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tracks every scan triggered for this repository, including processing duration and errors.
                </p>
              </div>
              {jobs.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No jobs recorded yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase tracking-wide">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Status</th>
                        <th className="px-6 py-3 font-semibold">Step</th>
                        <th className="px-6 py-3 font-semibold">Progress</th>
                        <th className="px-6 py-3 font-semibold">Duration</th>
                        <th className="px-6 py-3 font-semibold">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.map((job) => (
                        <tr key={job.id}>
                          <td className="px-6 py-3">
                            <StatusBadge status={job.status} />
                          </td>
                          <td className="px-6 py-3 text-slate-700">
                            <p>{job.currentStep || '—'}</p>
                            {job.errorMessage && (
                              <p className="mt-1 text-rose-600">{job.errorMessage}</p>
                            )}
                          </td>
                          <td className="px-6 py-3 font-mono text-slate-600">{job.progress}%</td>
                          <td className="px-6 py-3 font-mono text-slate-600">{formatDuration(job.durationMs)}</td>
                          <td className="px-6 py-3 text-slate-500">{formatRelativeDate(job.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
