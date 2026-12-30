# Metro Ciudad de México

[Presentación en tres idiomas y videos](https://bsenzio.github.io/metro-cdmx-simulador/metrosimcdmx/) · [Windows x64](https://github.com/Bsenzio/metro-cdmx-simulador/releases/download/v0.4.0/Metro-CDMX-Windows-x64.zip) · [**Jugar en el navegador**](https://bsenzio.github.io/metro-cdmx-simulador/) · [Red y datos](datos/) · [Procedencia de los recursos](FUENTES.md)

Conduce en las 12 líneas de la red. Elige dos estaciones de la misma línea, el sentido y la hora. Tu objetivo es dejar a cada pasajero en su destino, respetar los límites y frenar junto a la marca del andén.

![Vista de andén dentro del simulador](capturas/anden.jpg)

## Dos modos y un álbum

- **Conducir** permite elegir estaciones, hora y línea. La carga a bordo se compara con las plazas del tren. El menú de pausa muestra carros, longitud, asientos y aforo. Para ahorrar memoria se dibuja una muestra de la gente de pie. Las poses de los viajeros sentados se adaptan a las filas de butacas.
- **Control Central** combina la línea seleccionada y otras dos. Regula doce trenes, atiende avisos y decide dónde retener un tren o cuándo autorizar su salida. Un turno dura 112 segundos. Tienes 22 segundos por incidente. Dos avisos vencidos provocan el cierre anticipado del turno. La sala animada muestra a 14 operadores ficticios trabajando entre pantallas. El botón **Ver ilustración** permite volver a la imagen original. La rueda de prensa es ficticia. La simulación está acelerada y simplificada para jugar.
- **Historias** reúne 163 notas con enlaces de lectura, las fechas de inauguración por línea y 24 postales de la Línea 2 y 171 vistas de andén de las demás líneas. También puedes abrir la ficha de la estación desde la pausa.

## TV Andén

Pulsa **B** o elige **TV Andén** desde la pausa para ampliar la noticia de la televisión. Las pantallas alternan cien notas de ficción con diez animaciones. Al iniciar el viaje se barajan tanto los temas como los titulares. Cada noticia dura 16 segundos de juego. La televisión del tren usa los mismos fotogramas vectoriales que los GIF del visor para mantener el movimiento sincronizado con el reloj del juego.

## La bocina del vendedor

En **Voz y avisos** se puede elegir un audio propio para la bocina del vendedor. Se escucha un máximo de ocho segundos cuando sube y se detiene al anunciar la estación. El archivo sólo se usa en esa sesión. Si se deja en blanco, el vendedor pregona sus productos con las voces del sistema. Sube al carro 1 al comienzo del recorrido y vuelve a aparecer cada cuatro paradas, en otro carro, si queda cupo.

## Primer viaje

Prueba **Línea 2 · Bellas Artes → Allende · 08:00**. Es un tramo corto. Si solo quieres ver el recorrido, elige **Automática** y pulsa **T** para acelerar el reloj.

1. En **Cabina**, abre con **E**, espera a que termine el intercambio y vuelve a pulsar **E**.
2. Espera la señal verde. Confirma con **Q** y pulsa **W** varias veces hasta alcanzar la tracción deseada. La palanca conserva su posición.
3. Pasa a **N** para rodar por inercia. Frena con **S** y ajusta por puntos para seguir la velocidad objetivo.
4. Detente a menos de 1.5 m de la marca. Si la rebasas, detén el tren y usa **Q** para corregir la posición. Abre y cierra las puertas en destino para completar el servicio.

![Vista de conducción dentro del simulador](capturas/cabina.jpg)

| Mando | Tecla | Función |
|---|---|---|
| Tracción | W o ↑ | Sube un punto, hasta P5 |
| Freno | S o ↓ | Baja un punto, hasta B7 |
| Neutro | N | Quita tracción o freno. Tras una emergencia rearma en reposo |
| Emergencia | Espacio | Aplica el freno de emergencia |
| Puertas | E | Abre o cierra cuando lo permite el intercambio |
| Salida | Q | Confirma la señal o corrige una parada rebasada |
| Bocina | H | Hace sonar el aviso |
| Automático | A | Alterna la conducción automática y la intervención manual |
| Cámara | C y V | Cambia a la siguiente vista o elige las cámaras activas |
| Carro | J y K | Recorre los vagones en vista interior, lateral o de tercera persona |
| Indicadores | I | Oculta o restaura el tablero superpuesto |
| Itinerario | M | Consulta horarios y correspondencias |
| Reloj | T | Alterna entre 1×, 2×, 4× y 8× |
| Pantalla y pausa | F / Esc o P | Pantalla completa y menú de pausa |

El modo **Asistida** usa W y S sostenidas, con frenado de aproximación y una tolerancia de 3.25 m. En pantalla táctil puedes usar los botones y la palanca deslizante. Arrastra la vista para mirar alrededor. En pausa puedes activar de nuevo el cambio de cámara automático.

Cada llegada vale hasta 100 puntos. Se reparten 40 por puntualidad, 35 por precisión y 25 por conducción. Las intervenciones de seguridad restan puntos. La mejor marca se guarda en el navegador para cada línea, tramo y hora.

## Andenes de toda la red · 0.4

[Atlas visual con las 171 capturas, fotografías y videos](https://bsenzio.github.io/metro-cdmx-simulador/atlas.html)

[Visita Candelaria en la Línea 1](https://bsenzio.github.io/metro-cdmx-simulador/?linea=1&estacion=Candelaria) o [Canal de San Juan en la Línea A](https://bsenzio.github.io/metro-cdmx-simulador/?linea=A&estacion=Canal%20de%20San%20Juan). En **Historias** puedes comparar el juego con la fotografía y abrir el recorrido de la línea.

![Llegada a Cuauhtémoc](capturas/linea1-cuauhtemoc.jpg)

- Las 171 paradas de las otras once líneas se suman a las 24 de la Línea 2. Se cuentan los transbordos por línea. Las cubiertas, los soportes, la iluminación y los detalles de cada módulo siguen las [fichas de referencia](REFERENCIAS.md).
- En 29 paradas con andén central, la contravía se separa, la gente espera a la izquierda del conductor y las puertas se abren de ese lado. Los trenes con andén lateral abren a la derecha. Las terminales con tres o más vías y las conexiones se simplifican.
- Los once [proyectos nuevos y el original de la Línea 2](https://github.com/Bsenzio/metro-cdmx-simulador/releases/download/v0.4.0/Metro-Red-Blender.zip) se pueden editar en Blender. En los nuevos, cada cuadro de la línea de tiempo selecciona la cámara de una estación en orden de recorrido. Las vías y el equipamiento de referencia de la maqueta se reemplazan en el juego por piezas interactivas.
- Para regenerar una línea desde la raíz, ejecuta `blender -b --factory-startup --python-exit-code 1 -P modelos/red.py -- 1` con Blender 3.3. Sustituye el último argumento por el número o letra de la línea. Los parámetros están en `modelos/fichas.json`. El proyecto se guarda en `work/lineas`, los módulos en `assets/red` y el índice del juego en `datos/arquitectura.js`. La Línea 2 conserva su propio generador en `modelos/linea2.py`.

## A bordo y en los andenes · 0.4

![Pasajeros en el vagón de la Línea 1](capturas/agarres.jpg)

- Los 31 personajes usan ahora esqueletos con ciclos de marcha de 32 cuadros. El avance del pie se ajusta a la distancia que camina la persona. Quince personajes tienen además poses para sujetarse a postes, anillas o barras altas con la mano izquierda o derecha. Las posiciones se calculan con la misma geometría que dibuja los pasamanos.
- Los cristales dejan ver a las personas en los carros cercanos. Las hojas de las puertas se mueven por separado y los pasajeros caminan hasta el interior. Al subir la ocupación se dibuja una muestra mayor de viajeros de pie. El cambio de la figura de andén a la de interior es una aproximación, sin seguimiento de cada identidad.
- El tráfico combina ocho modelos de vehículos con trayectorias, colores y velocidades variables en tramos al aire libre. La sala de Delicias usa un ciclo animado de ocho segundos con los operadores y los tableros. El tablero interactivo de la partida funciona de manera independiente.
- Abre la pausa con **P** o **Esc**. Las diez opciones tienen viñetas. La de **Historia** cambia según la parada. En **Cámaras** puedes ver las nueve vistas, elegir un carro y configurar cuáles alternar. También hay cuatro viñetas en la pausa de Control Central. En la portada, el botón del café ofrece donativos opcionales de $20, $40, $100, $200 u otra cantidad entera en pesos mexicanos.
- Para regenerar los esqueletos, ejecuta `python modelos/marcha.py` desde la raíz con NumPy instalado. La verificación de contacto se ejecuta con `python modelos/verificar_marcha.py`. El código de la sala animada está en [modelos/sala.js](modelos/sala.js).

## Novedades de la versión 0.3

![Interior de vagón](capturas/vagon.jpg)

Las nueve vistas incluyen cabina, andén, exterior, vía libre, vagón, ventanilla, andén lateral, estación y tercera persona. Para girar la cámara orbital, arrastra la escena. Usa la rueda o los botones para ajustar el zoom. En el menú de cámaras puedes desmarcar vistas del ciclo. La cámara fija sigue al tren fuera de la estación.

- La Línea 2 introdujo los módulos de Blender, el tráfico de superficie, los vendedores y los caminantes. La distribución de los trenes clásicos, mixtos y modernos es una elección visual. Los acabados y recorridos no son réplicas milimétricas.
- Los 163 nombres de estación tienen pictogramas propios. Elige fecha y clima en el menú. En automático se simula la temporada mediante la fecha, sin consultar el pronóstico. La lluvia en tramos abiertos reduce la tracción y el frenado de servicio.
- Los avisos dan preferencia a una voz femenina mexicana si el dispositivo dispone de ella. En **Voz y avisos** puedes elegir grabaciones locales para esta sesión, incluyendo un tono llamado `aviso.mp3` y archivos por estación. Puedes desactivar los pregones, las conversaciones y la sátira de TV Andén en la portada o al pausar.
- Para Windows extrae todo el ZIP y abre `MetroCDMX.exe`. Usa el [entorno WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) de Windows x64 y .NET Framework 4.6.2 o posterior. El ejecutable no está firmado. Para recompilar, ejecuta `windows/armar.ps1` en PowerShell desde la raíz del proyecto.
- En el celular juega en el navegador con calidad Ligera. No se necesita instalar nada. La presentación se ofrece en español, inglés y japonés. El juego se opera en español.

## Alcance

- **Red** con 195 estaciones contadas por línea y 183 tramos recorribles en ambos sentidos. Los transbordos aparecen en las señales y afectan al flujo de personas. Cada recorrido en cabina sigue una sola línea.
- **Tiempos** estimados a partir del GTFS estático. Las distancias se obtienen proyectando las estaciones sobre la cartografía de la red. El trazado se suaviza y se endereza en los andenes.
- **Pasajeros** calculados con promedios de accesos de 2025. Las curvas horarias, el sentido, los transbordos y los destinos son estimaciones del juego. Se representa una muestra de hasta 178 viajeros en intercambio por andén, además de transeúntes y vendedores para limitar el costo de dibujo.
- **Mundo 3D** con trenes, estaciones, túneles, vías y calles de generación procedural. La arquitectura y los mandos son interpretaciones de juego. Las obras, las incidencias actuales y los procedimientos reales de operación quedan fuera del modelo.
- **Calidad alta** con materiales PBR, mapas normales, sombras, reflejos y un rebote difuso aproximado en espacio de pantalla, nubes volumétricas, partículas y bloom. La información que queda fuera de cámara puede desaparecer de los reflejos. **Ligera** reduce el costo de dibujo y desactiva el posprocesado avanzado.
- **Audio** sintetizado en el navegador. La voz de los avisos depende de las voces disponibles en el sistema.

![Trayecto elevado en la línea 4](capturas/elevado.jpg)

## Ejecutar el proyecto

Se necesita un navegador con WebGL 2 y aceleración gráfica. La versión publicada es estática. No requiere claves, cuentas de terceros ni un servidor de gráficos. Desde la carpeta del proyecto, sirve el contenido por HTTP.

```powershell
python -m http.server 8012 --bind 127.0.0.1
```

Abre [localhost](http://127.0.0.1:8012/). Para revisar la simulación con Node 18 o posterior, ejecuta `node --test tests`. Las pruebas cubren los recorridos completos de ida y vuelta, el aforo, la correspondencia entre la geometría y los andenes, la palanca y los enclavamientos.

Consulta [FUENTES.md](FUENTES.md) para regenerar los datos y modelos. El proyecto es independiente del Sistema de Transporte Colectivo y está destinado al entretenimiento.
