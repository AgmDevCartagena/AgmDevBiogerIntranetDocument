import {
  Award,
  Building2,
  ChartNoAxesColumnIncreasing,
  FileText,
  Handshake,
  LogIn,
  LogOut,
  ReceiptText,
  Scale,
  ShieldCheck,
  Target,
  Truck,
  UserStar,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { PROCESS_AREAS } from './process-map.constants';

const CX = 558;
const CY = 359;

const AREA_FILL = {
  strategic: 'fill-primary',
  misional: 'fill-secondary',
  support: 'fill-[#e1e2e4]',
};

/** Punto del anillo; el ángulo va en grados, horario desde las 12 en punto. */
function point(radius: number, angle: number) {
  const rad = (angle * Math.PI) / 180;
  const x = CX + radius * Math.sin(rad);
  const y = CY - radius * Math.cos(rad);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

/** Tramo del anillo con punta y muesca de flecha. */
function ringArrow(from: number, to: number, inner: number, outer = 273) {
  const tip = 4;
  const middle = (inner + outer) / 2;
  return [
    `M${point(outer, from)}`,
    `A${outer},${outer} 0 0 1 ${point(outer, to)}`,
    `L${point(middle, to + tip)}`,
    `L${point(inner, to)}`,
    `A${inner},${inner} 0 0 0 ${point(inner, from)}`,
    `L${point(middle, from + tip)}Z`,
  ].join(' ');
}

/** Arco para líneas y textos: `sweep` 1 va en sentido horario, 0 antihorario. */
function arc(radius: number, from: number, to: number, sweep: 0 | 1) {
  return `M${point(radius, from)} A${radius},${radius} 0 0 ${sweep} ${point(radius, to)}`;
}

const RING = [
  { d: ringArrow(-79, -42, 244), className: 'fill-secondary' },
  { d: ringArrow(-40.5, -3, 244), className: 'fill-primary' },
  { d: ringArrow(-1.5, 39, 244), className: 'fill-secondary' },
  { d: ringArrow(40.5, 76, 244), className: 'fill-primary' },
  { d: ringArrow(97, 127, 224), className: 'fill-secondary' },
  { d: ringArrow(128.5, 231, 224), className: 'fill-primary' },
  { d: ringArrow(232.5, 260, 224), className: 'fill-primary' },
];

const STRIPES = [352, 536, 740];

interface CardItem {
  icon: LucideIcon;
  lines: string[];
}

const INPUTS: CardItem[] = [
  {
    icon: Users,
    lines: ['Necesidades y', 'expectativas de', 'las partes interesadas'],
  },
  { icon: Scale, lines: ['Requisitos legales', 'y reglamentarios'] },
  { icon: FileText, lines: ['Requisitos', 'del servicio'] },
  { icon: Building2, lines: ['Contexto de la', 'organización'] },
];

const OUTPUTS: CardItem[] = [
  { icon: Truck, lines: ['Servicio de transporte', 'de carga prestado'] },
  {
    icon: Award,
    lines: ['Cumplimiento de', 'requisitos del cliente', 'y legales'],
  },
  { icon: UserStar, lines: ['Cliente satisfecho'] },
  { icon: ChartNoAxesColumnIncreasing, lines: ['Mejora continua'] },
];

function Lines({
  x,
  y,
  lines,
  step = 16,
  ...props
}: {
  x: number;
  y: number;
  lines: string[];
  step?: number;
} & Omit<React.SVGProps<SVGTextElement>, 'x' | 'y'>) {
  return (
    <text {...props}>
      {lines.map((line, i) => (
        <tspan key={line} x={x} y={y + i * step}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function SideCard({
  x,
  title,
  icon: Icon,
  items,
}: {
  x: number;
  title: string;
  icon: LucideIcon;
  items: CardItem[];
}) {
  return (
    <g transform={`translate(${x} 176)`}>
      <rect
        width="197"
        height="364"
        rx="12"
        className="fill-white stroke-secondary"
      />
      <path
        d="M0,59 V12 A12,12 0 0 1 12,0 H185 A12,12 0 0 1 197,12 V59 Z"
        className="fill-primary"
      />
      <circle
        cx="47"
        cy="30"
        r="22"
        className="fill-secondary stroke-white"
        strokeWidth="2"
      />
      <Icon x={35} y={18} size={24} className="text-white" />
      <text x="84" y="37" className="fill-white font-bold" fontSize="19">
        {title}
      </text>
      {items.map(({ icon: ItemIcon, lines }, i) => {
        const middle = 97 + i * 76;
        return (
          <g key={lines[0]}>
            {i > 0 && (
              <path
                d={`M14,${middle - 38} H183`}
                className="stroke-border"
                strokeWidth="1.5"
              />
            )}
            <ItemIcon
              x={15}
              y={middle - 17}
              size={34}
              strokeWidth={1.6}
              className="text-primary"
            />
            <Lines
              x={59}
              y={middle + 4 - (lines.length - 1) * 7.5}
              step={15}
              lines={lines}
              fontSize="12"
              className="fill-foreground"
            />
          </g>
        );
      })}
    </g>
  );
}

/** Ilustración del mapa. Es decorativa: los enlaces los aporta la página. */
export function ProcessMapGraphic() {
  return (
    <g aria-hidden="true" className="pointer-events-none">
      <defs>
        <path id="map-arc-strategic" d={arc(211, -70, 70, 1)} />
        <path id="map-arc-support" d={arc(204, 240, 120, 0)} />
        <path id="map-arc-improvement" d={arc(244, 240, 120, 0)} />
        <path id="map-arc-feedback" d={arc(262, 240, 120, 0)} />
      </defs>

      {/* Encabezado */}
      <image
        href="/logo-gandynamic.svg"
        x="345"
        y="20"
        width="146"
        height="62"
      />
      <path d="M511,34 V74" className="stroke-secondary" strokeWidth="1.5" />
      <text x="528" y="65" fontSize="29" className="fill-secondary font-bold">
        MAPA DE <tspan className="fill-primary">PROCESOS</tspan>
      </text>

      {/* Anillo de mejora continua */}
      <circle cx={CX} cy={CY} r="224" className="fill-white" />
      {RING.map((segment) => (
        <path key={segment.d} {...segment} />
      ))}
      <path
        d={`${arc(235, -78, 78, 1)} ${arc(215, 98, 262, 1)}`}
        className="fill-none stroke-secondary"
        strokeWidth="6"
      />

      {/* Entradas y salidas */}
      <path
        d="M240,341 H304 V328 L332,350 L304,372 V359 H240 Z M786,341 H846 V328 L874,350 L846,372 V359 H786 Z"
        className="fill-primary"
      />
      <SideCard x={38} title="ENTRADAS" icon={LogIn} items={INPUTS} />
      <SideCard x={881} title="SALIDAS" icon={LogOut} items={OUTPUTS} />

      {/* Procesos */}
      {PROCESS_AREAS.map((area) => (
        <path key={area.slug} d={area.d} className={AREA_FILL[area.type]} />
      ))}
      {STRIPES.map((x) => (
        <path
          key={x}
          d={`M${x},315 h12 l23,35 l-23,35 h-12 l23,-35 Z`}
          className="fill-primary"
        />
      ))}

      <g className="fill-secondary font-bold" textAnchor="middle">
        <text fontSize="19">
          <textPath href="#map-arc-strategic" startOffset="50%">
            PROCESO ESTRATÉGICO
          </textPath>
        </text>
        <text x={CX} y="302" fontSize="19">
          PROCESOS MISIONALES
        </text>
        <text fontSize="15">
          <textPath href="#map-arc-support" startOffset="50%">
            PROCESOS DE APOYO
          </textPath>
        </text>
      </g>
      <g className="fill-white" textAnchor="middle">
        <text fontSize="19" className="font-bold">
          <textPath href="#map-arc-improvement" startOffset="50%">
            MEJORA CONTINUA
          </textPath>
        </text>
        <text fontSize="11">
          <textPath href="#map-arc-feedback" startOffset="50%">
            Retroalimentación que impulsa nuestro Sistema Integrado de Gestión
          </textPath>
        </text>
      </g>

      <Target x={537} y={180} size={42} className="text-white" />
      <Lines
        x={CX}
        y={243}
        step={18}
        lines={['1. Gestión estratégica', 'y mejora continua']}
        fontSize="15"
        textAnchor="middle"
        className="fill-white font-semibold"
      />

      <Users x={398} y={329} size={42} className="text-white" />
      <Lines
        x={447}
        y={346}
        lines={['2. Gestión', 'comercial']}
        fontSize="13.5"
        className="fill-white font-semibold"
      />
      <Truck x={583} y={328} size={44} className="text-white" />
      <Lines
        x={636}
        y={346}
        lines={['3. Gestión', 'de operaciones']}
        fontSize="13.5"
        className="fill-white font-semibold"
      />

      <ReceiptText x={419} y={401} size={30} className="text-primary" />
      <Users x={541} y={422} size={34} className="text-primary" />
      <Wrench x={671} y={401} size={30} className="text-primary" />
      <g
        className="fill-foreground font-semibold"
        fontSize="12"
        textAnchor="middle"
      >
        <Lines
          x={434}
          y={446}
          step={15}
          lines={['4. Gestión', 'administrativa', 'y financiera']}
        />
        <Lines
          x={CX}
          y={474}
          step={15}
          lines={['5. Gestión de', 'talento humano']}
        />
        <Lines
          x={686}
          y={446}
          step={15}
          lines={['6. Gestión de', 'mantenimiento']}
        />
      </g>

      {/* Compromisos */}
      <rect
        x="123"
        y="645"
        width="870"
        height="73"
        rx="12"
        className="fill-white stroke-border"
        strokeWidth="1.5"
      />
      <path
        d="M400,660 V703 M708,660 V703"
        className="stroke-secondary"
        strokeWidth="1.5"
      />
      <ShieldCheck x={163} y={658} size={46} className="text-primary" />
      <Truck x={480} y={658} size={46} className="text-primary" />
      <Handshake x={772} y={658} size={48} className="text-primary" />
      <g className="fill-secondary font-bold" fontSize="14">
        <Lines
          x={226}
          y={679}
          step={18}
          lines={['COMPROMETIDOS', 'CON LA CALIDAD']}
        />
        <text x="545" y="679">
          CARGAMOS
          <tspan x="545" y="697" className="fill-primary">
            SOLUCIONES
          </tspan>
        </text>
        <Lines x={850} y={679} step={18} lines={['ENTREGAMOS', 'CONFIANZA']} />
      </g>
    </g>
  );
}
