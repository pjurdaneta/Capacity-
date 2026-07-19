import { PrismaClient } from "@prisma/client";

// Reutilizamos una unica instancia de PrismaClient en todo el proceso para
// evitar agotar las conexiones a la base de datos, algo especialmente
// importante durante el hot-reload en desarrollo (tsx watch).
declare global {
  // eslint-disable-next-line no-var
  var __prisma__: PrismaClient | undefined;
}

export const prisma = global.__prisma__ ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  global.__prisma__ = prisma;
}
