import { z } from 'zod';

/**
 * Parses and validates a GitHub repository URL, returning { owner, repo, normalizedUrl }.
 */
export function parseGitHubUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(candidate)) {
    candidate = `https://github.com/${candidate}`;
  } else if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const owner = segments[0];
  let repo = segments[1].replace(/\.git$/i, '');

  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(owner)) return null;
  if (!/^[a-zA-Z0-9_.-]{1,100}$/.test(repo)) return null;

  return {
    owner,
    repo,
    normalizedUrl: `https://github.com/${owner}/${repo}`,
  };
}

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').max(191).toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  institution: z.string().trim().max(160).optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const createProjectSchema = z.object({
  repoUrl: z
    .string()
    .trim()
    .min(1, 'GitHub repository URL is required')
    .refine((val) => parseGitHubUrl(val) !== null, {
      message: 'Please enter a valid public GitHub repository URL (e.g. https://github.com/owner/repo)',
    }),
  name: z.string().trim().min(1).max(160).optional().or(z.literal('')),
  autoAnalyze: z.boolean().optional().default(true),
});

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().min(1, 'Document content cannot be empty'),
  mermaidDiagram: z.string().optional().nullable(),
});

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().min(1),
  mermaidDiagram: z.string().optional().nullable(),
  analysisId: z.string().optional().nullable(),
});

export const updateSuggestionSchema = z.object({
  status: z.enum(['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED']),
});

/**
 * Validates structured AI output returned by OpenAI (Phase 3).
 */
export const aiReportSchema = z.object({
  projectSummary: z.string().min(10),
  problemStatement: z.string().min(10),
  objectives: z.array(z.string()).min(1).max(8),
  architectureExplanation: z.string().min(10),
  architectureStyle: z.string().min(2),
  techStackExplanations: z.array(
    z.object({
      technology: z.string(),
      layer: z.string(),
      role: z.string(),
    })
  ),
  keyFeatures: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      relatedFiles: z.array(z.string()).default([]),
    })
  ),
  importantFilesExplained: z.array(
    z.object({
      path: z.string(),
      role: z.string(),
      details: z.string(),
    })
  ),
  apiAndDatabaseOverview: z.object({
    apiSummary: z.string(),
    endpoints: z.array(
      z.object({
        method: z.string(),
        path: z.string(),
        purpose: z.string(),
      })
    ).default([]),
    databaseSummary: z.string(),
    modelsOrTables: z.array(z.string()).default([]),
  }),
  installationSteps: z.array(z.string()).min(1),
  limitations: z.array(z.string()),
  futureImprovements: z.array(z.string()),
  presentationTalkingPoints: z.array(z.string()).default([]),
  mermaidDiagram: z.string().min(10),
  aiSuggestions: z.array(
    z.object({
      category: z.enum([
        'DOCUMENTATION',
        'TESTING',
        'ERROR_HANDLING',
        'SECURITY',
        'CODE_QUALITY',
        'DEPENDENCIES',
        'PERFORMANCE',
      ]),
      severity: z.enum(['HIGH', 'MEDIUM', 'LOW']),
      title: z.string(),
      explanation: z.string(),
      recommendation: z.string(),
      filePath: z.string().nullable().optional(),
      evidence: z.string().nullable().optional(),
    })
  ).default([]),
});
