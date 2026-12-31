import { prisma } from '../lib/prisma.js';
import { analyzeGitHubRepository } from './githubAnalyzer.js';
import { generateAIProjectReport } from './aiAnalyzer.js';
import { generateProjectDocumentation } from './documentationGenerator.js';
import { generateImprovementSuggestions } from './improvementAssistant.js';

export async function runAnalysisPipeline(projectId, jobId) {
  const startedAt = new Date();

  const updateJob = async (status, progress, currentStep, extra = {}) => {
    await prisma.analysisJob.update({
      where: { id: jobId },
      data: { status, progress, currentStep, ...extra },
    });
    await prisma.project.update({
      where: { id: projectId },
      data: { lastStatus: status },
    });
  };

  try {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      throw new Error('Project not found.');
    }

    await updateJob('FETCHING_REPO', 10, `Connecting to GitHub for ${project.repoOwner}/${project.repoName}`, {
      startedAt,
    });

    // Phase 2: Static GitHub Repository Analysis
    const repoAnalysis = await analyzeGitHubRepository(
      project.repoOwner,
      project.repoName,
      async (status, progress, step) => {
        await updateJob(status, progress, step);
      }
    );

    // Phase 3: AI Project Analysis (OpenAI or deterministic repo-grounded fallback)
    const aiResult = await generateAIProjectReport(
      repoAnalysis,
      async (status, progress, step) => {
        await updateJob(status, progress, step);
      }
    );

    // Phase 4: Generate Editable Markdown Documentation
    await updateJob('GENERATING_DOCS', 82, 'Generating project documentation and architecture diagram');
    const docDraft = generateProjectDocumentation(repoAnalysis, aiResult.report);

    // Phase 5: Generate Project Improvement Suggestions
    const suggestions = generateImprovementSuggestions(
      repoAnalysis,
      aiResult.report.aiSuggestions || []
    );

    // Determine next analysis & document version numbers
    const latestAnalysis = await prisma.analysis.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    const nextAnalysisVersion = (latestAnalysis?.version || 0) + 1;

    const latestDoc = await prisma.document.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    const nextDocVersion = (latestDoc?.version || 0) + 1;

    const completedAt = new Date();
    const durationMs = completedAt.getTime() - startedAt.getTime();

    await prisma.$transaction(async (tx) => {
      const analysis = await tx.analysis.create({
        data: {
          projectId,
          version: nextAnalysisVersion,
          summary: aiResult.report.projectSummary,
          aiProvider: aiResult.provider,
          aiModel: aiResult.model,
          metadata: repoAnalysis.metadata,
          languages: repoAnalysis.languages,
          frameworks: repoAnalysis.frameworks,
          dependencies: repoAnalysis.dependencies,
          architectureLayers: repoAnalysis.architectureLayers,
          fileTree: repoAnalysis.fileTree,
          importantFiles: repoAnalysis.importantFiles,
          configFiles: repoAnalysis.configFiles,
          testFiles: repoAnalysis.testFiles,
          docGaps: repoAnalysis.docGaps,
          readmeContent: repoAnalysis.readmeContent || null,
          aiReport: aiResult.report,
          architectureMermaid: aiResult.report.mermaidDiagram,
          scoreBreakdown: repoAnalysis.scoreBreakdown,
        },
      });

      await tx.document.create({
        data: {
          projectId,
          analysisId: analysis.id,
          title: docDraft.title,
          version: nextDocVersion,
          format: 'markdown',
          content: docDraft.content,
          mermaidDiagram: docDraft.mermaidDiagram,
          linkedFiles: docDraft.linkedFiles,
          isEdited: false,
        },
      });

      if (suggestions.length > 0) {
        await tx.suggestion.createMany({
          data: suggestions.map((s) => ({
            analysisId: analysis.id,
            category: s.category,
            severity: s.severity,
            status: 'OPEN',
            title: s.title,
            explanation: s.explanation,
            recommendation: s.recommendation,
            filePath: s.filePath || null,
            evidence: s.evidence || null,
            source: s.source || 'rule-engine',
          })),
        });
      }

      await tx.project.update({
        where: { id: projectId },
        data: {
          name: project.name || repoAnalysis.metadata.name,
          defaultBranch: repoAnalysis.metadata.defaultBranch,
          description: repoAnalysis.metadata.description,
          primaryLang: repoAnalysis.metadata.primaryLanguage,
          stars: repoAnalysis.metadata.stars,
          forks: repoAnalysis.metadata.forks,
          openIssues: repoAnalysis.metadata.openIssues,
          lastStatus: 'COMPLETED',
          lastAnalyzedAt: completedAt,
        },
      });

      await tx.analysisJob.update({
        where: { id: jobId },
        data: {
          analysisId: analysis.id,
          status: 'COMPLETED',
          progress: 100,
          currentStep: 'Analysis complete',
          completedAt,
          durationMs,
        },
      });
    });
  } catch (err) {
    const completedAt = new Date();
    const durationMs = completedAt.getTime() - startedAt.getTime();
    console.error(`Analysis job ${jobId} failed:`, err.message);

    await prisma.analysisJob.update({
      where: { id: jobId },
      data: {
        status: 'FAILED',
        currentStep: 'Analysis failed',
        errorMessage: err.message || 'Unknown error occurred during repository analysis.',
        completedAt,
        durationMs,
      },
    }).catch(() => {});

    await prisma.project.update({
      where: { id: projectId },
      data: { lastStatus: 'FAILED' },
    }).catch(() => {});
  }
}
