import { Router } from "express";
import { z } from "zod";
import { generateEmployeeReport } from "../services/recommendationEngine";
import { asyncHandler } from "../middleware/errorHandler";

export const recommendationsRouter = Router();

const querySchema = z.object({
  persist: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  narrative: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
});

// GET /api/recommendations/:employeeId
// Calcula la brecha de competencias del empleado (puesto actual + plan de
// carrera) y devuelve cursos y tareas priorizados, junto con una narrativa
// (generada por Claude si hay ANTHROPIC_API_KEY, o por plantilla si no).
//
// ?persist=true   -> ademas guarda las recomendaciones en la base de datos
// ?narrative=false -> omite la narrativa (respuesta mas rapida)
recommendationsRouter.get(
  "/:employeeId",
  asyncHandler(async (req, res) => {
    const { persist, narrative } = querySchema.parse(req.query);
    const report = await generateEmployeeReport(req.params.employeeId, {
      persist,
      withNarrative: narrative,
    });
    res.json(report);
  })
);
