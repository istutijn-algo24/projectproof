import OpenAI from 'openai';
import { env } from '../config/env.js';
import { aiReportSchema } from '../lib/validators.js';

function sanitizeMermaidLabel(text) {
  return String(text || 'Component')
    .replace(/["'()[\]{}<>|#;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
}

export function buildMermaidDiagram(repoAnalysis) {
  const { metadata, architectureLayers, frameworks } = repoAnalysis;
  const lines = ['flowchart LR'];
  lines.push(`  user["Student / End User"]`);

  const hasFE = architectureLayers.frontend.detected;
  const hasBE = architectureLayers.backend.detected;
  const hasDB = architectureLayers.database.detected;
  const hasExt = frameworks.some((f) => f.layer === 'integration');

  if (hasFE) {
    const feLabel = sanitizeMermaidLabel(
      architectureLayers.frontend.frameworks.slice(0, 3).join(', ') || 'Frontend UI'
    );
    lines.push(`  fe["Frontend: ${feLabel}"]`);
    lines.push(`  user --> fe`);
  }

  if (hasBE) {
    const beLabel = sanitizeMermaidLabel(
      architectureLayers.backend.frameworks.slice(0, 3).join(', ') || 'Backend API'
    );
    lines.push(`  be["Backend API: ${beLabel}"]`);
    if (hasFE) {
      lines.push(`  fe -->|"HTTP / REST"| be`);
    } else {
      lines.push(`  user --> be`);
    }
  } else if (!hasFE) {
    const coreLabel = sanitizeMermaidLabel(
      `${metadata.name} (${metadata.primaryLanguage || 'Core App'})`
    );
    lines.push(`  core["${coreLabel}"]`);
    lines.push(`  user --> core`);
  }

  if (hasDB) {
    const dbLabel = sanitizeMermaidLabel(
      architectureLayers.database.technologies.slice(0, 3).join(', ') || 'Database'
    );
    lines.push(`  db[("Database: ${dbLabel}")]`);
    lines.push(`  ${hasBE ? 'be' : hasFE ? 'fe' : 'core'} --> db`);
  }

  if (hasExt) {
    const extLabel = sanitizeMermaidLabel(
      frameworks
        .filter((f) => f.layer === 'integration')
        .map((f) => f.name)
        .slice(0, 2)
        .join(', ')
    );
    lines.push(`  ext["External APIs: ${extLabel}"]`);
    lines.push(`  ${hasBE ? 'be' : hasFE ? 'fe' : 'core'} --> ext`);
  }

  if (architectureLayers.testing.detected) {
    const tLabel = sanitizeMermaidLabel(
      architectureLayers.testing.frameworks.slice(0, 2).join(', ') || 'Automated Tests'
    );
    lines.push(`  tests["Tests: ${tLabel}"]`);
    lines.push(`  tests -.-> ${hasBE ? 'be' : hasFE ? 'fe' : 'core'}`);
  }

  return lines.join('\n');
}

function buildDeterministicFallback(repoAnalysis) {
  const {
    metadata,
    languages,
    frameworks,
    architectureLayers,
    importantFiles,
    detectedRoutes,
    prismaModels,
    docGaps,
    testFiles,
    configFiles,
    dependencies,
  } = repoAnalysis;

  const langList = Object.keys(languages);
  const topLangs = langList.slice(0, 4).join(', ') || metadata.primaryLanguage || 'software technologies';
  const fwNames = frameworks.map((f) => f.name);

  let architectureStyle = 'Modular Application';
  if (architectureLayers.frontend.detected && architectureLayers.backend.detected && architectureLayers.database.detected) {
    architectureStyle = 'Three-Tier Full-Stack Architecture (Frontend + API + Database)';
  } else if (architectureLayers.frontend.detected && architectureLayers.backend.detected) {
    architectureStyle = 'Client-Server Web Architecture';
  } else if (architectureLayers.backend.detected) {
    architectureStyle = 'REST API / Backend Service Architecture';
  } else if (architectureLayers.frontend.detected) {
    architectureStyle = 'Single-Page Frontend Architecture';
  } else if (langList.includes('Python')) {
    architectureStyle = 'Python Script / Library Architecture';
  }

  const projectSummary = metadata.description
    ? `${metadata.fullName} — ${metadata.description} Built primarily with ${topLangs}${fwNames.length ? ` and leveraging ${fwNames.slice(0, 5).join(', ')}` : ''}, the repository contains ${metadata.totalFilesScanned} scanned source files across ${metadata.totalDirectories} directories.`
    : `${metadata.fullName} is a ${architectureStyle.toLowerCase()} built primarily with ${topLangs}${fwNames.length ? ` using ${fwNames.slice(0, 5).join(', ')}` : ''}. It organizes ${metadata.totalFilesScanned} scanned files across ${metadata.totalDirectories} directories.`;

  const problemStatement = metadata.description
    ? `This project addresses the goal described by its maintainers: "${metadata.description}". It structures the implementation into clear modules to keep code maintainable and extensible.`
    : `Students and developers often need a clean, structured implementation using ${topLangs}. ${metadata.name} organizes core logic, configuration, and supporting assets inside a single version-controlled repository.`;

  const objectives = [
    `Implement core functionality reliably using ${topLangs}.`,
    architectureLayers.frontend.detected
      ? 'Deliver a responsive, interactive user interface for end users.'
      : 'Expose a clear developer-facing interface or execution workflow.',
    architectureLayers.backend.detected
      ? 'Provide structured backend routing, request handling, and business logic.'
      : 'Keep project modules decoupled and easy to extend.',
    architectureLayers.database.detected
      ? `Persist structured application data with ${architectureLayers.database.technologies.join(', ') || 'a database layer'}.`
      : 'Maintain clear configuration and reproducible local setup.',
  ];

  const techStackExplanations = [
    ...langList.slice(0, 4).map((lang) => ({
      technology: lang,
      layer: 'Language',
      role: `Accounts for ${languages[lang].percentage}% of detected repository code.`,
    })),
    ...frameworks.slice(0, 10).map((f) => ({
      technology: f.name,
      layer: f.layer.charAt(0).toUpperCase() + f.layer.slice(1),
      role: `Detected via "${f.matchedPackage}" — supports the ${f.layer} layer.`,
    })),
  ];

  const importantFilesExplained = importantFiles.slice(0, 10).map((f) => {
    const lower = f.path.toLowerCase();
    let role = `${f.category.charAt(0).toUpperCase() + f.category.slice(1)} module`;
    let details = `Key ${f.category} file identified from the repository structure.`;
    if (lower.endsWith('package.json')) {
      role = 'Package manifest & scripts';
      details = 'Declares JavaScript/Node.js dependencies, devDependencies, and npm lifecycle scripts.';
    } else if (lower.endsWith('schema.prisma')) {
      role = 'Prisma database schema';
      details = `Defines database connection and ${prismaModels.length ? `models: ${prismaModels.join(', ')}` : 'data models'}.`;
    } else if (lower.endsWith('requirements.txt')) {
      role = 'Python dependency manifest';
      details = 'Lists Python packages required to install and run the project.';
    } else if (lower.includes('dockerfile') || lower.includes('docker-compose')) {
      role = 'Container configuration';
      details = 'Defines containerized runtime or supporting database services for reproducible setup.';
    } else if (/(index|main|app|server)\./.test(lower)) {
      role = 'Application entry point';
      details = 'Primary bootstrap file responsible for initializing the application or server.';
    } else if (lower.includes('routes')) {
      role = 'API route definitions';
      details = 'Maps HTTP methods and URL paths to request-handling logic.';
    } else if (lower.includes('services')) {
      role = 'Business logic service';
      details = 'Encapsulates reusable domain operations separated from transport/UI layers.';
    } else if (lower.includes('middleware')) {
      role = 'Request middleware';
      details = 'Handles cross-cutting concerns such as authentication, validation, or error handling.';
    }
    return { path: f.path, role, details };
  });

  const keyFeatures = [];
  if (architectureLayers.frontend.detected) {
    keyFeatures.push({
      title: 'Interactive User Interface',
      description: `Implements client-side screens and components (${architectureLayers.frontend.fileCount} frontend files detected).`,
      relatedFiles: architectureLayers.frontend.sampleFiles.slice(0, 3),
    });
  }
  if (architectureLayers.backend.detected) {
    keyFeatures.push({
      title: 'Backend API & Business Logic',
      description: `Organizes server-side logic across ${architectureLayers.backend.fileCount} backend files${detectedRoutes.length ? ` with ${detectedRoutes.length} detected route definitions` : ''}.`,
      relatedFiles: architectureLayers.backend.sampleFiles.slice(0, 3),
    });
  }
  if (architectureLayers.database.detected) {
    keyFeatures.push({
      title: 'Data Persistence Layer',
      description: `Integrates ${architectureLayers.database.technologies.join(', ') || 'database tooling'}${prismaModels.length ? ` managing ${prismaModels.length} schema models` : ''}.`,
      relatedFiles: architectureLayers.database.sampleFiles.slice(0, 3),
    });
  }
  if (keyFeatures.length === 0) {
    keyFeatures.push({
      title: 'Core Project Modules',
      description: `Provides ${metadata.primaryLanguage || 'application'} implementation structured across ${metadata.totalFilesScanned} source files.`,
      relatedFiles: importantFiles.slice(0, 3).map((f) => f.path),
    });
  }
  if (configFiles.length > 0) {
    keyFeatures.push({
      title: 'Structured Project Configuration',
      description: `Includes ${configFiles.length} configuration files for tooling, builds, or environment setup.`,
      relatedFiles: configFiles.slice(0, 3),
    });
  }

  const installationSteps = [`git clone ${metadata.htmlUrl}.git`, `cd ${metadata.name}`];
  if (dependencies.some((d) => d.source.endsWith('package.json'))) {
    installationSteps.push('npm install  # install dependencies (check subfolders if monorepo)');
    const devScript = Object.keys(metadata.scripts || {}).find((k) => k.endsWith(':dev'));
    const startScript = Object.keys(metadata.scripts || {}).find((k) => k.endsWith(':start'));
    if (devScript) installationSteps.push(`npm run dev  # defined in ${devScript.split(':')[0]}`);
    else if (startScript) installationSteps.push(`npm start  # defined in ${startScript.split(':')[0]}`);
  }
  if (dependencies.some((d) => d.source.endsWith('requirements.txt'))) {
    installationSteps.push('python -m venv .venv && source .venv/bin/activate');
    installationSteps.push('pip install -r requirements.txt');
  }
  if (metadata.hasEnvExample) {
    installationSteps.push('cp .env.example .env  # update environment variables before starting');
  }
  if (metadata.hasDocker) {
    installationSteps.push('docker compose up -d  # optional containerized services');
  }

  const limitations = [
    ...(docGaps.slice(0, 3)),
    ...(testFiles.length === 0
      ? ['No automated test files were detected during the repository scan.']
      : []),
    'This summary was generated using ProjectProof\'s deterministic static analyzer because OPENAI_API_KEY is not configured. Add an OpenAI API key to unlock deeper code-level explanations.',
  ];

  const futureImprovements = [
    'Expand automated unit and integration testing for critical user flows and edge cases.',
    'Add CI/CD automation (e.g., GitHub Actions) to run linting, builds, and tests on every pull request.',
    'Maintain complete setup instructions, API reference documentation, and architecture diagrams.',
    'Review dependency updates, input validation, and centralized error handling before production deployment.',
  ];

  const presentationTalkingPoints = [
    `What problem it solves: ${problemStatement.slice(0, 140)}${problemStatement.length > 140 ? '...' : ''}`,
    `Architecture choice: Follows a ${architectureStyle} separating concerns across ${Object.entries(architectureLayers).filter(([, v]) => v.detected).map(([k]) => k).join(', ') || 'core modules'}.`,
    `Tech stack highlights: Built with ${topLangs}${fwNames.length ? ` plus ${fwNames.slice(0, 4).join(', ')}` : ''}.`,
    `Next engineering milestone: ${testFiles.length === 0 ? 'Add automated test coverage and CI checks.' : 'Expand observability, performance profiling, and deployment docs.'}`,
  ];

  return {
    report: {
      projectSummary,
      problemStatement,
      objectives,
      architectureExplanation: `${metadata.name} follows a **${architectureStyle}**. Detected components include ${Object.entries(architectureLayers)
        .filter(([, v]) => v.detected)
        .map(([k]) => k)
        .join(', ') || 'general source modules'}. Core entry points and manifests are organized across ${metadata.totalDirectories} directories with ${configFiles.length} detected configuration files.`,
      architectureStyle,
      techStackExplanations,
      keyFeatures,
      importantFilesExplained,
      apiAndDatabaseOverview: {
        apiSummary: detectedRoutes.length
          ? `Detected ${detectedRoutes.length} route definitions directly from scanned source files.`
          : architectureLayers.backend.detected
            ? 'Backend layer detected; inspect route/controller files to document exact endpoints.'
            : 'No REST API endpoints were automatically detected in the scanned files.',
        endpoints: detectedRoutes.slice(0, 15).map((r) => ({
          method: r.method,
          path: r.path,
          purpose: `Declared in ${r.file}`,
        })),
        databaseSummary: architectureLayers.database.detected
          ? `Detected database layer using ${architectureLayers.database.technologies.join(', ') || 'persistent storage'}${prismaModels.length ? ` with models: ${prismaModels.join(', ')}` : ''}.`
          : 'No dedicated database configuration or ORM schema was detected.',
        modelsOrTables: prismaModels,
      },
      installationSteps,
      limitations,
      futureImprovements,
      presentationTalkingPoints,
      mermaidDiagram: buildMermaidDiagram(repoAnalysis),
      aiSuggestions: [],
    },
    provider: 'deterministic-fallback',
    model: 'static-synthesis-v1',
  };
}

export async function generateAIProjectReport(repoAnalysis, onProgress) {
  if (onProgress) {
    await onProgress(
      'GENERATING_AI_INSIGHTS',
      62,
      env.OPENAI_API_KEY
        ? 'Generating AI-powered project intelligence report'
        : 'Synthesizing structured repository intelligence report'
    );
  }

  if (!env.OPENAI_API_KEY) {
    return buildDeterministicFallback(repoAnalysis);
  }

  const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

  const compactContext = {
    metadata: repoAnalysis.metadata,
    languages: repoAnalysis.languages,
    frameworks: repoAnalysis.frameworks,
    dependencies: repoAnalysis.dependencies.slice(0, 50),
    architectureLayers: repoAnalysis.architectureLayers,
    configFiles: repoAnalysis.configFiles.slice(0, 20),
    testFiles: repoAnalysis.testFiles.slice(0, 15),
    docGaps: repoAnalysis.docGaps,
    detectedRoutes: repoAnalysis.detectedRoutes.slice(0, 20),
    prismaModels: repoAnalysis.prismaModels,
    fileSample: repoAnalysis.flatPaths.slice(0, 100),
    readmeExcerpt: (repoAnalysis.readmeContent || '').slice(0, 4000),
    sourceExcerpts: repoAnalysis.sourceFiles.slice(0, env.MAX_SOURCE_FILES_FOR_AI).map((f) => ({
      path: f.path,
      snippet: f.content.slice(0, 2500),
    })),
  };

  const systemPrompt = `You are ProjectProof, an expert software architecture mentor helping engineering students deeply understand, document, and present their GitHub repositories.
Analyze ONLY the repository facts provided. Never invent files, endpoints, tables, or vulnerabilities that are not evidenced.
Respond strictly with a valid JSON object matching this schema:
{
  "projectSummary": string,
  "problemStatement": string,
  "objectives": string[],
  "architectureExplanation": string,
  "architectureStyle": string,
  "techStackExplanations": [{ "technology": string, "layer": string, "role": string }],
  "keyFeatures": [{ "title": string, "description": string, "relatedFiles": string[] }],
  "importantFilesExplained": [{ "path": string, "role": string, "details": string }],
  "apiAndDatabaseOverview": {
    "apiSummary": string,
    "endpoints": [{ "method": string, "path": string, "purpose": string }],
    "databaseSummary": string,
    "modelsOrTables": string[]
  },
  "installationSteps": string[],
  "limitations": string[],
  "futureImprovements": string[],
  "presentationTalkingPoints": string[],
  "mermaidDiagram": string (valid Mermaid "flowchart LR" diagram with double-quoted labels, no parentheses/brackets inside unquoted text),
  "aiSuggestions": [{
    "category": "DOCUMENTATION"|"TESTING"|"ERROR_HANDLING"|"SECURITY"|"CODE_QUALITY"|"DEPENDENCIES"|"PERFORMANCE",
    "severity": "HIGH"|"MEDIUM"|"LOW",
    "title": string,
    "explanation": string,
    "recommendation": string,
    "filePath": string|null,
    "evidence": string|null
  }]
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: env.OPENAI_MODEL,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Analyze this GitHub repository and produce the structured JSON intelligence report:\n${JSON.stringify(compactContext)}`,
        },
      ],
    });

    const rawText = completion.choices?.[0]?.message?.content;
    if (!rawText) throw new Error('OpenAI returned an empty response');

    const json = JSON.parse(rawText);
    const validated = aiReportSchema.safeParse(json);

    if (!validated.success) {
      console.warn('AI output failed Zod validation, merging with fallback:', validated.error.flatten());
      const fallback = buildDeterministicFallback(repoAnalysis);
      return {
        report: {
          ...fallback.report,
          ...(typeof json.projectSummary === 'string' ? { projectSummary: json.projectSummary } : {}),
          ...(typeof json.architectureExplanation === 'string' ? { architectureExplanation: json.architectureExplanation } : {}),
        },
        provider: 'openai-partial-fallback',
        model: env.OPENAI_MODEL,
      };
    }

    return {
      report: validated.data,
      provider: 'openai',
      model: env.OPENAI_MODEL,
    };
  } catch (err) {
    console.error('OpenAI analysis failed, falling back to deterministic synthesis:', err.message);
    return buildDeterministicFallback(repoAnalysis);
  }
}
