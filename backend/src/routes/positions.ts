import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

export const positionsRouter = Router();

const positionSchema = z.object({
  companyId: z.string().min(1),
  title: z.string().min(1),
  department: z.string().optional(),
  level: z.string().optional(),
  description: z.string().optional(),
});

const requirementSchema = z.object({
  competencyId: z.string().min(1),
  requiredLevel: z.number().int().min(0).max(5),
  importance: z.number().int().min(1).max(5).default(3),
});

positionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const companyId = req.query.companyId as string | undefined;
    const positions = await prisma.position.findMany({
      where: companyId ? { companyId } : undefined,
      include: {
        requiredCompetencies: { include: { competency: true } },
      },
      orderBy: { title: "asc" },
    });
    res.json(positions);
  })
);

positionsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const position = await prisma.position.findUnique({
      where: { id: req.params.id },
      include: {
        requiredCompetencies: { include: { competency: true } },
      },
    });
    if (!position) throw new Error("Puesto no encontrado");
    res.json(position);
  })
);

positionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = positionSchema.parse(req.body);
    const position = await prisma.position.create({ data });
    res.status(201).json(position);
  })
);

positionsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const data = positionSchema.partial().parse(req.body);
    const position = await prisma.position.update({
      where: { id: req.params.id },
      data,
    });
    res.json(position);
  })
);

positionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.position.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);

// Define (upsert) el nivel requerido de una competencia para este puesto.
positionsRouter.put(
  "/:id/requirements/:competencyId",
  asyncHandler(async (req, res) => {
    const body = requirementSchema
      .omit({ competencyId: true })
      .parse(req.body);

    const requirement = await prisma.positionCompetency.upsert({
      where: {
        positionId_competencyId: {
          positionId: req.params.id,
          competencyId: req.params.competencyId,
        },
      },
      create: {
        positionId: req.params.id,
        competencyId: req.params.competencyId,
        requiredLevel: body.requiredLevel,
        importance: body.importance,
      },
      update: {
        requiredLevel: body.requiredLevel,
        importance: body.importance,
      },
      include: { competency: true },
    });

    res.json(requirement);
  })
);

positionsRouter.delete(
  "/:id/requirements/:competencyId",
  asyncHandler(async (req, res) => {
    await prisma.positionCompetency.delete({
      where: {
        positionId_competencyId: {
          positionId: req.params.id,
          competencyId: req.params.competencyId,
        },
      },
    });
    res.status(204).send();
  })
);
