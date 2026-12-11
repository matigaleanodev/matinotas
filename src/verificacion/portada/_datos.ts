/**
 * Contenido PROVISIONAL para revisar la portada con publicaciones. No es contenido editorial,
 * no vive en la colección y solo existe en `astro dev` y en el build de verificación.
 * Las fechas son fijas para que las pruebas sean deterministas.
 */
import boceto from '../../content/muestras/muestra-catalogo/boceto.png';
import capturaHistorial from '../../content/muestras/muestra-catalogo/captura-historial.png';
import capturaHoy from '../../content/muestras/muestra-catalogo/captura-hoy.png';
import type { EtiquetaCargada, NotaCargada } from '../../lib/notas/consultas';
import type { DatosNota } from '../../lib/notas/esquema';

export const ETIQUETAS: EtiquetaCargada[] = [
  { id: 'diseno', data: { nombre: 'Diseño' } },
  { id: 'ia', data: { nombre: 'Inteligencia artificial' } },
  { id: 'musica', data: { nombre: 'Música' } },
  { id: 'proceso', data: { nombre: 'Proceso creativo' } },
];

function nota(
  id: string,
  titulo: string,
  fecha: string,
  extra: Partial<DatosNota> & { etiquetasDe?: string[] } = {},
): NotaCargada {
  const { etiquetasDe = [], ...datos } = extra;
  return {
    id,
    body: '',
    data: {
      titulo,
      estado: 'publicada',
      fecha: new Date(`${fecha}T00:00:00Z`),
      destacada: false,
      prueba: false,
      etiquetas: etiquetasDe.map((etiqueta) => ({ collection: 'etiquetas', id: etiqueta })),
      relacionadas: [],
      enlaces: [],
      recursos: [],
      ...datos,
    },
  };
}

function comentario(texto: string): DatosNota['recursos'] {
  return [
    {
      id: 'comentario',
      tipo: 'adhesiva',
      texto,
      color: 'rosa',
      tipografia: 'manuscrita',
      inclinacion: 'derecha',
      tamano: 'chico',
      intencion: 'comentario',
    },
  ];
}

const captura = nota('prueba-captura', 'Lo que no entra en una captura', '2026-12-09', {
  destacada: true,
  resumen:
    'Una imagen muestra el resultado, pero casi nunca las dudas, las versiones que quedaron afuera ni por qué algo terminó así.',
  etiquetasDe: ['diseno', 'proceso'],
  recursos: comentario('Una nota puede empezar con una imagen'),
});
const app = nota('prueba-app', 'Una app para guardar ideas a medias', '2026-12-07', {
  destacada: true,
  resumen: 'Un boceto de algo que todavía no sé si vale la pena construir.',
  etiquetasDe: ['proceso'],
});
const musica = nota('prueba-musica', 'Una canción compartida cada día', '2026-12-04', {
  destacada: true,
  resumen: 'Qué pasa cuando en vez de una lista infinita hay una sola cosa para escuchar.',
  etiquetasDe: ['musica'],
  portada: { imagen: capturaHoy, alt: 'Imagen de prueba: pantalla con una canción del día' },
  recursos: comentario('Poner play antes de leer'),
});

const recientes = [
  nota('prueba-ia', '¿Qué dejamos en manos de la IA?', '2026-11-28', {
    resumen: 'Algunas tareas se delegan sin pensarlo. Otras conviene mirarlas dos veces.',
    etiquetasDe: ['ia'],
  }),
  nota(
    'prueba-largo',
    'Todo lo que aprendí intentando explicarle a mi familia en qué trabajo sin usar una sola palabra rara',
    '2026-11-20',
    {
      resumen:
        'Un resumen deliberadamente extenso, para comprobar que la composición aguanta varias líneas de texto sin romperse, sin pisar la fecha y sin empujar el resto de la lista fuera de lugar.',
    },
  ),
  nota('prueba-corto', 'Pausa', '2026-11-12'),
  nota('prueba-historial', 'Guardar lo que ya pasó', '2026-11-02', {
    resumen: 'Notas sobre archivos, historiales y volver atrás.',
    portada: { imagen: capturaHistorial, alt: 'Imagen de prueba: un historial' },
  }),
  nota('prueba-vieja', 'Una nota antigua que ya no entra en la portada', '2026-10-01'),
];

const extremos = [
  nota(
    'prueba-extremo-titulo',
    'Todo lo que aprendí intentando explicarle a mi familia en qué trabajo sin usar una sola palabra rara ni dibujos',
    '2026-12-09',
    {
      destacada: true,
      resumen:
        'Un resumen deliberadamente extenso, para comprobar que el recorte crece con el texto, que la adhesiva no tapa ninguna línea y que la segunda columna sigue en su lugar aunque esta pieza duplique su alto.',
      etiquetasDe: ['diseno', 'ia', 'musica', 'proceso'],
      portada: { imagen: boceto, alt: 'Imagen de prueba: un boceto' },
      recursos: comentario('Una adhesiva con bastante más texto del habitual para una portada'),
    },
  ),
  nota('prueba-extremo-palabra', 'Anticonstitucionalmentísimamente', '2026-12-08', {
    destacada: true,
    portada: { imagen: capturaHistorial, alt: 'Imagen de prueba: un historial' },
    recursos: comentario('Electroencefalografistas'),
  }),
  nota('prueba-extremo-minima', 'Sí', '2026-12-07', { destacada: true }),
];

export const ESCENARIOS = {
  completa: [captura, app, musica, ...recientes],
  'sin-notas': [],
  'una-nota': [captura],
  'sin-destacadas': recientes,
  extremos: [...extremos, ...recientes],
} satisfies Record<string, NotaCargada[]>;

export type Escenario = keyof typeof ESCENARIOS;
