import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

export const careerPlansRouter = Router();

const careerPlanSchema = z.object({
  companyId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  steps: z
    .array(
      z.object({
        positionId: z.string().min(1),
        order: z.number().int().min(0),
      })
    )
    .optional(),
});

careerPlansRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const companyId = req.query.companyId as string | undefined;
    const plans = await prisma.careerPlan.findMany({
      where: companyId ? { companyId } : undefined,
      include: {
        steps: { include: { position: true }, orderBy: { order: "asc" } },
      },
      orderBy: { createdAt: "asc" },
    });
    res.json(plans);
  })
);

careerPlansRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { steps, ...data } = careerPlanSchema.parse(req.body);
    const plan = await prisma.careerPlan.create({
      data: {
        ...data,
        steps: steps ? { create: steps } : undefined,
      },
      include: { steps: { include: { position: true } } },
    });
    res.status(201).json(plan);
  })
);

careerPlansRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { steps, ...data } = careerPlanSchema.partial().parse(req.body);
    const plan = await prisma.careerPlan.update({
      where: { id: req.params.id },
      data,
    });

    if (steps) {
      await prisma.careerPlanStep.deleteMany({
        where: { careerPlanId: req.params.id },
      });
      await prisma.careerPlanStep.createMany({
        data: steps.map((s) => ({ careerPlanId: req.params.id, ...s })),
      });
    }

    res.json(plan);
  })
);

careerPlansRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.careerPlan.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);
