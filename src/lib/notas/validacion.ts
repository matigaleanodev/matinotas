import { isAbsolute, posix } from 'node:path';
import type { EtiquetaCargada, NotaCargada } from './consultas';
import { esPublica } from './consultas';
import { contarMarcadoresRenderizados, leerMarcadores, sinCodigo } from './cuerpo';
import { problemasDeHtml } from './html';
import { dobleIgualSuelto } from './subrayado';

export interface Problema {
  /** Código estable, útil para pruebas y mensajes. */
  codigo: string;
  /** Id de la nota afectada, si corresponde. */
  nota?: string;
  mensaje: string;
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function validarEtiquetas(etiquetas: readonly EtiquetaCargada[]): Problema[] {
  const problemas: Problema[] = [];
  const nombres = new Map<string, string>();
  for (const { id, data } of etiquetas) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      problemas.push({
        codigo: 'etiqueta-id-invalido',
        mensaje: `La etiqueta «${id}» debe usar minúsculas, números y guiones, sin acentos`,
      });
    }
    const clave = normalizar(data.nombre);
    const previa = nombres.get(clave);
    if (previa) {
      problemas.push({
        codigo: 'etiqueta-duplicada',
        mensaje: `Las etiquetas «${previa}» y «${id}» tienen el mismo nombre visible`,
      });
    }
    nombres.set(clave, id);
  }
  return problemas;
}

/** Reglas entre notas y sobre el cuerpo que un esquema por entrada no puede expresar. */
export function validarNotas(
  notas: readonly NotaCargada[],
  etiquetas: readonly EtiquetaCargada[],
): Problema[] {
  const problemas: Problema[] = [...validarEtiquetas(etiquetas)];
  const porId = new Map(notas.map((nota) => [nota.id, nota]));
  const idsEtiqueta = new Set(etiquetas.map((etiqueta) => etiqueta.id));

  for (const nota of notas) {
    const agregar = (codigo: string, mensaje: string) =>
      problemas.push({ codigo, nota: nota.id, mensaje });

    for (const { id } of nota.data.etiquetas) {
      if (!idsEtiqueta.has(id)) agregar('etiqueta-inexistente', `Etiqueta inexistente «${id}»`);
    }
    if (new Set(nota.data.etiquetas.map((e) => e.id)).size !== nota.data.etiquetas.length) {
      agregar('etiqueta-repetida', 'La nota repite una etiqueta');
    }

    const vistas = new Set<string>();
    for (const { id } of nota.data.relacionadas) {
      const destino = porId.get(id);
      if (id === nota.id)
        agregar('relacion-consigo-misma', 'Una nota no puede relacionarse consigo misma');
      else if (!destino)
        agregar(
          'relacion-inexistente',
          `Relación hacia «${id}»: no existe o no está publicada (el build solo carga notas publicadas)`,
        );
      else if (esPublica(nota) && !esPublica(destino)) {
        agregar(
          'relacion-no-publica',
          `La nota pública apunta a «${id}», que no está publicada (${destino.data.estado})`,
        );
      }
      if (vistas.has(id)) agregar('relacion-repetida', `La relación con «${id}» está repetida`);
      vistas.add(id);
    }

    problemas.push(...validarCuerpo(nota));
  }
  return problemas;
}

function validarCuerpo(nota: NotaCargada): Problema[] {
  const problemas: Problema[] = [];
  const agregar = (codigo: string, mensaje: string) =>
    problemas.push({ codigo, nota: nota.id, mensaje });
  const cuerpo = nota.body ?? '';
  const prosa = sinCodigo(cuerpo);

  for (const problema of nota.html === undefined ? [] : problemasDeHtml(nota.html)) {
    agregar('html-no-permitido', `El cuerpo produce HTML no permitido (${problema}): usá Markdown`);
  }
  const sueltos = nota.html === undefined ? [] : dobleIgualSuelto(nota.html);
  if (sueltos.length > 0) {
    agregar(
      'subrayado-mal-formado',
      `Quedan «==» a la vista en «${sueltos.join(' … ').slice(0, 80)}»: un subrayado va pegado al texto (==así==), en un solo renglón y sin formato adentro`,
    );
  }
  if (/!\[[^\]]*\]\(/.test(prosa)) {
    agregar(
      'imagen-en-cuerpo',
      'Las imágenes se declaran como recurso `imagen` en el frontmatter y se colocan con [[recurso:id]]',
    );
  }

  const { ids, errores } = leerMarcadores(cuerpo);
  errores.forEach((mensaje) => agregar('marcador-mal-formado', mensaje));
  if (nota.html !== undefined && contarMarcadoresRenderizados(nota.html) !== ids.length) {
    agregar(
      'marcador-no-renderizado',
      'Un marcador [[recurso:id]] no quedó como párrafo propio (¿hay una definición de enlace con ese nombre?)',
    );
  }

  const recursos = new Map(nota.data.recursos.map((recurso) => [recurso.id, recurso]));
  const enComposicion = new Set(
    nota.data.recursos.flatMap((recurso) =>
      recurso.tipo === 'composicion' ? recurso.elementos : [],
    ),
  );
  const colocados = new Set<string>();
  for (const id of ids) {
    if (!recursos.has(id)) agregar('marcador-sin-recurso', `El marcador «${id}» no tiene recurso`);
    else if (enComposicion.has(id)) {
      agregar(
        'recurso-en-composicion',
        `«${id}» pertenece a una composición: colocá la composición`,
      );
    }
    if (colocados.has(id))
      agregar('marcador-repetido', `El recurso «${id}» se coloca más de una vez`);
    colocados.add(id);
  }
  if (nota.data.estado === 'publicada') {
    for (const { id } of nota.data.recursos) {
      if (!colocados.has(id) && !enComposicion.has(id)) {
        agregar(
          'recurso-sin-usar',
          `El recurso «${id}» está declarado pero no se coloca en el cuerpo`,
        );
      }
    }
  }
  return problemas;
}

export function describirProblemas(problemas: readonly Problema[]): string {
  return problemas
    .map(({ codigo, nota, mensaje }) => `- [${codigo}]${nota ? ` ${nota}:` : ''} ${mensaje}`)
    .join('\n');
}

/** Falla el build con todos los problemas juntos, para corregirlos en una pasada. */
export function asegurarColeccionValida(
  notas: readonly NotaCargada[],
  etiquetas: readonly EtiquetaCargada[],
): void {
  const problemas = validarNotas(notas, etiquetas);
  if (problemas.length > 0) {
    throw new Error(`Contenido de Notas inválido:\n${describirProblemas(problemas)}`);
  }
}

/** Una imagen debe vivir junto a su nota: no puede subir de carpeta, ni siquiera tras normalizar. */
export function imagenFueraDeLaNota(ruta: string): boolean {
  const normalizada = posix.normalize(ruta.replaceAll('\\', '/'));
  return normalizada.startsWith('..') || isAbsolute(normalizada);
}

/** Id de nota a partir de la ruta del archivo dentro de `src/content` (p. ej. `notas/x/index.md`). */
export function idDeArchivo(ruta: string): string {
  return ruta.replace(/^[^/]+\//, '').replace(/(\/index)?\.md$/, '');
}

/** Reglas sobre los archivos de notas: ids válidos y únicos, y extensiones soportadas. */
export function validarArchivos(rutas: readonly string[]): Problema[] {
  const problemas: Problema[] = [];
  const porId = new Map<string, string>();
  for (const ruta of rutas) {
    if (/\.(mdx|markdown|mdoc)$/i.test(ruta)) {
      problemas.push({
        codigo: 'extension-no-admitida',
        mensaje: `${ruta}: las notas son archivos .md; esta extensión se ignoraría sin aviso`,
      });
      continue;
    }
    if (!ruta.endsWith('.md')) continue;
    const id = idDeArchivo(ruta);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      problemas.push({
        codigo: 'id-invalido',
        nota: id,
        mensaje: `${ruta}: el id debe usar minúsculas, números y guiones, sin acentos, espacios ni subcarpetas`,
      });
    }
    const previa = porId.get(id);
    if (previa) {
      problemas.push({
        codigo: 'id-duplicado',
        nota: id,
        mensaje: `${previa} y ${ruta} generan el mismo id`,
      });
    }
    porId.set(id, ruta);
  }
  return problemas;
}
