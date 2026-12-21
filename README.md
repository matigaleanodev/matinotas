<p align="center">
  <img src="src/assets/brand/favicon.svg" alt="" width="72" height="72">
</p>

<h1 align="center">Matinotas</h1>

<p align="center">
  Ideas, proyectos y otras cosas que vale la pena mirar de cerca.<br>
  <a href="https://notas.matiasgaleano.dev"><strong>notas.matiasgaleano.dev</strong></a>
</p>

<p align="center">
  <strong>Español</strong> · <a href="README.en.md">English</a>
</p>

![Portada de Matinotas: el nombre en grande con su subrayado, una nota adhesiva y la nota destacada sobre papel color crema](docs/imagenes/portada.jpg)

## Qué es esto

Matinotas es mi cuaderno. Ahí van las cosas que se me quedan dando vueltas: un proyecto antes de estar terminado, algo que aprendí descartando un diseño, una idea que apareció caminando.

No es un blog de tutoriales ni hace falta saber programar para leerlo. Quería un lugar donde contar cómo se piensan las cosas, con la letra a mano, las flechas y los márgenes garabateados que tendría un cuaderno de verdad.

Si querés leer, la puerta es [por acá](https://notas.matiasgaleano.dev). Si querés ver cómo está hecho, seguí bajando.

## Lo que vas a encontrar

- Una portada con las notas destacadas y recientes, y un listado con todas.
- Páginas de lectura que se acomodan al teléfono, a la tablet y al escritorio.
- Dibujos, notas adhesivas, subrayados y capturas comentadas a mano.
- Animaciones que acompañan la lectura y se apagan si tu sistema pide menos movimiento. Sin JavaScript, el contenido se lee igual.
- Un feed [RSS](https://notas.matiasgaleano.dev/rss.xml) y vistas previas prolijas al compartir un enlace.
- Nada de cuentas, cookies ni analítica.

![Una página de lectura: la captura de una portada descartada, con tres anotaciones a mano y flechas que señalan qué cambió](docs/imagenes/lectura.jpg)

## Cómo está hecho

[Astro](https://astro.build) genera un sitio completamente estático. El resto es TypeScript, [Tailwind CSS](https://tailwindcss.com) y [GSAP](https://gsap.com) para el movimiento, con [Vitest](https://vitest.dev) y [Playwright](https://playwright.dev) cuidando que nada se rompa. Se publica en [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) como un sitio de solo archivos estáticos: no hay servidor, base de datos ni código que corra en cada visita.

```mermaid
flowchart LR
  nota["Nota en Markdown<br/>con sus recursos"] --> astro["Astro<br/>valida y compila"]
  astro --> dist["Sitio estático"]
  dist --> worker["Cloudflare Workers"]
  worker --> sitio(["notas.matiasgaleano.dev"])
  gha["GitHub Actions"] -. "valida cada PR<br/>y publica desde main" .-> worker

  classDef papel fill:#f4f0e6,stroke:#77243b,color:#25211e
  classDef destino fill:#77243b,stroke:#77243b,color:#f4f0e6
  class nota,astro,dist,worker,gha papel
  class sitio destino
```

Cómo llegué a Astro y por qué el diseño fue primero lo cuento en [este post de mi blog](https://matiasgaleano.dev/blog/disenar-primero-programar-despues-mi-experiencia-con-astro).

## Abrirlo en tu máquina

Necesitás la versión de Node que indica [`.nvmrc`](.nvmrc).

```sh
git clone https://github.com/matigaleanodev/matinotas.git
cd matinotas
npm ci
npm run dev
```

El sitio queda en `http://localhost:4321`.

| Comando                  | Para qué                                                       |
| ------------------------ | -------------------------------------------------------------- |
| `npm run dev`            | Desarrollo, con vista previa de borradores en `/verificacion/` |
| `npm run build`          | Genera el sitio en `dist/`                                     |
| `npm run preview`        | Sirve ese resultado                                            |
| `npm run preview:worker` | Lo sirve como en producción, con sus cabeceras                 |
| `npm run lint`           | Revisa el código                                               |
| `npm run format`         | Aplica el formato (`format:check` solo lo comprueba)           |
| `npm run check`          | Tipos, esquemas y contenido                                    |
| `npm test`               | Pruebas unitarias (`test:coverage` suma la cobertura)          |
| `npm run test:e2e`       | Compila y prueba el sitio en un navegador                      |

Antes de la primera corrida de `test:e2e` hay que instalar el navegador con `npx playwright install chromium` (en Linux, `--with-deps` si faltan bibliotecas).

## Cómo se escribe una nota

Cada nota es un archivo Markdown en `src/content/notas/`. Arriba lleva sus datos (título, fecha, estado) y los recursos gráficos que usa; en el texto, una línea como `[[recurso:la-caminata]]` marca dónde va cada uno, y `==así==` subraya una frase.

Los recursos son un juego cerrado de piezas: imágenes con anotaciones y flechas, notas adhesivas, frases destacadas, dibujos manuscritos y composiciones. La nota elige cuáles y qué dicen; cómo se ven y cómo se mueven lo resuelve el sitio. Así cada página puede ser distinta sin dejar de parecer del mismo cuaderno. Solo lo marcado como publicado llega al sitio.

Para meterse en el detalle: [guía de contenido](docs/contenido.md), [arquitectura editorial](docs/arquitectura-editorial.md) y [producción](docs/produccion.md). Las reglas para contribuir están en [AGENTS.md](AGENTS.md).

## Autoría y licencias

Los textos, los dibujos, las capturas y el código de Matinotas son de Matías Galeano. El repositorio no declara una licencia de reutilización.

Las tipografías Instrument Serif y Caveat se distribuyen bajo [SIL Open Font License 1.1](src/assets/fonts/), y GSAP bajo su [licencia estándar](https://gsap.com/community/standard-license/).

---

<p align="center">
  Hecho por <strong>Matías Galeano</strong><br>
  <a href="https://matiasgaleano.dev">Portfolio</a> ·
  <a href="https://github.com/matigaleanodev">GitHub</a> ·
  <a href="https://www.linkedin.com/in/matigaleanodev/">LinkedIn</a>
</p>
