import { getImage } from 'astro:assets';
import respaldo from '../../assets/compartir.png';
import { recursosPorId } from '../notas/consultas';
import type { NotaCargada } from '../notas/consultas';
import { leerMarcadores } from '../notas/cuerpo';
import { primeraImagen } from '../notas/imagenes';

export const NOMBRE_DEL_SITIO = 'Matinotas';
export const AUTOR = 'Matías Galeano';
export const DESCRIPCION_DEL_SITIO =
  'Ideas, proyectos y otras cosas que vale la pena mirar de cerca.';

export interface ImagenParaCompartir {
  src: string;
  ancho: number;
  alto: number;
  alt: string;
}

/**
 * Imagen de la vista previa al compartir: la portada de la nota si la declara, si no su primera
 * imagen en orden de lectura, y si no tiene ninguna la tarjeta del sitio.
 */
export async function imagenParaCompartir(nota?: NotaCargada): Promise<ImagenParaCompartir> {
  let elegida = nota?.data.portada;
  if (nota && !elegida) {
    const recursos = recursosPorId(nota);
    const id = primeraImagen(leerMarcadores(nota.body ?? '').ids, recursos);
    const recurso = id ? recursos.get(id) : undefined;
    if (recurso?.tipo === 'imagen') elegida = { imagen: recurso.imagen, alt: recurso.alt };
  }
  // Las redes no muestran SVG y Astro no lo convierte a JPG.
  if (elegida?.imagen.format === 'svg') elegida = undefined;
  const { imagen, alt } = elegida ?? {
    imagen: respaldo,
    alt: 'Matinotas, el cuaderno creativo de Matías Galeano',
  };
  const generada = await getImage({
    src: imagen,
    width: Math.min(1200, imagen.width),
    format: 'jpg',
  });
  const ancho = Number(generada.attributes.width);
  return { src: generada.src, ancho, alto: Number(generada.attributes.height), alt };
}
