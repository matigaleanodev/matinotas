import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CARPETA = 'src/content/notas';

/**
 * Las notas que publica el sitio, leídas del disco y en el orden del listado (fecha y, a igual
 * fecha, id). Así publicar una nota nueva no exige tocar las pruebas.
 */
export const NOTAS_REALES = readdirSync(CARPETA, { recursive: true, encoding: 'utf8' })
  .filter((ruta) => ruta.endsWith('.md'))
  .flatMap((ruta) => {
    const texto = readFileSync(join(CARPETA, ruta), 'utf8');
    const datos = /^---\r?\n([\s\S]*?)\r?\n---/.exec(texto)?.[1] ?? '';
    const publicada = /^estado:[ \t]*(["']?)publicada\1[ \t]*(#.*)?\r?$/m.test(datos);
    if (!publicada || /^prueba:[ \t]*true\b/im.test(datos)) return [];
    return [
      {
        id: ruta.replace(/(\/index)?\.md$/, ''),
        fecha: /^fecha:[ \t]*["']?(\d{4}-\d{2}-\d{2})/m.exec(datos)?.[1] ?? '',
        destacada: /^destacada:[ \t]*true\b/im.test(datos),
      },
    ];
  })
  .sort((a, b) => b.fecha.localeCompare(a.fecha) || a.id.localeCompare(b.id));
