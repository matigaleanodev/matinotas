/**
 * Datos del laboratorio visual. Solo construye los mismos objetos que el contrato editorial
 * valida para una nota (`RecursoNota`): el laboratorio usa los componentes reales, nunca una
 * copia. Las imágenes son las de la muestra de catálogo (capturas públicas y bocetos de
 * prueba); los textos son de muestra y no constituyen contenido editorial.
 */
import type { RecursoNota } from '../../../lib/notas/esquema';
import { POSICIONES_RELATIVAS } from '../../../lib/notas/esquema';
import boceto from '../../../content/muestras/muestra-catalogo/boceto.png';
import capturaHistorial from '../../../content/muestras/muestra-catalogo/captura-historial.png';
import capturaHoy from '../../../content/muestras/muestra-catalogo/captura-hoy.png';

type De<T extends RecursoNota['tipo']> = Extract<RecursoNota, { tipo: T }>;
export type Anotacion = De<'imagen'>['anotaciones'][number];

export function anotacion(datos: Partial<Anotacion> & Pick<Anotacion, 'texto'>): Anotacion {
  return {
    lado: 'derecha',
    movil: 'bajo-imagen',
    flecha: 'curva',
    variante: 'manuscrita',
    ...datos,
  };
}

export function imagen(
  id: string,
  origen: 'hoy' | 'historial' | 'boceto',
  datos: Partial<De<'imagen'>> = {},
): De<'imagen'> {
  const fuentes = { hoy: capturaHoy, historial: capturaHistorial, boceto };
  return {
    id,
    tipo: 'imagen',
    imagen: fuentes[origen],
    alt: 'Imagen de muestra del catálogo',
    formato: 'captura',
    anotaciones: [],
    ...datos,
  };
}

export function adhesiva(
  id: string,
  texto: string,
  datos: Partial<De<'adhesiva'>> = {},
): De<'adhesiva'> {
  return {
    id,
    tipo: 'adhesiva',
    texto,
    color: 'amarillo',
    tipografia: 'manuscrita',
    inclinacion: 'recta',
    tamano: 'medio',
    intencion: 'comentario',
    ...datos,
  };
}

export function destacado(
  id: string,
  texto: string,
  datos: Partial<De<'destacado'>> = {},
): De<'destacado'> {
  return { id, tipo: 'destacado', texto, tratamiento: 'marcador', ...datos };
}

export function dibujo(
  id: string,
  nombre: De<'dibujo'>['dibujo'],
  rotulos: string[],
  datos: Partial<De<'dibujo'>> = {},
): De<'dibujo'> {
  return {
    id,
    tipo: 'dibujo',
    dibujo: nombre,
    descripcion: `Dibujo de muestra «${nombre}» con los rótulos ${rotulos.join(', ')}`,
    rotulos,
    ...datos,
  };
}

/** Una composición y el mapa de recursos que necesita para resolver sus elementos. */
export function componer(
  recurso: De<'composicion'>,
  ...elementos: RecursoNota[]
): { recurso: De<'composicion'>; recursos: Map<string, RecursoNota> } {
  return { recurso, recursos: new Map(elementos.map((elemento) => [elemento.id, elemento])) };
}

export function capturaConAdhesiva(
  id: string,
  captura: De<'imagen'>,
  nota: De<'adhesiva'>,
  movimiento?: 'secuencia',
) {
  return componer(
    {
      id,
      tipo: 'composicion',
      variante: 'captura-con-adhesiva',
      elementos: [captura.id, nota.id],
      movimiento,
    },
    captura,
    nota,
  );
}

export function pareja(id: string, a: De<'imagen'>, b: De<'imagen'>, movimiento?: 'secuencia') {
  return componer(
    {
      id,
      tipo: 'composicion',
      variante: 'imagenes-en-pareja',
      elementos: [a.id, b.id],
      movimiento,
    },
    a,
    b,
  );
}

export const COLORES = ['amarillo', 'rosa', 'salvia'] as const;
export const INTENCIONES = ['comentario', 'aclaracion', 'pausa', 'idea'] as const;
export const INCLINACIONES = ['izquierda', 'recta', 'derecha'] as const;
export { POSICIONES_RELATIVAS };

export const TEXTO_CORTO = 'una idea breve';
export const TEXTO_LARGO =
  'Una nota más larga, para comprobar cómo se reparte el texto cuando ocupa varias líneas y todavía queda aire alrededor del papel.';
export const TEXTO_PALABRA_LARGA =
  'Electroencefalografía, hipopotomonstrosesquipedaliofobia y anticonstitucionalmente';
