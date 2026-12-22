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
  dibujo: ['construir', 'recorrer'],
} as const;

/**
 * Catálogo de dibujos manuscritos. Cada dibujo es un SVG original de los componentes
 * (`src/components/notas/dibujos/`) con lugares fijos para textos breves: `rotulos` dice,
 * en orden, cuántos caracteres entran en cada lugar sin pisar el dibujo ni otro rótulo. El
 * contenido solo elige el dibujo y escribe los rótulos.
 */
export const DIBUJOS = {
  caminata: { rotulos: [12, 24, 12] },
  'subrayado-bicolor': { rotulos: [12, 24, 16, 40] },
  descartes: { rotulos: [12, 12, 12, 40] },
  disco: { rotulos: [4, 22, 22, 40] },
} as const satisfies Record<string, { rotulos: readonly number[] }>;

export const NOMBRES_DE_DIBUJO = Object.keys(DIBUJOS) as [
  keyof typeof DIBUJOS,
  ...(keyof typeof DIBUJOS)[],
];

export const TRATAMIENTOS_DESTACADO = ['marcador', 'recorte', 'manuscrito', 'rodeado'] as const;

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
      /** `columna`: en el flujo del texto. `margen-*`: sale al margen en escritorio ancho. */
      lugar: z.enum(['columna', 'margen-izquierdo', 'margen-derecho']).optional(),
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
      tratamiento: z.enum(TRATAMIENTOS_DESTACADO).default('marcador'),
      /** Solo con `rodeado`: la parte del texto que se encierra en un círculo a mano. */
      rodea: z.string().trim().min(1).max(40).optional(),
      /** Solo con `manuscrito`: la frase va centrada en la columna, sin correrse al margen. */
      centrado: z.boolean().optional(),
      movimiento: z.enum(MOVIMIENTOS.destacado).optional(),
    }),
    z.strictObject({
      id: identificador,
      tipo: z.literal('dibujo'),
      dibujo: z.enum(NOMBRES_DE_DIBUJO),
      /** Describe el dibujo completo, rótulos incluidos, para quien no lo ve. */
      descripcion: z.string().trim().min(1, 'Todo dibujo necesita una descripción'),
      rotulos: z.array(z.string().trim().min(1).max(40)).max(4).default([]),
      pie: z.string().trim().min(1).optional(),
      movimiento: z.enum(MOVIMIENTOS.dibujo).optional(),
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
      /** Nota de prueba: se ve en desarrollo y en verificación, nunca en producción. */
      prueba: z.boolean().default(false),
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
    if (recurso.tipo === 'destacado') validarDestacado(recurso, indice, ctx);
    if (recurso.tipo === 'dibujo') validarRotulos(recurso, indice, ctx);
    if (recurso.tipo === 'adhesiva' && recurso.ancla) {
      const destino = porId.get(recurso.ancla.recurso);
      if (destino?.tipo !== 'imagen') {
        ctx.addIssue({
          code: 'custom',
          path: ['recursos', indice, 'ancla', 'recurso'],
          message: `El ancla «${recurso.ancla.recurso}» debe ser una imagen de esta nota`,
        });
      }
      if (recurso.lugar && recurso.lugar !== 'columna') {
        ctx.addIssue({
          code: 'custom',
          path: ['recursos', indice, 'lugar'],
          message: 'Una adhesiva anclada a una imagen se queda junto a ella: no sale al margen',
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
      if (destino?.tipo === 'adhesiva' && destino.lugar && destino.lugar !== 'columna') {
        ctx.addIssue({
          code: 'custom',
          path: ['recursos', indice, 'elementos'],
          message: `La adhesiva «${elemento}» es parte de la composición «${recurso.id}»: no sale al margen`,
        });
      }
      enComposicion.add(elemento);
    });
  });
}

function validarRotulos(
  recurso: Extract<Recurso, { tipo: 'dibujo' }>,
  indice: number,
  ctx: z.RefinementCtx,
) {
  const lugares: readonly number[] = DIBUJOS[recurso.dibujo].rotulos;
  if (recurso.rotulos.length > lugares.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['recursos', indice, 'rotulos'],
      message: `El dibujo «${recurso.dibujo}» admite hasta ${lugares.length} rótulos`,
    });
    return;
  }
  recurso.rotulos.forEach((rotulo, lugar) => {
    const maximo = lugares[lugar]!;
    if (rotulo.length > maximo) {
      ctx.addIssue({
        code: 'custom',
        path: ['recursos', indice, 'rotulos', lugar],
        message: `En el dibujo «${recurso.dibujo}», el rótulo ${lugar + 1} admite hasta ${maximo} caracteres`,
      });
    }
  });
}

function validarDestacado(
  destacado: Extract<Recurso, { tipo: 'destacado' }>,
  indice: number,
  ctx: z.RefinementCtx,
) {
  const camino = ['recursos', indice, 'rodea'];
  if (destacado.tratamiento === 'rodeado') {
    if (!destacado.rodea) {
      ctx.addIssue({
        code: 'custom',
        path: camino,
        message: 'Un destacado «rodeado» necesita `rodea`: la parte del texto que se encierra',
      });
    } else if (!destacado.texto.includes(destacado.rodea)) {
      ctx.addIssue({
        code: 'custom',
        path: camino,
        message: `«${destacado.rodea}» no aparece en el texto del destacado`,
      });
    }
  } else if (destacado.rodea) {
    ctx.addIssue({
      code: 'custom',
      path: camino,
      message: '`rodea` solo se usa con el tratamiento «rodeado»',
    });
  }
  if (destacado.centrado && destacado.tratamiento !== 'manuscrito') {
    ctx.addIssue({
      code: 'custom',
      path: ['recursos', indice, 'centrado'],
      message: '`centrado` solo se usa con el tratamiento «manuscrito»',
    });
  }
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
