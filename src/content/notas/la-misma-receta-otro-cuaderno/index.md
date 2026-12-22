---
titulo: La misma receta, otro cuaderno
resumen: Llevar la identidad del cuaderno de cocina al resto de Foodly Notes.
estado: publicada
fecha: 2026-12-22
tipo: proyecto
etiquetas: [diseno]
recursos:
  - id: ingredientes-antes
    tipo: imagen
    imagen: ./ingredientes-antes.png
    formato: captura
    alt: Receta de Foodly Notes antes del cambio. Una barra de degradado verde brillante, y debajo, sobre fondo blanco, una hoja de cuaderno color crema con la lista de ingredientes de una salsa de maíz y aguacate, un margen rojo y agujeritos a la izquierda.
    pie: Antes.
    anotaciones:
      - texto: verde brillante sobre blanco
        punto: { x: 0.5, y: 0.05 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: dibujar
  - id: ingredientes-despues
    tipo: imagen
    imagen: ./ingredientes-despues.png
    formato: captura
    alt: La misma hoja de ingredientes después del cambio. La barra es verde oliva, el fondo es arena y la hoja de cuaderno es igual, ahora con el margen en rosa sandía y un borde fino.
    pie: Ahora.
    anotaciones:
      - texto: la misma hoja, con otro marco
        punto: { x: 0.985, y: 0.45 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: despues
  - id: hoja-ingredientes
    tipo: composicion
    variante: imagenes-en-pareja
    elementos: [ingredientes-antes, ingredientes-despues]
    movimiento: secuencia
  - id: paleta
    tipo: imagen
    imagen: ./paleta.png
    formato: boceto
    alt: Boceto de la paleta de Foodly Notes. Una barra dividida en tres partes, 60 % arena, 30 % verde oliva y 10 % rosa sandía, cada una con su código de color. Debajo, el verde de antes tachado.
    pie: La paleta, con las proporciones que busqué.
    anotaciones:
      - texto: el rosa lo sumé
        punto: { x: 0.93, y: 0.3 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: dibujar
  - id: pasos-antes
    tipo: imagen
    imagen: ./pasos-antes.png
    formato: captura
    alt: Pasos de preparación de la receta antes del cambio, numerados del 1 al 5 en círculos verdes sobre fondo blanco.
    pie: Antes.
    anotaciones:
      - texto: números verdes
        punto: { x: 0.07, y: 0.646 }
        lado: derecha
        movil: bajo-imagen
        flecha: ninguna
        movimiento: dibujar
  - id: pasos-despues
    tipo: imagen
    imagen: ./pasos-despues.png
    formato: captura
    alt: Los mismos pasos después del cambio, ahora con los números en círculos rosa sandía sobre fondo arena.
    pie: Ahora.
    anotaciones:
      - texto: ahora en rosa sandía
        punto: { x: 0.09, y: 0.683 }
        lado: derecha
        movil: bajo-imagen
        flecha: ninguna
        movimiento: despues
  - id: pasos
    tipo: composicion
    variante: imagenes-en-pareja
    elementos: [pasos-antes, pasos-despues]
    movimiento: secuencia
  - id: lista-antes
    tipo: imagen
    imagen: ./lista-antes.png
    formato: captura
    alt: La lista de compras de Foodly Notes antes del último ajuste. Sobre la barra verde oliva hay un botón de menú con borde y una línea clara que separa la barra del título «Lista de compras». Debajo, un papel con los ingredientes de una salsa de maíz y aguacate.
    pie: Antes del último ajuste.
    anotaciones:
      - texto: esta línea ya no está
        punto: { x: 0.5, y: 0.09 }
        lado: derecha
        movil: bajo-imagen
        flecha: recta
        movimiento: dibujar
      - texto: ni este borde
        punto: { x: 0.9, y: 0.045 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: despues
  - id: lista-despues
    tipo: imagen
    imagen: ./lista-despues.png
    formato: captura
    alt: La misma pantalla después del ajuste. La barra verde y el título forman una sola superficie, sin línea, y el botón de menú no tiene borde. La pestaña activa, Lista de compras, aparece en rosa sandía.
    pie: Después.
    anotaciones:
      - texto: la pestaña activa, también en rosa
        punto: { x: 0.9, y: 0.912 }
        lado: izquierda
        movil: sobre-imagen
        flecha: curva
        movimiento: despues
  - id: lista
    tipo: composicion
    variante: imagenes-en-pareja
    elementos: [lista-antes, lista-despues]
    movimiento: secuencia
---

Si abrís una receta en Foodly Notes, los ingredientes aparecen en una hoja de cuaderno: papel color crema, renglones, un margen rosa y unos agujeritos a la izquierda. Más abajo vienen los pasos.

Quería que la receta se pareciera a un cuaderno de cocina y no a cualquier otra pantalla.

La hoja ya estaba antes. Lo que cambié fue todo lo que la rodea.

[[recurso:hoja-ingredientes]]

Antes, la barra de arriba era un degradado de verde brillante y el fondo era blanco. Probé varias combinaciones y me quedé con un verde oliva, un fondo arena y un rosa sandía. Me parecieron colores muy apropiados para una aplicación de cocina. Quería aplicar la regla del 60-30-10 (un color que ocupa casi todo, otro que acompaña y un tercero apenas para destacar), pero sin seguirla de manera estricta, y por eso agregué el rosa sandía. La hoja de ingredientes sigue siendo la misma, pero ya no está sola sobre blanco.

[[recurso:paleta]]

El rosa sandía no formaba parte del diseño anterior: lo incorporé con la nueva paleta. En la primera versión del rediseño casi no aparecía, solo en una rayita arriba del título, en el borde de la pestaña activa y en el margen de la hoja. Después de revisar las pantallas decidí darle más protagonismo. Ahora está en los números de los pasos, que antes eran verdes, en el corazón con el que guardás la receta, en el botón que te lleva a ella desde la lista de compras y en la pestaña donde estás.

[[recurso:pasos]]

También saqué algunas cosas que había agregado y que no me terminaron de convencer: la línea que separaba la barra de arriba del título de cada pantalla y los bordes de algunos botones.

[[recurso:lista]]

Si buscabas una receta, la guardabas en favoritos y sus ingredientes aparecían en tu lista de compras, seguías haciendo lo mismo que antes.

La hoja de ingredientes tenía personalidad propia. ==Ahora también la tiene el resto de la aplicación==.
