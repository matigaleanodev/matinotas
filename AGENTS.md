# Matinotas

Si el proyecto está en el workspace personal, leé primero su AGENTS.md y README.md. Mantené la planificación y las referencias privadas fuera de este repositorio.

## Desarrollo

- Usá Astro con salida estática, TypeScript estricto, Tailwind CSS mediante su plugin de Vite y npm con el lockfile versionado.
- Mantené las rutas en `src/pages/`, los layouts en `src/layouts/`, los estilos y tokens en `src/styles/` y los recursos importados en `src/assets/`.
- Agregá `src/components/` para bloques que se reutilicen y `src/content/` cuando se acuerde el contrato editorial. Separá datos y presentación.
- Usá HTML semántico, componentes Astro pequeños y CSS encapsulado cuando la composición lo requiera. Reservá JavaScript cliente para interacciones que lo necesiten.
- La navegación pública usa Portada y Notas. Las piezas comparten una colección editorial.
- Corré `npm run check` y `npm run build` antes de cerrar cambios. Respetá el flujo de integración del workspace.

## Motion Design

- Diseñá el movimiento junto con cada vista y bloque. Usá TypeScript y scripts nativos de Astro acotados al componente que los necesita. Usá GSAP para secuencias y ScrollTrigger para entradas en viewport o progreso vinculado al scroll.
- Conservá el orden de lectura, las posiciones finales y las dimensiones reservadas. Priorizá `transform` y `opacity`, desplazamientos discretos del papel y trazos SVG. Evitá pantallas de carga, bucles decorativos, arrastre sin función y alteraciones del scroll nativo.
- El HTML y CSS base deben mostrar todo el contenido. Respetá `prefers-reduced-motion` y mantené la lectura y las acciones aunque falle el script o falte una API.
- Usá variantes editoriales declarativas y validadas. Extraé tokens y presets cuando existan usos reales. Acotá selectores y revertí timelines, ScrollTriggers y listeners al desmontar o cambiar de contexto. Evaluá las transiciones de Astro con las rutas reales.

## Pruebas y herramientas

- Usá Vitest para esquemas, metadatos, relaciones, filtros, utilidades y lógica de movimiento. Corré `npm test`, `npm run test:watch` o `npm run test:coverage` según corresponda. Incorporá cobertura con cada funcionalidad comprobable.
- Usá Playwright para navegación, responsive, accesibilidad, recursos y comportamiento visual sobre la salida estática. Esperá estados observables, incluí movimiento reducido y lectura sin JavaScript, y fijá el estado de las capturas para regresión visual.
- Aplicá Superpowers según la fase. Usá Frontend Design, UI UX Pro Max o Impeccable según el trabajo visual, y Webapp Testing para comprobar comportamiento en navegador. Si están disponibles, usá `gsap-core` para tweens y medios, `gsap-scrolltrigger` para scroll, y Workspace Management para documentación privada. Consultá documentación oficial cuando falte una guía específica.
