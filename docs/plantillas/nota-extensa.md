---
titulo: Título de la nota
resumen: Una o dos líneas que invitan a leerla.
estado: borrador
# fecha: 2026-01-31   # obligatoria al publicar
tipo: proyecto
etiquetas: [proceso]
# relacionadas: [id-de-otra-nota-publicada]
recursos:
  - id: captura-principal
    tipo: imagen
    imagen: ./captura-principal.png
    alt: Qué muestra la imagen, para quien no la ve
    pie: Texto opcional bajo la imagen
    formato: captura
    anotaciones:
      - texto: Qué señala este comentario
        punto: { x: 0.5, y: 0.4 }
        lado: derecha
        flecha: curva
  - id: adhesiva-comentario
    tipo: adhesiva
    texto: Un comentario breve
    color: amarillo
    inclinacion: izquierda
    ancla: { recurso: captura-principal, posicion: abajo-derecha }
  - id: frase-central
    tipo: destacado
    texto: La idea que querés que se recuerde.
    tratamiento: marcador
---

Introducción: de qué trata la nota y por qué importa.

## Primer subtítulo

Texto de la sección.

[[recurso:captura-principal]]

[[recurso:adhesiva-comentario]]

## Segundo subtítulo

Más texto.

[[recurso:frase-central]]
