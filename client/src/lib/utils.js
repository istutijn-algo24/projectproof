export const LANG_COLORS = {
  JavaScript: '#D97706',
  TypeScript: '#2563EB',
  Python: '#0F766E',
  Java: '#B45309',
  'C++': '#BE123C',
  C: '#475569',
  Go: '#0284C7',
  Rust: '#C2410C',
  HTML: '#EA580C',
  CSS: '#0891B2',
  SCSS: '#DB2777',
  Prisma: '#0F172A',
  Shell: '#15803D',
  Dockerfile: '#0369A1',
};

export function formatRelativeDate(dateStr) {
  if (!dateStr) return 'Never';
  const date = new Date(dateStr);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDuration(ms) {
  if (ms == null) return '—';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function isJobRunning(status) {
  return [
    'QUEUED',
    'FETCHING_REPO',
    'ANALYZING_STRUCTURE',
    'GENERATING_AI_INSIGHTS',
    'GENERATING_DOCS',
  ].includes(status);
}

export function downloadTextFile(filename, content, mimeType = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseGitHubUrlClient(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let candidate = rawUrl.trim();
  if (!candidate) return null;
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(candidate)) {
    candidate = `https://github.com/${candidate}`;
  } else if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (!['github.com', 'www.github.com'].includes(parsed.hostname.toLowerCase())) return null;
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!owner || !repo) return null;
    return { owner, repo, url: `https://github.com/${owner}/${repo}` };
  } catch {
    return null;
  }
}

export const CATEGORY_LABELS = {
  DOCUMENTATION: 'Documentation',
  TESTING: 'Testing',
  ERROR_HANDLING: 'Error Handling',
  SECURITY: 'Security Review',
  CODE_QUALITY: 'Code Quality',
  DEPENDENCIES: 'Dependencies',
  PERFORMANCE: 'Performance',
};
