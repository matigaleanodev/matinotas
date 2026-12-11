import {
  DESDE_LA_COLA,
  TRAZO_OCULTO,
  UMBRALES,
  desplazamientoDeCapa,
  disparoDeDibujo,
  planificarDibujo,
  planificarSecuencia,
  presetAnotacion,
  presetDe,
  presetScrub,
  recorteDesdeCola,
} from '../lib/movimiento/presets';
import type { Lado, Paso, Preset } from '../lib/movimiento/presets';
import type { gsap as GsapInstancia } from 'gsap';

/**
 * Ejecuta los presets de movimiento sobre los recursos de una nota. El HTML y el CSS ya
 * muestran todo el contenido: este script solo parte de un estado anterior y vuelve al
 * dibujado, una vez, cuando el elemento entra en la ventana. Con `prefers-reduced-motion:
 * reduce` no toca nada. Devuelve la función que revierte timelines, ScrollTriggers y estados.
 */

type Gsap = typeof GsapInstancia;

const ESTADO = 'movimientoEstado';
const COMPOSICION_CON_SECUENCIA = '[data-recurso="composicion"][data-movimiento]';

function resolver(desde: Paso['desde'], objetivo: HTMLElement): Paso['desde'] {
  if (desde.clipPath !== DESDE_LA_COLA) return desde;
  const cola = objetivo.dataset.cola as Lado | undefined;
  return { ...desde, clipPath: recorteDesdeCola(cola ?? 'izquierda') };
}

/** Agrega los pasos de un preset a una línea de tiempo, `desfase` segundos más tarde. */
function agregarPasos(
  tl: ReturnType<Gsap['timeline']>,
  elemento: HTMLElement,
  pasos: readonly Paso[],
  desfase = 0,
) {
  for (const paso of pasos) {
    const objetivos = paso.objetivo
      ? [...elemento.querySelectorAll<HTMLElement>(paso.objetivo)]
      : [elemento];
    for (const objetivo of objetivos) {
      const desde = resolver(paso.desde, objetivo);
      tl.from(
        objetivo,
        {
          ...desde,
          duration: paso.duracion,
          ease: paso.curva,
          clearProps: Object.keys(desde).join(','),
        },
        desfase + (paso.posicion ?? 0),
      );
    }
  }
}

function linea(
  gsap: Gsap,
  elemento: HTMLElement,
  preset: Preset,
  estado: HTMLElement = elemento,
  retraso = 0,
) {
  estado.dataset[ESTADO] = 'pendiente';
  const tl = gsap.timeline({
    scrollTrigger: { trigger: elemento, start: preset.inicio, once: true },
    onComplete: () => {
      estado.dataset[ESTADO] = 'completo';
    },
  });
  agregarPasos(tl, elemento, preset.pasos, retraso);
}

/** Presets de las anotaciones de una imagen, en el orden en que se declaran. */
function presetsDeAnotaciones(figura: HTMLElement) {
  const declaradas = new Map<number, string>();
  for (const comentario of figura.querySelectorAll<HTMLElement>('li[data-movimiento]')) {
    declaradas.set(Number(comentario.dataset.anotacion), comentario.dataset.movimiento ?? '');
  }
  return [...declaradas].flatMap(([indice, movimiento]) => {
    const preset = presetAnotacion(movimiento, indice);
    return preset ? [{ indice, preset }] : [];
  });
}

function recurso(gsap: Gsap, elemento: HTMLElement) {
  const preset = presetDe(elemento.dataset.movimiento ?? '', elemento.dataset.tratamiento);
  if (!preset) return;
  // `data-retraso` (segundos) en el elemento o en su envoltorio ordena una entrada.
  const retraso = Number(elemento.closest<HTMLElement>('[data-retraso]')?.dataset.retraso) || 0;
  linea(gsap, elemento, preset, elemento, retraso);
}

function secuencia(gsap: Gsap, composicion: HTMLElement) {
  const hijos = [...composicion.querySelectorAll<HTMLElement>('[data-recurso]')];
  const plan = planificarSecuencia(
    hijos.map((hijo) => ({
      movimiento: hijo.dataset.movimiento,
      tratamiento: hijo.dataset.tratamiento,
    })),
  );
  composicion.dataset[ESTADO] = 'pendiente';
  const tl = gsap.timeline({
    scrollTrigger: { trigger: composicion, start: UMBRALES.composicion, once: true },
    onComplete: () => {
      composicion.dataset[ESTADO] = 'completo';
    },
  });
  for (const paso of plan) agregarPasos(tl, hijos[paso.elemento], [paso]);
  // Caso principal: aparece la captura, se dibuja la flecha y luego se escribe el comentario.
  // Las anotaciones de una imagen de la composición entran en la misma línea, cuando la
  // imagen ya está en su lugar, y no con un disparador propio.
  hijos.forEach((hijo, indice) => {
    if (hijo.dataset.recurso !== 'imagen') return;
    const entrada = plan
      .filter((paso) => paso.elemento === indice)
      .reduce((fin, paso) => Math.max(fin, (paso.posicion ?? 0) + paso.duracion), 0);
    const foto = hijo.querySelector<HTMLElement>('.foto') ?? hijo;
    for (const { preset } of presetsDeAnotaciones(hijo)) {
      agregarPasos(tl, foto, preset.pasos, entrada - 0.2);
    }
  });
}

function anotaciones(gsap: Gsap, figura: HTMLElement) {
  for (const { indice, preset } of presetsDeAnotaciones(figura)) {
    const comentario = figura.querySelector<HTMLElement>(`li[data-anotacion="${indice}"]`);
    linea(gsap, figura.querySelector<HTMLElement>('.foto') ?? figura, preset, comentario ?? figura);
  }
}

/**
 * Movimiento ligado al scroll, solo donde el marcado lo pide (`data-scrub`). El progreso
 * sigue al desplazamiento nativo: no se fija ninguna sección ni se cambia su velocidad.
 */
function scrub(gsap: Gsap, elemento: HTMLElement) {
  const tipo = elemento.dataset.scrub ?? '';
  const preset = presetScrub(tipo);
  if (!preset) return;
  const scrollTrigger = { trigger: elemento, start: preset.inicio, end: preset.fin, scrub: true };
  if (tipo === 'trazo') {
    for (const trazo of elemento.querySelectorAll<SVGElement>('[data-trazo]')) {
      gsap.fromTo(
        trazo,
        { strokeDashoffset: TRAZO_OCULTO },
        { strokeDashoffset: 0, ease: 'none', scrollTrigger },
      );
    }
  }
  if (tipo === 'capas') {
    for (const capa of elemento.querySelectorAll<HTMLElement>('[data-profundidad]')) {
      const desplazamiento = desplazamientoDeCapa(Number(capa.dataset.profundidad));
      gsap.fromTo(capa, { y: -desplazamiento }, { y: desplazamiento, ease: 'none', scrollTrigger });
    }
  }
}

/**
 * Un dibujo manuscrito se construye parte por parte (`data-paso`): a la entrada (`construir`)
 * o acompañando el desplazamiento (`recorrer`). En el segundo caso el progreso sigue al scroll
 * nativo en los dos sentidos, sin fijar la sección.
 */
function dibujo(gsap: Gsap, figura: HTMLElement) {
  const disparo = disparoDeDibujo(figura.dataset.movimiento ?? '');
  if (!disparo) return;
  const partes = [...figura.querySelectorAll<SVGElement>('[data-paso]')];
  const plan = planificarDibujo(partes.map((parte) => parte.dataset.paso ?? ''));
  const conScroll = 'fin' in disparo;
  // Ligado al scroll no hay un final que esperar: el dibujo avanza y retrocede con la lectura.
  if (!conScroll) figura.dataset[ESTADO] = 'pendiente';
  const tl = gsap.timeline({
    scrollTrigger: conScroll
      ? { trigger: figura, start: disparo.inicio, end: disparo.fin, scrub: 0.6 }
      : { trigger: figura, start: disparo.inicio, once: true },
    onComplete: conScroll
      ? undefined
      : () => {
          figura.dataset[ESTADO] = 'completo';
        },
  });
  for (const paso of plan) {
    // Ligado al scroll el dibujo tiene que poder volver atrás: no se limpian los estilos. Y
    // `clearProps` no puede ir presente con valor `undefined`, porque GSAP lo lee al terminar.
    const limpiar = conScroll ? {} : { clearProps: Object.keys(paso.desde).join(',') };
    tl.from(
      partes[paso.parte],
      {
        ...paso.desde,
        duration: paso.duracion,
        ease: conScroll ? 'none' : paso.curva,
        ...limpiar,
      },
      paso.posicion,
    );
  }
}

/** Los fragmentos subrayados del texto (`==fragmento==`) se marcan al llegar a ellos. */
function subrayados(gsap: Gsap, raiz: ParentNode) {
  const preset = presetDe('subrayar');
  if (!preset) return;
  for (const marca of raiz.querySelectorAll<HTMLElement>('mark[data-subrayado]')) {
    linea(gsap, marca, preset);
  }
}

function armar(gsap: Gsap, raiz: ParentNode) {
  subrayados(gsap, raiz);
  for (const elemento of raiz.querySelectorAll<HTMLElement>('[data-scrub]')) scrub(gsap, elemento);
  for (const elemento of raiz.querySelectorAll<HTMLElement>('[data-recurso][data-movimiento]')) {
    // Los elementos de una composición con secuencia los dirige la composición.
    if (elemento.parentElement?.closest(COMPOSICION_CON_SECUENCIA)) continue;
    if (elemento.dataset.recurso === 'composicion') secuencia(gsap, elemento);
    else if (elemento.dataset.recurso === 'dibujo') dibujo(gsap, elemento);
    else recurso(gsap, elemento);
  }
  for (const figura of raiz.querySelectorAll<HTMLElement>('figure[data-recurso="imagen"]')) {
    // Si la imagen está en una secuencia, la composición ya incluye sus anotaciones.
    if (figura.parentElement?.closest(COMPOSICION_CON_SECUENCIA)) continue;
    anotaciones(gsap, figura);
  }
}

const PROPIEDADES_ANIMADAS = [
  'transform',
  'translate',
  'rotate',
  'scale',
  'opacity',
  'clip-path',
  'stroke-dashoffset',
  '--barrido',
  '--barrido-tinta',
];

/**
 * Quita los estados observables y los estilos en línea que deja GSAP, incluidos los que
 * escribe al revertir cuando el CSS ya declara un `rotate` estático. El aspecto en reposo
 * es el del CSS, que vuelve a aplicarse solo.
 */
function limpiarEstados(raiz: ParentNode) {
  // Revertir una sola sección no cambia el estado del resto de la página.
  if (raiz === document) delete document.documentElement.dataset.movimiento;
  for (const elemento of raiz.querySelectorAll<HTMLElement>('[data-movimiento-estado]')) {
    delete elemento.dataset[ESTADO];
  }
  const animables =
    '[data-recurso], [data-recurso] *, [data-scrub] *, [data-profundidad], mark[data-subrayado]';
  for (const elemento of raiz.querySelectorAll<HTMLElement>(animables)) {
    for (const propiedad of PROPIEDADES_ANIMADAS) elemento.style.removeProperty(propiedad);
  }
}

/** Quita la ocultación previa (ver `.espera-movimiento` en global.css). */
const mostrar = () => document.documentElement.classList.remove('espera-movimiento');

export async function iniciarMovimiento(raiz: ParentNode = document): Promise<() => void> {
  if (!raiz.querySelector('[data-movimiento], [data-scrub], mark[data-subrayado]')) return () => {};
  // GSAP solo se descarga en páginas con movimiento declarado.
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]).catch((error: unknown) => {
    mostrar();
    throw error;
  });
  // Si el plazo de la ocultación previa ya venció, el contenido está a la vista: animarlo ahora
  // lo escondería de nuevo.
  if (raiz === document && 'movimientoVencido' in document.documentElement.dataset) return () => {};
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add(
    {
      animar: '(prefers-reduced-motion: no-preference)',
      reducir: '(prefers-reduced-motion: reduce)',
    },
    (contexto) => {
      // Se muestra y se fija el estado inicial en la misma tarea, antes del siguiente pintado.
      mostrar();
      if (!contexto.conditions?.animar) {
        document.documentElement.dataset.movimiento = 'reducido';
        return () => limpiarEstados(raiz);
      }
      armar(gsap, raiz);
      document.documentElement.dataset.movimiento = 'activo';
      return () => limpiarEstados(raiz);
    },
  );
  return () => {
    mm.revert();
    mm.kill();
    limpiarEstados(raiz);
  };
}
