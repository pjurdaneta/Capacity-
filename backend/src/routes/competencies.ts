import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

export const competenciesRouter = Router();

const competencySchema = z.object({
  companyId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  category: z.string().optional(),
});

competenciesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const companyId = req.query.companyId as string | undefined;
    const competencies = await prisma.competency.findMany({
      where: companyId ? { companyId } : undefined,
      orderBy: { name: "asc" },
    });
    res.json(competencies);
  })
);

competenciesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = competencySchema.parse(req.body);
    const competency = await prisma.competency.create({ data });
    res.status(201).json(competency);
  })
);

competenciesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const data = competencySchema.partial().parse(req.body);
    const competency = await prisma.competency.update({
      where: { id: req.params.id },
      data,
    });
    res.json(competency);
  })
);

competenciesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.competency.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);
