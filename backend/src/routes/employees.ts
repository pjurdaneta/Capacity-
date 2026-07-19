import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

export const employeesRouter = Router();

const employeeSchema = z.object({
  companyId: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  positionId: z.string().optional().nullable(),
  careerPlanId: z.string().optional().nullable(),
  hireDate: z.string().datetime().optional().nullable(),
});

const competencyLevelSchema = z.object({
  currentLevel: z.number().int().min(0).max(5),
});

const assignmentStatusSchema = z.object({
  status: z.enum(["RECOMENDADO", "EN_PROGRESO", "COMPLETADO", "DESCARTADO"]),
});

employeesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const companyId = req.query.companyId as string | undefined;
    const employees = await prisma.employee.findMany({
      where: companyId ? { companyId } : undefined,
      include: { position: true, careerPlan: true },
      orderBy: { name: "asc" },
    });
    res.json(employees);
  })
);

employeesRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const employee = await prisma.employee.findUnique({
      where: { id: req.params.id },
      include: {
        position: { include: { requiredCompetencies: { include: { competency: true } } } },
        careerPlan: { include: { steps: { include: { position: true } } } },
        competencyLevels: { include: { competency: true } },
        courseAssignments: { include: { course: true }, orderBy: { priorityScore: "desc" } },
        taskAssignments: { include: { task: true }, orderBy: { priorityScore: "desc" } },
      },
    });
    if (!employee) throw new Error("Empleado no encontrado");
    res.json(employee);
  })
);

employeesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = employeeSchema.parse(req.body);
    const employee = await prisma.employee.create({
      data: {
        ...data,
        hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
      },
    });
    res.status(201).json(employee);
  })
);

employeesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const data = employeeSchema.partial().parse(req.body);
    const employee = await prisma.employee.update({
      where: { id: req.params.id },
      data: {
        ...data,
        hireDate: data.hireDate ? new Date(data.hireDate) : undefined,
      },
    });
    res.json(employee);
  })
);

employeesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.employee.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);

// Registra/actualiza la evaluacion de nivel actual de una competencia.
employeesRouter.put(
  "/:id/competencies/:competencyId",
  asyncHandler(async (req, res) => {
    const body = competencyLevelSchema.parse(req.body);
    const level = await prisma.employeeCompetency.upsert({
      where: {
        employeeId_competencyId: {
          employeeId: req.params.id,
          competencyId: req.params.competencyId,
        },
      },
      create: {
        employeeId: req.params.id,
        competencyId: req.params.competencyId,
        currentLevel: body.currentLevel,
      },
      update: {
        currentLevel: body.currentLevel,
        assessedAt: new Date(),
      },
      include: { competency: true },
    });
    res.json(level);
  })
);

employeesRouter.put(
  "/:id/course-assignments/:assignmentId/status",
  asyncHandler(async (req, res) => {
    const body = assignmentStatusSchema.parse(req.body);
    const assignment = await prisma.employeeCourseAssignment.update({
      where: { id: req.params.assignmentId },
      data: { status: body.status },
    });
    res.json(assignment);
  })
);

employeesRouter.put(
  "/:id/task-assignments/:assignmentId/status",
  asyncHandler(async (req, res) => {
    const body = assignmentStatusSchema.parse(req.body);
    const assignment = await prisma.employeeTaskAssignment.update({
      where: { id: req.params.assignmentId },
      data: { status: body.status },
    });
    res.json(assignment);
  })
);
