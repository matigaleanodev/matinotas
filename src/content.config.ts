import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import type { Loader } from 'astro/loaders';
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { entraEnElBuild } from './lib/notas/consultas';
import type { EtiquetaCargada, NotaCargada } from './lib/notas/consultas';
import { esquemaEtiqueta, esquemaNota } from './lib/notas/esquema';
import type { DatosEtiqueta, DatosNota } from './lib/notas/esquema';
import type { Problema } from './lib/notas/validacion';
import {
  describirProblemas,
  idDeArchivo,
  imagenFueraDeLaNota,
  validarArchivos,
  validarNotas,
} from './lib/notas/validacion';

/**
 * Notas reales en `src/content/notas/`; muestras de prueba en `src/content/muestras/`.
 *
 * El filtro de publicación falla cerrado: solo el servidor de desarrollo (que expone un
 * `watcher`) conserva borradores. Cualquier otra ejecución (build, check, sync) descarta las
 * notas que no están publicadas y las marcadas con `prueba: true`, sin depender de variables
 * de entorno ambiente. El build de verificación (`MATINOTAS_VERIFICACION=1`) suma las muestras
 * y las notas de prueba publicadas, pero tampoco carga borradores ni pendientes.
 */
const verificacion = process.env.MATINOTAS_VERIFICACION === '1';

type Contexto = Parameters<Loader['load']>[0];

function archivosDeContenido(contexto: Contexto, carpetas: string[]): string[] {
  const raiz = join(fileURLToPath(contexto.config.root), 'src', 'content');
  return carpetas.flatMap((carpeta) => {
    try {
      return readdirSync(join(raiz, carpeta), { recursive: true }).map(
        (ruta) => `${carpeta}/${String(ruta).split(sep).join('/')}`,
      );
    } catch {
      return [];
    }
  });
}

/**
 * Reglas entre notas que un esquema por entrada no expresa (relaciones, marcadores, HTML
 * renderizado, etiquetas, ids e imágenes). Corre en cada sync y build, con o sin páginas que
 * lean la colección: falla el build; en `astro dev` solo informa para no cortar la edición.
 */
function validarColeccion(contexto: Contexto, carpetas: string[]) {
  const ruta = fileURLToPath(new URL('src/content/etiquetas.json', contexto.config.root));
  const registro = JSON.parse(readFileSync(ruta, 'utf8')) as Record<string, DatosEtiqueta>;
  const etiquetas: EtiquetaCargada[] = Object.entries(registro).map(([id, data]) => ({ id, data }));
  const entradas = [...contexto.store.values()];
  const notas: NotaCargada[] = entradas.map((entrada) => ({
    id: entrada.id,
    body: entrada.body,
    html: entrada.rendered?.html ?? '',
    data: entrada.data as DatosNota,
  }));

  const problemas: Problema[] = [
    ...validarArchivos(archivosDeContenido(contexto, carpetas)),
    ...validarNotas(notas, etiquetas),
  ];
  for (const entrada of entradas) {
    if (entrada.filePath?.includes('content/muestras/') && !entrada.data.prueba) {
      problemas.push({
        codigo: 'muestra-sin-prueba',
        nota: entrada.id,
        mensaje: 'Las notas de `muestras/` necesitan `prueba: true`',
      });
    }
    for (const imagen of entrada.assetImports ?? []) {
      if (imagenFueraDeLaNota(imagen)) {
        problemas.push({
          codigo: 'imagen-fuera-de-la-nota',
          nota: entrada.id,
          mensaje: `La imagen ${imagen} está fuera de la carpeta de la nota: guardala junto a ella`,
        });
      }
    }
  }
  if (problemas.length === 0) return;
  const mensaje = `Contenido de Notas inválido:\n${describirProblemas(problemas)}`;
  if (contexto.watcher) contexto.logger.error(mensaje);
  else throw new Error(mensaje);
}

function cargadorDeNotas(): Loader {
  return {
    name: 'notas',
    load: async (contexto) => {
      const desarrollo = Boolean(contexto.watcher);
      const carpetas = desarrollo || verificacion ? ['notas', 'muestras'] : ['notas'];
      const base = glob({
        base: './src/content',
        pattern: carpetas.map((carpeta) => `${carpeta}/**/*.md`),
        generateId: ({ entry }) => idDeArchivo(entry),
      });
      await base.load(contexto);
      // Lo que no entra no existe para el build: sin rutas, sin metadatos y sin sus imágenes
      // en el artefacto.
      for (const [id, entrada] of contexto.store.entries()) {
        const datos = entrada.data as DatosNota;
        if (!entraEnElBuild(datos, { desarrollo, verificacion })) contexto.store.delete(id);
      }
      validarColeccion(contexto, carpetas);
    },
  };
}

const notas = defineCollection({
  loader: cargadorDeNotas(),
  schema: ({ image }) => esquemaNota({ image, reference: (coleccion) => reference(coleccion) }),
});

const etiquetas = defineCollection({
  loader: file('src/content/etiquetas.json'),
  schema: esquemaEtiqueta,
});

export const collections = { notas, etiquetas };
