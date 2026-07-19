import type {
  CompetencyGap,
  CourseRecommendation,
  TaskRecommendation,
} from "../types/domain";

/**
 * Capa opcional de IA generativa.
 *
 * Capacity funciona de forma completamente autonoma con su motor de reglas
 * (gap analysis en recommendationEngine.ts). Esta capa es un "plus": si el
 * usuario configura ANTHROPIC_API_KEY (la API de Claude, de Anthropic), se
 * usa un modelo de lenguaje para redactar una narrativa clara y motivadora
 * en espanol, explicando el plan de desarrollo sugerido al empleado.
 *
 * Nota: esto NO es lo mismo que conectarse a una cuenta personal de
 * claude.ai (Claude Pro). claude.ai es un producto de consumo sin API para
 * este tipo de integracion. Lo que si existe es la API de desarrolladores de
 * Anthropic (console.anthropic.com), que es la que se usa aqui mediante una
 * API key propia del proyecto/empresa.
 */

export interface NarrativeInput {
  employeeName: string;
  positionTitle: string | null;
  nextPositionTitle: string | null;
  gaps: CompetencyGap[];
  courses: CourseRecommendation[];
  tasks: TaskRecommendation[];
}

export interface NarrativeResult {
  text: string;
  source: "IA" | "PLANTILLA";
}

let anthropicClientPromise: Promise<any | null> | null = null;

async function getAnthropicClient(): Promise<any | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;

  if (!anthropicClientPromise) {
    anthropicClientPromise = import("@anthropic-ai/sdk")
      .then((mod) => {
        const Anthropic = mod.default ?? mod;
        return new Anthropic({ apiKey });
      })
      .catch((err) => {
        console.warn(
          "[aiService] No se pudo cargar @anthropic-ai/sdk, se usara la plantilla local:",
          err?.message ?? err
        );
        return null;
      });
  }

  return anthropicClientPromise;
}

export async function generateNarrative(
  input: NarrativeInput
): Promise<NarrativeResult> {
  const client = await getAnthropicClient();

  if (!client) {
    return { text: buildTemplateNarrative(input), source: "PLANTILLA" };
  }

  try {
    const model = process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest";
    const prompt = buildPrompt(input);

    const response = await client.messages.create({
      model,
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response?.content
      ?.map((block: any) => (block.type === "text" ? block.text : ""))
      .join("")
      .trim();

    if (!text) {
      return { text: buildTemplateNarrative(input), source: "PLANTILLA" };
    }

    return { text, source: "IA" };
  } catch (err: any) {
    console.warn(
      "[aiService] Fallo la llamada a la API de Claude, se usara la plantilla local:",
      err?.message ?? err
    );
    return { text: buildTemplateNarrative(input), source: "PLANTILLA" };
  }
}

function buildPrompt(input: NarrativeInput): string {
  const gapsText = input.gaps
    .slice(0, 8)
    .map(
      (g) =>
        `- ${g.competencyName} (${g.category ?? "general"}): nivel actual ${g.currentLevel}/5, requerido ${g.requiredLevel}/5, origen: ${g.source}`
    )
    .join("\n");

  const coursesText = input.courses
    .map((c) => `- ${c.title} (${c.provider}) -> desarrolla ${c.competencyName}`)
    .join("\n");

  const tasksText = input.tasks.map((t) => `- ${t.title}`).join("\n");

  return `Eres el asistente de desarrollo profesional de "Capacity", una app para PYMEs que recomienda cursos y tareas.
Redacta en espanol, en tono cercano y motivador (maximo 180 palabras, sin markdown), un mensaje dirigido a ${input.employeeName}
que ocupa el puesto "${input.positionTitle ?? "sin puesto asignado"}"${
    input.nextPositionTitle ? ` y aspira a "${input.nextPositionTitle}"` : ""
  }.

Explica brevemente por que estas competencias son su prioridad y como los cursos y tareas sugeridos lo ayudan a cerrar la brecha.

Brechas de competencias detectadas:
${gapsText || "(sin brechas relevantes)"}

Cursos sugeridos:
${coursesText || "(sin cursos sugeridos)"}

Tareas sugeridas:
${tasksText || "(sin tareas sugeridas)"}`;
}

function buildTemplateNarrative(input: NarrativeInput): string {
  if (input.gaps.length === 0) {
    return (
      `${input.employeeName} cumple actualmente con las competencias requeridas para su puesto` +
      (input.positionTitle ? ` de ${input.positionTitle}` : "") +
      `. No se detectaron brechas criticas en este momento; se recomienda una revision periodica del plan de carrera.`
    );
  }

  const topGaps = input.gaps
    .slice(0, 3)
    .map((g) => `${g.competencyName} (${g.currentLevel}/5 -> ${g.requiredLevel}/5)`)
    .join(", ");

  const topCourses = input.courses
    .slice(0, 3)
    .map((c) => `"${c.title}" (${c.provider})`)
    .join(", ");

  let text =
    `Para que ${input.employeeName} tenga exito en su puesto` +
    (input.positionTitle ? ` de ${input.positionTitle}` : "") +
    `, se priorizaron estas competencias con mayor brecha: ${topGaps}.`;

  if (topCourses) {
    text += ` Se sugieren estos cursos para cerrarlas: ${topCourses}.`;
  }

  if (input.nextPositionTitle) {
    text += ` Ademas, este plan lo prepara para avanzar hacia el puesto de ${input.nextPositionTitle} dentro de su plan de carrera.`;
  }

  return text;
}
