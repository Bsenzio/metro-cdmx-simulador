# Fuentes y transformación de recursos

## Red y operación simulada

- [Ubicación de líneas y estaciones del STC Metro](https://www.datos.cdmx.gob.mx/es/dataset/lineas-y-estaciones-del-metro), Gobierno de la Ciudad de México. Se proyectaron las coordenadas de cada andén al eje de la línea. Se usa un sistema cartesiano local en metros y una curva suavizada para la circulación.
- [GTFS estático de la Ciudad de México](https://www.datos.cdmx.gob.mx/es_AR/dataset/gtfs), SEMOVI. Se tomaron los tiempos de llegada acumulados y la frecuencia de un servicio entre semana. Las líneas 1 y 12 están invertidas con respecto al orden del archivo de estaciones. Para el sentido opuesto se invierte el itinerario. El horario de la primera parada comienza con la operación de puertas. Las demoras no se corrigen cambiando el reloj.
- [Afluencia diaria del Metro CDMX](https://www.datos.cdmx.gob.mx/gl/dataset/afluencia-diaria-del-metro-cdmx), SEMOVI. Se sumaron los tipos de acceso y se promediaron los días de lunes a viernes con entradas positivas en 2025. Esto evita tratar días cerrados como andenes vacíos. Las estaciones reabiertas de L1 tienen menos días de referencia. No hay conteos en vivo.
- Los archivos de las tres series se obtuvieron de la [copia de datos de CelesteBJ](https://github.com/CelesteBJ/gtfs_cdmx/tree/d28e6e377839c99f311489b440be082db66c6735/data). Se ajustaron grafías para unir las tablas y se consultaron las fichas de cada línea de [Metro de la Ciudad de México](https://es.wikipedia.org/wiki/Metro_de_la_Ciudad_de_M%C3%A9xico) para clasificar estaciones por nivel. Las cotas, el radio práctico, las pendientes y los límites del juego son aproximaciones.
- Las horas pico se representan con máximos alrededor de las 07:50 y las 18:40 y un aumento al mediodía. El cálculo añade transbordos estimados y distribuye la demanda entre trenes y sentidos. Los destinos se sortean entre las paradas restantes según accesos y correspondencias. Cada servicio arranca vacío y todos bajan al final del tramo seleccionado.
- El mando por pasos, la autorización de salida y el reto de frenar en la marca se inspiran en mecánicas habituales de los simuladores japoneses. La señalización, el movimiento de otros trenes y la protección de parada se simplifican para jugar.

Para reconstruir `datos/red.js`, copia los ficheros siguientes desde la [versión de datos empleada](https://github.com/CelesteBJ/gtfs_cdmx/tree/d28e6e377839c99f311489b440be082db66c6735/data) a una carpeta local `work` y ejecuta `python datos/preparar.py` desde la raíz. Se utiliza solamente la biblioteca estándar.

- `STC_Metro_estaciones.kmz` y `STC_Metro_lineas.kmz`
- `stops.csv`, `frequencies.txt` y `stop_times.txt`
- `afluenciastc_desglosado_12_2025.csv`

## Arte y programación

- **Pasajeros y vehículos de UBRAction3D.** Quince personajes y ocho vehículos en GLB del [proyecto de Bsenzio](https://github.com/Bsenzio/UBRAction3D/tree/8f3139d30afbb3d174a961ab34dc5572f6b87efa/assets/models), incorporados con autorización del propietario. Se conservan sus mallas y texturas. El simulador usa articulaciones y ciclos elaborados para este juego con [marcha.py](modelos/marcha.py), incluidos los agarres y la postura frente al teclado. Los autos son dos sedanes, un taxi, una SUV, un compacto, una camioneta de carga, una combi y un microbús. El tráfico se instancia en [clima.js](src/clima.js). Estos archivos mantienen sus condiciones de origen.
- **Otros 16 pasajeros.** Modelos de [Mint](https://mint.gg/free-3d-models/collection/everyday-people/realistic), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). El listado está en [modelos/pasajeros.py](modelos/pasajeros.py). Cada identificador corresponde a una ficha en `https://mint.gg/free-3d-models/<identificador>`. Para reprocesarlos coloca esos GLB en `work/modelos` y ejecuta `blender -b --factory-startup --disable-autoexec -P modelos/pasajeros.py` desde la raíz. Blender 3.3 normaliza las alturas y crea dos niveles de detalle, de unas 6100 y 1150 caras triangulares. En ejecución se varían las proporciones, la postura, el paso y el color de parte de la ropa.
- **Superficies.** Texturas PBR [CC0 de Poly Haven](https://polyhaven.com/license). [Gravel Stones](https://polyhaven.com/a/gravel_stones) de Amal Kumar. [Concrete Slab Wall](https://polyhaven.com/a/concrete_slab_wall) y [Concrete Floor Worn 02](https://polyhaven.com/a/concrete_floor_worn_02) de Dimitrios Savva. [Metal Plate](https://polyhaven.com/a/metal_plate) y [Large Grey Tiles](https://polyhaven.com/a/large_grey_tiles) de Rob Tuytel.
- **Motor.** [Three.js r179](https://github.com/mrdoob/three.js/tree/r179), incluidos GLTFLoader y sus dependencias. La carpeta [vendor](vendor/) contiene la licencia MIT y las licencias de las tipografías Barlow Condensed, Manrope y JetBrains Mono.
- **Sonidos.** Síntesis local con Web Audio y anuncios mediante la API de voz del navegador. El juego no requiere música ni grabaciones externas.
- **Portada.** La [imagen de inicio](assets/portada.png) se creó con el generador de imágenes integrado. Las capturas del juego proceden del motor WebGL. La solicitud utilizada para la portada fue la siguiente.

> Use case: photorealistic-natural. Asset type: immersive edge to edge cinematic photographic background for a Mexico City subway simulator game home screen, wide landscape 16:9. A real Mexican bright vermilion orange NM-02 style metro train just arriving at a weathered underground Metro station in Mexico City, stopped at the platform. Bold boxy flat front of the orange metro train on the RIGHT THIRD of the picture with a big glossy dark wraparound windshield, two bright warm headlamps, authentic details, small LED destination amber lettering "TASQUEÑA", realistic rubber tires, dirty coupler and mechanical detail. The glossy orange carriages extend back toward a vanishing point in the center left, with silver door frames, windows lit inside, a few indistinct silhouettes. Wide low-angle three-quarter front photograph taken from empty platform, dark graphite rails in foreground, yellow tactile platform tiles leading toward train, black polished stone floor catching warm reflections, horizontal overhead strips of white tube lights and cables on ceiling, Mexican brutalist concrete architecture. Deep blue-black and petrol shadows, rich orange, warm reflected light, subtle halation and atmospheric haze. Professional high contrast film still, realistic materials, hyper-detailed, restrained grain, no rendering artifacts. IMPORTANT front of train completely in shot within the right half, roughly centered at x=73% y=46%, takes up about 34% of the width; left 38% is dark low-contrast negative space on the platform for later interface. Only the environment, no titles, no watermarks, no game UI, no borders, no typography overlay.

## Edición de la Línea 2

Se consultaron las fotografías de las fichas enlazadas abajo. Varias muestran accesos o vestíbulos. El modelo adapta motivos al andén y comparte tramos de obra civil. Los colores, luminarias y dimensiones son aproximados. La estación de correspondencia puede mostrar en las fotos andenes de otra línea. No se redistribuyen esas fotos.

| Referencia fotográfica | Interpretación en el juego |
|---|---|
| [Cuatro Caminos](https://es.wikipedia.org/wiki/Cuatro_Caminos_%28estaci%C3%B3n_del_Metro_de_Ciudad_de_M%C3%A9xico%29) | Señal del Toreo. Testero azul reinterpretado |
| [Panteones](https://es.wikipedia.org/wiki/Panteones_%28estaci%C3%B3n%29) | Pilares claros con zoclo negro y techo bajo |
| [Tacuba](https://es.wikipedia.org/wiki/Tacuba_%28estaci%C3%B3n%29) | Pórticos altos, entrepiso y testero rojo |
| [Cuitláhuac](https://es.wikipedia.org/wiki/Cuitl%C3%A1huac_%28estaci%C3%B3n%29) | Emblema y revestimientos modulados |
| [Popotla](https://es.wikipedia.org/wiki/Popotla_%28estaci%C3%B3n%29) | Árbol y tonos verdes del acceso |
| [Colegio Militar](https://es.wikipedia.org/wiki/Colegio_Militar_%28estaci%C3%B3n%29) | Insignia y franjas de color |
| [Normal](https://es.wikipedia.org/wiki/Normal_%28estaci%C3%B3n%29) | Perfil de la Normal, luces y azulejos claros |
| [San Cosme](https://es.wikipedia.org/wiki/San_Cosme_%28estaci%C3%B3n%29) | Marco reticulado y piedra |
| [Revolución](https://es.wikipedia.org/wiki/Revoluci%C3%B3n_%28estaci%C3%B3n%29) | Arco del monumento y acero |
| [Hidalgo](https://es.wikipedia.org/wiki/Hidalgo_%28estaci%C3%B3n%29) | Plafón bajo nervado y piso gris |
| [Bellas Artes](https://es.wikipedia.org/wiki/Bellas_Artes_%28estaci%C3%B3n_del_Metro_de_Ciudad_de_M%C3%A9xico%29) | Lámparas escalonadas, mármol y latón |
| [Allende](https://es.wikipedia.org/wiki/Allende_%28estaci%C3%B3n%29) | Revestimiento claro y vigas bajas |
| [Zócalo/Tenochtitlan](https://es.wikipedia.org/wiki/Z%C3%B3calo/Tenochtitlan_%28estaci%C3%B3n%29) | Tonos de piedra y acentos históricos |
| [Pino Suárez](https://es.wikipedia.org/wiki/Pino_Su%C3%A1rez_%28estaci%C3%B3n_del_Metro_de_Ciudad_de_M%C3%A9xico%29) | Gabinetes rojos e imagen de la pirámide |
| [San Antonio Abad](https://es.wikipedia.org/wiki/San_Antonio_Abad_%28estaci%C3%B3n%29) | Canceles hacia la calzada |
| [Chabacano](https://es.wikipedia.org/wiki/Chabacano_%28estaci%C3%B3n%29) | Armadura metálica y claros altos |
| [Viaducto](https://es.wikipedia.org/wiki/Viaducto_%28estaci%C3%B3n%29) | Escalera lateral, canceles y postes |
| [Xola](https://es.wikipedia.org/wiki/Xola_%28estaci%C3%B3n%29) | Cubierta ligera, postes y apertura a calle |
| [Villa de Cortés](https://es.wikipedia.org/wiki/Villa_de_Cort%C3%A9s_%28estaci%C3%B3n%29) | Marcos naranjas junto a escaleras |
| [Nativitas](https://es.wikipedia.org/wiki/Nativitas_%28estaci%C3%B3n%29) | Pasarela superior entre fachadas |
| [Portales](https://es.wikipedia.org/wiki/Portales_%28estaci%C3%B3n_Metro_de_Ciudad_de_M%C3%A9xico%29) | Pilares claros y listones de madera |
| [Ermita](https://es.wikipedia.org/wiki/Ermita_%28estaci%C3%B3n%29) | Estructura de superficie y acceso |
| [General Anaya](https://es.wikipedia.org/wiki/General_Anaya_%28estaci%C3%B3n%29) | Jardineras y remates rojos |
| [Tasqueña](https://es.wikipedia.org/wiki/Tasque%C3%B1a_%28estaci%C3%B3n_del_Metro_de_Ciudad_de_M%C3%A9xico%29) | Vitrales de testero y trabes de la terminal |

Se revisó el [video de la Línea 2 en General Anaya](https://commons.wikimedia.org/wiki/File:Metro_de_la_Ciudad_de_M%C3%A9xico_2.webm) para representar el tráfico en la Calzada de Tlalpan. Se localizaron además [un recorrido por la línea](https://www.youtube.com/watch?v=RaoI3NSRxvk) y [una vista del NM-02 en Tasqueña](https://www.youtube.com/watch?v=2lsKUDAl92U). Para el tablero se usaron como referencias la miniatura de esa cabina y una [fotografía del puesto de conducción](https://www.elfinanciero.com.mx/cdmx/2023/12/23/quieres-trabajar-en-el-metro-cdmx-estos-son-los-sueldos-y-los-requisitos-para-aplicar/). Los acabados de Bellas Artes y General Anaya se inspiraron también en el [recorrido de Chilango](https://www.chilango.com/noticias/transporte/linea-2-del-metro-asi-quedo-la-remodelacion-de-las-estaciones/amp/).

El [emblema del Metro de Lance Wyman, versión de 2019](https://commons.wikimedia.org/wiki/File:Metro_de_la_Ciudad_de_M%C3%A9xico_%28logo%29_version_2019.svg) identifica la red representada. Se usa con fines de identificación. No implica patrocinio del STC. Los [pictogramas de estación](src/simbolos.js) son dibujos independientes simplificados para este juego. Las colecciones de terceros de iconos oficiales no se incorporaron.

La mecánica de parada se inspira en el uso de mandos y en el reto de frenar a tiempo de las [cabinas de arcade japonesas documentadas por Taito](https://www.taito.co.jp/dengo/news/2917). No se importan modelos, sonidos ni gráficos de esas máquinas.

### Modelos editables

[Generador de estaciones y pupitre](modelos/linea2.py) para Blender 3.3. Produce 24 colecciones con piezas enlazadas y exporta a GLB desde el centro de cada módulo. La app instancia los módulos a lo largo del andén. [Butaca de SolidCraft](modelos/Butaca.sc) de 450 mm de ancho y 927 mm de alto. Es utilería virtual. El [historial](modelos/butaca.json) permite reconstruirla en SolidCraft 0.76. La conversión para el juego reduce polígonos en Blender.

```powershell
blender -b --factory-startup --disable-autoexec -P modelos/linea2.py
solidcraft-cli run modelos/Butaca.sc --out work/asiento.obj --chord 0.45
blender -b --factory-startup --disable-autoexec -P modelos/butaca.py
```

La maqueta completa queda en `work/Metro-L2.blend`. El juego añade por código viajeros, trenes, tráfico, vendedores, pantallas, mapas y avisos. El modelo de conducción es una interpretación para ocio y combina varios estilos de pupitre.

### Portada ilustrada y videos

El [cartel actual](assets/portada-mexa.png) se generó con esta descripción.

> Create premium original 16:9 landscape video game cover art, edge to edge. An exuberant Mexican hand-painted rótulo sonidero meets 1980s Mexican wrestling posters and intricately airbrushed Mexico City microbus murals. Very bold iconic ornate custom lettering, bright pigmented hand-painted enamel, vivid printed screenprint grain and authentic barrio craftsmanship. Exact title lettering, ONLY THESE WORDS: "METRO" in very large golden yellow to cream gradient 3D block letters with white edge, fat dark teal keyline, speed stripes, star highlights and vermilion dimensional shadow, underneath "Ciudad de México" in spectacular legible warm ivory hand-painted cursive with a long swash on a deep turquoise banner. Do not miss the accent in México. The two lines of the title must fit entirely within x=41% through 95% and y=12% through 49% of the frame. Under the title, a striking and realistic orange Mexican subway NM02 train with a black front windshield and glowing headlights in bold three quarter view riding towards us on a curve, front centered at x=69% y=69%, tapering left. Flank the train with the ornate Palacio de Bellas Artes with golden dome, Torre Latinoamericana, jacaranda flowers and a stylized urban skyline of Mexico City at gold-orange sunset. Dramatic megaphone rays, stars, little lightning flashes, celebratory green white and red accents, marigolds and turquoise flourishes. Rich navy petrol background. It must look like a collectible artisan illustrated arcade poster painted by hand in Mexico. Leave the left 38% of the entire composition as dark ink blue with a few low-contrast hints of the city and rays, unobtrusive space for the game's menu overlay later. Absolutely no UI, no additional captions, no signatures, no border, no brand logos, no watermark, no human subjects.

La [sala de Delicias](modelos/sala.js) es un escenario 3D original renderizado para el juego. Su tablero en la animación es decorativo. Los videos de presentación muestran tomas dirigidas en el motor del juego y la ilustración de portada. Incluyen el corrido [Mi Metrito, Ciudad Mex](https://suno.com/song/e9c86e99-d385-4643-b64e-8ce2c7f1d959), creado con Suno para este proyecto. La música y los videos se distribuyen como parte de la presentación y conservan sus propias condiciones. La megafonía usa un aviso sintetizado original y las voces instaladas en el dispositivo. Las conversaciones y los titulares de TV Andén son ficción.

## Formaciones y aforo

El [parque vehicular del STC](https://www.metro.cdmx.gob.mx/parque-vehicular) da las plazas sentadas y de pie de referencia. Se usan perfiles de juego por línea. Las series reales pueden variar por día y por convoy. Las medidas de largo corresponden a las posiciones entre enganches. El ancho de referencia de la caja es de 2.50 m. Ventanas, techos, ruedas, puertas y cabina son aproximaciones visuales.

| Líneas | Carros | Largo en m | Sentados | De pie |
|---|---:|---:|---:|---:|
| 1 | 9 | 150.90 | 360 | 1170 |
| 2 | 9 | 150.00 | 360 | 1170 |
| 3, 5, 7, 8, 9, A y B | 9 | 147.62 | 360 | 1170 |
| 4 y 6 | 6 | 99.09 | 240 | 780 |
| 12 | 7 | 140.27 | 336 | 1139 |

Los perfiles se basan en las [dimensiones del NM-83A](https://www.metro.cdmx.gob.mx/operacion/parque-vehicular/nm-83a), las [cotas máximas de los nuevos trenes de Línea 1](https://metro.cdmx.gob.mx/storage/app/media/licitacion/2020/30102015_002_20/anexo-i-anexo-tecnico.pdf#page=56) y el [estudio de material rodante de la Línea 12](https://metro.cdmx.gob.mx/storage/app/media/Informacion%20L12/Antecedentes%20Linea%2012/Inicio%20de%20Operacion/Inicio%20de%20operacion%20de%20la%20Linea%2012%201er%20entregable%20octubre14.pdf#page=71), páginas 71 y 119. Las cubiertas plásticas usan variaciones de normal y rugosidad. El acabado envejecido, los colores y la asignación de los interiores son decisiones de arte.

## Historias y Control Central

Las fechas de las 195 altas en 12 líneas proceden de la [cronología del Metro](https://metro.cdmx.gob.mx/cronologia-del-metro). El archivo [historia.js](datos/historia.js) contiene 163 notas originales y las páginas de lectura consultadas para cada nombre. El año de la línea seleccionada puede ser posterior al de la primera apertura en una correspondencia. Las postales son ilustraciones de fantasía. Las 24 de la Línea 2 son individuales. El resto de la red comparte una escena de la ciudad con el pictograma de cada estación.

La imagen de la sala evoca el antiguo Puesto Central de Control de Delicias. Se consultó [la cobertura fotográfica de Uno TV](https://www.unotv.com/estados/ciudad-de-mexico/metro-cdmx-antes-y-despues-del-incendio-en-el-centro-de-control/). El juego omite el siniestro. Los controles, tiempos, incidentes, personajes, locuciones y ruedas de prensa son invenciones del simulador. La sala, el vocero y el arte del álbum se crearon con generación de imágenes para este proyecto.

## Extensión a once líneas

El [atlas de referencias](REFERENCIAS.md) registra por estación la foto principal, su tipo de vista y el video de la línea. En varios casos incluye una toma adicional del lugar. El juego utiliza los modelos originales elaborados con [Blender](modelos/red.py) y muestra los enlaces en Historias. No distribuye las grabaciones ni las fotos de terceros.
