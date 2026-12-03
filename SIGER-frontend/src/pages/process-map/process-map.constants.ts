export interface ProcessArea {
  slug: string;
  label: string;
  type: 'strategic' | 'misional' | 'support';
  /** Contorno en coordenadas de SVG_VIEWBOX: sirve de fondo y de zona de clic. */
  d: string;
}

export const SVG_VIEWBOX = '0 0 1101 732';

export const PROCESS_AREAS: ProcessArea[] = [
  // Proceso estratégico: cúpula
  {
    slug: 'gestion-estrategica-y-mejora-continua',
    label: 'Gestión estratégica y mejora continua',
    type: 'strategic',
    d: 'M384,277 A174,112 0 0 1 732,277 Z',
  },
  // Procesos misionales: flechas
  {
    slug: 'gestion-comercial',
    label: 'Gestión comercial',
    type: 'misional',
    d: 'M368,315 H532 L555,350 L532,385 H368 L391,350 Z',
  },
  {
    slug: 'gestion-de-operaciones',
    label: 'Gestión de operaciones',
    type: 'misional',
    d: 'M552,315 H736 L759,350 L736,385 H552 L575,350 Z',
  },
  // Procesos de apoyo: media elipse dividida en tres
  {
    slug: 'gestion-administrativa-y-financiera',
    label: 'Gestión administrativa y financiera',
    type: 'support',
    d: 'M357,394 H511 L447.1,515.8 A201,146 0 0 1 357,394 Z',
  },
  {
    slug: 'gestion-de-talento-humano',
    label: 'Gestión de talento humano',
    type: 'support',
    d: 'M519,394 H597 L660,519.8 A201,146 0 0 1 456,519.8 Z',
  },
  {
    slug: 'gestion-de-mantenimiento',
    label: 'Gestión de mantenimiento',
    type: 'support',
    d: 'M605,394 H759 A201,146 0 0 1 668.9,515.8 Z',
  },
];
