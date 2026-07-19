import cors from "cors";
import express from "express";
import { companiesRouter } from "./routes/companies";
import { competenciesRouter } from "./routes/competencies";
import { positionsRouter } from "./routes/positions";
import { coursesRouter } from "./routes/courses";
import { careerPlansRouter } from "./routes/careerPlans";
import { tasksRouter } from "./routes/tasks";
import { employeesRouter } from "./routes/employees";
import { recommendationsRouter } from "./routes/recommendations";
import { errorHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(",") ?? "http://localhost:5173",
    })
  );
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      aiEnabled: Boolean(process.env.ANTHROPIC_API_KEY),
    });
  });

  app.use("/api/companies", companiesRouter);
  app.use("/api/competencies", competenciesRouter);
  app.use("/api/positions", positionsRouter);
  app.use("/api/courses", coursesRouter);
  app.use("/api/career-plans", careerPlansRouter);
  app.use("/api/tasks", tasksRouter);
  app.use("/api/employees", employeesRouter);
  app.use("/api/recommendations", recommendationsRouter);

  app.use(errorHandler);

  return app;
}
