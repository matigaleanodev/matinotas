import {
  DESDE_LA_COLA,
  planificarSecuencia,
  presetAnotacion,
  presetDe,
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

function linea(gsap: Gsap, elemento: HTMLElement, preset: Preset, estado: HTMLElement = elemento) {
  const objetivosDe = (paso: Paso) =>
    paso.objetivo ? [...elemento.querySelectorAll<HTMLElement>(paso.objetivo)] : [elemento];
  estado.dataset[ESTADO] = 'pendiente';
  const tl = gsap.timeline({
    scrollTrigger: { trigger: elemento, start: preset.inicio, once: true },
    onComplete: () => {
      estado.dataset[ESTADO] = 'completo';
    },
  });
  for (const paso of preset.pasos) {
    for (const objetivo of objetivosDe(paso)) {
      const desde = resolver(paso.desde, objetivo);
      tl.from(
        objetivo,
        {
          ...desde,
          duration: paso.duracion,
          ease: paso.curva,
          clearProps: Object.keys(desde).join(','),
        },
        paso.posicion ?? 0,
      );
    }
  }
}

function recurso(gsap: Gsap, elemento: HTMLElement) {
  const preset = presetDe(elemento.dataset.movimiento ?? '', elemento.dataset.tratamiento);
  if (preset) linea(gsap, elemento, preset);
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
    scrollTrigger: { trigger: composicion, start: 'top 80%', once: true },
    onComplete: () => {
      composicion.dataset[ESTADO] = 'completo';
    },
  });
  for (const paso of plan) {
    const hijo = hijos[paso.elemento];
    const objetivos = paso.objetivo
      ? [...hijo.querySelectorAll<HTMLElement>(paso.objetivo)]
      : [hijo];
    for (const objetivo of objetivos) {
      tl.from(
        objetivo,
        {
          ...paso.desde,
          duration: paso.duracion,
          ease: paso.curva,
          clearProps: Object.keys(paso.desde).join(','),
        },
        paso.posicion ?? 0,
      );
    }
  }
}

function anotaciones(gsap: Gsap, figura: HTMLElement) {
  const declaradas = new Map<number, string>();
  for (const comentario of figura.querySelectorAll<HTMLElement>('li[data-movimiento]')) {
    declaradas.set(Number(comentario.dataset.anotacion), comentario.dataset.movimiento ?? '');
  }
  for (const [indice, movimiento] of declaradas) {
    const preset = presetAnotacion(movimiento, indice);
    if (!preset) continue;
    const comentario = figura.querySelector<HTMLElement>(`li[data-anotacion="${indice}"]`);
    linea(gsap, figura.querySelector<HTMLElement>('.foto') ?? figura, preset, comentario ?? figura);
  }
}

function armar(gsap: Gsap, raiz: ParentNode) {
  for (const elemento of raiz.querySelectorAll<HTMLElement>('[data-recurso][data-movimiento]')) {
    // Los elementos de una composición con secuencia los dirige la composición.
    if (elemento.parentElement?.closest(COMPOSICION_CON_SECUENCIA)) continue;
    if (elemento.dataset.recurso === 'composicion') secuencia(gsap, elemento);
    else recurso(gsap, elemento);
  }
  for (const figura of raiz.querySelectorAll<HTMLElement>('figure[data-recurso="imagen"]')) {
    anotaciones(gsap, figura);
  }
}

const PROPIEDADES_ANIMADAS = ['transform', 'translate', 'rotate', 'scale', 'opacity', 'clip-path'];

/**
 * Quita los estados observables y los estilos en línea que deja GSAP, incluidos los que
 * escribe al revertir cuando el CSS ya declara un `rotate` estático. El aspecto en reposo
 * es el del CSS, que vuelve a aplicarse solo.
 */
function limpiarEstados(raiz: ParentNode) {
  delete document.documentElement.dataset.movimiento;
  for (const elemento of raiz.querySelectorAll<HTMLElement>('[data-movimiento-estado]')) {
    delete elemento.dataset[ESTADO];
  }
  for (const elemento of raiz.querySelectorAll<HTMLElement>('[data-recurso], [data-recurso] *')) {
    for (const propiedad of PROPIEDADES_ANIMADAS) elemento.style.removeProperty(propiedad);
  }
}

/** Quita la ocultación previa (ver `.espera-movimiento` en global.css). */
const mostrar = () => document.documentElement.classList.remove('espera-movimiento');

export async function iniciarMovimiento(raiz: ParentNode = document): Promise<() => void> {
  if (!raiz.querySelector('[data-movimiento]')) return () => {};
  // GSAP solo se descarga en páginas con movimiento declarado.
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]).catch((error: unknown) => {
    mostrar();
    throw error;
  });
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
