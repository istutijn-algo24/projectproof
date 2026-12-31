import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function seed() {
  const email = 'demo@projectproof.dev';
  const passwordHash = await bcrypt.hash('StudentPass123!', 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: 'Aarav Sharma',
      email,
      passwordHash,
      institution: 'National Institute of Technology',
      role: 'student',
    },
  });

  const existingProject = await prisma.project.findFirst({
    where: { userId: user.id, repoOwner: 'projectproof-samples', repoName: 'campus-study-planner' },
  });

  if (existingProject) {
    console.log('Demo seed data already present.');
    return;
  }

  const mermaid = `flowchart LR
  user["Engineering Student"]
  fe["Frontend: React, Vite, Tailwind CSS"]
  be["Backend API: Node.js, Express, Zod"]
  db[("Database: MySQL, Prisma ORM")]
  ext["External APIs: Google Calendar"]
  user --> fe
  fe -->|"HTTP / REST"| be
  be --> db
  be --> ext`;

  const project = await prisma.project.create({
    data: {
      userId: user.id,
      name: 'campus-study-planner',
      repoUrl: 'https://github.com/projectproof-samples/campus-study-planner',
      repoOwner: 'projectproof-samples',
      repoName: 'campus-study-planner',
      defaultBranch: 'main',
      description: 'Full-stack semester planner helping engineering students track coursework, exam deadlines, and study streaks.',
      primaryLang: 'JavaScript',
      stars: 42,
      forks: 9,
      openIssues: 3,
      lastStatus: 'COMPLETED',
      lastAnalyzedAt: new Date(),
    },
  });

  const analysis = await prisma.analysis.create({
    data: {
      projectId: project.id,
      version: 1,
      summary:
        'campus-study-planner is a full-stack three-tier web application built with React, Vite, Tailwind CSS, Express.js, Prisma ORM, and MySQL. It helps engineering students organize subjects, schedule assignments, and monitor exam readiness.',
      aiProvider: 'demo-seed',
      aiModel: 'sample-showcase',
      metadata: {
        owner: 'projectproof-samples',
        name: 'campus-study-planner',
        fullName: 'projectproof-samples/campus-study-planner',
        htmlUrl: 'https://github.com/projectproof-samples/campus-study-planner',
        description: project.description,
        defaultBranch: 'main',
        stars: 42,
        forks: 9,
        openIssues: 3,
        primaryLanguage: 'JavaScript',
        license: 'MIT',
        totalFilesScanned: 46,
        totalDirectories: 11,
        hasReadme: true,
        hasEnvExample: true,
        hasGitignore: true,
        hasDocker: true,
      },
      languages: {
        JavaScript: { bytes: 84200, percentage: 71.4 },
        CSS: { bytes: 18400, percentage: 15.6 },
        Prisma: { bytes: 9200, percentage: 7.8 },
        HTML: { bytes: 6100, percentage: 5.2 },
      },
      frameworks: [
        { name: 'React', layer: 'frontend', matchedPackage: 'react' },
        { name: 'Vite', layer: 'tooling', matchedPackage: 'vite' },
        { name: 'Tailwind CSS', layer: 'frontend', matchedPackage: 'tailwindcss' },
        { name: 'Express.js', layer: 'backend', matchedPackage: 'express' },
        { name: 'Prisma ORM', layer: 'database', matchedPackage: 'prisma' },
        { name: 'MySQL2', layer: 'database', matchedPackage: 'mysql2' },
        { name: 'Zod', layer: 'backend', matchedPackage: 'zod' },
        { name: 'Docker', layer: 'devops', matchedPackage: 'docker-compose.yml' },
      ],
      dependencies: [
        { name: 'react', version: '^18.3.1', scope: 'runtime', source: 'client/package.json' },
        { name: 'axios', version: '^1.7.9', scope: 'runtime', source: 'client/package.json' },
        { name: 'tailwindcss', version: '^3.4.17', scope: 'dev', source: 'client/package.json' },
        { name: 'express', version: '^4.21.2', scope: 'runtime', source: 'server/package.json' },
        { name: '@prisma/client', version: '^6.6.0', scope: 'runtime', source: 'server/package.json' },
        { name: 'zod', version: '^3.24.2', scope: 'runtime', source: 'server/package.json' },
        { name: 'jsonwebtoken', version: '^9.0.2', scope: 'runtime', source: 'server/package.json' },
      ],
      architectureLayers: {
        frontend: {
          detected: true,
          frameworks: ['React', 'Tailwind CSS'],
          fileCount: 22,
          sampleFiles: ['client/src/App.jsx', 'client/src/pages/Dashboard.jsx', 'client/src/components/TaskBoard.jsx'],
        },
        backend: {
          detected: true,
          frameworks: ['Express.js', 'Zod'],
          fileCount: 14,
          sampleFiles: ['server/src/index.js', 'server/src/routes/tasks.js', 'server/src/routes/courses.js'],
          detectedRoutes: [
            { method: 'POST', path: '/api/auth/login', file: 'server/src/routes/auth.js' },
            { method: 'GET', path: '/api/courses', file: 'server/src/routes/courses.js' },
            { method: 'POST', path: '/api/tasks', file: 'server/src/routes/tasks.js' },
            { method: 'PATCH', path: '/api/tasks/:id/status', file: 'server/src/routes/tasks.js' },
          ],
        },
        database: {
          detected: true,
          technologies: ['MySQL', 'Prisma ORM'],
          models: ['User', 'Course', 'Task', 'StudySession'],
          fileCount: 3,
          sampleFiles: ['server/prisma/schema.prisma'],
        },
        testing: {
          detected: false,
          frameworks: [],
          fileCount: 0,
          sampleFiles: [],
        },
        devops: {
          detected: true,
          tools: ['Docker'],
          configCount: 6,
        },
      },
      fileTree: {
        name: '/',
        path: '',
        type: 'dir',
        children: [
          {
            name: 'client',
            path: 'client',
            type: 'dir',
            children: [
              {
                name: 'src',
                path: 'client/src',
                type: 'dir',
                children: [
                  { name: 'App.jsx', path: 'client/src/App.jsx', type: 'file', size: 1840, category: 'frontend' },
                  { name: 'pages', path: 'client/src/pages', type: 'dir', children: [
                    { name: 'Dashboard.jsx', path: 'client/src/pages/Dashboard.jsx', type: 'file', size: 5210, category: 'frontend' },
                    { name: 'Planner.jsx', path: 'client/src/pages/Planner.jsx', type: 'file', size: 4680, category: 'frontend' },
                  ]},
                  { name: 'components', path: 'client/src/components', type: 'dir', children: [
                    { name: 'TaskBoard.jsx', path: 'client/src/components/TaskBoard.jsx', type: 'file', size: 3920, category: 'frontend' },
                  ]},
                ],
              },
              { name: 'package.json', path: 'client/package.json', type: 'file', size: 780, category: 'config' },
            ],
          },
          {
            name: 'server',
            path: 'server',
            type: 'dir',
            children: [
              { name: 'prisma', path: 'server/prisma', type: 'dir', children: [
                { name: 'schema.prisma', path: 'server/prisma/schema.prisma', type: 'file', size: 2210, category: 'database' },
              ]},
              { name: 'src', path: 'server/src', type: 'dir', children: [
                { name: 'index.js', path: 'server/src/index.js', type: 'file', size: 1640, category: 'backend' },
                { name: 'routes', path: 'server/src/routes', type: 'dir', children: [
                  { name: 'auth.js', path: 'server/src/routes/auth.js', type: 'file', size: 1900, category: 'backend' },
                  { name: 'courses.js', path: 'server/src/routes/courses.js', type: 'file', size: 2100, category: 'backend' },
                  { name: 'tasks.js', path: 'server/src/routes/tasks.js', type: 'file', size: 2800, category: 'backend' },
                ]},
              ]},
              { name: 'package.json', path: 'server/package.json', type: 'file', size: 840, category: 'config' },
            ],
          },
          { name: 'docker-compose.yml', path: 'docker-compose.yml', type: 'file', size: 490, category: 'config' },
          { name: 'README.md', path: 'README.md', type: 'file', size: 1420, category: 'doc' },
        ],
      },
      importantFiles: [
        { path: 'server/src/index.js', category: 'backend' },
        { path: 'server/prisma/schema.prisma', category: 'database' },
        { path: 'server/src/routes/tasks.js', category: 'backend' },
        { path: 'client/src/App.jsx', category: 'frontend' },
        { path: 'client/src/pages/Dashboard.jsx', category: 'frontend' },
      ],
      configFiles: ['client/package.json', 'server/package.json', 'server/prisma/schema.prisma', 'docker-compose.yml', '.env.example', '.gitignore'],
      testFiles: [],
      docGaps: ['README.md does not document API endpoints or backend usage.', 'README.md does not include an architecture overview or folder structure guide.'],
      architectureMermaid: mermaid,
      scoreBreakdown: {
        overall: 74,
        documentation: 72,
        testing: 20,
        structure: 92,
        hygiene: 88,
      },
      aiReport: {
        projectSummary:
          'campus-study-planner is a three-tier full-stack web application designed for engineering students to manage courses, deadlines, and focused study sessions in a single workspace.',
        problemStatement:
          'College students juggle coursework, lab submissions, and exam schedules across scattered spreadsheets and chat groups. This project centralizes course tracking and deadline prioritization with a persistent relational backend.',
        objectives: [
          'Provide a clean dashboard for upcoming assignments and study streaks.',
          'Expose validated REST APIs backed by MySQL and Prisma ORM.',
          'Support quick local onboarding using Docker Compose.',
        ],
        architectureStyle: 'Three-Tier Full-Stack Architecture (Frontend + API + Database)',
        architectureExplanation:
          'The React + Vite frontend communicates over REST with an Express.js API. Zod validates incoming payloads before Prisma executes typed queries against MySQL. JWT cookies keep student sessions authenticated across views.',
        techStackExplanations: [
          { technology: 'React', layer: 'Frontend', role: 'Builds interactive coursework views and reusable planner components.' },
          { technology: 'Tailwind CSS', layer: 'Frontend', role: 'Provides responsive utility styling across desktop and mobile.' },
          { technology: 'Express.js', layer: 'Backend', role: 'Serves REST endpoints, auth middleware, and error handling.' },
          { technology: 'Prisma ORM', layer: 'Database', role: 'Manages schema migrations and type-safe MySQL queries.' },
          { technology: 'MySQL', layer: 'Database', role: 'Stores users, courses, tasks, and logged study sessions.' },
          { technology: 'Zod', layer: 'Backend', role: 'Validates incoming HTTP request payloads cleanly.' },
        ],
        keyFeatures: [
          {
            title: 'Course & Deadline Management',
            description: 'Organizes semester subjects with weighted assignment priorities and status updates.',
            relatedFiles: ['client/src/pages/Planner.jsx', 'server/src/routes/courses.js', 'server/src/routes/tasks.js'],
          },
          {
            title: 'Authenticated Student Workspace',
            description: 'Secures personal study plans with bcrypt password hashing and JWT sessions.',
            relatedFiles: ['server/src/routes/auth.js', 'client/src/App.jsx'],
          },
        ],
        importantFilesExplained: [
          { path: 'server/src/index.js', role: 'API entry point', details: 'Configures Express middleware, CORS, routers, and database connection lifecycle.' },
          { path: 'server/prisma/schema.prisma', role: 'Database schema', details: 'Models User, Course, Task, and StudySession with cascading foreign keys.' },
          { path: 'client/src/components/TaskBoard.jsx', role: 'Kanban planner UI', details: 'Renders pending, in-progress, and completed coursework cards.' },
        ],
        apiAndDatabaseOverview: {
          apiSummary: 'RESTful JSON API organized into auth, courses, and tasks routers.',
          endpoints: [
            { method: 'POST', path: '/api/auth/login', purpose: 'Authenticate a student account and set session cookie' },
            { method: 'GET', path: '/api/courses', purpose: 'Fetch courses enrolled by the signed-in student' },
            { method: 'POST', path: '/api/tasks', purpose: 'Create a new assignment or exam milestone' },
            { method: 'PATCH', path: '/api/tasks/:id/status', purpose: 'Move a task between todo, doing, and done' },
          ],
          databaseSummary: 'MySQL relational database managed through Prisma ORM.',
          modelsOrTables: ['User', 'Course', 'Task', 'StudySession'],
        },
        installationSteps: [
          'git clone https://github.com/projectproof-samples/campus-study-planner.git',
          'cd campus-study-planner',
          'docker compose up -d mysql',
          'npm --prefix server install && npm --prefix server run db:push',
          'npm --prefix client install && npm --prefix client run dev',
        ],
        limitations: [
          'No automated unit or API integration tests are currently present.',
          'README lacks an API endpoint table and architecture diagram.',
        ],
        futureImprovements: [
          'Add Vitest + Supertest API tests for task and auth routes.',
          'Integrate email or calendar reminders for upcoming exams.',
        ],
        presentationTalkingPoints: [
          'Explain why you separated frontend, Express API, and Prisma schema into clean layers.',
          'Highlight Zod validation and JWT authentication as production-minded engineering choices.',
          'Discuss how adding automated tests would be your next milestone.',
        ],
        mermaidDiagram: mermaid,
      },
    },
  });

  await prisma.document.create({
    data: {
      projectId: project.id,
      analysisId: analysis.id,
      title: 'campus-study-planner — Technical Documentation',
      version: 1,
      format: 'markdown',
      mermaidDiagram: mermaid,
      linkedFiles: [
        { path: 'server/src/index.js', url: 'https://github.com/projectproof-samples/campus-study-planner/blob/main/server/src/index.js' },
        { path: 'server/prisma/schema.prisma', url: 'https://github.com/projectproof-samples/campus-study-planner/blob/main/server/prisma/schema.prisma' },
      ],
      content: `# campus-study-planner

> Sample showcase document generated by **ProjectProof**.

## 1. Project Overview

**campus-study-planner** is a three-tier full-stack web application built with React, Vite, Tailwind CSS, Express.js, Prisma ORM, and MySQL. It helps engineering students organize subjects, track assignment deadlines, and monitor exam readiness.

## 2. Architecture

\`\`\`mermaid
${mermaid}
\`\`\`

## 3. Core API Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| \`POST\` | \`/api/auth/login\` | Authenticate a student account |
| \`GET\` | \`/api/courses\` | List courses for the signed-in student |
| \`POST\` | \`/api/tasks\` | Create a coursework task |
| \`PATCH\` | \`/api/tasks/:id/status\` | Update task completion status |

## 4. Database Models

- \`User\` — student accounts and credentials
- \`Course\` — enrolled semester subjects
- \`Task\` — assignments, labs, and exam milestones
- \`StudySession\` — logged focus intervals

## 5. Quick Start

\`\`\`bash
docker compose up -d mysql
npm --prefix server install && npm --prefix server run db:push
npm --prefix client install && npm --prefix client run dev
\`\`\`
`,
    },
  });

  await prisma.suggestion.createMany({
    data: [
      {
        analysisId: analysis.id,
        category: 'TESTING',
        severity: 'HIGH',
        status: 'OPEN',
        title: 'Introduce automated unit and integration tests',
        explanation: 'No automated test files were detected across the scanned repository. Without tests, changes to task or auth routes risk regressions.',
        recommendation: 'Add Vitest or Jest with Supertest to cover login, course creation, and task status updates.',
        filePath: 'server/package.json',
        evidence: '0 test files matched across 46 scanned files.',
        source: 'rule-engine',
      },
      {
        analysisId: analysis.id,
        category: 'DOCUMENTATION',
        severity: 'MEDIUM',
        status: 'OPEN',
        title: 'Document REST endpoints and architecture diagram in README.md',
        explanation: 'The repository README provides a basic intro, but reviewers benefit from an API endpoint summary and architecture diagram.',
        recommendation: 'Export the generated ProjectProof Markdown documentation and commit it to README.md.',
        filePath: 'README.md',
        evidence: 'No API or architecture section detected in README.md.',
        source: 'rule-engine',
      },
      {
        analysisId: analysis.id,
        category: 'SECURITY',
        severity: 'LOW',
        status: 'ACKNOWLEDGED',
        title: 'Consider adding Helmet security headers and rate limiting',
        explanation: 'Adding standard HTTP security headers and request throttling strengthens authentication routes before public deployment.',
        recommendation: 'Install helmet and express-rate-limit and apply them in server/src/index.js.',
        filePath: 'server/src/index.js',
        evidence: 'Review hint — confirm middleware configuration prior to deployment.',
        source: 'rule-engine',
      },
    ],
  });

  await prisma.analysisJob.create({
    data: {
      projectId: project.id,
      analysisId: analysis.id,
      status: 'COMPLETED',
      progress: 100,
      currentStep: 'Sample analysis loaded',
      startedAt: new Date(Date.now() - 4200),
      completedAt: new Date(),
      durationMs: 4200,
    },
  });

  console.log('Seeded demo user: demo@projectproof.dev / StudentPass123!');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
