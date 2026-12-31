/**
 * Automated Project Improvement Assistant (Phase 5).
 * Produces transparent, evidence-backed recommendations linked to repository files.
 * Note: These are automated heuristics/recommendations for review, not guarantees of defects.
 */
export function generateImprovementSuggestions(repoAnalysis, aiSuggestions = []) {
  const suggestions = [];
  const { metadata, readmeContent, testFiles, sourceFiles, dependencies, flatPaths, architectureLayers } = repoAnalysis;

  // 1. Documentation checks
  if (!readmeContent) {
    suggestions.push({
      category: 'DOCUMENTATION',
      severity: 'HIGH',
      title: 'Add a comprehensive README.md',
      explanation: 'No README.md file was found at the repository root. Reviewers, professors, and recruiters rely on README files to understand what a project does and how to run it.',
      recommendation: 'Export the generated documentation from ProjectProof as README.md, including project overview, architecture, setup steps, and screenshots.',
      filePath: 'README.md',
      evidence: 'Repository root scan found no README file.',
      source: 'rule-engine',
    });
  } else {
    if (readmeContent.length < 400) {
      suggestions.push({
        category: 'DOCUMENTATION',
        severity: 'MEDIUM',
        title: 'Expand README.md with setup and architecture details',
        explanation: 'The existing README.md is quite short and may not cover architecture decisions, environment variables, or local execution instructions.',
        recommendation: 'Add sections for Problem Statement, Tech Stack, Architecture Diagram, Installation Steps, and Example Usage.',
        filePath: 'README.md',
        evidence: `README length is approximately ${readmeContent.length} characters.`,
        source: 'rule-engine',
      });
    }
    if (!metadata.hasEnvExample && sourceFiles.some((f) => /process\.env\.|os\.environ|os\.getenv/i.test(f.content))) {
      const envUser = sourceFiles.find((f) => /process\.env\.|os\.environ|os\.getenv/i.test(f.content));
      suggestions.push({
        category: 'DOCUMENTATION',
        severity: 'MEDIUM',
        title: 'Provide a .env.example template',
        explanation: 'Environment variables are referenced in source code, but no .env.example template file was detected to help others configure the app.',
        recommendation: 'Commit a .env.example file listing required variable names with safe placeholder values (never real secrets).',
        filePath: envUser?.path || '.env.example',
        evidence: envUser ? `Detected environment variable usage in ${envUser.path}.` : null,
        source: 'rule-engine',
      });
    }
  }

  // 2. Testing checks
  if (testFiles.length === 0) {
    suggestions.push({
      category: 'TESTING',
      severity: 'HIGH',
      title: 'Introduce automated unit and integration tests',
      explanation: 'No automated test files were detected in the scanned repository structure. Without tests, refactoring or adding features risks introducing regressions.',
      recommendation: architectureLayers.backend.detected
        ? 'Start with smoke/integration tests for your core API endpoints (e.g., Jest/Vitest + Supertest for Node.js, or pytest for Python).'
        : 'Add unit tests for key utilities and UI components (e.g., Vitest, Jest, or pytest).',
      filePath: flatPaths.find((p) => p.endsWith('package.json')) || flatPaths[0] || null,
      evidence: `0 test files matched across ${metadata.totalFilesScanned} scanned files.`,
      source: 'rule-engine',
    });
  } else if (testFiles.length < 3 && metadata.totalFilesScanned > 20) {
    suggestions.push({
      category: 'TESTING',
      severity: 'LOW',
      title: 'Expand test coverage across critical modules',
      explanation: `Only ${testFiles.length} test file(s) were detected compared to ${metadata.totalFilesScanned} total files.`,
      recommendation: 'Prioritize tests around authentication, input validation, database queries, and core business logic.',
      filePath: testFiles[0],
      evidence: `Found ${testFiles.length} test file(s).`,
      source: 'rule-engine',
    });
  }

  // 3. Error handling & validation indicators
  const backendSourceFiles = sourceFiles.filter((f) => /\.(js|ts|mjs|py)$/i.test(f.path) && !f.path.toLowerCase().endsWith('.test.js'));
  const routeFileWithoutTryCatch = backendSourceFiles.find(
    (f) => /(route|controller|server|app)\.(js|ts|py)$/i.test(f.path) && /async\s+/.test(f.content) && !/try\s*\{|try:|next\(err|errorHandler/i.test(f.content)
  );
  if (routeFileWithoutTryCatch) {
    suggestions.push({
      category: 'ERROR_HANDLING',
      severity: 'MEDIUM',
      title: 'Verify async error handling in server entry/route files',
      explanation: 'Async functions were detected without an obvious try/catch block or centralized error forwarding in the scanned excerpt.',
      recommendation: 'Wrap asynchronous handlers with try/catch or an async error wrapper and register a global error-handling middleware that returns consistent JSON errors.',
      filePath: routeFileWithoutTryCatch.path,
      evidence: `Scanned ${routeFileWithoutTryCatch.path} for async handlers and try/catch patterns.`,
      source: 'rule-engine',
    });
  }

  // 4. Security review suggestions (framed strictly as review hints)
  if (!metadata.hasGitignore) {
    suggestions.push({
      category: 'SECURITY',
      severity: 'HIGH',
      title: 'Add a .gitignore file to avoid committing secrets or artifacts',
      explanation: 'No .gitignore file was found at the root. Without one, local .env files, credentials, or large node_modules folders can be accidentally committed.',
      recommendation: 'Add a standard .gitignore covering .env*, node_modules/, dist/, __pycache__/, and OS metadata files.',
      filePath: '.gitignore',
      evidence: 'No .gitignore detected in repository root.',
      source: 'rule-engine',
    });
  }

  const hasCorsWildcard = sourceFiles.find((f) => /cors\s*\(\s*\)|origin\s*:\s*['"]\*['"]/.test(f.content));
  if (hasCorsWildcard) {
    suggestions.push({
      category: 'SECURITY',
      severity: 'MEDIUM',
      title: 'Review permissive CORS configuration before production',
      explanation: 'A default or wildcard CORS configuration was spotted. While convenient during local development, unrestricted origins can expose APIs to unintended cross-origin requests.',
      recommendation: 'Configure explicit allowed origins via an environment variable (e.g., CLIENT_URL) for production deployments.',
      filePath: hasCorsWildcard.path,
      evidence: `Possible wildcard/default CORS usage found in ${hasCorsWildcard.path}.`,
      source: 'rule-engine',
    });
  }

  const hasEvalOrExec = sourceFiles.find((f) => /\b(eval|exec)\s*\(/.test(f.content) && /\.(js|ts|py)$/i.test(f.path));
  if (hasEvalOrExec) {
    suggestions.push({
      category: 'SECURITY',
      severity: 'HIGH',
      title: 'Review dynamic code execution usage (eval/exec)',
      explanation: 'A call matching eval() or exec() was detected. If untrusted input ever reaches dynamic execution, it may create a security risk.',
      recommendation: 'Confirm whether this call is safe (e.g., RegExp.prototype.exec is fine) and avoid passing user-controlled strings to eval() or shell exec().',
      filePath: hasEvalOrExec.path,
      evidence: `Pattern match in ${hasEvalOrExec.path} — requires manual review.`,
      source: 'rule-engine',
    });
  }

  const isExpressApp =
    dependencies.some((d) => d.name === 'express') &&
    metadata.name?.toLowerCase() !== 'express';
  const hasHelmet = dependencies.some((d) => d.name === 'helmet');
  const hasRateLimit = dependencies.some((d) => d.name === 'express-rate-limit');
  if (isExpressApp && !hasHelmet) {
    suggestions.push({
      category: 'SECURITY',
      severity: 'LOW',
      title: 'Consider adding Helmet security headers to Express',
      explanation: 'This Express application does not list "helmet" in its scanned dependencies. Security headers help defend against common browser-side attacks.',
      recommendation: 'Install helmet (`npm install helmet`) and apply `app.use(helmet())` near the top of your Express middleware chain.',
      filePath: dependencies.find((d) => d.name === 'express')?.source || 'package.json',
      evidence: 'Express detected without helmet dependency.',
      source: 'rule-engine',
    });
  }
  if (isExpressApp && !hasRateLimit) {
    suggestions.push({
      category: 'SECURITY',
      severity: 'MEDIUM',
      title: 'Consider adding API rate limiting',
      explanation: 'No Express rate-limiting package was detected. Public auth and compute-heavy endpoints benefit from throttling to prevent abuse.',
      recommendation: 'Use `express-rate-limit` (or a reverse-proxy limit) to cap repeated requests on authentication and analysis endpoints.',
      filePath: dependencies.find((d) => d.name === 'express')?.source || 'package.json',
      evidence: 'Express detected without express-rate-limit.',
      source: 'rule-engine',
    });
  }

  // 5. Code quality & organization
  if (!flatPaths.some((p) => /eslint|prettier|flake8|ruff|pyproject\.toml/i.test(p))) {
    suggestions.push({
      category: 'CODE_QUALITY',
      severity: 'LOW',
      title: 'Add automated linting and code formatting',
      explanation: 'No linter or formatter configuration (such as ESLint, Prettier, or Ruff) was detected.',
      recommendation: 'Add a linter/formatter config and corresponding scripts to keep style consistent across contributors.',
      filePath: null,
      evidence: 'No ESLint, Prettier, Flake8, or Ruff config file matched.',
      source: 'rule-engine',
    });
  }

  if (!flatPaths.some((p) => p.includes('.github/workflows/'))) {
    suggestions.push({
      category: 'CODE_QUALITY',
      severity: 'LOW',
      title: 'Configure a basic CI workflow with GitHub Actions',
      explanation: 'No GitHub Actions workflow was found under `.github/workflows/`. Automated checks verify builds and tests on every push.',
      recommendation: 'Add a lightweight workflow that installs dependencies, runs linting/tests, and builds production bundles.',
      filePath: '.github/workflows/ci.yml',
      evidence: 'No files found under .github/workflows/.',
      source: 'rule-engine',
    });
  }

  // 6. Dependencies maintenance
  const unpinnedDeps = dependencies.filter((d) => d.version === '*' || d.version === 'latest' || d.version === 'unspecified');
  if (unpinnedDeps.length > 0) {
    suggestions.push({
      category: 'DEPENDENCIES',
      severity: 'MEDIUM',
      title: 'Pin floating or unversioned dependencies',
      explanation: `${unpinnedDeps.length} dependency entry(ies) use wildcard or unspecified versions, which can break reproducible builds over time.`,
      recommendation: `Pin explicit versions for packages such as: ${unpinnedDeps.slice(0, 5).map((d) => d.name).join(', ')}.`,
      filePath: unpinnedDeps[0].source,
      evidence: `Found ${unpinnedDeps.length} unpinned dependencies.`,
      source: 'rule-engine',
    });
  } else if (dependencies.length >= 25) {
    suggestions.push({
      category: 'DEPENDENCIES',
      severity: 'LOW',
      title: 'Schedule periodic dependency audits',
      explanation: `The project declares ${dependencies.length} dependencies across its manifests. Keeping dependencies current helps avoid known issues.`,
      recommendation: 'Run `npm audit` (or `pip-audit`) periodically and consider enabling Dependabot on GitHub.',
      filePath: dependencies[0]?.source || null,
      evidence: `${dependencies.length} total dependencies parsed.`,
      source: 'rule-engine',
    });
  }

  // 7. Performance hints
  const largeFileHints = sourceFiles.filter((f) => f.content.length > 18000 && /\.(js|jsx|ts|tsx|py)$/i.test(f.path));
  if (largeFileHints.length > 0) {
    suggestions.push({
      category: 'PERFORMANCE',
      severity: 'LOW',
      title: 'Consider splitting large source modules',
      explanation: `One or more scanned source files exceed ~18 KB of code. Breaking large modules into focused pieces improves readability, caching, and lazy loading.`,
      recommendation: 'Extract cohesive helpers, sub-components, or services into dedicated modules where appropriate.',
      filePath: largeFileHints[0].path,
      evidence: `Large file sample: ${largeFileHints.map((f) => f.path).slice(0, 3).join(', ')}.`,
      source: 'rule-engine',
    });
  }

  // Merge unique AI-generated suggestions
  const seenTitles = new Set(suggestions.map((s) => s.title.toLowerCase()));
  for (const aiItem of aiSuggestions) {
    const key = aiItem.title.toLowerCase();
    if (!seenTitles.has(key)) {
      seenTitles.add(key);
      suggestions.push({
        category: aiItem.category,
        severity: aiItem.severity,
        title: aiItem.title.slice(0, 200),
        explanation: aiItem.explanation,
        recommendation: aiItem.recommendation,
        filePath: aiItem.filePath || null,
        evidence: aiItem.evidence || null,
        source: 'ai-review',
      });
    }
  }

  return suggestions;
}
