---
titulo: Una playa nunca es la misma
resumen: Modo Playa cambia con el clima, pero no lo que te propone.
estado: publicada
fecha: 2026-12-22
tipo: idea
etiquetas: [diseno]
recursos:
  - id: boceto-manana
    tipo: imagen
    imagen: ./boceto-manana.png
    formato: boceto
    alt: Dibujo a mano de una playa a las 9:00, con sol y poco viento. Un sol amarillo con rayos sobre el horizonte, tres líneas de olas y una sombrilla amarilla sobre la arena. Debajo, la pregunta «¿toda la mañana en la playa?».
    pie: A las nueve, con sol.
    movimiento: girar-suave
  - id: boceto-viento
    tipo: imagen
    imagen: ./boceto-viento.png
    formato: boceto
    alt: Dibujo a mano de la misma playa a las 16:00, nublado y con viento. Una nube, líneas de viento que cruzan el cielo y la arena, y la sombrilla inclinada. Debajo, la pregunta «¿un lugar resguardado?».
    pie: A las cuatro.
  - id: destinos-noche
    tipo: imagen
    imagen: ./destinos-noche.png
    formato: ilustracion
    alt: Parte de la pantalla Destinos de Modo Playa, vista dentro de un teléfono ligeramente inclinado, con datos de ejemplo, a las 22:30 y con el tema oscuro. Una tarjeta azul dice «Noche costera», 18 grados, viento de 9 kilómetros por hora y hora local 22:30. Debajo, el pronóstico de hoy y de mañana y el comienzo de las tarjetas de amanecer y atardecer.
    pie: Destinos de noche, con el tema oscuro del teléfono (datos de ejemplo).
    anotaciones:
      - texto: de noche, cambia el nombre del clima y el fondo
        punto: { x: 0.467, y: 0.303 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: dibujar
      - texto: el viento aparece, pero como un dato
        punto: { x: 0.451, y: 0.491 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: despues
    movimiento: girar-suave
  - id: boceto-atardecer
    tipo: imagen
    imagen: ./boceto-atardecer.png
    formato: boceto
    alt: Dibujo a mano de la misma playa a las 20:00. Un sol amarillo que se hunde en el horizonte y dos personas caminando por la orilla. Debajo, la pregunta «¿una caminata?».
    pie: Cuando baja el sol.
  - id: boceto-lluvia
    tipo: imagen
    imagen: ./boceto-lluvia.png
    formato: boceto
    alt: Dibujo a mano de la misma playa a las 11:00, con lluvia. Una nube con gotas que caen sobre el mar y una sombrilla cerrada sobre la arena. Debajo, la pregunta «¿esperar a que mejore?».
    pie: Con lluvia.
    movimiento: girar-suave
  - id: boceto-pantalla
    tipo: imagen
    imagen: ./boceto-pantalla.png
    formato: boceto
    alt: Boceto a mano de una pantalla de teléfono con el título «Villa Gesell · 16:00». Una tarjeta con tres renglones señalada como «lo que ya muestra hoy» y, debajo, una tarjeta amarilla con borde punteado que dice «Con este viento, ¿un lugar resguardado?», señalada como «esto es lo que todavía no existe».
    pie: Cómo podría verse una sugerencia. Es un boceto, no una función.
    movimiento: girar-suave
  - id: la-idea
    tipo: adhesiva
    texto: ¿Y si la lluvia cambiara lo que te propone?
    color: amarillo
    tamano: medio
    tipografia: manuscrita
    inclinacion: derecha
    intencion: idea
    ancla: { recurso: destinos-noche, posicion: arriba-izquierda }
    movimiento: asentar
  - id: captura-con-idea
    tipo: composicion
    variante: captura-con-adhesiva
    elementos: [destinos-noche, la-idea]
  - id: viento-y-atardecer
    tipo: composicion
    variante: imagenes-en-pareja
    elementos: [boceto-viento, boceto-atardecer]
    movimiento: secuencia
  - id: lo-que-me-interesa
    tipo: destacado
    texto: Lo primero es lindo. Lo segundo es lo que me interesa probar.
    tratamiento: manuscrito
    centrado: true
    movimiento: marcar
---

Modo Playa es, hoy, un catálogo de alojamientos en Villa Gesell, Mar de las Pampas y Mar Azul. Además, cuenta con información útil sobre cada uno de esos destinos.

Ponele que mañana te levantás temprano y abrís Modo Playa para ver cómo está el día en Villa Gesell. Hay sol, todavía no hace demasiado calor y tenés toda la mañana por delante.

[[recurso:boceto-manana]]

Ahora imaginá que la abrís a las cuatro de la tarde. Villa Gesell sigue estando en el mismo lugar, pero ==vos no necesariamente estás buscando lo mismo==.

¿Y si está nublado? ¿Si empieza a soplar viento? ¿Si ya está por bajar el sol?

Hoy, en la sección Destinos, Modo Playa ya muestra cosas de ese estilo: la temperatura, el viento, el pronóstico de hoy y de mañana, y a qué hora sale y se pone el sol. También cambia de aspecto. Según haya sol, nubes, lluvia o ya sea de noche, el fondo y el nombre del clima son otros.

[[recurso:captura-con-idea]]

Hace unos días se me ocurrió que podría aprovechar mejor esas diferencias. En vez de mostrarte siempre la misma información, podría sugerirte algo distinto según el momento en que la abras.

No tendría que empezar de cero. La aplicación ya cuenta con buena parte de esa información: la hora del lugar, cuánto viento hay, cómo está el cielo, cuándo se pone el sol y qué puntos de interés tiene cada destino, algunos de ellos playas.

Con eso, quizás podría ocurrir algo así. Si el viento está fuerte, pensar en un lugar resguardado. Si ya está por bajar el sol, proponerte una caminata.

[[recurso:viento-y-atardecer]]

Y si llueve por la mañana, pero el pronóstico anuncia que va a despejar por la tarde, sugerirte salir más tarde.

[[recurso:boceto-lluvia]]

¿Cómo se vería? Quizás como ==una frase corta==, en el lugar donde hoy aparece el clima.

[[recurso:boceto-pantalla]]

Pero hay una diferencia entre cambiar el color de la aplicación porque llueve y hacer que la lluvia cambie lo que te propone hacer.

[[recurso:lo-que-me-interesa]]

Por ahora es una idea. Todavía tengo que volver a mirar Modo Playa antes de decidir qué hacer con ella.
