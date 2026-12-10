/**
 * Lenguaje de movimiento. Los tokens y los presets son datos puros: el contenido elige una
 * variante semántica (`movimiento`) y aquí se traduce a pasos; `src/scripts/movimiento.ts`
 * los ejecuta con GSAP y ScrollTrigger. Solo se animan `transform`, `opacity`, revelados por
 * `clip-path` y el recorrido de trazos SVG (`stroke-dashoffset`), de modo que el diseño no
 * cambia de tamaño ni de posición. La única excepción es el barrido del marcador
 * (`--barrido`, el tamaño del fondo): solo repinta, no altera el diseño.
 *
 * Las duraciones no son iguales a propósito: un papel que se apoya, un trazo que se dibuja y
 * un comentario que se escribe tienen ritmos distintos (ver `CATEGORIAS`).
 */

/** Duraciones base, en segundos. */
export const TIEMPOS = { instante: 0.25, breve: 0.45, medio: 0.8, largo: 1.1 } as const;

export const CURVAS = {
  salida: 'power2.out',
  asentar: 'power3.out',
  trazo: 'power1.inOut',
} as const;

/**
 * Tipos de movimiento y el ritmo de cada uno. Una microinteracción responde (se resuelve con
 * CSS, no con GSAP); una entrada es breve; una animación editorial acompaña un gesto del
 * autor; un trazo se dibuja; una secuencia reparte las entradas de una composición.
 */
export const CATEGORIAS = {
  microinteraccion: { duracion: 0.2, curva: 'ease-out' },
  entrada: { duracion: TIEMPOS.breve, curva: CURVAS.salida },
  editorial: { duracion: TIEMPOS.medio, curva: CURVAS.salida },
  asentar: { duracion: TIEMPOS.breve + 0.2, curva: CURVAS.asentar },
  trazo: { duracion: TIEMPOS.medio, curva: CURVAS.trazo },
  secuencia: { intervalo: 0.25 },
} as const;

/** Desplazamientos en px y giros en grados; pocos y chicos, para que el papel no «vuele». */
export const DESPLAZAMIENTOS = { discreto: 6, entrada: 12, papel: 18, caida: 12 } as const;
export const GIROS = { leve: 1.4, asentar: 2 } as const;

/** Punto de la ventana donde un elemento empieza a animarse (ScrollTrigger `start`). */
export const UMBRALES = {
  elemento: 'top 85%',
  anotacion: 'top 70%',
  composicion: 'top 80%',
  subrayado: 'top 78%',
} as const;
export const INICIO = UMBRALES.elemento;

/**
 * Desplazamiento que oculta un trazo con `pathLength="1"` y `stroke-dasharray: 1 1.1`. Va un
 * poco más allá de 1 para que el extremo redondeado no deje un punto visible en el inicio.
 */
export const TRAZO_OCULTO = 1.05;

const REVELADO_DESDE_LA_IZQUIERDA = 'inset(0 100% 0 0)';

/** Valor de `clipPath` que el script resuelve según el lado de la cola de cada flecha. */
export const DESDE_LA_COLA = 'desde-la-cola';

export type Lado = 'izquierda' | 'derecha' | 'arriba' | 'abajo';

/** Recorte inicial que deja oculta la flecha y la revela desde su cola hacia su punta. */
export function recorteDesdeCola(cola: Lado): string {
  switch (cola) {
    case 'derecha':
      return 'inset(0 0 0 100%)';
    case 'izquierda':
      return 'inset(0 100% 0 0)';
    case 'abajo':
      return 'inset(100% 0 0 0)';
    case 'arriba':
      return 'inset(0 0 100% 0)';
  }
}

export type Valores = Record<string, string | number>;

export interface Paso {
  /** Selector dentro del elemento; sin él, se anima el propio elemento. */
  objetivo?: string;
  /** Estado inicial. El estado final es siempre el que dibujan el HTML y el CSS. */
  desde: Valores;
  duracion: number;
  curva: string;
  /** Segundo de la línea de tiempo en que empieza el paso (0 si falta). */
  posicion?: number;
}

export interface Preset {
  inicio: string;
  pasos: Paso[];
}

/** Movimientos que los componentes sueltos (fuera del contenido) pueden pedir. */
export const MOVIMIENTOS_DE_COMPONENTE = ['trazar', 'escribir'] as const;
export type MovimientoDeComponente = (typeof MOVIMIENTOS_DE_COMPONENTE)[number];

export function presetDe(movimiento: string, tratamiento?: string): Preset | undefined {
  switch (movimiento) {
    case 'girar-suave':
      return {
        inicio: UMBRALES.elemento,
        pasos: [
          {
            desde: { opacity: 0, y: DESPLAZAMIENTOS.papel, rotation: GIROS.leve },
            duracion: CATEGORIAS.editorial.duracion,
            curva: CATEGORIAS.editorial.curva,
          },
        ],
      };
    case 'asentar':
      return {
        inicio: UMBRALES.elemento,
        pasos: [
          {
            desde: {
              opacity: 0,
              y: -DESPLAZAMIENTOS.caida,
              scale: 1.05,
              rotation: -GIROS.asentar,
            },
            duracion: CATEGORIAS.asentar.duracion,
            curva: CATEGORIAS.asentar.curva,
          },
        ],
      };
    case 'marcar':
      if (tratamiento === 'manuscrito') return MARCAR_MANUSCRITO;
      if (tratamiento === 'rodeado') return MARCAR_RODEADO;
      return tratamiento === 'recorte'
        ? {
            inicio: UMBRALES.elemento,
            pasos: [
              {
                desde: { clipPath: REVELADO_DESDE_LA_IZQUIERDA },
                duracion: CATEGORIAS.trazo.duracion,
                curva: CATEGORIAS.trazo.curva,
              },
            ],
          }
        : {
            inicio: UMBRALES.elemento,
            pasos: [
              {
                objetivo: '[data-marca]',
                desde: { '--barrido': '0%' },
                duracion: CATEGORIAS.trazo.duracion,
                curva: CATEGORIAS.trazo.curva,
              },
              // El resaltador y la tinta se dibujan en dos pasadas, la segunda un poco después.
              ...trazosDelSubrayado(CATEGORIAS.trazo.duracion - 0.3),
            ],
          };
    // Subrayado de un fragmento del texto (`==fragmento==`): el resaltador barre la frase y
    // la tinta la sigue. Solo cambia el tamaño del fondo; el texto nunca se oculta.
    case 'subrayar':
      return {
        inicio: UMBRALES.subrayado,
        pasos: [
          {
            desde: { '--barrido': '0%' },
            duracion: TIEMPOS.medio,
            curva: CURVAS.trazo,
          },
          {
            desde: { '--barrido-tinta': '0%' },
            duracion: TIEMPOS.breve + 0.15,
            curva: CURVAS.trazo,
            posicion: TIEMPOS.medio - 0.35,
          },
        ],
      };
    // Componentes sueltos: el subrayado que se dibuja y el comentario que se escribe.
    case 'trazar':
      return { inicio: UMBRALES.elemento, pasos: trazosDelSubrayado(0) };
    case 'escribir':
      return {
        inicio: UMBRALES.elemento,
        pasos: [
          {
            desde: { opacity: 0, y: DESPLAZAMIENTOS.discreto, rotation: -0.6 },
            duracion: CATEGORIAS.entrada.duracion,
            curva: CATEGORIAS.entrada.curva,
          },
        ],
      };
    default:
      return undefined;
  }
}

/** Los dos trazos del subrayado, de izquierda a derecha, cada uno con su propio ritmo. */
function trazosDelSubrayado(desde: number): Paso[] {
  return [
    {
      objetivo: '[data-trazo="resaltador"]',
      desde: { strokeDashoffset: TRAZO_OCULTO },
      duracion: TIEMPOS.breve + 0.15,
      curva: CURVAS.trazo,
      posicion: desde,
    },
    {
      objetivo: '[data-trazo="tinta"]',
      desde: { strokeDashoffset: TRAZO_OCULTO },
      duracion: TIEMPOS.breve,
      curva: CURVAS.trazo,
      posicion: desde + 0.18,
    },
  ];
}

/**
 * Frase manuscrita: se escribe de izquierda a derecha (un recorte que se abre) y después se
 * trazan las dos esquinas que la enmarcan.
 */
const MARCAR_MANUSCRITO: Preset = {
  inicio: UMBRALES.elemento,
  pasos: [
    {
      objetivo: '[data-marca]',
      desde: { clipPath: REVELADO_DESDE_LA_IZQUIERDA },
      duracion: TIEMPOS.largo,
      curva: CURVAS.trazo,
    },
    {
      objetivo: '[data-trazo]',
      desde: { strokeDashoffset: TRAZO_OCULTO },
      duracion: TIEMPOS.breve,
      curva: CURVAS.trazo,
      posicion: TIEMPOS.largo - 0.2,
    },
  ],
};

/** Frase con una parte rodeada: la frase se apoya y el círculo se traza alrededor de la parte. */
const MARCAR_RODEADO: Preset = {
  inicio: UMBRALES.elemento,
  pasos: [
    {
      objetivo: '[data-marca]',
      desde: { opacity: 0, y: DESPLAZAMIENTOS.discreto },
      duracion: CATEGORIAS.entrada.duracion,
      curva: CATEGORIAS.entrada.curva,
    },
    {
      objetivo: '[data-trazo]',
      desde: { strokeDashoffset: TRAZO_OCULTO },
      duracion: TIEMPOS.largo,
      curva: CURVAS.trazo,
      posicion: CATEGORIAS.entrada.duracion,
    },
  ],
};

/** Partes de un dibujo manuscrito, en el orden en que se construye (`data-paso`). */
export type ParteDeDibujo = 'trazo' | 'rotulo' | 'relleno';

const DURACION_PARTE: Record<ParteDeDibujo, number> = {
  trazo: TIEMPOS.medio,
  rotulo: TIEMPOS.breve,
  relleno: TIEMPOS.breve,
};

const DESDE_PARTE: Record<ParteDeDibujo, Valores> = {
  trazo: { strokeDashoffset: TRAZO_OCULTO },
  rotulo: { opacity: 0, y: DESPLAZAMIENTOS.discreto },
  relleno: { opacity: 0, scale: 0.9 },
};

/** Fracción de la parte anterior que tiene que pasar antes de que empiece la siguiente. */
export const SOLAPE_DIBUJO = 0.55;

export interface PasoDeDibujo extends Paso {
  /** Índice, en orden del documento, de la parte del dibujo a la que pertenece el paso. */
  parte: number;
}

/**
 * Construye un dibujo parte por parte, en el orden del documento: un trazo se dibuja, un
 * rótulo se escribe y un relleno se apoya. Cada parte empieza antes de que la anterior
 * termine, como una mano que no se detiene. La misma planificación sirve para la entrada
 * (`construir`) y para el progreso ligado al scroll (`recorrer`).
 */
export function planificarDibujo(partes: readonly string[]): PasoDeDibujo[] {
  let posicion = 0;
  const plan = partes.flatMap((nombre, indice) => {
    if (!(nombre in DURACION_PARTE)) return [];
    const tipo = nombre as ParteDeDibujo;
    const paso: PasoDeDibujo = {
      parte: indice,
      desde: DESDE_PARTE[tipo],
      duracion: DURACION_PARTE[tipo],
      curva: tipo === 'trazo' ? CURVAS.trazo : CATEGORIAS.entrada.curva,
      posicion,
    };
    posicion += DURACION_PARTE[tipo] * SOLAPE_DIBUJO;
    return [paso];
  });
  // Un dibujo con muchas partes no puede hacer esperar al lector: se comprime entero, sin
  // perder el orden ni el solape, para que termine dentro de DURACION_MAXIMA_DIBUJO.
  const total = Math.max(0, ...plan.map((paso) => (paso.posicion ?? 0) + paso.duracion));
  if (total <= DURACION_MAXIMA_DIBUJO) return plan;
  const escala = DURACION_MAXIMA_DIBUJO / total;
  return plan.map((paso) => ({
    ...paso,
    duracion: redondear(paso.duracion * escala),
    posicion: redondear((paso.posicion ?? 0) * escala),
  }));
}

/** Segundos que, como mucho, tarda en construirse un dibujo completo. */
export const DURACION_MAXIMA_DIBUJO = 3;

const redondear = (segundos: number) => Math.round(segundos * 1000) / 1000;

/** Cuándo empieza y termina un dibujo: a la entrada, o mientras avanza el scroll. */
export function disparoDeDibujo(movimiento: string): PresetScrub | { inicio: string } | undefined {
  if (movimiento === 'construir') return { inicio: UMBRALES.elemento };
  if (movimiento === 'recorrer') return { inicio: 'top 80%', fin: 'bottom 55%' };
  return undefined;
}

/** Entrada discreta para los elementos de una secuencia que no declaran su propio movimiento. */
export const ENTRADA_BASICA: Preset = {
  inicio: UMBRALES.elemento,
  pasos: [
    {
      desde: { opacity: 0, y: DESPLAZAMIENTOS.entrada },
      duracion: CATEGORIAS.entrada.duracion,
      curva: CATEGORIAS.entrada.curva,
    },
  ],
};

/**
 * Partes de una anotación (`data-anotacion` + `data-parte`): marca, flecha (hay una variante
 * por ancho de pantalla y CSS oculta una) y texto. La flecha se revela desde su cola hacia la
 * punta con un recorte; no usa trazos SVG con guiones.
 *
 * El caso coordinado de una captura comentada: aparece la marca, se dibuja la flecha desde
 * el comentario hacia el punto y recién al llegar se escribe el texto.
 */
export function presetAnotacion(movimiento: string, indice: number): Preset | undefined {
  const parte = (nombre: string) => `[data-anotacion="${indice}"][data-parte="${nombre}"]`;
  if (movimiento === 'dibujar') {
    return {
      inicio: UMBRALES.anotacion,
      pasos: [
        {
          objetivo: parte('marca'),
          desde: { opacity: 0, scale: 0.4 },
          duracion: TIEMPOS.instante,
          curva: CURVAS.asentar,
          posicion: 0.3,
        },
        {
          objetivo: parte('flecha'),
          desde: { clipPath: DESDE_LA_COLA, opacity: 0 },
          duracion: CATEGORIAS.trazo.duracion,
          curva: CATEGORIAS.trazo.curva,
          posicion: 0.5,
        },
        {
          objetivo: parte('texto'),
          desde: { opacity: 0, y: DESPLAZAMIENTOS.discreto },
          duracion: CATEGORIAS.entrada.duracion,
          curva: CATEGORIAS.entrada.curva,
          posicion: 1.05,
        },
      ],
    };
  }
  if (movimiento === 'despues') {
    return {
      inicio: UMBRALES.anotacion,
      pasos: [
        {
          objetivo: `[data-anotacion="${indice}"]`,
          desde: { opacity: 0 },
          duracion: CATEGORIAS.editorial.duracion,
          curva: CATEGORIAS.editorial.curva,
          posicion: 0.6,
        },
      ],
    };
  }
  return undefined;
}

export interface ElementoDeSecuencia {
  movimiento?: string;
  tratamiento?: string;
}

export interface PasoDeSecuencia extends Paso {
  /** Índice, en orden de lectura, del elemento al que pertenece el paso. */
  elemento: number;
}

/**
 * Ordena la entrada de los elementos de una composición en su orden de lectura: cada uno
 * empieza un poco después del anterior y usa su propio preset si lo declara.
 */
export function planificarSecuencia(elementos: readonly ElementoDeSecuencia[]): PasoDeSecuencia[] {
  return elementos.flatMap((elemento, indice) => {
    const preset =
      (elemento.movimiento ? presetDe(elemento.movimiento, elemento.tratamiento) : undefined) ??
      ENTRADA_BASICA;
    return preset.pasos.map((paso) => ({
      ...paso,
      elemento: indice,
      posicion: indice * CATEGORIAS.secuencia.intervalo + (paso.posicion ?? 0),
    }));
  });
}

/**
 * Movimiento ligado al scroll: solo para demostraciones y recursos que lo piden de forma
 * explícita con `data-scrub`. Nunca fija secciones ni altera la velocidad del desplazamiento.
 * - `trazo`: el recorrido de los trazos avanza con el scroll.
 * - `capas`: cada elemento con `data-profundidad` se desplaza un poco distinto del resto.
 */
export const SCRUB_TIPOS = ['trazo', 'capas'] as const;
export type ScrubTipo = (typeof SCRUB_TIPOS)[number];

export interface PresetScrub {
  /** Cuándo empieza y termina a avanzar (ScrollTrigger `start`/`end`). */
  inicio: string;
  fin: string;
}

export function presetScrub(tipo: string): PresetScrub | undefined {
  if (tipo === 'trazo') return { inicio: 'top 85%', fin: 'top 40%' };
  if (tipo === 'capas') return { inicio: 'top bottom', fin: 'bottom top' };
  return undefined;
}

/** Desplazamiento máximo, en px, de una capa a profundidad 1 (positivo: más cerca). */
export const PARALLAX_PX = 14;

/** Convierte una profundidad (−3…3) en el desplazamiento vertical de ida y vuelta. */
export function desplazamientoDeCapa(profundidad: number): number {
  if (!Number.isFinite(profundidad)) return 0;
  return Math.max(-3, Math.min(3, profundidad)) * PARALLAX_PX;
}
