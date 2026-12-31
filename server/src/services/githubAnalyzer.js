import { Octokit } from 'octokit';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '__pycache__',
  '.venv',
  'venv',
  'target',
  'coverage',
  '.cache',
  'vendor',
  '.idea',
  '.vscode',
]);

const CONFIG_PATTERNS = [
  /^package\.json$/i,
  /package\.json$/i,
  /^tsconfig.*\.json$/i,
  /^jsconfig\.json$/i,
  /^vite\.config\./i,
  /^next\.config\./i,
  /^tailwind\.config\./i,
  /^postcss\.config\./i,
  /^eslint/i,
  /^\.eslintrc/i,
  /^\.prettierrc/i,
  /^\.env\.example$/i,
  /^\.gitignore$/i,
  /^Dockerfile/i,
  /docker-compose\.ya?ml$/i,
  /^render\.yaml$/i,
  /^vercel\.json$/i,
  /^netlify\.toml$/i,
  /prisma\/schema\.prisma$/i,
  /^requirements\.txt$/i,
  /^pyproject\.toml$/i,
  /^Pipfile$/i,
  /^go\.mod$/i,
  /^Cargo\.toml$/i,
  /^pom\.xml$/i,
  /^build\.gradle/i,
  /^CMakeLists\.txt$/i,
  /^Makefile$/i,
  /\.github\/workflows\//i,
];

const TEST_PATTERNS = [
  /(^|\/)(__tests__|tests?|spec|e2e|cypress|playwright)\//i,
  /\.(test|spec)\.(js|jsx|ts|tsx|mjs|cjs|py|go|java|rs|cpp|cc)$/i,
  /(^|\/)test_[^/]+\.py$/i,
  /_test\.(go|py)$/i,
];

const IMPORTANT_FILE_PATTERNS = [
  /^README(\.md)?$/i,
  /(^|\/)(index|main|app|server)\.(js|jsx|ts|tsx|mjs|py|go|java|rs|cpp|c)$/i,
  /(^|\/)schema\.prisma$/i,
  /(^|\/)(routes?|controllers?|services?|models?|middleware)\//i,
  /(^|\/)package\.json$/i,
  /(^|\/)requirements\.txt$/i,
  /(^|\/)pyproject\.toml$/i,
  /(^|\/)go\.mod$/i,
  /(^|\/)Cargo\.toml$/i,
  /(^|\/)docker-compose\.ya?ml$/i,
  /(^|\/)Dockerfile$/i,
];

const BINARY_EXTS = /\.(png|jpe?g|gif|webp|ico|svg|pdf|zip|tar|gz|mp4|mp3|wav|woff2?|ttf|eot|exe|dll|so|dylib|class|jar|pyc|lock)$/i;

const FRAMEWORK_RULES = [
  // Frontend
  { pkg: 'react', name: 'React', layer: 'frontend' },
  { pkg: 'react-dom', name: 'React DOM', layer: 'frontend' },
  { pkg: 'next', name: 'Next.js', layer: 'frontend' },
  { pkg: 'vue', name: 'Vue.js', layer: 'frontend' },
  { pkg: 'nuxt', name: 'Nuxt', layer: 'frontend' },
  { pkg: '@angular/core', name: 'Angular', layer: 'frontend' },
  { pkg: 'svelte', name: 'Svelte', layer: 'frontend' },
  { pkg: 'vite', name: 'Vite', layer: 'tooling' },
  { pkg: 'tailwindcss', name: 'Tailwind CSS', layer: 'frontend' },
  { pkg: 'react-router-dom', name: 'React Router', layer: 'frontend' },
  { pkg: '@tanstack/react-query', name: 'TanStack Query', layer: 'frontend' },
  { pkg: 'axios', name: 'Axios', layer: 'frontend' },
  { pkg: 'redux', name: 'Redux', layer: 'frontend' },
  { pkg: '@reduxjs/toolkit', name: 'Redux Toolkit', layer: 'frontend' },
  { pkg: 'zustand', name: 'Zustand', layer: 'frontend' },
  { pkg: 'react-markdown', name: 'React Markdown', layer: 'frontend' },
  { pkg: 'mermaid', name: 'Mermaid', layer: 'frontend' },
  { pkg: 'framer-motion', name: 'Framer Motion', layer: 'frontend' },
  { pkg: 'lucide-react', name: 'Lucide Icons', layer: 'frontend' },
  // Backend JS
  { pkg: 'express', name: 'Express.js', layer: 'backend' },
  { pkg: 'fastify', name: 'Fastify', layer: 'backend' },
  { pkg: 'koa', name: 'Koa', layer: 'backend' },
  { pkg: '@nestjs/core', name: 'NestJS', layer: 'backend' },
  { pkg: 'socket.io', name: 'Socket.IO', layer: 'backend' },
  { pkg: 'graphql', name: 'GraphQL', layer: 'backend' },
  { pkg: 'zod', name: 'Zod', layer: 'backend' },
  { pkg: 'jsonwebtoken', name: 'JWT', layer: 'backend' },
  { pkg: 'bcryptjs', name: 'bcryptjs', layer: 'backend' },
  { pkg: 'bcrypt', name: 'bcrypt', layer: 'backend' },
  { pkg: 'multer', name: 'Multer', layer: 'backend' },
  { pkg: 'helmet', name: 'Helmet', layer: 'backend' },
  { pkg: 'express-rate-limit', name: 'Express Rate Limit', layer: 'backend' },
  { pkg: 'octokit', name: 'Octokit', layer: 'integration' },
  { pkg: 'openai', name: 'OpenAI SDK', layer: 'integration' },
  // Database JS
  { pkg: 'prisma', name: 'Prisma ORM', layer: 'database' },
  { pkg: '@prisma/client', name: 'Prisma Client', layer: 'database' },
  { pkg: 'mongoose', name: 'Mongoose (MongoDB)', layer: 'database' },
  { pkg: 'mongodb', name: 'MongoDB Driver', layer: 'database' },
  { pkg: 'pg', name: 'PostgreSQL (pg)', layer: 'database' },
  { pkg: 'mysql2', name: 'MySQL2', layer: 'database' },
  { pkg: 'sequelize', name: 'Sequelize', layer: 'database' },
  { pkg: 'typeorm', name: 'TypeORM', layer: 'database' },
  { pkg: 'drizzle-orm', name: 'Drizzle ORM', layer: 'database' },
  { pkg: 'redis', name: 'Redis', layer: 'database' },
  // Testing
  { pkg: 'jest', name: 'Jest', layer: 'testing' },
  { pkg: 'vitest', name: 'Vitest', layer: 'testing' },
  { pkg: 'mocha', name: 'Mocha', layer: 'testing' },
  { pkg: 'supertest', name: 'Supertest', layer: 'testing' },
  { pkg: 'cypress', name: 'Cypress', layer: 'testing' },
  { pkg: '@playwright/test', name: 'Playwright', layer: 'testing' },
  { pkg: '@testing-library/react', name: 'React Testing Library', layer: 'testing' },
];

const PYTHON_FRAMEWORKS = [
  { pkg: 'django', name: 'Django', layer: 'backend' },
  { pkg: 'flask', name: 'Flask', layer: 'backend' },
  { pkg: 'fastapi', name: 'FastAPI', layer: 'backend' },
  { pkg: 'sqlalchemy', name: 'SQLAlchemy', layer: 'database' },
  { pkg: 'pymongo', name: 'PyMongo', layer: 'database' },
  { pkg: 'psycopg2', name: 'PostgreSQL (psycopg2)', layer: 'database' },
  { pkg: 'mysql-connector', name: 'MySQL Connector', layer: 'database' },
  { pkg: 'pytest', name: 'pytest', layer: 'testing' },
  { pkg: 'pandas', name: 'Pandas', layer: 'data' },
  { pkg: 'numpy', name: 'NumPy', layer: 'data' },
  { pkg: 'scikit-learn', name: 'scikit-learn', layer: 'data' },
  { pkg: 'torch', name: 'PyTorch', layer: 'data' },
  { pkg: 'tensorflow', name: 'TensorFlow', layer: 'data' },
  { pkg: 'streamlit', name: 'Streamlit', layer: 'frontend' },
  { pkg: 'pydantic', name: 'Pydantic', layer: 'backend' },
  { pkg: 'openai', name: 'OpenAI Python SDK', layer: 'integration' },
];

function createOctokit() {
  return new Octokit({
    ...(env.GITHUB_TOKEN ? { auth: env.GITHUB_TOKEN } : {}),
    userAgent: 'ProjectProof/1.0.0',
  });
}

function shouldIgnorePath(filePath) {
  const parts = filePath.split('/');
  return parts.some((p) => IGNORE_DIRS.has(p));
}

function classifyFile(filePath) {
  const lower = filePath.toLowerCase();
  const base = lower.split('/').pop() || '';
  if (TEST_PATTERNS.some((re) => re.test(filePath))) return 'test';
  if (base.startsWith('readme') || base.endsWith('.md') || lower.includes('docs/')) return 'doc';
  if (CONFIG_PATTERNS.some((re) => re.test(filePath))) return 'config';
  if (/(^|\/)(prisma|migrations|models|db|database|sql)\//.test(lower) || lower.endsWith('.sql') || lower.endsWith('.prisma')) {
    return 'database';
  }
  if (/(^|\/)(client|frontend|web|ui|public|pages|components|views|styles)\//.test(lower) || /\.(jsx|tsx|css|scss|html|vue|svelte)$/.test(lower)) {
    return 'frontend';
  }
  if (/(^|\/)(server|backend|api|routes?|controllers?|services?|middleware)\//.test(lower)) {
    return 'backend';
  }
  return 'source';
}

function buildNestedTree(paths) {
  const root = { name: '/', path: '', type: 'dir', children: [] };
  const limited = paths.slice(0, 350);

  for (const item of limited) {
    const parts = item.path.split('/');
    let current = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const curPath = parts.slice(0, i + 1).join('/');
      if (!current.children) current.children = [];
      let existing = current.children.find((c) => c.name === part);
      if (!existing) {
        existing = {
          name: part,
          path: curPath,
          type: isLast && item.type === 'blob' ? 'file' : 'dir',
          ...(isLast && item.type === 'blob'
            ? { size: item.size ?? 0, category: classifyFile(curPath) }
            : { children: [] }),
        };
        current.children.push(existing);
      }
      current = existing;
    }
  }

  const sortNode = (node) => {
    if (!node.children) return node;
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sortNode);
    return node;
  };

  return sortNode(root);
}

async function fetchRawFileContent(octokit, owner, repo, filePath, ref) {
  try {
    const res = await octokit.rest.repos.getContent({ owner, repo, path: filePath, ref });
    if (Array.isArray(res.data) || res.data.type !== 'file') return null;
    if (!res.data.content) return null;
    const content = Buffer.from(res.data.content, 'base64').toString('utf8');
    return content.slice(0, env.MAX_FILE_BYTES_FOR_AI);
  } catch {
    return null;
  }
}

function parsePackageJson(content, sourceFile) {
  try {
    const pkg = JSON.parse(content);
    const deps = Object.entries(pkg.dependencies || {}).map(([name, version]) => ({
      name,
      version: String(version),
      scope: 'runtime',
      source: sourceFile,
    }));
    const devDeps = Object.entries(pkg.devDependencies || {}).map(([name, version]) => ({
      name,
      version: String(version),
      scope: 'dev',
      source: sourceFile,
    }));
    return {
      name: pkg.name || null,
      scripts: pkg.scripts || {},
      dependencies: [...deps, ...devDeps],
    };
  } catch {
    return { name: null, scripts: {}, dependencies: [] };
  }
}

function parseRequirementsTxt(content, sourceFile) {
  const deps = [];
  for (const line of content.split('\n')) {
    const clean = line.split('#')[0].trim();
    if (!clean || clean.startsWith('-')) continue;
    const match = clean.match(/^([A-Za-z0-9_.-]+)\s*([<>=!~]=?.*)?$/);
    if (match) {
      deps.push({
        name: match[1].toLowerCase(),
        version: (match[2] || 'unspecified').trim(),
        scope: 'runtime',
        source: sourceFile,
      });
    }
  }
  return deps;
}

function parseGoMod(content, sourceFile) {
  const deps = [];
  const lines = content.split('\n');
  let inRequire = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('require (')) {
      inRequire = true;
      continue;
    }
    if (inRequire && line === ')') {
      inRequire = false;
      continue;
    }
    if (inRequire || line.startsWith('require ')) {
      const cleaned = line.replace(/^require\s+/, '').split('//')[0].trim();
      const parts = cleaned.split(/\s+/);
      if (parts.length >= 2) {
        deps.push({ name: parts[0], version: parts[1], scope: 'runtime', source: sourceFile });
      }
    }
  }
  return deps;
}

function detectFrameworksFromDeps(allDeps, paths) {
  const found = new Map();
  const depNames = new Set(allDeps.map((d) => d.name.toLowerCase()));

  for (const rule of FRAMEWORK_RULES) {
    if (depNames.has(rule.pkg.toLowerCase())) {
      found.set(rule.name, { name: rule.name, layer: rule.layer, matchedPackage: rule.pkg });
    }
  }
  for (const rule of PYTHON_FRAMEWORKS) {
    if (depNames.has(rule.pkg.toLowerCase())) {
      found.set(rule.name, { name: rule.name, layer: rule.layer, matchedPackage: rule.pkg });
    }
  }

  // Structural / config detections
  const lowerPaths = paths.map((p) => p.toLowerCase());
  if (lowerPaths.some((p) => p.includes('dockerfile') || p.includes('docker-compose'))) {
    found.set('Docker', { name: 'Docker', layer: 'devops', matchedPackage: 'Dockerfile' });
  }
  if (lowerPaths.some((p) => p.includes('.github/workflows/'))) {
    found.set('GitHub Actions', { name: 'GitHub Actions', layer: 'devops', matchedPackage: '.github/workflows' });
  }
  if (lowerPaths.some((p) => p.endsWith('vercel.json'))) {
    found.set('Vercel', { name: 'Vercel', layer: 'devops', matchedPackage: 'vercel.json' });
  }
  if (lowerPaths.some((p) => p.endsWith('render.yaml'))) {
    found.set('Render', { name: 'Render', layer: 'devops', matchedPackage: 'render.yaml' });
  }
  if (lowerPaths.some((p) => p.endsWith('schema.prisma'))) {
    found.set('Prisma ORM', { name: 'Prisma ORM', layer: 'database', matchedPackage: 'schema.prisma' });
  }

  return Array.from(found.values());
}

function detectDatabaseHints(prismaSchemaContent, allDeps, filePaths) {
  const dbTechs = new Set();
  const depNames = allDeps.map((d) => d.name.toLowerCase());
  if (prismaSchemaContent) {
    const providerMatch = prismaSchemaContent.match(/provider\s*=\s*"([^"]+)"/);
    if (providerMatch) dbTechs.add(providerMatch[1]);
    dbTechs.add('Prisma ORM');
  }
  if (depNames.some((n) => n.includes('mysql'))) dbTechs.add('MySQL');
  if (depNames.some((n) => n === 'pg' || n.includes('psycopg'))) dbTechs.add('PostgreSQL');
  if (depNames.some((n) => n.includes('mongo') || n === 'mongoose')) dbTechs.add('MongoDB');
  if (depNames.some((n) => n.includes('sqlite'))) dbTechs.add('SQLite');
  if (depNames.some((n) => n.includes('redis'))) dbTechs.add('Redis');
  if (filePaths.some((p) => p.toLowerCase().endsWith('.sql'))) dbTechs.add('SQL');
  return Array.from(dbTechs);
}

function extractPrismaModels(prismaSchemaContent) {
  if (!prismaSchemaContent) return [];
  const matches = [...prismaSchemaContent.matchAll(/^\s*model\s+([A-Za-z0-9_]+)\s*\{/gm)];
  return matches.map((m) => m[1]);
}

function extractExpressRoutes(sourceFiles) {
  const routes = [];
  const routeRegex = /\b(?:router|app)\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/gi;
  for (const file of sourceFiles) {
    if (!/\.(js|ts|mjs|cjs)$/i.test(file.path)) continue;
    let m;
    while ((m = routeRegex.exec(file.content)) !== null) {
      routes.push({
        method: m[1].toUpperCase(),
        path: m[2],
        file: file.path,
      });
      if (routes.length >= 40) return routes;
    }
  }
  return routes;
}

function mapGitHubError(err, owner, repo) {
  const status = err?.status;
  if (status === 404) {
    return new AppError(
      `Repository "${owner}/${repo}" was not found or is private. ProjectProof Version 1 supports public GitHub repositories.`,
      404
    );
  }
  if (status === 403 && err?.response?.headers?.['x-ratelimit-remaining'] === '0') {
    return new AppError(
      'GitHub API rate limit reached. Add a GITHUB_TOKEN in the server environment to increase the limit to 5,000 requests/hour.',
      429
    );
  }
  if (status === 401) {
    return new AppError('Configured GITHUB_TOKEN is invalid or expired.', 502);
  }
  return new AppError(
    `Failed to fetch repository from GitHub: ${err?.message || 'Unexpected GitHub API error.'}`,
    502
  );
}

export async function analyzeGitHubRepository(owner, repo, onProgress) {
  const octokit = createOctokit();

  if (onProgress) await onProgress('FETCHING_REPO', 15, `Fetching metadata for ${owner}/${repo}`);

  let repoData;
  try {
    const res = await octokit.rest.repos.get({ owner, repo });
    repoData = res.data;
  } catch (err) {
    throw mapGitHubError(err, owner, repo);
  }

  if (repoData.private) {
    throw new AppError('Private repositories are not supported in Version 1. Please provide a public repository URL.', 403);
  }

  const defaultBranch = repoData.default_branch || 'main';

  // Fetch languages, README, and recursive tree in parallel
  const [langsRes, readmeRes, treeRes] = await Promise.allSettled([
    octokit.rest.repos.listLanguages({ owner, repo }),
    octokit.rest.repos.getReadme({ owner, repo }),
    octokit.rest.git.getTree({ owner, repo, tree_sha: defaultBranch, recursive: '1' }),
  ]);

  if (onProgress) await onProgress('ANALYZING_STRUCTURE', 35, 'Analyzing folder structure, languages, and dependencies');

  // Language percentages
  let languages = {};
  if (langsRes.status === 'fulfilled') {
    const raw = langsRes.value.data || {};
    const total = Object.values(raw).reduce((sum, n) => sum + Number(n || 0), 0);
    if (total > 0) {
      languages = Object.entries(raw)
        .sort((a, b) => b[1] - a[1])
        .reduce((acc, [lang, bytes]) => {
          acc[lang] = {
            bytes,
            percentage: Math.round((bytes / total) * 1000) / 10,
          };
          return acc;
        }, {});
    }
  }

  // README content
  let readmeContent = '';
  if (readmeRes.status === 'fulfilled' && readmeRes.value.data?.content) {
    readmeContent = Buffer.from(readmeRes.value.data.content, 'base64').toString('utf8').slice(0, 60000);
  }

  // File tree
  let rawTree = [];
  let treeTruncated = false;
  if (treeRes.status === 'fulfilled') {
    rawTree = (treeRes.value.data?.tree || []).filter((item) => !shouldIgnorePath(item.path));
    treeTruncated = Boolean(treeRes.value.data?.truncated);
  }

  const blobs = rawTree.filter((item) => item.type === 'blob').slice(0, env.MAX_TREE_FILES);
  const dirs = rawTree.filter((item) => item.type === 'tree');
  const filePaths = blobs.map((b) => b.path);

  const configFiles = filePaths.filter((p) => CONFIG_PATTERNS.some((re) => re.test(p)));
  const testFiles = filePaths.filter((p) => TEST_PATTERNS.some((re) => re.test(p)));

  // Score and select important files
  const importantFiles = filePaths
    .filter((p) => !BINARY_EXTS.test(p))
    .map((p) => {
      let score = 0;
      const lower = p.toLowerCase();
      const depth = p.split('/').length;
      if (IMPORTANT_FILE_PATTERNS.some((re) => re.test(p))) score += 10;
      if (lower.endsWith('package.json')) score += 15;
      if (lower.endsWith('schema.prisma')) score += 18;
      if (lower.endsWith('requirements.txt') || lower.endsWith('pyproject.toml') || lower.endsWith('go.mod') || lower.endsWith('cargo.toml')) score += 14;
      if (/(index|main|app|server)\.(js|jsx|ts|tsx|py|go|java|cpp)$/.test(lower)) score += 12;
      if (/(routes?|controllers?|services?)\//.test(lower)) score += 7;
      if (depth <= 2) score += 3;
      if (depth > 4) score -= 2;
      if (TEST_PATTERNS.some((re) => re.test(p))) score -= 5;
      return { path: p, category: classifyFile(p), score };
    })
    .filter((f) => f.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 25);

  // Fetch dependency manifests & schema + selected key source files
  const filesToFetch = new Set();
  for (const p of filePaths) {
    const lower = p.toLowerCase();
    if (
      lower === 'package.json' ||
      lower.endsWith('/package.json') && p.split('/').length <= 2 ||
      lower === 'requirements.txt' ||
      lower.endsWith('/requirements.txt') && p.split('/').length <= 2 ||
      lower === 'go.mod' ||
      lower.endsWith('prisma/schema.prisma') ||
      lower === '.env.example' ||
      lower.endsWith('/.env.example') ||
      lower === 'docker-compose.yml' ||
      lower === 'docker-compose.yaml'
    ) {
      filesToFetch.add(p);
    }
  }
  for (const item of importantFiles) {
    if (filesToFetch.size >= env.MAX_SOURCE_FILES_FOR_AI + 4) break;
    if (!item.path.toLowerCase().startsWith('readme')) {
      filesToFetch.add(item.path);
    }
  }

  const fetchedEntries = await Promise.all(
    Array.from(filesToFetch).map(async (p) => {
      const content = await fetchRawFileContent(octokit, owner, repo, p, defaultBranch);
      return content ? { path: p, content, category: classifyFile(p) } : null;
    })
  );
  const sourceFiles = fetchedEntries.filter(Boolean);

  // Parse dependencies
  const allDependencies = [];
  const scriptsMap = {};
  let prismaSchemaContent = null;

  for (const file of sourceFiles) {
    const lower = file.path.toLowerCase();
    if (lower.endsWith('package.json')) {
      const parsed = parsePackageJson(file.content, file.path);
      allDependencies.push(...parsed.dependencies);
      Object.assign(scriptsMap, Object.fromEntries(Object.entries(parsed.scripts).map(([k, v]) => [`${file.path}:${k}`, v])));
    } else if (lower.endsWith('requirements.txt')) {
      allDependencies.push(...parseRequirementsTxt(file.content, file.path));
    } else if (lower.endsWith('go.mod')) {
      allDependencies.push(...parseGoMod(file.content, file.path));
    } else if (lower.endsWith('schema.prisma')) {
      prismaSchemaContent = file.content;
    }
  }

  // Deduplicate dependencies by name + source
  const uniqueDeps = [];
  const seenDeps = new Set();
  for (const d of allDependencies) {
    const key = `${d.source}:${d.name}`;
    if (!seenDeps.has(key)) {
      seenDeps.add(key);
      uniqueDeps.push(d);
    }
  }

  const frameworks = detectFrameworksFromDeps(uniqueDeps, filePaths);
  const databaseHints = detectDatabaseHints(prismaSchemaContent, uniqueDeps, filePaths);
  const prismaModels = extractPrismaModels(prismaSchemaContent);
  const detectedRoutes = extractExpressRoutes(sourceFiles);

  // Identify frontend, backend, database, testing, devops components
  const frontendFiles = filePaths.filter((p) => classifyFile(p) === 'frontend');
  const backendFiles = filePaths.filter((p) => classifyFile(p) === 'backend');
  const databaseFiles = filePaths.filter((p) => classifyFile(p) === 'database');

  const architectureLayers = {
    frontend: {
      detected:
        frontendFiles.length > 0 || frameworks.some((f) => f.layer === 'frontend'),
      frameworks: frameworks.filter((f) => f.layer === 'frontend').map((f) => f.name),
      fileCount: frontendFiles.length,
      sampleFiles: frontendFiles.slice(0, 6),
    },
    backend: {
      detected:
        backendFiles.length > 0 || frameworks.some((f) => f.layer === 'backend'),
      frameworks: frameworks.filter((f) => f.layer === 'backend').map((f) => f.name),
      fileCount: backendFiles.length,
      sampleFiles: backendFiles.slice(0, 6),
      detectedRoutes: detectedRoutes.slice(0, 20),
    },
    database: {
      detected:
        databaseFiles.length > 0 ||
        databaseHints.length > 0 ||
        frameworks.some((f) => f.layer === 'database'),
      technologies: databaseHints,
      models: prismaModels,
      fileCount: databaseFiles.length,
      sampleFiles: databaseFiles.slice(0, 6),
    },
    testing: {
      detected: testFiles.length > 0 || frameworks.some((f) => f.layer === 'testing'),
      frameworks: frameworks.filter((f) => f.layer === 'testing').map((f) => f.name),
      fileCount: testFiles.length,
      sampleFiles: testFiles.slice(0, 6),
    },
    devops: {
      detected: frameworks.some((f) => f.layer === 'devops'),
      tools: frameworks.filter((f) => f.layer === 'devops').map((f) => f.name),
      configCount: configFiles.length,
    },
  };

  // Detect documentation gaps
  const docGaps = [];
  if (!readmeContent) {
    docGaps.push('Missing README.md file explaining the project purpose and usage.');
  } else {
    if (readmeContent.length < 300) docGaps.push('README.md is very brief and lacks detailed project context.');
    if (!/install|setup|getting started/i.test(readmeContent)) docGaps.push('README.md appears to be missing installation/setup instructions.');
    if (!/api|endpoint|route|usage/i.test(readmeContent) && architectureLayers.backend.detected) {
      docGaps.push('README.md does not document API endpoints or backend usage.');
    }
    if (!/env|environment|variable|secret/i.test(readmeContent) && !filePaths.some((p) => p.endsWith('.env.example'))) {
      docGaps.push('No .env.example or environment variable documentation detected.');
    }
    if (!/architect|diagram|structure|folder/i.test(readmeContent)) {
      docGaps.push('README.md does not include an architecture overview or folder structure guide.');
    }
  }
  if (!filePaths.some((p) => /^LICENSE/i.test(p))) {
    docGaps.push('No LICENSE file detected at the repository root.');
  }
  if (!filePaths.some((p) => /^CONTRIBUTING/i.test(p))) {
    docGaps.push('No CONTRIBUTING.md guide found for collaborators.');
  }

  // Deterministic health score breakdown (0-100)
  const docScore = readmeContent
    ? Math.max(25, Math.min(100, Math.round((readmeContent.length > 1000 ? 85 : 55) - docGaps.length * 6)))
    : 15;
  const testScore = testFiles.length >= 5 ? 90 : testFiles.length >= 1 ? 65 : 20;
  const structureScore = Math.min(95, 45 + (dirs.length >= 3 ? 20 : 5) + (configFiles.length >= 3 ? 15 : 5) + (importantFiles.length >= 4 ? 15 : 5));
  const securityHygieneScore = Math.min(
    95,
    50 +
      (filePaths.some((p) => p.endsWith('.gitignore')) ? 15 : 0) +
      (filePaths.some((p) => p.endsWith('.env.example')) ? 15 : 0) +
      (uniqueDeps.some((d) => ['helmet', 'zod', 'joi', 'express-rate-limit', 'pydantic'].includes(d.name.toLowerCase())) ? 15 : 0)
  );
  const overallScore = Math.round(docScore * 0.25 + testScore * 0.2 + structureScore * 0.3 + securityHygieneScore * 0.25);

  const metadata = {
    owner: repoData.owner?.login || owner,
    name: repoData.name || repo,
    fullName: repoData.full_name,
    htmlUrl: repoData.html_url,
    description: repoData.description,
    defaultBranch,
    stars: repoData.stargazers_count || 0,
    forks: repoData.forks_count || 0,
    openIssues: repoData.open_issues_count || 0,
    watchers: repoData.watchers_count || 0,
    primaryLanguage: repoData.language || Object.keys(languages)[0] || 'Unknown',
    topics: repoData.topics || [],
    license: repoData.license?.spdx_id || null,
    sizeKb: repoData.size || 0,
    createdAt: repoData.created_at,
    updatedAt: repoData.updated_at,
    pushedAt: repoData.pushed_at,
    totalFilesScanned: blobs.length,
    totalDirectories: dirs.length,
    treeTruncated,
    hasReadme: Boolean(readmeContent),
    hasEnvExample: filePaths.some((p) => p.endsWith('.env.example')),
    hasGitignore: filePaths.some((p) => p.endsWith('.gitignore')),
    hasDocker: filePaths.some((p) => /dockerfile|docker-compose/i.test(p)),
    scripts: scriptsMap,
  };

  return {
    metadata,
    languages,
    frameworks,
    dependencies: uniqueDeps.slice(0, 120),
    architectureLayers,
    fileTree: buildNestedTree(rawTree.filter((i) => i.type === 'blob')),
    flatPaths: filePaths,
    importantFiles: importantFiles.map(({ path, category }) => ({ path, category })),
    configFiles,
    testFiles,
    docGaps,
    readmeContent,
    sourceFiles,
    detectedRoutes,
    prismaModels,
    scoreBreakdown: {
      overall: overallScore,
      documentation: docScore,
      testing: testScore,
      structure: structureScore,
      hygiene: securityHygieneScore,
    },
  };
}
