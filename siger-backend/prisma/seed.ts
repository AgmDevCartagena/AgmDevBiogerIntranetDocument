import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { hash } from 'bcryptjs';

const BCRYPT_ROUNDS = 12;

const PROCESSES = [
  // Procesos Estratégicos
  {
    slug: 'direccionamiento-estrategico-y-mejora-continua',
    name: 'Direccionamiento Estratégico y Mejora Continua',
    description:
      'Planificación, seguimiento, evaluación de la gestión organizacional y mejora continua del SGI.',
  },

  // Procesos Misionales
  {
    slug: 'gestion-comercial',
    name: 'Gestión Comercial',
    description:
      'Atención al usuario, facturación y gestión de peticiones.',
  },
  {
    slug: 'gestion-de-operaciones',
    name: 'Gestión de Operaciones',
    description:
      'Operación de los sistemas de acueducto, alcantarillado y aseo.',
  },
  {
    slug: 'disposicion-final',
    name: 'Disposición Final',
    description:
      'Gestión de la disposición final de residuos sólidos.',
  },

  // Procesos de Apoyo
  {
    slug: 'gestion-administrativa-y-financiera',
    name: 'Gestión Administrativa y Financiera',
    description:
      'Gestión contable, presupuestal y de recursos físicos.',
  },
  {
    slug: 'gestion-del-talento-humano',
    name: 'Gestión del Talento Humano',
    description:
      'Selección, vinculación, bienestar y desarrollo del personal.',
  },
  {
    slug: 'gestion-de-compras-y-mantenimiento',
    name: 'Gestión de Compras y Mantenimiento',
    description:
      'Adquisición de bienes y servicios, y mantenimiento de activos.',
  },
  {
    slug: 'gestion-de-logistica-y-de-apoyo',
    name: 'Gestión de Logística y de Apoyo',
    description:
      'Soporte logístico y de apoyo a los procesos misionales.',
  },

  // Procesos de acceso rápido (navbar)
  {
    slug: 'gestion-integral',
    name: 'Gestión Integral',
    description:
      'Administración del Sistema Integrado de Gestión.',
  },
  {
    slug: 'objetivos-del-sgi',
    name: 'Objetivos del SGI',
    description:
      'Objetivos estratégicos del Sistema de Gestión Integrado.',
  },
  {
    slug: 'politicas-del-sgi',
    name: 'Políticas del SGI',
    description:
      'Políticas de calidad y gestión del Sistema de Gestión Integrado.',
  },
];

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  // Seed processes (upsert to be idempotent)
  for (const p of PROCESSES) {
    await prisma.process.upsert({
      where: { slug: p.slug },
      update: { name: p.name, description: p.description },
      create: p,
    });
  }
  console.log(`✓ ${PROCESSES.length} procesos creados/actualizados`);

  // Seed default admin user
  const adminEmail = 'admin@bioger.gov.co';
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    const passwordHash = await hash('admin1234', BCRYPT_ROUNDS);
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Administrador',
        passwordHash,
        role: 'ADMIN',
      },
    });
    console.log(`✓ Usuario admin creado (${adminEmail} / admin1234)`);
  } else {
    console.log(`✓ Usuario admin ya existe (${adminEmail})`);
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
