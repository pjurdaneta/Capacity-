import "dotenv/config";
import { createApp } from "./app";

const port = Number(process.env.PORT ?? 4000);
const app = createApp();

app.listen(port, () => {
  console.log(`Capacity API escuchando en http://localhost:${port}`);
  console.log(
    process.env.ANTHROPIC_API_KEY
      ? "IA generativa (Claude) activada para narrativas personalizadas."
      : "IA generativa desactivada: usando motor de reglas y plantillas locales."
  );
});
