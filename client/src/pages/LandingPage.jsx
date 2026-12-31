import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  GitBranch,
  FileText,
  Sparkles,
  ShieldCheck,
  Layers,
  Terminal,
  CheckCircle2,
  FolderTree,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';

const WORKFLOW_STEPS = [
  { num: '01', title: 'Sign in & connect', desc: 'Create your student workspace to save every project analysis and documentation draft.' },
  { num: '02', title: 'Paste a GitHub URL', desc: 'Validate any public repository URL built in React, Node.js, Python, Java, Go, or C++.' },
  { num: '03', title: 'Repository scan', desc: 'Extract file tree, languages, frameworks, dependencies, configs, tests, and doc gaps.' },
  { num: '04', title: 'AI architecture brief', desc: 'Receive clear explanations of system design, APIs, database models, and key source files.' },
  { num: '05', title: 'Editable documentation', desc: 'Refine generated Markdown, visualize Mermaid diagrams, save versions, and export .md files.' },
  { num: '06', title: 'Improvement review', desc: 'Act on prioritized suggestions tied directly to files before your viva or interview.' },
];

const MODULES = [
  {
    icon: FolderTree,
    title: 'GitHub Repository Analyzer',
    desc: 'Fetches metadata, README, recursive file trees, language shares, frameworks, and manifests via Octokit without guesswork.',
    bullets: ['Frontend / backend / database detection', 'Config, test & doc-gap identification', 'Interactive searchable file explorer'],
  },
  {
    icon: Sparkles,
    title: 'AI Project Intelligence',
    desc: 'Turns source excerpts and metadata into structured, schema-validated explanations you can actually present with confidence.',
    bullets: ['Problem statement & architecture style', 'Endpoint & database model overview', 'Viva & interview talking points'],
  },
  {
    icon: FileText,
    title: 'Editable Documentation Generator',
    desc: 'Generates polished technical documentation with embedded Mermaid architecture diagrams and direct links to GitHub files.',
    bullets: ['Live split-pane Markdown editor', 'Version history saved in MySQL', 'One-click Markdown (.md) export'],
  },
  {
    icon: ShieldCheck,
    title: 'Project Improvement Assistant',
    desc: 'Flags documentation gaps, missing tests, error-handling checks, dependency risks, and reviewable security hints.',
    bullets: ['Severity & category filtering', 'File-linked evidence & remediation', 'Clear automated-review disclaimers'],
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
              Turn any GitHub repo into clear architecture, docs, and proof you know your code.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              ProjectProof helps engineering students analyze existing repositories, understand every important file and dependency, generate editable Markdown documentation, and fix weak spots before project reviews or technical interviews.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to={user ? '/projects/new' : '/register'} className="pp-btn-primary px-5 py-3 text-sm">
                {user ? 'Analyze a Repository' : 'Start Free as a Student'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to={user ? '/dashboard' : '/login'} className="pp-btn-secondary px-5 py-3 text-sm">
                {user ? 'Open Dashboard' : 'Explore Demo Workspace'}
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                Public GitHub URLs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                Mermaid Diagrams
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                Markdown Export
              </span>
            </div>
          </div>

          {/* Realistic Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-600">
                  <GitBranch className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>projectproof-samples/campus-study-planner</span>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                  Analyzed
                </span>
              </div>

              <div className="space-y-5 p-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Architecture Style
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-slate-900">
                    Three-Tier Full-Stack (React + Express + MySQL)
                  </p>
                </div>

                {/* Language bar */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-600">
                    <span className="font-medium">Language Breakdown</span>
                    <span className="font-mono text-slate-400">46 files scanned</span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="bg-amber-500" style={{ width: '71.4%' }} />
                    <div className="bg-cyan-600" style={{ width: '15.6%' }} />
                    <div className="bg-slate-800" style={{ width: '7.8%' }} />
                    <div className="bg-orange-500" style={{ width: '5.2%' }} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />JavaScript 71.4%</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-cyan-600" />CSS 15.6%</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-800" />Prisma 7.8%</span>
                  </div>
                </div>

                {/* Layer summary */}
                <div className="grid grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Layers className="h-3.5 w-3.5 text-sky-600" />
                      Frontend
                    </div>
                    <p className="mt-1 text-slate-500">React, Vite, Tailwind</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Terminal className="h-3.5 w-3.5 text-[#0F766E]" />
                      Backend
                    </div>
                    <p className="mt-1 text-slate-500">Express, Zod, JWT</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <BookOpen className="h-3.5 w-3.5 text-amber-700" />
                      Database
                    </div>
                    <p className="mt-1 text-slate-500">MySQL, Prisma ORM</p>
                  </div>
                </div>

                {/* Sample improvement alert */}
                <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                      Top Improvement Hint
                    </span>
                    <span className="font-mono text-[11px] text-amber-700">server/package.json</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    No automated test files detected across 46 scanned files. Consider adding Vitest + Supertest checks for auth and task routes.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">Version 1 Platform</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-slate-900">
            Four focused modules built around real repositories
          </h2>
          <p className="mt-3 text-slate-600">
            Every explanation and recommendation stays grounded in the actual files fetched from GitHub — saved permanently inside your dashboard.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div key={mod.title} className="pp-card p-6 transition-shadow hover:shadow-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F766E]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{mod.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{mod.desc}</p>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  {mod.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6-Step Workflow */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">How it works</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-slate-900">
              From GitHub URL to presentation-ready docs
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="border-t-2 border-slate-200 pt-4">
                <span className="font-mono text-xs font-semibold text-[#0F766E]">{step.num}</span>
                <h3 className="mt-1.5 font-display text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#0F172A] px-8 py-12 text-white md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Ready to explain your project clearly?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-300">
              Create your free account or sign in with the seeded demo workspace to explore a full repository breakdown immediately.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={user ? '/projects/new' : '/register'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#14B8A6] hover:text-slate-950"
            >
              {user ? 'Add Repository' : 'Create Student Account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2 font-medium text-slate-700">
            <GitBranch className="h-3.5 w-3.5 text-[#0F766E]" />
            <span>ProjectProof v1.0</span>
          </div>
          <p>Automated improvement suggestions are review hints, not guarantees of defects or vulnerabilities.</p>
        </footer>
      </section>
    </div>
  );
}
