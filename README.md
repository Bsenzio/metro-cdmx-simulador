# Metro CDMX

[**Jugar en el navegador**](https://bsenzio.github.io/metro-cdmx-simulador/) · [Red y datos](datos/) · [Procedencia de los recursos](FUENTES.md)

Conduce en las 12 líneas de la red. Elige dos estaciones de la misma línea, el sentido y la hora. Tu objetivo es dejar a cada pasajero en su destino, respetar los límites y frenar junto a la marca del andén.

![Vista de andén dentro del simulador](capturas/anden.jpg)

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
| Cámara | C | Cambia entre cabina, andén, exterior y vía libre |
| Itinerario | M | Consulta horarios y correspondencias |
| Reloj | T | Alterna entre 1×, 2×, 4× y 8× |
| Pantalla y pausa | F / Esc o P | Pantalla completa y menú de pausa |

El modo **Asistida** usa W y S sostenidas, con frenado de aproximación y una tolerancia de 3.25 m. En pantalla táctil puedes usar los botones y la palanca deslizante. Arrastra la vista para mirar alrededor. En pausa puedes activar de nuevo el cambio de cámara automático.

Cada llegada vale hasta 100 puntos. Se reparten 40 por puntualidad, 35 por precisión y 25 por conducción. Las intervenciones de seguridad restan puntos. La mejor marca se guarda en el navegador para cada línea, tramo y hora.

## Alcance

- **Red** con 195 estaciones contadas por línea y 183 tramos recorribles en ambos sentidos. Los transbordos aparecen en las señales y afectan al flujo de personas. Cada turno recorre una sola línea.
- **Tiempos** estimados a partir del GTFS estático. Las distancias se obtienen proyectando las estaciones sobre la cartografía de la red. El trazado se suaviza y se endereza en los andenes.
- **Pasajeros** calculados con promedios de accesos de 2025. Las curvas horarias, el sentido, los transbordos y los destinos son estimaciones del juego. Se representa una muestra de hasta 178 personas por andén para limitar el costo de dibujo.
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
