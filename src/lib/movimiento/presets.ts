/**
 * Presets de movimiento. Son datos puros: el contenido elige una variante semántica
 * (`movimiento`) y aquí se traduce a pasos; `src/scripts/movimiento.ts` los ejecuta con GSAP.
 * Solo se animan `transform`, `opacity` y revelados por `clip-path`, de modo que el diseño
 * no cambia de tamaño ni de posición. La única excepción es el barrido del marcador
 * (`--barrido`, el tamaño del fondo): solo repinta, no altera el diseño.
 */

export const TIEMPOS = { instante: 0.25, breve: 0.45, medio: 0.8, largo: 1.1 } as const;
export const CURVAS = {
  salida: 'power2.out',
  asentar: 'power3.out',
  trazo: 'power1.inOut',
} as const;
/** Punto de la ventana donde un elemento empieza a animarse (ScrollTrigger `start`). */
export const INICIO = 'top 85%';
const INICIO_ANOTACION = 'top 70%';
const INTERVALO_SECUENCIA = 0.25;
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

export function presetDe(movimiento: string, tratamiento?: string): Preset | undefined {
  switch (movimiento) {
    case 'girar-suave':
      return {
        inicio: INICIO,
        pasos: [
          {
            desde: { opacity: 0, y: 18, rotation: 1.4 },
            duracion: TIEMPOS.medio,
            curva: CURVAS.salida,
          },
        ],
      };
    case 'asentar':
      return {
        inicio: INICIO,
        pasos: [
          {
            desde: { opacity: 0, y: -12, scale: 1.05, rotation: -2 },
            duracion: TIEMPOS.breve + 0.2,
            curva: CURVAS.asentar,
          },
        ],
      };
    case 'marcar':
      return tratamiento === 'recorte'
        ? {
            inicio: INICIO,
            pasos: [
              {
                desde: { clipPath: REVELADO_DESDE_LA_IZQUIERDA },
                duracion: TIEMPOS.medio,
                curva: CURVAS.trazo,
              },
            ],
          }
        : {
            inicio: INICIO,
            pasos: [
              {
                objetivo: '[data-marca]',
                desde: { '--barrido': '0%' },
                duracion: TIEMPOS.medio,
                curva: CURVAS.trazo,
              },
              {
                objetivo: '[data-trazo]',
                desde: { clipPath: REVELADO_DESDE_LA_IZQUIERDA },
                duracion: TIEMPOS.breve,
                curva: CURVAS.trazo,
                posicion: TIEMPOS.medio - 0.2,
              },
            ],
          };
    default:
      return undefined;
  }
}

/** Entrada discreta para los elementos de una secuencia que no declaran su propio movimiento. */
export const ENTRADA_BASICA: Preset = {
  inicio: INICIO,
  pasos: [{ desde: { opacity: 0, y: 12 }, duracion: TIEMPOS.breve, curva: CURVAS.salida }],
};

/**
 * Partes de una anotación (`data-anotacion` + `data-parte`): marca, flecha (hay una variante
 * por ancho de pantalla y CSS oculta una) y texto. La flecha se revela desde su cola hacia la
 * punta con un recorte; no usa trazos SVG con guiones.
 */
export function presetAnotacion(movimiento: string, indice: number): Preset | undefined {
  const parte = (nombre: string) => `[data-anotacion="${indice}"][data-parte="${nombre}"]`;
  if (movimiento === 'dibujar') {
    return {
      inicio: INICIO_ANOTACION,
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
          duracion: TIEMPOS.medio,
          curva: CURVAS.trazo,
          posicion: 0.5,
        },
        {
          objetivo: parte('texto'),
          desde: { opacity: 0, y: 6 },
          duracion: TIEMPOS.breve,
          curva: CURVAS.salida,
          posicion: 1.05,
        },
      ],
    };
  }
  if (movimiento === 'despues') {
    return {
      inicio: INICIO_ANOTACION,
      pasos: [
        {
          objetivo: `[data-anotacion="${indice}"]`,
          desde: { opacity: 0 },
          duracion: TIEMPOS.medio,
          curva: CURVAS.salida,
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
      posicion: indice * INTERVALO_SECUENCIA + (paso.posicion ?? 0),
    }));
  });
}
