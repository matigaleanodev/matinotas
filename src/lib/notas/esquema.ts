import type { ImageMetadata } from 'astro';
import { z } from 'astro/zod';

/**
 * Contrato de contenido de una Nota. Es la única fuente de verdad del frontmatter:
 * los tipos, la validación del build y las guías de autoría derivan de este archivo.
 * El contenido solo elige entre variantes finitas; nunca recibe CSS, HTML ni código.
 */

export const ESTADOS = ['borrador', 'pendiente', 'publicada'] as const;
export const TIPOS = [
  'proyecto',
  'idea',
  'boceto',
  'reflexion',
  'experimento',
  'herramienta',
] as const;

export type Estado = (typeof ESTADOS)[number];
export type Tipo = (typeof TIPOS)[number];

/** Movimientos semánticos permitidos por recurso. La implementación vive en los componentes. */
export const MOVIMIENTOS = {
  imagen: ['girar-suave'],
  adhesiva: ['asentar'],
  destacado: ['marcar'],
  composicion: ['secuencia'],
  anotacion: ['dibujar', 'despues'],
} as const;

export const identificador = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Usá minúsculas, números y guiones, sin acentos ni espacios',
  );

/** Fecha editorial `AAAA-MM-DD` (UTC). Rechaza días inexistentes como 2026-02-30. */
const fechaEditorial = z
  .union([
    z.date(),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Usá el formato AAAA-MM-DD')
      .refine((texto) => {
        const fecha = new Date(`${texto}T00:00:00Z`);
        return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
      }, 'La fecha no existe')
      .transform((texto) => new Date(`${texto}T00:00:00Z`)),
  ])
  .refine((fecha) => !Number.isNaN(fecha.getTime()), 'La fecha no es válida');

const punto = z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

const anotacion = z
  .strictObject({
    texto: z.string().trim().min(1).max(280),
    /** Punto de interés en coordenadas normalizadas (0–1) relativas a la imagen. */
    punto: punto.optional(),
    /** Lado del margen donde se ubica el comentario en escritorio. */
    lado: z.enum(['izquierda', 'derecha', 'arriba', 'abajo']).default('derecha'),
    /** Dónde se traslada el comentario en pantallas angostas. */
    movil: z.enum(['bajo-imagen', 'sobre-imagen']).default('bajo-imagen'),
    flecha: z.enum(['curva', 'recta', 'ninguna']).default('curva'),
    variante: z.enum(['manuscrita', 'marcador']).default('manuscrita'),
    movimiento: z.enum(MOVIMIENTOS.anotacion).optional(),
  })
  .superRefine((valor, ctx) => {
    if (valor.flecha !== 'ninguna' && !valor.punto) {
      ctx.addIssue({
        code: 'custom',
        path: ['punto'],
        message: 'Una anotación con flecha necesita un punto de interés ({ x, y } entre 0 y 1)',
      });
    }
  });

export const POSICIONES_RELATIVAS = [
  'arriba-izquierda',
  'arriba-derecha',
  'abajo-izquierda',
  'abajo-derecha',
  'izquierda',
  'derecha',
] as const;

/** Cada variante de composición admite una combinación concreta de recursos. */
export const REGLAS_COMPOSICION = {
  'captura-con-adhesiva': { imagen: 1, adhesiva: 1 },
  'imagenes-en-pareja': { imagen: 2 },
} as const;

export const VARIANTES_COMPOSICION = Object.keys(REGLAS_COMPOSICION) as [
  keyof typeof REGLAS_COMPOSICION,
  ...(keyof typeof REGLAS_COMPOSICION)[],
];

export interface Ayudantes {
  /** El `image()` de Astro: valida y resuelve imágenes relativas al archivo de la nota. */
  image: () => z.ZodType<ImageMetadata>;
  /** El `reference()` de Astro: valida que la entrada referenciada exista. */
  reference: (coleccion: 'notas' | 'etiquetas') => z.ZodType<{ collection: string; id: string }>;
}

export function esquemaRecurso({ image }: Pick<Ayudantes, 'image'>) {
  return z.discriminatedUnion('tipo', [
    z.strictObject({
      id: identificador,
      tipo: z.literal('imagen'),
      imagen: image(),
      alt: z.string().trim().min(1, 'Toda imagen necesita texto alternativo'),
      pie: z.string().trim().min(1).optional(),
      formato: z.enum(['captura', 'fotografia', 'boceto', 'ilustracion']).default('captura'),
      anotaciones: z.array(anotacion).max(4).default([]),
      movimiento: z.enum(MOVIMIENTOS.imagen).optional(),
    }),
    z.strictObject({
      id: identificador,
      tipo: z.literal('adhesiva'),
      texto: z.string().trim().min(1).max(240),
      color: z.enum(['amarillo', 'rosa', 'salvia']).default('amarillo'),
      tipografia: z.enum(['manuscrita', 'impresa']).default('manuscrita'),
      inclinacion: z.enum(['izquierda', 'derecha', 'recta']).default('recta'),
      tamano: z.enum(['chico', 'medio']).default('medio'),
      intencion: z.enum(['comentario', 'aclaracion', 'pausa', 'idea']).default('comentario'),
      /** Posición semántica respecto de una imagen de la misma nota. */
      ancla: z
        .strictObject({ recurso: identificador, posicion: z.enum(POSICIONES_RELATIVAS) })
        .optional(),
      movimiento: z.enum(MOVIMIENTOS.adhesiva).optional(),
    }),
    z.strictObject({
      id: identificador,
      tipo: z.literal('destacado'),
      texto: z.string().trim().min(1).max(280),
      tratamiento: z.enum(['marcador', 'recorte']).default('marcador'),
      movimiento: z.enum(MOVIMIENTOS.destacado).optional(),
    }),
    z.strictObject({
      id: identificador,
      tipo: z.literal('composicion'),
      variante: z.enum(VARIANTES_COMPOSICION),
      /** Ids de otros recursos de la nota, en orden de lectura. */
      elementos: z.array(identificador).min(2).max(4),
      movimiento: z.enum(MOVIMIENTOS.composicion).optional(),
    }),
  ]);
}

export function esquemaNota(ayudantes: Ayudantes) {
  const { image, reference } = ayudantes;
  return z
    .strictObject({
      titulo: z.string().trim().min(1).max(120),
      /** Opcional: si falta se deriva del primer párrafo (ver `resumenDe`). */
      resumen: z.string().trim().min(1).max(220).optional(),
      /** Por defecto una nota nueva es un borrador: no se publica por omisión. */
      estado: z.enum(ESTADOS).default('borrador'),
      fecha: fechaEditorial.optional(),
      actualizada: fechaEditorial.optional(),
      tipo: z.enum(TIPOS).optional(),
      etiquetas: z.array(reference('etiquetas')).default([]),
      relacionadas: z.array(reference('notas')).default([]),
      destacada: z.boolean().default(false),
      portada: z.strictObject({ imagen: image(), alt: z.string().trim().min(1) }).optional(),
      enlaces: z
        .array(
          z.strictObject({
            etiqueta: z.string().trim().min(1),
            url: z.url().refine((url) => url.startsWith('https://'), 'Usá enlaces https'),
            tipo: z.enum(['app', 'codigo', 'externo']).default('externo'),
          }),
        )
        .default([]),
      recursos: z.array(esquemaRecurso({ image })).default([]),
    })
    .superRefine((nota, ctx) => {
      if (nota.estado === 'publicada' && !nota.fecha) {
        ctx.addIssue({
          code: 'custom',
          path: ['fecha'],
          message: 'Una nota publicada necesita fecha',
        });
      }
      if (nota.fecha && nota.actualizada && nota.actualizada < nota.fecha) {
        ctx.addIssue({
          code: 'custom',
          path: ['actualizada'],
          message: 'La fecha de actualización no puede ser anterior a la de publicación',
        });
      }
      validarRecursos(nota.recursos, ctx);
    });
}

type Recurso = z.infer<ReturnType<typeof esquemaRecurso>>;

function validarRecursos(recursos: Recurso[], ctx: z.RefinementCtx) {
  const porId = new Map<string, Recurso>();
  recursos.forEach((recurso, indice) => {
    if (porId.has(recurso.id)) {
      ctx.addIssue({
        code: 'custom',
        path: ['recursos', indice, 'id'],
        message: `El id de recurso «${recurso.id}» está repetido`,
      });
    }
    porId.set(recurso.id, recurso);
  });

  const enComposicion = new Set<string>();
  recursos.forEach((recurso, indice) => {
    if (recurso.tipo === 'adhesiva' && recurso.ancla) {
      const destino = porId.get(recurso.ancla.recurso);
      if (destino?.tipo !== 'imagen') {
        ctx.addIssue({
          code: 'custom',
          path: ['recursos', indice, 'ancla', 'recurso'],
          message: `El ancla «${recurso.ancla.recurso}» debe ser una imagen de esta nota`,
        });
      }
    }
    if (recurso.tipo !== 'composicion') return;
    validarVariante(recurso, porId, indice, ctx);
    recurso.elementos.forEach((elemento) => {
      const destino = porId.get(elemento);
      const problema = !destino
        ? `El elemento «${elemento}» no existe en esta nota`
        : destino.tipo === 'composicion'
          ? `La composición «${recurso.id}» no puede contener otra composición`
          : enComposicion.has(elemento)
            ? `El recurso «${elemento}» ya pertenece a otra composición`
            : undefined;
      if (problema) {
        ctx.addIssue({
          code: 'custom',
          path: ['recursos', indice, 'elementos'],
          message: problema,
        });
      }
      enComposicion.add(elemento);
    });
  });
}

function validarVariante(
  composicion: Extract<Recurso, { tipo: 'composicion' }>,
  porId: Map<string, Recurso>,
  indice: number,
  ctx: z.RefinementCtx,
) {
  const regla: Record<string, number> = REGLAS_COMPOSICION[composicion.variante];
  const cuenta: Record<string, number> = {};
  for (const elemento of composicion.elementos) {
    const tipo = porId.get(elemento)?.tipo;
    if (tipo) cuenta[tipo] = (cuenta[tipo] ?? 0) + 1;
  }
  const conocidos = composicion.elementos.every((elemento) => porId.has(elemento));
  const coincide =
    Object.keys(regla).length === Object.keys(cuenta).length &&
    Object.entries(regla).every(([tipo, cantidad]) => cuenta[tipo] === cantidad);
  if (conocidos && !coincide) {
    const esperado = Object.entries(regla)
      .map(([tipo, cantidad]) => `${cantidad} ${tipo}`)
      .join(' + ');
    ctx.addIssue({
      code: 'custom',
      path: ['recursos', indice, 'elementos'],
      message: `La variante «${composicion.variante}» necesita exactamente ${esperado}`,
    });
  }
}

export type EsquemaNota = ReturnType<typeof esquemaNota>;
export type DatosNota = z.infer<EsquemaNota>;
export type RecursoNota = DatosNota['recursos'][number];

export const esquemaEtiqueta = z.strictObject({
  nombre: z.string().min(1).max(40),
});
export type DatosEtiqueta = z.infer<typeof esquemaEtiqueta>;
