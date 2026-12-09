# Matinotas

Si el proyecto está en el workspace personal, leé primero su AGENTS.md y README.md. Mantené la planificación y las referencias privadas fuera de este repositorio.

## Desarrollo

- Usá Astro con salida estática, TypeScript estricto, Tailwind CSS mediante su plugin de Vite y npm con el lockfile versionado.
- Mantené las rutas en `src/pages/`, los layouts en `src/layouts/`, los estilos y tokens en `src/styles/` y los recursos importados en `src/assets/`.
- Agregá `src/components/` para bloques que se reutilicen y `src/content/` cuando se acuerde el contrato editorial. Separá datos y presentación.
- Usá HTML semántico, componentes Astro pequeños y CSS encapsulado cuando la composición lo requiera. Reservá JavaScript cliente para interacciones que lo necesiten.
- La navegación pública usa Portada y Notas. Las piezas comparten una colección editorial.
- Corré `npm run check` y `npm run build` antes de cerrar cambios. Respetá el flujo de integración del workspace.
