import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { analyzeLimiter } from '../middleware/rateLimiter.js';
import { createProjectSchema, parseGitHubUrl } from '../lib/validators.js';
import { AppError } from '../middleware/errorHandler.js';
import { runAnalysisPipeline } from '../services/analysisPipeline.js';

const router = Router();
router.use(requireAuth);

// GET /api/projects — list current user's projects + summary stats
router.get('/', async (req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: { userId: req.user.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        analyses: {
          orderBy: { version: 'desc' },
          take: 1,
          select: {
            id: true,
            version: true,
            aiProvider: true,
            scoreBreakdown: true,
            createdAt: true,
            _count: { select: { suggestions: true } },
          },
        },
        documents: {
          orderBy: { version: 'desc' },
          take: 1,
          select: { id: true, title: true, version: true, updatedAt: true },
        },
        jobs: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, status: true, progress: true, currentStep: true, errorMessage: true, completedAt: true },
        },
        _count: {
          select: { analyses: true, documents: true },
        },
      },
    });

    const stats = {
      totalProjects: projects.length,
      completedProjects: projects.filter((p) => p.lastStatus === 'COMPLETED').length,
      totalAnalyses: projects.reduce((sum, p) => sum + p._count.analyses, 0),
      totalDocuments: projects.reduce((sum, p) => sum + p._count.documents, 0),
    };

    res.json({ projects, stats });
  } catch (err) {
    next(err);
  }
});

// POST /api/projects/validate-url — lightweight URL validation helper
router.post('/validate-url', (req, res) => {
  const parsed = parseGitHubUrl(req.body?.repoUrl);
  if (!parsed) {
    return res.status(400).json({ valid: false, error: 'Invalid GitHub repository URL.' });
  }
  res.json({ valid: true, ...parsed });
});

// POST /api/projects — create project and optionally trigger analysis
router.post('/', analyzeLimiter, async (req, res, next) => {
  try {
    const data = createProjectSchema.parse(req.body);
    const parsed = parseGitHubUrl(data.repoUrl);
    if (!parsed) {
      throw new AppError('Invalid GitHub repository URL.', 400);
    }

    const existing = await prisma.project.findFirst({
      where: {
        userId: req.user.id,
        repoOwner: parsed.owner,
        repoName: parsed.repo,
      },
    });
    if (existing) {
      throw new AppError(
        `You already added ${parsed.owner}/${parsed.repo}. Open it from your dashboard to re-run analysis.`,
        409,
        { projectId: existing.id }
      );
    }

    const project = await prisma.project.create({
      data: {
        userId: req.user.id,
        name: data.name || parsed.repo,
        repoUrl: parsed.normalizedUrl,
        repoOwner: parsed.owner,
        repoName: parsed.repo,
        lastStatus: data.autoAnalyze ? 'QUEUED' : 'QUEUED',
      },
    });

    let job = null;
    if (data.autoAnalyze) {
      job = await prisma.analysisJob.create({
        data: {
          projectId: project.id,
          status: 'QUEUED',
          progress: 5,
          currentStep: 'Queued for repository analysis',
        },
      });

      // Kick off analysis asynchronously so UI polls live status
      setImmediate(() => {
        runAnalysisPipeline(project.id, job.id).catch((e) => console.error(e));
      });
    }

    res.status(201).json({ project, job });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects/:id — full project details with latest analysis, docs, suggestions, jobs
router.get('/:id', async (req, res, next) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        analyses: {
          orderBy: { version: 'desc' },
          include: {
            suggestions: {
              orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
            },
          },
        },
        documents: {
          orderBy: [{ version: 'desc' }, { updatedAt: 'desc' }],
        },
        jobs: {
          orderBy: { createdAt: 'desc' },
          take: 15,
        },
      },
    });

    if (!project) {
      throw new AppError('Project not found.', 404);
    }

    res.json({ project });
  } catch (err) {
    next(err);
  }
});

// POST /api/projects/:id/analyze — re-run repository analysis
router.post('/:id/analyze', analyzeLimiter, async (req, res, next) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!project) {
      throw new AppError('Project not found.', 404);
    }

    const activeJob = await prisma.analysisJob.findFirst({
      where: {
        projectId: project.id,
        status: {
          in: ['QUEUED', 'FETCHING_REPO', 'ANALYZING_STRUCTURE', 'GENERATING_AI_INSIGHTS', 'GENERATING_DOCS'],
        },
      },
    });
    if (activeJob) {
      return res.json({ job: activeJob, message: 'An analysis job is already running for this project.' });
    }

    const job = await prisma.analysisJob.create({
      data: {
        projectId: project.id,
        status: 'QUEUED',
        progress: 5,
        currentStep: 'Queued for re-analysis',
      },
    });

    await prisma.project.update({
      where: { id: project.id },
      data: { lastStatus: 'QUEUED' },
    });

    setImmediate(() => {
      runAnalysisPipeline(project.id, job.id).catch((e) => console.error(e));
    });

    res.status(202).json({ job });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects/:id/jobs — poll job status history
router.get('/:id/jobs', async (req, res, next) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: { id: true },
    });
    if (!project) {
      throw new AppError('Project not found.', 404);
    }

    const jobs = await prisma.analysisJob.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json({ jobs });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/projects/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: { id: true },
    });
    if (!project) {
      throw new AppError('Project not found.', 404);
    }

    await prisma.project.delete({ where: { id: project.id } });
    res.json({ message: 'Project deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
