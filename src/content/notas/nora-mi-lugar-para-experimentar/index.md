---
titulo: Nora, mi lugar para experimentar
resumen: Nora sirve para trabajar, pero sobre todo es un lugar para probar herramientas nuevas.
estado: publicada
fecha: 2026-12-22
tipo: proyecto
etiquetas: [proceso]
recursos:
  - id: dos-caminos
    tipo: imagen
    imagen: ./dos-caminos.png
    formato: boceto
    alt: Dibujo a mano de un tablero con cuatro tarjetas colgadas de hilos rojos que salen de una nota amarilla con la pregunta «¿Y si pruebo otro camino?». Las dos primeras están tachadas con una cruz, la de React Native, con la nota «prefiero la forma de trabajar de Angular», y la de Flutter, con «me dio dolores de cabeza». Las otras dos son la de Ionic, con «el que venía usando», y la de Angular Native, con «el que quiero probar».
    pie: Los caminos que tuve sobre la mesa.
    movimiento: girar-suave
  - id: pantalla
    tipo: imagen
    imagen: ./pantalla.png
    formato: ilustracion
    alt: La pantalla «Detalle del presupuesto» de Nora, vista dentro de un teléfono ligeramente inclinado, con datos ficticios. Muestra el cliente y la dirección, los materiales y la mano de obra con sus subtotales, el total de 318.700 pesos y el botón verde «Compartir PDF».
    pie: La pantalla del presupuesto, con los mismos datos de ejemplo.
    anotaciones:
      - texto: acá armo el presupuesto
        punto: { x: 0.43, y: 0.295 }
        lado: izquierda
        movil: bajo-imagen
        flecha: curva
        movimiento: dibujar
      - texto: y desde acá lo comparto
        punto: { x: 0.82, y: 0.903 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: despues
    movimiento: girar-suave
  - id: presupuesto
    tipo: imagen
    imagen: ./presupuesto.png
    formato: captura
    alt: Presupuesto de ejemplo en PDF, con datos ficticios, generado por Nora. Arriba están el nombre de quien lo hace y el número P-014; después, el cliente y el lugar del trabajo. Sigue una tabla de materiales, otra de mano de obra y un total de 318.700 pesos. En la esquina inferior derecha, un sello verde con el logo de Nora y el texto «Presupuesto aprobado», que sobresale del papel.
    pie: Un presupuesto de ejemplo, con datos ficticios, generado por la aplicación.
    anotaciones:
      - texto: quería probar cómo se guardan los datos en el teléfono
        punto: { x: 0.82, y: 0.3 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: dibujar
      - texto: y cómo se genera un archivo sin internet
        punto: { x: 0.93, y: 0.8 }
        lado: derecha
        movil: bajo-imagen
        flecha: curva
        movimiento: despues
    movimiento: girar-suave
  - id: sin-internet
    tipo: adhesiva
    texto: El PDF se genera en el teléfono, sin cuenta y sin internet.
    color: amarillo
    tamano: medio
    tipografia: manuscrita
    inclinacion: derecha
    intencion: aclaracion
    ancla: { recurso: presupuesto, posicion: arriba-derecha }
    movimiento: asentar
  - id: presupuesto-con-aclaracion
    tipo: composicion
    variante: captura-con-adhesiva
    elementos: [presupuesto, sin-internet]
  - id: algo-real
    tipo: destacado
    texto: Prefiero aprender con algo que pueda servirle a alguien.
    tratamiento: manuscrito
    centrado: true
    movimiento: marcar
  - id: backend
    tipo: imagen
    imagen: ./backend.png
    formato: boceto
    alt: Dibujo a mano de un teléfono con la palabra «Nora» y la nota «hoy, copia de seguridad local». Una flecha punteada va del teléfono a una nube con la pregunta «¿copia en la nube?», y otra de la nube a un segundo teléfono con la pregunta «¿mis datos en otro teléfono?». A la derecha, bajo el título «dos cosas para probar», el logo de Rust con la pregunta «¿Rust para un posible backend?» y el de AWS Amplify con la pregunta «¿Amplify para integrarlo y desplegarlo?».
    pie: Ideas abiertas, no decisiones.
    movimiento: girar-suave
  - id: todavia-no
    tipo: adhesiva
    texto: Todavía no es una decisión. Es algo para probar.
    color: salvia
    tamano: medio
    tipografia: manuscrita
    inclinacion: izquierda
    intencion: pausa
    ancla: { recurso: backend, posicion: arriba-izquierda }
    movimiento: asentar
  - id: backend-con-pausa
    tipo: composicion
    variante: captura-con-adhesiva
    elementos: [backend, todavia-no]
---

Nora es una aplicación para organizar clientes, armar presupuestos y llevar una agenda de visitas. Está pensada para alguien que trabaja por su cuenta y necesita tener esas cosas a mano en el teléfono.

Pero la empecé por otro motivo: ==quería un lugar para experimentar==.

Hasta ahora venía haciendo mis aplicaciones móviles con Ionic. Con Ionic, la aplicación se arma con tecnología web y vive adentro del teléfono. Nora me pareció una buena oportunidad para probar Angular Native: sigo escribiendo Angular, pero las pantallas se dibujan con los elementos propios del teléfono.

[[recurso:dos-caminos]]

Son caminos distintos para llegar a una aplicación, y quería recorrer el de Angular Native para ver qué cambiaba.

Podría haber probado Angular Native con una aplicación descartable, de esas en las que apretás un botón para ver si funciona. Habría aprendido algunas cosas, seguramente. Pero tarde o temprano iba a tener que probar qué pasa cuando guardás información, cuando generás un archivo o cuando querés que el teléfono te recuerde una visita que tenés mañana.

[[recurso:algo-real]]

Por eso Nora hace cosas de verdad. Guarda clientes con sus direcciones, arma presupuestos con materiales y mano de obra, tiene una agenda de visitas que avisa desde el teléfono y convierte cada presupuesto en un PDF para compartir. Cada una de esas funciones es también una pregunta que quería responderme.

[[recurso:pantalla]]

Con esos datos, Nora arma el PDF.

[[recurso:presupuesto-con-aclaracion]]

Hoy Nora funciona sin servidor: todo queda en el teléfono, sin cuenta y sin conexión. Ya permite hacer copias de seguridad locales, en un archivo que se guarda y se puede restaurar. Lo que todavía no existe es una copia en la nube, ni la posibilidad de recuperar los datos desde otro dispositivo.

Eso me da ganas de seguir experimentando, con dos cosas distintas. Una es probar Rust como lenguaje para un posible backend. La otra es explorar AWS Amplify, para ver si podría simplificar cómo se integra y se despliega. No sé si irían juntas ni si funcionarían bien: ninguna está decidida ni validada.

[[recurso:backend-con-pausa]]

Son ideas, no decisiones, y nada de esto existe todavía en Nora. Me gusta pensar que, si en algún momento dejo de experimentar, igual me puedo quedar con una aplicación que le sirva a alguien.
