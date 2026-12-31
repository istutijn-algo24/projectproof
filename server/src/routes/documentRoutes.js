import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createDocumentSchema, updateDocumentSchema } from '../lib/validators.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth);

// GET /api/projects/:projectId/documents
router.get('/projects/:projectId/documents', async (req, res, next) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: req.params.projectId, userId: req.user.id },
      select: { id: true },
    });
    if (!project) throw new AppError('Project not found.', 404);

    const documents = await prisma.document.findMany({
      where: { projectId: project.id },
      orderBy: [{ version: 'desc' }, { updatedAt: 'desc' }],
    });
    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

// POST /api/projects/:projectId/documents — create a new doc version
router.post('/projects/:projectId/documents', async (req, res, next) => {
  try {
    const data = createDocumentSchema.parse(req.body);
    const project = await prisma.project.findFirst({
      where: { id: req.params.projectId, userId: req.user.id },
      select: { id: true },
    });
    if (!project) throw new AppError('Project not found.', 404);

    const latest = await prisma.document.findFirst({
      where: { projectId: project.id },
      orderBy: { version: 'desc' },
      select: { version: true },
    });

    const document = await prisma.document.create({
      data: {
        projectId: project.id,
        analysisId: data.analysisId || null,
        title: data.title,
        version: (latest?.version || 0) + 1,
        content: data.content,
        mermaidDiagram: data.mermaidDiagram || null,
        isEdited: true,
      },
    });
    res.status(201).json({ document });
  } catch (err) {
    next(err);
  }
});

// PUT /api/documents/:docId — edit & save documentation
router.put('/documents/:docId', async (req, res, next) => {
  try {
    const data = updateDocumentSchema.parse(req.body);
    const existing = await prisma.document.findFirst({
      where: {
        id: req.params.docId,
        project: { userId: req.user.id },
      },
    });
    if (!existing) throw new AppError('Document not found.', 404);

    const document = await prisma.document.update({
      where: { id: existing.id },
      data: {
        ...(data.title ? { title: data.title } : {}),
        content: data.content,
        ...(data.mermaidDiagram !== undefined ? { mermaidDiagram: data.mermaidDiagram } : {}),
        isEdited: true,
      },
    });
    res.json({ document });
  } catch (err) {
    next(err);
  }
});

// GET /api/documents/:docId/export — download Markdown file
router.get('/documents/:docId/export', async (req, res, next) => {
  try {
    const doc = await prisma.document.findFirst({
      where: {
        id: req.params.docId,
        project: { userId: req.user.id },
      },
      include: { project: { select: { repoName: true } } },
    });
    if (!doc) throw new AppError('Document not found.', 404);

    const safeName = `${doc.project.repoName}-documentation-v${doc.version}.md`.replace(/[^a-zA-Z0-9._-]/g, '-');
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.send(doc.content);
  } catch (err) {
    next(err);
  }
});

export default router;
