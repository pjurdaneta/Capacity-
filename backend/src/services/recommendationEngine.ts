import { prisma } from "../lib/prisma";
import type {
  CompetencyGap,
  CourseRecommendation,
  EmployeeRecommendationReport,
  TaskRecommendation,
} from "../types/domain";
import { generateNarrative } from "./aiService";

const CURRENT_ROLE_URGENCY_MULTIPLIER = 1.5;
const CAREER_GROWTH_URGENCY_MULTIPLIER = 1.0;

/**
 * Calcula las brechas de competencias de un empleado comparando su nivel
 * actual contra:
 *  1. Lo requerido por su puesto ACTUAL (urgencia alta: lo necesita ya para
 *     tener exito hoy).
 *  2. Lo requerido por el SIGUIENTE puesto en su plan de carrera, si tiene
 *     uno asignado (urgencia media: lo prepara para crecer).
 *
 * Si una competencia aparece en ambas fuentes, se queda con el mayor nivel
 * requerido y se marca como PUESTO_ACTUAL (la necesidad inmediata manda).
 */
export async function calculateCompetencyGaps(employeeId: string): Promise<{
  employee: NonNullable<Awaited<ReturnType<typeof loadEmployee>>>;
  gaps: CompetencyGap[];
  nextPositionTitle: string | null;
}> {
  const employee = await loadEmployee(employeeId);
  if (!employee) {
    throw new Error(`Empleado ${employeeId} no encontrado`);
  }

  const currentLevelByCompetency = new Map<string, number>();
  for (const level of employee.competencyLevels) {
    currentLevelByCompetency.set(level.competencyId, level.currentLevel);
  }

  const gapByCompetency = new Map<string, CompetencyGap>();

  if (employee.position) {
    for (const req of employee.position.requiredCompetencies) {
      upsertGap(gapByCompetency, {
        competencyId: req.competencyId,
        competencyName: req.competency.name,
        category: req.competency.category,
        currentLevel: currentLevelByCompetency.get(req.competencyId) ?? 0,
        requiredLevel: req.requiredLevel,
        importance: req.importance,
        source: "PUESTO_ACTUAL",
        positionTitle: employee.position.title,
      });
    }
  }

  let nextPositionTitle: string | null = null;

  if (employee.careerPlan && employee.position) {
    const steps = employee.careerPlan.steps.sort((a, b) => a.order - b.order);
    const currentStepIndex = steps.findIndex(
      (s) => s.positionId === employee.positionId
    );
    const nextStep =
      currentStepIndex >= 0 ? steps[currentStepIndex + 1] : steps[0];

    if (nextStep) {
      nextPositionTitle = nextStep.position.title;
      for (const req of nextStep.position.requiredCompetencies) {
        upsertGap(gapByCompetency, {
          competencyId: req.competencyId,
          competencyName: req.competency.name,
          category: req.competency.category,
          currentLevel: currentLevelByCompetency.get(req.competencyId) ?? 0,
          requiredLevel: req.requiredLevel,
          importance: req.importance,
          source: "PLAN_DE_CARRERA",
          positionTitle: nextStep.position.title,
        });
      }
    }
  }

  const gaps = Array.from(gapByCompetency.values())
    .filter((g) => g.gap > 0)
    .sort((a, b) => weightedGap(b) - weightedGap(a));

  return { employee, gaps, nextPositionTitle };
}

function weightedGap(gap: CompetencyGap): number {
  const urgency =
    gap.source === "PUESTO_ACTUAL"
      ? CURRENT_ROLE_URGENCY_MULTIPLIER
      : CAREER_GROWTH_URGENCY_MULTIPLIER;
  return gap.gap * gap.importance * urgency;
}

function upsertGap(
  map: Map<string, CompetencyGap>,
  candidate: Omit<CompetencyGap, "gap"> & { gap?: number }
) {
  const gap = Math.max(0, candidate.requiredLevel - candidate.currentLevel);
  const existing = map.get(candidate.competencyId);

  if (!existing || candidate.requiredLevel > existing.requiredLevel) {
    map.set(candidate.competencyId, {
      ...candidate,
      gap,
      // Si ya existia una brecha PUESTO_ACTUAL, esa urgencia inmediata
      // siempre prevalece sobre una de plan de carrera.
      source:
        existing?.source === "PUESTO_ACTUAL" ? "PUESTO_ACTUAL" : candidate.source,
    });
  }
}

/**
 * Dada la lista de brechas, busca en el catalogo de cursos y en las tareas
 * de la compania las mejores opciones para cerrar cada brecha, y calcula un
 * puntaje de prioridad para poder ordenar las recomendaciones.
 */
export async function buildRecommendations(
  companyId: string,
  gaps: CompetencyGap[]
): Promise<{ courses: CourseRecommendation[]; tasks: TaskRecommendation[] }> {
  if (gaps.length === 0) {
    return { courses: [], tasks: [] };
  }

  const competencyIds = gaps.map((g) => g.competencyId);

  const courseLinks = await prisma.courseCompetency.findMany({
    where: { competencyId: { in: competencyIds } },
    include: { course: true, competency: true },
  });

  const taskCandidates = await prisma.task.findMany({
    where: { companyId, competencyId: { in: competencyIds } },
    include: { competency: true },
  });

  const gapByCompetencyId = new Map(gaps.map((g) => [g.competencyId, g]));

  const courses: CourseRecommendation[] = courseLinks.map((link) => {
    const gap = gapByCompetencyId.get(link.competencyId)!;
    const coverage = Math.min(link.developsLevel, gap.gap) / gap.gap;
    const priorityScore = round(weightedGap(gap) * coverage);

    return {
      courseId: link.course.id,
      title: link.course.title,
      provider: link.course.provider,
      url: link.course.url,
      level: link.course.level,
      durationHours: link.course.durationHours,
      competencyId: gap.competencyId,
      competencyName: gap.competencyName,
      developsLevel: link.developsLevel,
      priorityScore,
      source: gap.source,
      reason: buildCourseReason(gap, link.course.title, link.course.provider, link.developsLevel),
    };
  });

  const tasks: TaskRecommendation[] = taskCandidates.map((task) => {
    const gap = gapByCompetencyId.get(task.competencyId!)!;
    const priorityScore = round(weightedGap(gap) * 0.6); // las tareas complementan, no sustituyen, la formacion formal

    return {
      taskId: task.id,
      title: task.title,
      description: task.description,
      competencyId: task.competencyId,
      competencyName: task.competency?.name ?? null,
      estimatedHours: task.estimatedHours,
      priorityScore,
      source: gap.source,
      reason: buildTaskReason(gap, task.title),
    };
  });

  courses.sort((a, b) => b.priorityScore - a.priorityScore);
  tasks.sort((a, b) => b.priorityScore - a.priorityScore);

  return { courses, tasks };
}

function buildCourseReason(
  gap: CompetencyGap,
  courseTitle: string,
  provider: string,
  developsLevel: number
): string {
  const urgencia =
    gap.source === "PUESTO_ACTUAL"
      ? `necesaria hoy para tener exito en tu puesto actual (${gap.positionTitle})`
      : `clave para tu siguiente paso en el plan de carrera (${gap.positionTitle})`;

  return (
    `Tu nivel actual en "${gap.competencyName}" es ${gap.currentLevel}/5 y se requieren ${gap.requiredLevel}/5, ` +
    `una competencia ${urgencia}. El curso "${courseTitle}" (${provider}) aporta hasta +${developsLevel} nivel(es) en esta competencia.`
  );
}

function buildTaskReason(gap: CompetencyGap, taskTitle: string): string {
  const urgencia =
    gap.source === "PUESTO_ACTUAL" ? "tu puesto actual" : "tu plan de carrera";
  return (
    `La tarea "${taskTitle}" te da practica real en "${gap.competencyName}", ` +
    `una competencia con brecha para ${urgencia} (actual ${gap.currentLevel}/5, requerido ${gap.requiredLevel}/5).`
  );
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Orquesta el flujo completo: calcula brechas, genera recomendaciones de
 * cursos y tareas, y opcionalmente pide a la IA (si hay API key configurada)
 * una narrativa personalizada. Si `persist` es true, guarda las
 * recomendaciones como EmployeeCourseAssignment / EmployeeTaskAssignment.
 */
export async function generateEmployeeReport(
  employeeId: string,
  options: { persist?: boolean; withNarrative?: boolean } = {}
): Promise<EmployeeRecommendationReport> {
  const { persist = false, withNarrative = true } = options;

  const { employee, gaps, nextPositionTitle } = await calculateCompetencyGaps(
    employeeId
  );
  const { courses, tasks } = await buildRecommendations(
    employee.companyId,
    gaps
  );

  if (persist) {
    await persistRecommendations(employeeId, courses, tasks);
  }

  let narrative: string | null = null;
  let narrativeSource: "IA" | "PLANTILLA" = "PLANTILLA";

  if (withNarrative) {
    const result = await generateNarrative({
      employeeName: employee.name,
      positionTitle: employee.position?.title ?? null,
      nextPositionTitle,
      gaps,
      courses: courses.slice(0, 5),
      tasks: tasks.slice(0, 5),
    });
    narrative = result.text;
    narrativeSource = result.source;
  }

  return {
    employeeId: employee.id,
    employeeName: employee.name,
    positionTitle: employee.position?.title ?? null,
    careerPlanName: employee.careerPlan?.name ?? null,
    nextPositionTitle,
    gaps,
    courses,
    tasks,
    narrative,
    narrativeSource,
  };
}

async function persistRecommendations(
  employeeId: string,
  courses: CourseRecommendation[],
  tasks: TaskRecommendation[]
) {
  await prisma.$transaction([
    ...courses.map((c) =>
      prisma.employeeCourseAssignment.upsert({
        where: { employeeId_courseId: { employeeId, courseId: c.courseId } },
        create: {
          employeeId,
          courseId: c.courseId,
          priorityScore: c.priorityScore,
          reason: c.reason,
          source: "MOTOR",
        },
        update: {
          priorityScore: c.priorityScore,
          reason: c.reason,
        },
      })
    ),
    ...tasks.map((t) =>
      prisma.employeeTaskAssignment.upsert({
        where: { employeeId_taskId: { employeeId, taskId: t.taskId } },
        create: {
          employeeId,
          taskId: t.taskId,
          priorityScore: t.priorityScore,
          reason: t.reason,
          source: "MOTOR",
        },
        update: {
          priorityScore: t.priorityScore,
          reason: t.reason,
        },
      })
    ),
  ]);
}

function loadEmployee(employeeId: string) {
  return prisma.employee.findUnique({
    where: { id: employeeId },
    include: {
      competencyLevels: true,
      position: {
        include: {
          requiredCompetencies: { include: { competency: true } },
        },
      },
      careerPlan: {
        include: {
          steps: {
            include: {
              position: {
                include: {
                  requiredCompetencies: { include: { competency: true } },
                },
              },
            },
          },
        },
      },
    },
  });
}
