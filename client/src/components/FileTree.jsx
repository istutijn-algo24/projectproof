import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileCode2,
  FileText,
  Database,
  Settings,
  FlaskConical,
  ExternalLink,
} from 'lucide-react';

const CATEGORY_META = {
  frontend: { icon: FileCode2, color: 'text-sky-600', badge: 'bg-sky-50 text-sky-700' },
  backend: { icon: FileCode2, color: 'text-teal-700', badge: 'bg-teal-50 text-teal-800' },
  database: { icon: Database, color: 'text-amber-700', badge: 'bg-amber-50 text-amber-800' },
  config: { icon: Settings, color: 'text-slate-600', badge: 'bg-slate-100 text-slate-700' },
  test: { icon: FlaskConical, color: 'text-emerald-700', badge: 'bg-emerald-50 text-emerald-700' },
  doc: { icon: FileText, color: 'text-indigo-700', badge: 'bg-indigo-50 text-indigo-700' },
  source: { icon: FileCode2, color: 'text-slate-500', badge: 'bg-slate-50 text-slate-600' },
};

function TreeNode({ node, depth, repoUrl, branch, filter }) {
  const [open, setOpen] = useState(depth < 2);

  if (node.type === 'dir') {
    const children = node.children || [];
    const matchingChildren = filter
      ? children.filter((child) => nodeMatches(child, filter.toLowerCase()))
      : children;

    if (filter && matchingChildren.length === 0) return null;

    return (
      <div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-sm text-slate-700 hover:bg-slate-100"
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
        >
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          )}
          {open ? (
            <FolderOpen className="h-4 w-4 shrink-0 text-amber-500" />
          ) : (
            <Folder className="h-4 w-4 shrink-0 text-amber-500" />
          )}
          <span className="truncate font-mono text-xs font-medium">{node.name}</span>
        </button>
        {open && (
          <div>
            {matchingChildren.map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                depth={depth + 1}
                repoUrl={repoUrl}
                branch={branch}
                filter={filter}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const meta = CATEGORY_META[node.category] || CATEGORY_META.source;
  const Icon = meta.icon;
  const githubLink = repoUrl ? `${repoUrl}/blob/${branch || 'main'}/${node.path}` : null;

  return (
    <div
      className="group flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-slate-50"
      style={{ paddingLeft: `${depth * 14 + 26}px` }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <Icon className={`h-3.5 w-3.5 shrink-0 ${meta.color}`} />
        <span className="truncate font-mono text-xs text-slate-700">{node.name}</span>
        {node.category && node.category !== 'source' && (
          <span className={`hidden rounded px-1.5 py-0.5 text-[10px] font-medium sm:inline-block ${meta.badge}`}>
            {node.category}
          </span>
        )}
      </div>
      {githubLink && (
        <a
          href={githubLink}
          target="_blank"
          rel="noopener noreferrer"
          title="Open file on GitHub"
          className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 text-slate-400 hover:text-[#0F766E]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

function nodeMatches(node, query) {
  if (node.path.toLowerCase().includes(query) || node.name.toLowerCase().includes(query)) return true;
  if (node.category && node.category.toLowerCase().includes(query)) return true;
  if (node.children) return node.children.some((c) => nodeMatches(c, query));
  return false;
}

export default function FileTree({ tree, repoUrl, branch }) {
  const [filter, setFilter] = useState('');

  if (!tree || !tree.children?.length) {
    return <p className="text-sm text-slate-500">No file tree data available.</p>;
  }

  return (
    <div>
      <div className="mb-3">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter files by name, path, or category (e.g. backend, test, prisma)..."
          className="pp-input py-2 text-xs"
        />
      </div>
      <div className="max-h-[480px] overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">
        {tree.children.map((child) => (
          <TreeNode
            key={child.path}
            node={child}
            depth={0}
            repoUrl={repoUrl}
            branch={branch}
            filter={filter}
          />
        ))}
      </div>
    </div>
  );
}
