---
titulo: Daywave, una canción al día
resumen: Una canción compartida cada día, acompañada por unas líneas que invitan a escucharla.
estado: publicada
prueba: true
fecha: 2026-01-02
actualizada: 2026-01-03
tipo: proyecto
etiquetas: [musica, proceso, muestra]
relacionadas: [muestra-reflexion-breve]
destacada: true
portada:
  imagen: ./captura-hoy.png
  alt: Pantalla principal del sitio público de Daywave, con el titular «Una canción compartida cada día»
recursos:
  - id: captura-hoy
    tipo: imagen
    imagen: ./captura-hoy.png
    alt: Pantalla principal del sitio público de Daywave, con el titular «Una canción compartida cada día»
    pie: Captura del sitio público de Daywave del 10 de diciembre de 2026, usada como contenido de muestra.
    formato: captura
    anotaciones:
      - texto: el mensaje central
        punto: { x: 0.35, y: 0.3 }
        lado: derecha
        flecha: curva
        movil: bajo-imagen
        movimiento: dibujar
  - id: adhesiva-escucha
    tipo: adhesiva
    texto: una nota para escuchar
    color: amarillo
    inclinacion: izquierda
    intencion: comentario
    ancla: { recurso: captura-hoy, posicion: abajo-derecha }
    movimiento: asentar
  - id: captura-con-nota
    tipo: composicion
    variante: captura-con-adhesiva
    elementos: [captura-hoy, adhesiva-escucha]
    movimiento: secuencia
  - id: captura-historial
    tipo: imagen
    imagen: ./captura-historial.png
    alt: Imagen de prueba que representa el historial de canciones anteriores
    pie: Imagen de prueba que sustituye a la captura real del historial.
    formato: captura
  - id: frase-central
    tipo: destacado
    texto: Una sola canción deja espacio para escuchar.
    tratamiento: marcador
    movimiento: marcar
---

_Muestra de prueba para validar la arquitectura editorial. No es contenido de lanzamiento._

Daywave propone una forma simple de descubrir música: abrir el sitio y encontrarse con una sola canción. La selección cambia cada día. Al lado del tema, unas pocas líneas dan un punto de entrada a la escucha.

## Una canción por día

La propuesta se entiende primero por lo que muestra: un titular claro y una frase breve que presenta la propuesta.

[[recurso:captura-con-nota]]

## El historial

En el historial se pueden recuperar canciones anteriores. La visita puede durar lo que lleva leer la nota o seguir en Spotify.

[[recurso:captura-historial]]

[[recurso:frase-central]]

Esta nota combina texto, subtítulos, capturas con pie, una adhesiva, una anotación asociada a una captura y una relación con otra nota, todo desde un único archivo.
