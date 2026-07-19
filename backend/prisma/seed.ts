import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Limpiando datos existentes...");
  await prisma.employeeTaskAssignment.deleteMany();
  await prisma.employeeCourseAssignment.deleteMany();
  await prisma.employeeCompetency.deleteMany();
  await prisma.task.deleteMany();
  await prisma.courseCompetency.deleteMany();
  await prisma.course.deleteMany();
  await prisma.careerPlanStep.deleteMany();
  await prisma.careerPlan.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.positionCompetency.deleteMany();
  await prisma.position.deleteMany();
  await prisma.competency.deleteMany();
  await prisma.company.deleteMany();

  console.log("Creando compania de ejemplo...");
  const company = await prisma.company.create({
    data: {
      name: "Andes Digital SAS",
      industry: "Marketing digital y desarrollo de software",
      sizeLabel: "11-50",
    },
  });

  console.log("Creando competencias...");
  const competencyDefs = [
    { name: "Excel avanzado", category: "Tecnica" },
    { name: "SEO / SEM", category: "Tecnica" },
    { name: "Analisis de datos", category: "Tecnica" },
    { name: "Gestion de proyectos", category: "Tecnica" },
    { name: "JavaScript / Node.js", category: "Tecnica" },
    { name: "Bases de datos SQL", category: "Tecnica" },
    { name: "Arquitectura de software", category: "Tecnica" },
    { name: "Comunicacion efectiva", category: "Blanda" },
    { name: "Liderazgo de equipos", category: "Liderazgo" },
    { name: "Negociacion con clientes", category: "Negocio" },
  ] as const;

  const competencies = await Promise.all(
    competencyDefs.map((c) =>
      prisma.competency.create({
        data: { companyId: company.id, name: c.name, category: c.category },
      })
    )
  );
  const comp = Object.fromEntries(
    competencies.map((c) => [c.name, c])
  ) as Record<(typeof competencyDefs)[number]["name"], (typeof competencies)[number]>;

  console.log("Creando puestos...");
  const analistaMkt = await prisma.position.create({
    data: {
      companyId: company.id,
      title: "Analista de Marketing Digital",
      department: "Marketing",
      level: "Junior",
      description: "Ejecuta campanas digitales y reporta metricas basicas.",
    },
  });

  const especialistaMkt = await prisma.position.create({
    data: {
      companyId: company.id,
      title: "Especialista en Marketing Digital",
      department: "Marketing",
      level: "Semi Senior",
      description: "Disena e implementa estrategias de SEO/SEM y analiza resultados con datos.",
    },
  });

  const liderMkt = await prisma.position.create({
    data: {
      companyId: company.id,
      title: "Lider de Marketing",
      department: "Marketing",
      level: "Lead",
      description: "Define la estrategia de marketing, lidera el equipo y negocia con clientes clave.",
    },
  });

  const devJr = await prisma.position.create({
    data: {
      companyId: company.id,
      title: "Desarrollador Backend Junior",
      department: "Tecnologia",
      level: "Junior",
      description: "Implementa funcionalidades sencillas bajo supervision.",
    },
  });

  const devSemiSenior = await prisma.position.create({
    data: {
      companyId: company.id,
      title: "Desarrollador Backend Semi Senior",
      department: "Tecnologia",
      level: "Semi Senior",
      description: "Disena APIs, modela bases de datos y participa en decisiones tecnicas.",
    },
  });

  const devSenior = await prisma.position.create({
    data: {
      companyId: company.id,
      title: "Desarrollador Backend Senior / Arquitecto",
      department: "Tecnologia",
      level: "Senior",
      description: "Define arquitectura de software y lidera tecnicamente al equipo.",
    },
  });

  console.log("Definiendo competencias requeridas por puesto...");
  const req = async (
    positionId: string,
    competencyName: keyof typeof comp,
    requiredLevel: number,
    importance = 3
  ) =>
    prisma.positionCompetency.create({
      data: {
        positionId,
        competencyId: comp[competencyName].id,
        requiredLevel,
        importance,
      },
    });

  await Promise.all([
    req(analistaMkt.id, "Excel avanzado", 2, 3),
    req(analistaMkt.id, "SEO / SEM", 2, 4),
    req(analistaMkt.id, "Comunicacion efectiva", 2, 3),

    req(especialistaMkt.id, "Excel avanzado", 3, 3),
    req(especialistaMkt.id, "SEO / SEM", 4, 5),
    req(especialistaMkt.id, "Analisis de datos", 3, 4),
    req(especialistaMkt.id, "Comunicacion efectiva", 3, 3),
    req(especialistaMkt.id, "Gestion de proyectos", 2, 3),

    req(liderMkt.id, "SEO / SEM", 4, 4),
    req(liderMkt.id, "Analisis de datos", 4, 4),
    req(liderMkt.id, "Gestion de proyectos", 4, 4),
    req(liderMkt.id, "Liderazgo de equipos", 4, 5),
    req(liderMkt.id, "Negociacion con clientes", 4, 5),

    req(devJr.id, "JavaScript / Node.js", 2, 4),
    req(devJr.id, "Bases de datos SQL", 1, 3),
    req(devJr.id, "Comunicacion efectiva", 2, 2),

    req(devSemiSenior.id, "JavaScript / Node.js", 4, 5),
    req(devSemiSenior.id, "Bases de datos SQL", 3, 4),
    req(devSemiSenior.id, "Gestion de proyectos", 2, 3),
    req(devSemiSenior.id, "Arquitectura de software", 2, 3),

    req(devSenior.id, "JavaScript / Node.js", 5, 4),
    req(devSenior.id, "Bases de datos SQL", 4, 3),
    req(devSenior.id, "Arquitectura de software", 4, 5),
    req(devSenior.id, "Liderazgo de equipos", 3, 4),
  ]);

  console.log("Creando planes de carrera...");
  const planMkt = await prisma.careerPlan.create({
    data: {
      companyId: company.id,
      name: "Ruta de crecimiento en Marketing Digital",
      description: "De Analista a Lider de Marketing.",
      steps: {
        create: [
          { positionId: analistaMkt.id, order: 0 },
          { positionId: especialistaMkt.id, order: 1 },
          { positionId: liderMkt.id, order: 2 },
        ],
      },
    },
  });

  const planDev = await prisma.careerPlan.create({
    data: {
      companyId: company.id,
      name: "Ruta de crecimiento en Desarrollo Backend",
      description: "De Junior a Arquitecto de Software.",
      steps: {
        create: [
          { positionId: devJr.id, order: 0 },
          { positionId: devSemiSenior.id, order: 1 },
          { positionId: devSenior.id, order: 2 },
        ],
      },
    },
  });

  console.log("Creando catalogo de cursos (Udemy, Coursera, edX, diplomados)...");
  const course = async (data: {
    title: string;
    provider: "UDEMY" | "COURSERA" | "EDX" | "DIPLOMADO" | "INTERNO" | "OTRO";
    url?: string;
    level?: string;
    durationHours?: number;
    competencies: { name: keyof typeof comp; developsLevel: number }[];
  }) =>
    prisma.course.create({
      data: {
        title: data.title,
        provider: data.provider,
        url: data.url,
        level: data.level,
        durationHours: data.durationHours,
        language: "es",
        competencyLinks: {
          create: data.competencies.map((c) => ({
            competencyId: comp[c.name].id,
            developsLevel: c.developsLevel,
          })),
        },
      },
    });

  await Promise.all([
    course({
      title: "Excel Avanzado para Analisis de Negocio",
      provider: "UDEMY",
      url: "https://www.udemy.com/course/excel-avanzado-negocio/",
      level: "Intermedio",
      durationHours: 12,
      competencies: [{ name: "Excel avanzado", developsLevel: 2 }],
    }),
    course({
      title: "SEO Fundamentals",
      provider: "COURSERA",
      url: "https://www.coursera.org/learn/seo-fundamentals",
      level: "Basico",
      durationHours: 10,
      competencies: [{ name: "SEO / SEM", developsLevel: 2 }],
    }),
    course({
      title: "Google Ads y SEM Avanzado",
      provider: "UDEMY",
      url: "https://www.udemy.com/course/google-ads-sem-avanzado/",
      level: "Avanzado",
      durationHours: 15,
      competencies: [{ name: "SEO / SEM", developsLevel: 2 }],
    }),
    course({
      title: "Data Analytics con Python",
      provider: "EDX",
      url: "https://www.edx.org/learn/data-analysis",
      level: "Intermedio",
      durationHours: 30,
      competencies: [{ name: "Analisis de datos", developsLevel: 3 }],
    }),
    course({
      title: "Diplomado en Gestion de Proyectos (PMI)",
      provider: "DIPLOMADO",
      level: "Intermedio",
      durationHours: 80,
      competencies: [{ name: "Gestion de proyectos", developsLevel: 3 }],
    }),
    course({
      title: "Liderazgo y Direccion de Equipos",
      provider: "COURSERA",
      url: "https://www.coursera.org/learn/leadership",
      level: "Avanzado",
      durationHours: 20,
      competencies: [{ name: "Liderazgo de equipos", developsLevel: 2 }],
    }),
    course({
      title: "Negociacion Efectiva con Clientes",
      provider: "UDEMY",
      url: "https://www.udemy.com/course/negociacion-clientes/",
      level: "Intermedio",
      durationHours: 8,
      competencies: [{ name: "Negociacion con clientes", developsLevel: 2 }],
    }),
    course({
      title: "Comunicacion Asertiva en el Trabajo",
      provider: "UDEMY",
      url: "https://www.udemy.com/course/comunicacion-asertiva/",
      level: "Basico",
      durationHours: 6,
      competencies: [{ name: "Comunicacion efectiva", developsLevel: 2 }],
    }),
    course({
      title: "Node.js: De Cero a Experto",
      provider: "UDEMY",
      url: "https://www.udemy.com/course/nodejs-de-cero-a-experto/",
      level: "Intermedio",
      durationHours: 40,
      competencies: [{ name: "JavaScript / Node.js", developsLevel: 3 }],
    }),
    course({
      title: "SQL para Desarrolladores",
      provider: "COURSERA",
      url: "https://www.coursera.org/learn/sql-for-data-science",
      level: "Intermedio",
      durationHours: 18,
      competencies: [{ name: "Bases de datos SQL", developsLevel: 2 }],
    }),
    course({
      title: "Software Architecture & Design",
      provider: "EDX",
      url: "https://www.edx.org/learn/software-architecture",
      level: "Avanzado",
      durationHours: 35,
      competencies: [{ name: "Arquitectura de software", developsLevel: 3 }],
    }),
    course({
      title: "Diplomado en Liderazgo Tecnico para Ingenieros",
      provider: "DIPLOMADO",
      level: "Avanzado",
      durationHours: 60,
      competencies: [
        { name: "Liderazgo de equipos", developsLevel: 2 },
        { name: "Arquitectura de software", developsLevel: 1 },
      ],
    }),
  ]);

  console.log("Creando tareas practicas...");
  const task = async (data: {
    title: string;
    description: string;
    competencyName: keyof typeof comp;
    estimatedHours: number;
  }) =>
    prisma.task.create({
      data: {
        companyId: company.id,
        title: data.title,
        description: data.description,
        competencyId: comp[data.competencyName].id,
        estimatedHours: data.estimatedHours,
      },
    });

  await Promise.all([
    task({
      title: "Preparar el reporte mensual de campanas en Excel",
      description: "Construir un dashboard dinamico con tablas pivote para el cliente X.",
      competencyName: "Excel avanzado",
      estimatedHours: 4,
    }),
    task({
      title: "Auditar el SEO on-page de un cliente activo",
      description: "Identificar 10 mejoras de SEO on-page y proponerlas al equipo.",
      competencyName: "SEO / SEM",
      estimatedHours: 6,
    }),
    task({
      title: "Liderar la retro semanal del equipo de marketing",
      description: "Facilitar la reunion de retrospectiva durante 4 semanas consecutivas.",
      competencyName: "Liderazgo de equipos",
      estimatedHours: 2,
    }),
    task({
      title: "Negociar la renovacion de un contrato con un cliente",
      description: "Acompanar y luego liderar una negociacion de renovacion de servicio.",
      competencyName: "Negociacion con clientes",
      estimatedHours: 3,
    }),
    task({
      title: "Implementar un endpoint CRUD completo en la API interna",
      description: "Disenar, implementar y documentar un nuevo recurso REST end-to-end.",
      competencyName: "JavaScript / Node.js",
      estimatedHours: 8,
    }),
    task({
      title: "Optimizar una consulta SQL lenta en produccion",
      description: "Diagnosticar y optimizar una query identificada como cuello de botella.",
      competencyName: "Bases de datos SQL",
      estimatedHours: 5,
    }),
    task({
      title: "Proponer el diagrama de arquitectura de un nuevo microservicio",
      description: "Documentar decisiones (ADR) y presentarlas al equipo tecnico.",
      competencyName: "Arquitectura de software",
      estimatedHours: 6,
    }),
  ]);

  console.log("Creando empleados de ejemplo...");
  const maria = await prisma.employee.create({
    data: {
      companyId: company.id,
      name: "Maria Fernandez",
      email: "maria.fernandez@andesdigital.com",
      positionId: analistaMkt.id,
      careerPlanId: planMkt.id,
      hireDate: new Date("2024-03-01"),
    },
  });

  await Promise.all([
    prisma.employeeCompetency.create({
      data: { employeeId: maria.id, competencyId: comp["Excel avanzado"].id, currentLevel: 1 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: maria.id, competencyId: comp["SEO / SEM"].id, currentLevel: 1 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: maria.id, competencyId: comp["Comunicacion efectiva"].id, currentLevel: 2 },
    }),
  ]);

  const carlos = await prisma.employee.create({
    data: {
      companyId: company.id,
      name: "Carlos Ramirez",
      email: "carlos.ramirez@andesdigital.com",
      positionId: devSemiSenior.id,
      careerPlanId: planDev.id,
      hireDate: new Date("2023-06-15"),
    },
  });

  await Promise.all([
    prisma.employeeCompetency.create({
      data: { employeeId: carlos.id, competencyId: comp["JavaScript / Node.js"].id, currentLevel: 3 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: carlos.id, competencyId: comp["Bases de datos SQL"].id, currentLevel: 2 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: carlos.id, competencyId: comp["Arquitectura de software"].id, currentLevel: 1 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: carlos.id, competencyId: comp["Gestion de proyectos"].id, currentLevel: 2 },
    }),
  ]);

  const lucia = await prisma.employee.create({
    data: {
      companyId: company.id,
      name: "Lucia Gomez",
      email: "lucia.gomez@andesdigital.com",
      positionId: especialistaMkt.id,
      careerPlanId: planMkt.id,
      hireDate: new Date("2022-01-10"),
    },
  });

  await Promise.all([
    prisma.employeeCompetency.create({
      data: { employeeId: lucia.id, competencyId: comp["SEO / SEM"].id, currentLevel: 4 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: lucia.id, competencyId: comp["Analisis de datos"].id, currentLevel: 3 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: lucia.id, competencyId: comp["Excel avanzado"].id, currentLevel: 3 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: lucia.id, competencyId: comp["Gestion de proyectos"].id, currentLevel: 1 },
    }),
    prisma.employeeCompetency.create({
      data: { employeeId: lucia.id, competencyId: comp["Liderazgo de equipos"].id, currentLevel: 1 },
    }),
  ]);

  console.log("Seed completado.");
  console.log(`Compania: ${company.name} (${company.id})`);
  console.log("Empleados de ejemplo:", [maria.name, carlos.name, lucia.name].join(", "));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
