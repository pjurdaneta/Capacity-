import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

export const tasksRouter = Router();

const taskSchema = z.object({
  companyId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  competencyId: z.string().optional(),
  estimatedHours: z.number().nonnegative().optional(),
});

tasksRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const companyId = req.query.companyId as string | undefined;
    const tasks = await prisma.task.findMany({
      where: companyId ? { companyId } : undefined,
      include: { competency: true },
      orderBy: { createdAt: "asc" },
    });
    res.json(tasks);
  })
);

tasksRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = taskSchema.parse(req.body);
    const task = await prisma.task.create({ data });
    res.status(201).json(task);
  })
);

tasksRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const data = taskSchema.partial().parse(req.body);
    const task = await prisma.task.update({
      where: { id: req.params.id },
      data,
    });
    res.json(task);
  })
);

tasksRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.task.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);
