# Campo Coulomb

Proyecto final de Mecánica y Electromagnetismo, tercer parcial.

**Integrantes:** Francisco Jorel Garcia Luna y Malagon Granados Rene Alejandro · **Grupo:** 2CM3.

Simulador de cargas puntuales fijas en el vacío. Calcula las fuerzas sobre una carga seleccionada y el campo resultante en puntos definidos por el usuario.

## Instalación y ejecución

Abre `index.html` en un navegador moderno. Desde la portada, consulta el índice de teoría o pulsa **Abrir simulador**. Conserva `simulador.html`, `portada.css`, `style.css`, `app.js` y `physics.js` junto al archivo HTML. El simulador usa HTML, CSS, JavaScript y Canvas 2D, sin dependencias de ejecución ni conexión a internet.

## Índice de la guía

Los cinco enlaces del índice enlazan a cargas puntuales, ley de Coulomb, campo eléctrico, superposición y un ejemplo resuelto. En el último apartado, **Probar este ejemplo** abre el caso de atracción en 1D. Desde el simulador puedes seleccionar **Volver al índice**.

## Uso

1. Elige **Atracción en 1D** para trabajar sobre el eje x, o **Fuerzas en 2D** o **Campo en tres puntos** para trabajar en el plano xy. Cada botón carga los datos del ejemplo.
2. Escribe la carga con signo en microculombios (µC) y la posición en metros (m). Introduce al menos dos cargas en 1D o tres en 2D.
3. Selecciona la carga objetivo y define al menos tres puntos de campo. Usa **+ Carga** o **+ Punto** si necesitas añadir más.
4. Arrastra las cargas o los puntos en la gráfica para cambiar su posición. Los resultados se actualizan al moverlos o editar datos válidos. También puedes pulsar **Calcular**. Las tablas muestran distancias en m, fuerzas en N y campos en N/C. En 2D, los ángulos se miden en sentido antihorario desde +x. El anillo identifica la carga objetivo.
5. Activa **Fuerzas** y **Campo** para elegir qué flechas aparecen en el plano. Cada grupo usa su propia escala de dibujo. Usa la rueda o los botones **+** y **−** para cambiar el zoom, arrastra el fondo para recorrer el plano y pulsa **Restablecer vista** para recuperar el encuadre.

## Ejemplo reproducible

Selecciona **Atracción en 1D**. La carga q1 = +2 µC está en x = 0 m y q2 = −3 µC en x = 2 m. Sobre q1 actúa una fuerza de 0.013485 N hacia +x. Los otros botones cargan dos pruebas: **Fuerzas en 2D** y **Campo en tres puntos**.

El programa convierte µC a C y usa k = 8.99 × 10⁹ N·m²/C². El campo de cada carga se añade vectorialmente. En la fuerza sobre la carga objetivo se excluye su propia contribución. El modelo es electrostático y puntual.

## Referencias y herramientas

- Consigna de Mecánica y Electromagnetismo, tercer parcial.
- [PhET, Cargas y campos](https://phet.colorado.edu/es/simulations/charges-and-fields), referencia para visualizar el campo con flechas.
- [Falstad, Electrostatics Applet Directions](https://com.falstad.com/emstatic/directions.html), referencia para los modos de visualización.
- Codex se usó para buscar referencias, escribir y verificar el código, y preparar el reporte. Chrome se usó para verificar la interfaz y tomar las capturas del reporte. ReportLab se usó para componer el reporte.
