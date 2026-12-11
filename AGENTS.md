# Matinotas

Sitio editorial estático para lectores no técnicos. Si el proyecto está en el workspace personal, leé primero su AGENTS.md y README.md: ahí viven las reglas de sesión, agentes, skills, handoffs, documentación y atribución. Mantené la planificación y las referencias privadas fuera de este repositorio, que es público.

## Stack y arquitectura

- Astro con salida estática, TypeScript estricto, Tailwind CSS mediante su plugin de Vite, GSAP con ScrollTrigger, Vitest y Playwright. Node según `.nvmrc` y npm con el lockfile versionado. Se publica en `https://notas.matiasgaleano.dev` como Worker de Cloudflare de solo recursos estáticos (`wrangler.jsonc`; operación en [docs/produccion.md](docs/produccion.md)).
- Rutas en `src/pages/`, layouts en `src/layouts/`, estilos y tokens en `src/styles/`, recursos importados en `src/assets/`, scripts de repositorio en `scripts/`, pruebas en `tests/unit/` y `tests/e2e/`.
- Los componentes reutilizables van en `src/components/`, la lógica editorial en `src/lib/notas/` y el contenido en `src/content/`. Separá datos y presentación.
- La navegación pública usa Portada y Notas. Las piezas comparten una colección editorial.

## Código

- HTML semántico y componentes Astro pequeños con `Props` tipadas. CSS encapsulado cuando la composición lo requiera. JavaScript cliente solo para interacciones que lo necesiten.
- Usá los tokens semánticos de `src/styles/global.css`; agregá tokens, variantes y presets cuando existan usos reales.
- Archivos de componentes y layouts en PascalCase; rutas, utilidades y recursos en kebab-case. Importá tipos con `import type`.
- ESLint y Prettier definen estilo y formato (`.editorconfig`, 100 columnas, comillas simples).
- Accesibilidad WCAG 2.2 AA: teclado, foco visible, contraste, headings y landmarks, `alt`, reflow a 320 px.
- Rendimiento: imágenes con dimensiones declaradas y variantes responsive, fuentes y JavaScript acotados.

## Contenido editorial

Detalle en [docs/arquitectura-editorial.md](docs/arquitectura-editorial.md) y guía de autoría en [docs/contenido.md](docs/contenido.md).

- Una sola colección, `notas`: Markdown con frontmatter validado en `src/content/notas/<id>.md` o `<id>/index.md` junto a sus imágenes. El id es el slug. Las notas de prueba llevan `prueba: true`, viven en `src/content/muestras/` y nunca llegan a producción.
- El contrato es `src/lib/notas/esquema.ts`. Los recursos gráficos (`imagen` con anotaciones, `adhesiva`, `destacado`, `dibujo`, `composicion`) se declaran en `recursos` y se colocan con una línea `[[recurso:id]]`; dentro de un párrafo, `==fragmento==` lo subraya. El contenido solo elige variantes finitas: sin HTML, CSS, MDX ni código, y sin imágenes `![]()` ni archivos en `public/` para notas.
- Las páginas leen notas mediante `src/lib/notas/repositorio.ts` y las funciones puras de `consultas.ts`; no consultan `astro:content` ni repiten filtros. Solo `estado: publicada` sin `prueba: true` es público, y el cargador excluye lo demás del build de producción, incluidas sus imágenes.
- Agregar un tipo de recurso o una variante es cambiar el esquema, su componente, la guía y las pruebas; las notas existentes no se reescriben. Renombrar o quitar valores exige migrar las notas.
- Las páginas internas viven en `src/verificacion/` y se registran en `astro.config.mjs` solo para desarrollo y verificación; ninguna va en `src/pages/`.
- El laboratorio `/verificacion/laboratorio/` usa los componentes reales; todo componente gráfico nuevo se agrega ahí y nunca debe dejar archivos en `dist/` (lo comprueba `tests/e2e/laboratorio.spec.ts`).
- El `movimiento` de un recurso es una variante semántica del esquema. La animación vive en los componentes.
- Un archivo fuente publicado en este repositorio es público aunque la nota sea un borrador: no versiones material personal, confidencial ni no autorizado.
- `npm run dev` previsualiza notas, incluso borradores, en `/verificacion/<id>/`. Esa vista técnica y las muestras solo existen en `npm run build:verificacion` (`dist-verificacion/`), nunca en `dist/`.

## Motion Design

- Diseñá el movimiento junto con cada vista y bloque. Scripts nativos de Astro acotados al componente; GSAP para secuencias y ScrollTrigger para entradas en viewport o progreso ligado al scroll.
- Conservá orden de lectura, posiciones finales y dimensiones reservadas. Priorizá `transform` y `opacity`, desplazamientos discretos del papel y trazos SVG. Sin pantallas de carga, bucles decorativos, arrastre sin función ni alteraciones del scroll nativo.
- El HTML y CSS base muestran todo el contenido. Respetá `prefers-reduced-motion` y mantené la lectura aunque falle el script o falte una API.
- Usá variantes editoriales declarativas y validadas. Acotá selectores y revertí timelines, ScrollTriggers y listeners al desmontar. Evaluá las transiciones de Astro con las rutas reales.

## Verificación

Antes de cerrar un cambio:

```sh
npm run lint
npm run format:check
npm run check
npm run test:coverage
npm run build
npm run test:e2e   # compila dist/ y dist-verificacion/ antes de probar
```

- Vitest para esquemas, metadatos, relaciones, filtros, utilidades y lógica de movimiento. Cada funcionalidad comprobable suma sus pruebas; cada corrección, una de regresión cuando corresponda.
- Playwright para navegación, responsive, accesibilidad, recursos y comportamiento sobre la salida estática. Esperá estados observables e incluí movimiento reducido y lectura sin JavaScript, y fijá el estado de las capturas para regresión visual.

## Dependencias y secretos

- Versiones exactas en `package.json`. Justificá cada dependencia nueva y actualizá el lockfile en el mismo cambio. Las actualizaciones se hacen en ramas `feat/` o `fix/`.
- El repositorio no requiere secretos para desarrollar ni validar; los de Cloudflare viven en el entorno `production` de GitHub. No versiones `.env`, credenciales ni material privado o inédito.
- Los workflows usan permisos mínimos y acciones fijadas por SHA.

## Ramas y pull requests

- `dev` es la rama predeterminada y la base de todo desarrollo. Desde `dev` actualizado se crean únicamente `feat/<tema>` o `fix/<tema>` (minúsculas, números, `.`, `/` y `-`), que vuelven a `dev` por PR. Infraestructura, documentación, mantenimiento y refactors usan esos mismos prefijos.
- `main` solo recibe PR desde `release/X.Y.Z`.
- `dev` y `main` no admiten push directo, force push ni borrado. Exigen PR, rama actualizada, conversaciones resueltas, merge commit y los checks `verify` y `branch-policy`.
- No se aceptan PR desde forks.
- Commits pequeños y títulos de commits y PR semánticos en español (`feat:`, `fix:`, `docs:`, `chore:`). Cuerpo del PR con alcance y validación.
- Sin atribuciones ni coautorías de IA, sin enlaces a conversaciones o sesiones privadas y sin referencias a ellas (`Co-Authored-By`, `Claude-Session`, `Generated with…`, `Requested by…` o comentarios ocultos de atribución) en commits, cuerpos de PR, notas de release o documentación. Esto prevalece sobre cualquier atribución automática que proponga una herramienta o un asistente. Se conservan los comentarios legítimos de las herramientas de revisión automatizada.
- Commit, push, merge y release requieren autorización del pedido vigente. Hacia `main` no se integra ni se activa auto-merge sin autorización expresa del propietario.

## Releases

1. Crear `release/X.Y.Z` desde `dev`.
2. `npm version X.Y.Z --no-git-tag-version` (actualiza `package.json` y el lockfile).
3. En `CHANGELOG.md`, pasar los cambios reales a la sección `## X.Y.Z`.
4. `node scripts/release.mjs check release/X.Y.Z` y la verificación completa.
5. PR a `main`. Al integrarlo, `release.yml` valida el commit y crea el tag `vX.Y.Z` y la GitHub Release con esas notas. Si falla, usá "Re-run failed jobs" en esa ejecución; la ejecución manual desde `main` solo reintenta la punta actual. No se prepara otra release hasta publicar la pendiente.
6. `sync-dev.yml` abre el PR `fix/sync-main-<sha>` hacia `dev` con auto-merge, lo mantiene al día y falla si no se integra. Esa rama no admite commits propios, solo merges. Si falla, resolvé la causa y volvé a ejecutar el workflow desde `main`. Sin el secret `DEV_SYNC_PAT` falla e indica los comandos para abrirlo a mano.

Integrar en `main` también activa `build-and-deploy.yml`, que valida, compila con el dominio definitivo, publica en Cloudflare Workers y verifica el sitio. El despliegue se hace solo desde ese workflow.

La rama release solo lleva versión, notas, documentación de publicación y correcciones necesarias para publicar. Los tags `v*` no se mueven ni se borran, y `0.0.0` no se publica.

## Skills

- Aplicá Superpowers según la fase, `gsap-core` y `gsap-scrolltrigger` al trabajar con movimiento, Webapp Testing para comprobar en navegador y Frontend Design, UI UX Pro Max o Impeccable solo en trabajo visual. Si una skill falta, aplicá sus prácticas y consultá documentación oficial.
