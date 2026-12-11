---
titulo: Catálogo de recursos gráficos
resumen: Muestra de prueba con todas las variantes de los componentes gráficos.
estado: publicada
prueba: true
fecha: 2026-01-04
tipo: experimento
etiquetas: [diseno, muestra]
recursos:
  - id: captura-lateral
    tipo: imagen
    imagen: ./captura-hoy.png
    alt: Pantalla principal de un sitio de prueba, con un titular y una frase breve
    pie: Captura con comentarios al margen derecho y al izquierdo.
    formato: captura
    movimiento: girar-suave
    anotaciones:
      - texto: el titular dice de qué se trata todo
        punto: { x: 0.35, y: 0.3 }
        lado: derecha
        flecha: curva
        movimiento: dibujar
      - texto: una segunda idea, cerca de la primera, para comprobar que no se pisan
        punto: { x: 0.5, y: 0.34 }
        lado: derecha
        flecha: recta
        variante: marcador
        movimiento: dibujar
      - texto: el lado izquierdo también sirve
        punto: { x: 0.2, y: 0.7 }
        lado: izquierda
        flecha: curva
        movimiento: despues
  - id: foto-vertical
    tipo: imagen
    imagen: ./boceto.png
    alt: Imagen de prueba que representa una fotografía
    pie: Fotografía con un comentario arriba y otro abajo.
    formato: fotografia
    anotaciones:
      - texto: arriba, con la flecha hacia abajo
        punto: { x: 0.6, y: 0.4 }
        lado: arriba
        movil: sobre-imagen
        flecha: recta
        movimiento: dibujar
      - texto: abajo, sin flecha
        punto: { x: 0.3, y: 0.7 }
        lado: abajo
        movil: bajo-imagen
        flecha: ninguna
  - id: dibujo
    tipo: imagen
    imagen: ./boceto.png
    alt: Imagen de prueba que representa un dibujo
    pie: Ilustración sobre papel de color.
    formato: ilustracion
    movimiento: girar-suave
  - id: boceto-suelto
    tipo: imagen
    imagen: ./boceto.png
    alt: Imagen de prueba que representa un boceto
    pie: Boceto sin marco.
    formato: boceto
  - id: adhesiva-comentario
    tipo: adhesiva
    texto: un comentario con cinta
    color: amarillo
    inclinacion: izquierda
    intencion: comentario
    movimiento: asentar
  - id: adhesiva-aclaracion
    tipo: adhesiva
    texto: una aclaración con chinche
    color: rosa
    inclinacion: derecha
    tamano: chico
    intencion: aclaracion
    movimiento: asentar
  - id: adhesiva-pausa
    tipo: adhesiva
    texto: Una pausa antes de seguir
    color: salvia
    tipografia: impresa
    intencion: pausa
  - id: adhesiva-idea
    tipo: adhesiva
    texto: ¿y si probamos otra cosa?
    color: amarillo
    inclinacion: derecha
    intencion: idea
  - id: marcado
    tipo: destacado
    texto: Una frase que merece quedar subrayada.
    tratamiento: marcador
    movimiento: marcar
  - id: recortado
    tipo: destacado
    texto: Otra frase, ahora sobre un recorte de papel.
    tratamiento: recorte
    movimiento: marcar
  - id: frase-a-mano
    tipo: destacado
    texto: Una frase escrita a mano, fuera del renglón.
    tratamiento: manuscrito
    movimiento: marcar
  - id: frase-rodeada
    tipo: destacado
    texto: La 001.
    tratamiento: rodeado
    rodea: '001'
    movimiento: marcar
  - id: adhesiva-margen-derecho
    tipo: adhesiva
    texto: al margen, junto al párrafo
    color: salvia
    inclinacion: izquierda
    lugar: margen-derecho
    movimiento: asentar
  - id: adhesiva-margen-izquierdo
    tipo: adhesiva
    texto: del otro lado
    color: rosa
    inclinacion: derecha
    lugar: margen-izquierdo
  - id: dibujo-disco
    tipo: dibujo
    dibujo: disco
    descripcion: Dibujo de muestra de un disco con el número 001 y tres flechas rotuladas.
    rotulos: ['001', 'un rótulo', 'otro rótulo', 'el último rótulo']
    pie: Un dibujo del catálogo con pie (muestra).
    movimiento: construir
  - id: dibujo-caminata
    tipo: dibujo
    dibujo: caminata
    descripcion: Dibujo de muestra de una caminata con una pausa en una esquina.
    rotulos: ['salida', 'la pausa', 'vuelta']
    movimiento: recorrer
  - id: dibujo-subrayado
    tipo: dibujo
    dibujo: subrayado-bicolor
    descripcion: Dibujo de muestra del subrayado bicolor, sin rótulos.
  - id: dibujo-descartes
    tipo: dibujo
    dibujo: descartes
    descripcion: Dibujo de muestra de tres hojas tachadas.
    rotulos: ['a', 'b', 'c', 'una guía']
    movimiento: construir
  - id: captura-pareja-a
    tipo: imagen
    imagen: ./captura-hoy.png
    alt: Pantalla principal de un sitio de prueba
    pie: Primera de la pareja.
    formato: captura
    anotaciones:
      - texto: en pareja, el comentario baja
        punto: { x: 0.4, y: 0.5 }
        lado: derecha
        movil: bajo-imagen
  - id: captura-pareja-b
    tipo: imagen
    imagen: ./captura-historial.png
    alt: Imagen de prueba que representa un historial
    pie: Segunda de la pareja.
    formato: captura
  - id: pareja
    tipo: composicion
    variante: imagenes-en-pareja
    elementos: [captura-pareja-a, captura-pareja-b]
    movimiento: secuencia
  - id: captura-historial
    tipo: imagen
    imagen: ./captura-historial.png
    alt: Imagen de prueba que representa un historial de canciones
    pie: Captura con una adhesiva superpuesta.
    formato: captura
  - id: adhesiva-superpuesta
    tipo: adhesiva
    texto: arriba a la izquierda
    color: rosa
    inclinacion: izquierda
    ancla: { recurso: captura-historial, posicion: arriba-izquierda }
  - id: captura-con-adhesiva
    tipo: composicion
    variante: captura-con-adhesiva
    elementos: [captura-historial, adhesiva-superpuesta]
    movimiento: secuencia
---

_Muestra de prueba para revisar los componentes gráficos. No es contenido de lanzamiento._

Primero una captura con comentarios al margen: dos en el mismo lado se apilan y uno sale por la izquierda.

[[recurso:captura-lateral]]

Después una fotografía con un comentario arriba y otro abajo.

[[recurso:foto-vertical]]

## Papeles y notas

[[recurso:dibujo]]

[[recurso:boceto-suelto]]

[[recurso:adhesiva-comentario]]

[[recurso:adhesiva-aclaracion]]

[[recurso:adhesiva-pausa]]

[[recurso:adhesiva-idea]]

## Frases destacadas

[[recurso:marcado]]

[[recurso:recortado]]

[[recurso:frase-a-mano]]

Un párrafo con ==un fragmento subrayado== y otro ==que sigue en el renglón de abajo cuando la columna es angosta==.

[[recurso:frase-rodeada]]

## Al margen

[[recurso:adhesiva-margen-derecho]]

En escritorio ancho la adhesiva sale al margen derecho, junto a este párrafo. En pantallas más angostas queda en la columna, alineada a la derecha.

[[recurso:adhesiva-margen-izquierdo]]

Y esta otra sale por la izquierda, sin movimiento declarado.

## Dibujos

[[recurso:dibujo-disco]]

[[recurso:dibujo-caminata]]

[[recurso:dibujo-subrayado]]

[[recurso:dibujo-descartes]]

## Composiciones

[[recurso:pareja]]

Texto entre composiciones para comprobar el ritmo de lectura.

[[recurso:captura-con-adhesiva]]

Fin de la muestra.
