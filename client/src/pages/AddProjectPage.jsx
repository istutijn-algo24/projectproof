import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  GitBranch,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Info,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api.js';
import { parseGitHubUrlClient } from '../lib/utils.js';

const EXAMPLE_REPOS = [
  { label: 'expressjs/express', url: 'https://github.com/expressjs/express' },
  { label: 'pallets/flask', url: 'https://github.com/pallets/flask' },
  { label: 'axios/axios', url: 'https://github.com/axios/axios' },
  { label: 'prisma/prisma-examples', url: 'https://github.com/prisma/prisma-examples' },
];

export default function AddProjectPage() {
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState('');
  const [customName, setCustomName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const preview = parseGitHubUrlClient(repoUrl);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!preview) {
      setError('Please enter a valid public GitHub repository URL (for example: https://github.com/owner/repo).');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/projects', {
        repoUrl: preview.url,
        name: customName.trim() || undefined,
        autoAnalyze: true,
      });
      navigate(`/projects/${data.project.id}`);
    } catch (err) {
      const existingId = err?.response?.data?.details?.projectId;
      if (existingId) {
        navigate(`/projects/${existingId}`);
        return;
      }
      setError(getApiErrorMessage(err, 'Could not add repository. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="pp-card mt-5 p-7 sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
          <GitBranch className="h-5 w-5" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
          Analyze a GitHub repository
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Paste any public GitHub URL. ProjectProof scans its file tree, detects frameworks and dependencies, builds an architecture report with a Mermaid diagram, drafts editable documentation, and lists actionable improvement hints.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="repo-url" className="pp-label">GitHub Repository URL</label>
            <input
              id="repo-url"
              type="text"
              required
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repository"
              className="pp-input font-mono text-sm"
            />
            {repoUrl.trim() && (
              <div className="mt-2 flex items-center gap-1.5 text-xs">
                {preview ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">
                      Valid repository: <span className="font-mono font-semibold">{preview.owner}/{preview.repo}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                    <span className="text-amber-700">Expected format: https://github.com/owner/repo</span>
                  </>
                )}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="project-name" className="pp-label">Display Name (Optional)</label>
            <input
              id="project-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={preview ? preview.repo : 'Leave blank to use repository name'}
              className="pp-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="pp-btn-primary w-full py-3">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>{submitting ? 'Starting Repository Analysis...' : 'Import & Start Analysis'}</span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        {/* Quick samples */}
        <div className="mt-7 border-t border-slate-100 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Quick public examples
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {EXAMPLE_REPOS.map((sample) => (
              <button
                key={sample.url}
                type="button"
                onClick={() => {
                  setRepoUrl(sample.url);
                  setError('');
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-700 transition-colors hover:border-[#0F766E] hover:bg-[#F0FDFA] hover:text-[#0F766E]"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <p>
            Version 1 supports <strong>public</strong> GitHub repositories only. Large monorepos are sampled responsibly (up to 500 tree files and 12 key source files per AI pass) to stay fast and within API limits.
          </p>
        </div>
      </div>
    </main>
  );
}
