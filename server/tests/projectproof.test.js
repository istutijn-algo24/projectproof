import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseGitHubUrl,
  registerSchema,
  createProjectSchema,
  aiReportSchema,
} from '../src/lib/validators.js';
import { generateImprovementSuggestions } from '../src/services/improvementAssistant.js';
import { generateProjectDocumentation } from '../src/services/documentationGenerator.js';
import { buildMermaidDiagram } from '../src/services/aiAnalyzer.js';

test('parseGitHubUrl accepts valid GitHub URLs and shorthand', () => {
  assert.deepEqual(parseGitHubUrl('https://github.com/expressjs/express'), {
    owner: 'expressjs',
    repo: 'express',
    normalizedUrl: 'https://github.com/expressjs/express',
  });
  assert.deepEqual(parseGitHubUrl('https://github.com/pallets/flask.git'), {
    owner: 'pallets',
    repo: 'flask',
    normalizedUrl: 'https://github.com/pallets/flask',
  });
  assert.deepEqual(parseGitHubUrl('facebook/react'), {
    owner: 'facebook',
    repo: 'react',
    normalizedUrl: 'https://github.com/facebook/react',
  });
});

test('parseGitHubUrl rejects invalid or non-GitHub URLs', () => {
  assert.equal(parseGitHubUrl(''), null);
  assert.equal(parseGitHubUrl('https://gitlab.com/owner/repo'), null);
  assert.equal(parseGitHubUrl('https://github.com/onlyowner'), null);
  assert.equal(parseGitHubUrl('not a url at all'), null);
});

test('registerSchema enforces valid email and 8+ character password', () => {
  const valid = registerSchema.safeParse({
    name: 'Aarav Sharma',
    email: 'AARAV@COLLEGE.EDU',
    password: 'StrongPassword1!',
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.email, 'aarav@college.edu');

  const shortPwd = registerSchema.safeParse({
    name: 'Aarav',
    email: 'aarav@college.edu',
    password: 'short',
  });
  assert.equal(shortPwd.success, false);
});

test('createProjectSchema rejects non-GitHub repository URLs', () => {
  assert.equal(createProjectSchema.safeParse({ repoUrl: 'https://example.com/a/b' }).success, false);
  assert.equal(createProjectSchema.safeParse({ repoUrl: 'https://github.com/org/app' }).success, true);
});

test('improvementAssistant flags missing README/tests/gitignore on bare repo', () => {
  const bareRepo = {
    metadata: {
      name: 'student-app',
      htmlUrl: 'https://github.com/student/student-app',
      totalFilesScanned: 12,
      hasReadme: false,
      hasEnvExample: false,
      hasGitignore: false,
    },
    readmeContent: '',
    testFiles: [],
    sourceFiles: [],
    dependencies: [{ name: 'express', version: '^4.21.0', scope: 'runtime', source: 'package.json' }],
    flatPaths: ['package.json', 'index.js'],
    architectureLayers: {
      frontend: { detected: false },
      backend: { detected: true },
      database: { detected: false },
    },
  };

  const suggestions = generateImprovementSuggestions(bareRepo);
  const titles = suggestions.map((s) => s.title);
  assert.ok(titles.some((t) => /README/i.test(t)), 'Expected missing README suggestion');
  assert.ok(titles.some((t) => /automated unit and integration tests/i.test(t)), 'Expected missing tests suggestion');
  assert.ok(titles.some((t) => /\.gitignore/i.test(t)), 'Expected missing .gitignore suggestion');
  assert.ok(titles.some((t) => /Helmet/i.test(t)), 'Expected Helmet suggestion for Express app');
});

test('improvementAssistant does not flag Express framework repo itself as missing Helmet', () => {
  const expressRepo = {
    metadata: {
      name: 'express',
      htmlUrl: 'https://github.com/expressjs/express',
      totalFilesScanned: 100,
      hasReadme: true,
      hasEnvExample: true,
      hasGitignore: true,
    },
    readmeContent: '# Express\n'.repeat(100),
    testFiles: ['test/app.js', 'test/router.js', 'test/res.js'],
    sourceFiles: [],
    dependencies: [{ name: 'express', version: '5.0.0', scope: 'runtime', source: 'package.json' }],
    flatPaths: ['package.json', '.gitignore', '.github/workflows/ci.yml'],
    architectureLayers: {
      frontend: { detected: false },
      backend: { detected: true },
      database: { detected: false },
    },
  };

  const suggestions = generateImprovementSuggestions(expressRepo);
  assert.ok(
    !suggestions.some((s) => /Helmet|rate limiting/i.test(s.title)),
    'Should not tell Express framework itself to install Helmet or rate limiting'
  );
});

test('buildMermaidDiagram and generateProjectDocumentation produce valid output', () => {
  const repoAnalysis = {
    metadata: {
      name: 'demo-app',
      fullName: 'student/demo-app',
      htmlUrl: 'https://github.com/student/demo-app',
      defaultBranch: 'main',
      primaryLanguage: 'JavaScript',
      totalFilesScanned: 20,
      totalDirectories: 5,
    },
    languages: { JavaScript: { bytes: 1000, percentage: 100 } },
    frameworks: [{ name: 'React', layer: 'frontend', matchedPackage: 'react' }],
    architectureLayers: {
      frontend: { detected: true, frameworks: ['React'], fileCount: 10, sampleFiles: ['src/App.jsx'] },
      backend: { detected: true, frameworks: ['Express.js'], fileCount: 6, sampleFiles: ['server/index.js'] },
      database: { detected: true, technologies: ['MySQL'], models: ['User'], fileCount: 1, sampleFiles: ['prisma/schema.prisma'] },
      testing: { detected: false, frameworks: [], fileCount: 0, sampleFiles: [] },
    },
    importantFiles: [{ path: 'src/App.jsx', category: 'frontend' }],
    configFiles: ['package.json'],
    testFiles: [],
    flatPaths: ['src/App.jsx', 'server/index.js', 'package.json'],
  };

  const diagram = buildMermaidDiagram(repoAnalysis);
  assert.ok(diagram.startsWith('flowchart LR'));
  assert.ok(diagram.includes('fe["Frontend: React"]'));
  assert.ok(diagram.includes('db[("Database: MySQL")]'));

  const aiReport = {
    projectSummary: 'A clean full-stack student demo application for managing courses.',
    problemStatement: 'Students need a centralized place to track project tasks.',
    objectives: ['Track tasks reliably'],
    architectureStyle: 'Three-Tier Full-Stack',
    architectureExplanation: 'React frontend talks to Express API backed by MySQL.',
    techStackExplanations: [{ technology: 'React', layer: 'Frontend', role: 'UI rendering' }],
    keyFeatures: [{ title: 'Dashboard', description: 'Lists projects', relatedFiles: ['src/App.jsx'] }],
    importantFilesExplained: [{ path: 'src/App.jsx', role: 'UI Root', details: 'Main app shell' }],
    apiAndDatabaseOverview: {
      apiSummary: 'REST endpoints',
      endpoints: [{ method: 'GET', path: '/api/health', purpose: 'Health check' }],
      databaseSummary: 'MySQL via Prisma',
      modelsOrTables: ['User'],
    },
    installationSteps: ['npm install', 'npm run dev'],
    limitations: ['No automated tests yet'],
    futureImprovements: ['Add Vitest suite'],
    presentationTalkingPoints: ['Explain three-tier separation'],
    mermaidDiagram: diagram,
    aiSuggestions: [],
  };

  assert.equal(aiReportSchema.safeParse(aiReport).success, true);

  const doc = generateProjectDocumentation(repoAnalysis, aiReport);
  assert.ok(doc.content.includes('# demo-app'));
  assert.ok(doc.content.includes('```mermaid'));
  assert.ok(doc.content.includes('https://github.com/student/demo-app/blob/main/src/App.jsx'));
});
