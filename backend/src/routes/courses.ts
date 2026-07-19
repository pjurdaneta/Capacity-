import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

export const coursesRouter = Router();

const PROVIDERS = ["UDEMY", "COURSERA", "EDX", "DIPLOMADO", "INTERNO", "OTRO"] as const;

const courseSchema = z.object({
  title: z.string().min(1),
  provider: z.enum(PROVIDERS),
  url: z.string().url().optional(),
  description: z.string().optional(),
  level: z.string().optional(),
  durationHours: z.number().nonnegative().optional(),
  costUsd: z.number().nonnegative().optional(),
  language: z.string().optional(),
  competencyLinks: z
    .array(
      z.object({
        competencyId: z.string().min(1),
        developsLevel: z.number().int().min(1).max(5).default(1),
      })
    )
    .optional(),
});

coursesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const competencyId = req.query.competencyId as string | undefined;
    const courses = await prisma.course.findMany({
      where: competencyId
        ? { competencyLinks: { some: { competencyId } } }
        : undefined,
      include: { competencyLinks: { include: { competency: true } } },
      orderBy: { createdAt: "asc" },
    });
    res.json(courses);
  })
);

coursesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { competencyLinks, ...data } = courseSchema.parse(req.body);
    const course = await prisma.course.create({
      data: {
        ...data,
        competencyLinks: competencyLinks
          ? { create: competencyLinks }
          : undefined,
      },
      include: { competencyLinks: { include: { competency: true } } },
    });
    res.status(201).json(course);
  })
);

coursesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { competencyLinks, ...data } = courseSchema.partial().parse(req.body);
    const course = await prisma.course.update({
      where: { id: req.params.id },
      data,
    });

    if (competencyLinks) {
      await prisma.courseCompetency.deleteMany({
        where: { courseId: req.params.id },
      });
      await prisma.courseCompetency.createMany({
        data: competencyLinks.map((link) => ({
          courseId: req.params.id,
          ...link,
        })),
      });
    }

    res.json(course);
  })
);

coursesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.course.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);
