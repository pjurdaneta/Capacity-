import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

export const companiesRouter = Router();

const companySchema = z.object({
  name: z.string().min(1),
  industry: z.string().optional(),
  sizeLabel: z.string().optional(),
});

companiesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const companies = await prisma.company.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: { employees: true, positions: true, competencies: true },
        },
      },
    });
    res.json(companies);
  })
);

companiesRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const company = await prisma.company.findUnique({
      where: { id: req.params.id },
    });
    if (!company) throw new Error("Compania no encontrada");
    res.json(company);
  })
);

companiesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = companySchema.parse(req.body);
    const company = await prisma.company.create({ data });
    res.status(201).json(company);
  })
);

companiesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const data = companySchema.partial().parse(req.body);
    const company = await prisma.company.update({
      where: { id: req.params.id },
      data,
    });
    res.json(company);
  })
);

companiesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.company.delete({ where: { id: req.params.id } });
    res.status(204).send();
  })
);
