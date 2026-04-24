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
  },

  // Procesos Misionales
  {
    slug: 'gestion-comercial',
    name: 'Gestión Comercial',
  },
  {
    slug: 'gestion-de-operaciones',
    name: 'Gestión de Operaciones',
  },
  {
    slug: 'disposicion-final',
    name: 'Disposición Final',
  },

  // Procesos de Apoyo
  {
    slug: 'gestion-administrativa-y-financiera',
    name: 'Gestión Administrativa y Financiera',
  },
  {
    slug: 'gestion-del-talento-humano',
    name: 'Gestión del Talento Humano',
  },
  {
    slug: 'gestion-de-compras',
    name: 'Gestión de Compras',
  },
  {
    slug: 'gestion-de-mantenimiento',
    name: 'Gestión de Mantenimiento',
  },

  // Procesos de acceso rápido (navbar)
  {
    slug: 'gestion-integral',
    name: 'Gestión Integral',
  },
  {
    slug: 'objetivos-del-sig',
    name: 'Objetivos del SIG',
  },
  {
    slug: 'politicas-del-sig',
    name: 'Política Integral',
  },
];

const DEFAULT_PROCESS_ITEMS = [
  { title: 'Objetivo del proceso', slug: 'objetivo-del-proceso' },
  { title: 'Caracterización', slug: 'caracterizacion' },
  { title: 'Documentos asociados', slug: 'documentos-asociados' },
];

const GESTION_INTEGRAL_ITEMS = [
  { title: 'Gestión Integral', slug: 'gestion-integral' },
  { title: 'Alcance', slug: 'alcance' },
  { title: 'Políticas del SIG', slug: 'politicas-del-sig' },
];

const PROCESSES_WITHOUT_DEFAULT_ITEMS = new Set([
  'objetivos-del-sig',
  'politicas-del-sig',
]);

async function ensureProcessItems(
  prisma: PrismaClient,
  processSlug: string,
  items: Array<{ title: string; slug: string }>,
) {
  const process = await prisma.process.findUnique({
    where: { slug: processSlug },
    select: { id: true },
  });

  if (!process) {
    throw new Error(`Proceso no encontrado: ${processSlug}`);
  }

  for (const item of items) {
    const existing = await prisma.processItem.findFirst({
      where: {
        processId: process.id,
        slug: item.slug,
      },
    });

    if (existing) {
      await prisma.processItem.update({
        where: { id: existing.id },
        data: {
          title: item.title,
          isActive: true,
          deletedAt: null,
        },
      });
      continue;
    }

    await prisma.processItem.create({
      data: {
        processId: process.id,
        title: item.title,
        slug: item.slug,
      },
    });
  }
}

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  // Seed processes (upsert to be idempotent)
  for (const p of PROCESSES) {
    await prisma.process.upsert({
      where: { slug: p.slug },
      update: { name: p.name },
      create: { slug: p.slug, name: p.name },
    });
  }
  console.log(`✓ ${PROCESSES.length} procesos creados/actualizados`);

  for (const process of PROCESSES) {
    const items =
      process.slug === 'gestion-integral'
        ? GESTION_INTEGRAL_ITEMS
        : PROCESSES_WITHOUT_DEFAULT_ITEMS.has(process.slug)
          ? []
          : DEFAULT_PROCESS_ITEMS;

    await ensureProcessItems(prisma, process.slug, items);
  }
  console.log('✓ Secciones base creadas/actualizadas para cada proceso');

  // Seed default admin user
  const adminEmail = 'admin@bioger.gov.co';
  const existing = await prisma.user.findUnique({
    where: { email: adminEmail },
  });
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
