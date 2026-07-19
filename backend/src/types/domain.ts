export type CompetencyGapSource = "PUESTO_ACTUAL" | "PLAN_DE_CARRERA";

export interface CompetencyGap {
  competencyId: string;
  competencyName: string;
  category: string | null;
  currentLevel: number;
  requiredLevel: number;
  gap: number;
  importance: number; // 1-5
  source: CompetencyGapSource;
  positionTitle: string;
}

export interface CourseRecommendation {
  courseId: string;
  title: string;
  provider: string;
  url: string | null;
  level: string | null;
  durationHours: number | null;
  competencyId: string;
  competencyName: string;
  developsLevel: number;
  priorityScore: number;
  reason: string;
  source: CompetencyGapSource;
}

export interface TaskRecommendation {
  taskId: string;
  title: string;
  description: string | null;
  competencyId: string | null;
  competencyName: string | null;
  estimatedHours: number | null;
  priorityScore: number;
  reason: string;
  source: CompetencyGapSource;
}

export interface EmployeeRecommendationReport {
  employeeId: string;
  employeeName: string;
  positionTitle: string | null;
  careerPlanName: string | null;
  nextPositionTitle: string | null;
  gaps: CompetencyGap[];
  courses: CourseRecommendation[];
  tasks: TaskRecommendation[];
  narrative: string | null;
  narrativeSource: "IA" | "PLANTILLA";
}
