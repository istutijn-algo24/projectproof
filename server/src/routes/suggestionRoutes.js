import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { updateSuggestionSchema } from '../lib/validators.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth);

// GET /api/projects/:projectId/suggestions
router.get('/projects/:projectId/suggestions', async (req, res, next) => {
  try {
    const latestAnalysis = await prisma.analysis.findFirst({
      where: {
        projectId: req.params.projectId,
        project: { userId: req.user.id },
      },
      orderBy: { version: 'desc' },
      include: {
        suggestions: {
          orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
        },
      },
    });
    if (!latestAnalysis) {
      throw new AppError('No analysis found for this project yet.', 404);
    }
    res.json({
      analysisId: latestAnalysis.id,
      version: latestAnalysis.version,
      disclaimer:
        'These are automated recommendations intended to guide further review, not guarantees that a vulnerability or defect exists.',
      suggestions: latestAnalysis.suggestions,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/suggestions/:id — update suggestion status (OPEN/ACKNOWLEDGED/RESOLVED/DISMISSED)
router.patch('/suggestions/:id', async (req, res, next) => {
  try {
    const data = updateSuggestionSchema.parse(req.body);
    const existing = await prisma.suggestion.findFirst({
      where: {
        id: req.params.id,
        analysis: { project: { userId: req.user.id } },
      },
    });
    if (!existing) throw new AppError('Suggestion not found.', 404);

    const suggestion = await prisma.suggestion.update({
      where: { id: existing.id },
      data: { status: data.status },
    });
    res.json({ suggestion });
  } catch (err) {
    next(err);
  }
});

export default router;
