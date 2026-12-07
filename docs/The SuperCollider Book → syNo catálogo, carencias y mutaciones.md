# The SuperCollider Book → syNo: catálogo, carencias y mutaciones

Dec 6, 2026 · @Luciano Azzigotti

> **Actualización 2026-12-07.** Las doce carencias están reauditadas contra el código, con foco en 7–12, en [growth/THREE-STAGES.md](growth/THREE-STAGES.md) §2. Este documento se conserva como registro del 6 de diciembre.

Resultado: de 56 familias de técnicas catalogadas en el libro, syNo cubre 9 por completo, 20 en parte y le faltan 27. Lo que falta no son efectos sueltos. Faltan tres capas enteras: señales de control continuas, escucha de la entrada y microsonido. syNo, en cambio, ya supera al libro en afinación, crecimiento biológico, agentes y espacio con salidas directas.

## Tesis: syNo como instrumento especulativo

La pregunta que guía todo el documento: si los wavesets son el genoma y las transformaciones de Wishart sus mutaciones, ¿puede un instrumento crecer por debajo de la nota, de modo que la organología especulativa describa órganos que se fabrican a sí mismos? syNo no es un lenguaje que deba alcanzar a SuperCollider. Es un instrumento especulativo, y el libro sirve como mapa de un continente que syNo tiene que poblar a su manera.

Tres apoyos en el libro justifican la tesis:

- McCartney presenta SuperCollider como un medio para componer desde la forma de una obra hasta la forma de onda (prólogo, p. ix). syNo hereda esa continuidad de escalas, pero la escribe con un carácter por gesto.
- De Campo, siguiendo a Wishart, propone cambiar la metáfora de la composición: de la arquitectura de parámetros a la química o la alquimia de una materia sonora infinitamente maleable (cap. 16, p. 464). La gramática biológica de syNo lleva esa metáfora un paso más allá, de la química a la genética.
- Rohrhuber, Hall y de Campo describen un programa como receta, como receta de recetas y hasta como "a recipe for the construction of a cook" (cap. 23, p. 636). Un lenguaje cuyo agente escribe sus propios operadores DSP es ese cocinero que se construye a sí mismo. Stowell define el UGen como un componente con entradas y salidas de datos dentro de un grafo (cap. 25, p. 691): es exactamente lo que un agente podría proponer y el compilador validar.

Proyección: las doce carencias del catálogo se leen como etapas de crecimiento del instrumento, desde la superficie hasta la materia. Modulación (1) y dependencia (2) disuelven la frontera entre ritmo y timbre; escucha (3) abre el organismo al intérprete; microsonido (4), resonadores (5) y wavesets (6) bajan por debajo de la nota; los órganos escritos por el agente (12) cierran el ciclo. Este documento empieza por 1 y 2.

## Método y fuentes

Dos fuentes del libro: el código (318 figuras .scd de los capítulos 1–25, carpetas complementarias y tres piezas extra: Kabelscahden, sturmian constellation, walk in the snow) y el PDF de 773 páginas. 679 páginas del PDF son imágenes escaneadas y se leyeron por OCR; el resto tenía texto. El catálogo agrupa técnicas por familia, no por figura. Las páginas citadas son las del libro impreso.

El lado syNo se contrastó con la gramática implementada: README y apéndice de ayuda generado desde help-content.ts, y types.ts del repositorio 26-syno-web del proyecto. Las propuestas en notas de diseño viejas no cuentan como implementadas.

Estados: presente = expresable hoy con la gramática; parcial = existe un análogo limitado; ausente = no expresable; n/a = interfaz gráfica o plataforma, fuera del alcance de un lenguaje.

Procedencia: inventario, autores de capítulo y citas salen del libro y del código leídos hoy. Las entradas BibTeX ajenas al libro son Training Data.

Sin inventario fino: capítulos 9–12 (GUI y plataformas), 24 y 26 (interior del lenguaje y del servidor), 19 (simulación binaural del Poème électronique, sin código suelto) y 22 (Japón, carpetas por autor sin revisar).

## Catálogo de técnicas por capítulo

56 familias de técnicas: 9 presentes, 20 parciales, 27 ausentes. El orden sigue los capítulos; Fig. remite a los archivos ChNN\_fig\_NNN.scd.

| Cap. | Técnica | Fig. | syNo hoy | Estado |
| --- | --- | --- | --- | --- |
| 1 | Aditiva con parciales explícitos y amplitudes ruidosas (Mix.fill) | 1.1, 1.15, 1.16 | @g interpola un banco de 64 armónicos, pero los parciales no se escriben | parcial |
| 1 | FM/PM con razón portadora:moduladora (PMOsc) | 1.6, 1.22–1.24 | s220:s55i2; un modulador por portadora | presente |
| 1, 7, 13 | Resonadores modales y excitación + resonador (Klank, Ringz, Formlet) | 1.18, 1.25, 7.25, 13.16, 13.18 | solo n\[c …\]: pasabandas Q=24 por nota de acorde | parcial |
| 1, 2 | Sample-and-hold disparado (Latch, TRand por Impulse) | 1.4, 1.24, 2.5 | ? sortea por evento y por loop, no por disparo continuo | parcial |
| 1 | Buses de control que modulan varias voces | 1.9, 1.11 | no hay buses de control | ausente |
| 1 | Lectura de buffer con puntero y velocidad variables | 1.8–1.10 | samples disparados; sin puntero, velocidad ni loop | parcial |
| 1 | Matriz dodecafónica: inversión y transposición como operaciones | 1.14 | listas literales | ausente |
| 1, 7 | Generadores iterativos con memoria (x = x·y mod 11) | 1.19, 7.1 | ? no recuerda el paso anterior | ausente |
| 2 | Expansión multicanal: un array produce N voces | 2.1, 2.7 | cada voz se escribe; \[ \] secuencia, no multiplica | ausente |
| 2 | Compresión y limitación como gesto compositivo | 2.2 | compresor fijo en el master | parcial |
| 2, 15 | Análisis de la entrada que dispara eventos (Pitch, Amplitude → SendTrig) | 2.4 | i trae audio; no se analiza | ausente |
| 2 | Semilla aleatoria por instancia | 2.5 | semilla por partitura y loop, determinista | presente |
| 2, 14 | Comb como altura (delay = 1/f) e interpolación N/L/C | 2.10 | feedback con d corto se aproxima; sin elección de interpolación | parcial |
| 3 | Pausa que espera al intérprete (yield, Task pause/resume) | 3.1–3.3 | secciones ; y navegación Cmd+\[ \]; nada espera un gesto | parcial |
| 3, 16 | Aceleración geométrica de duraciones (Pgeom) | 3.13, 16.10 | paths de tiempo 'n8>n32, '0.1>0.5 | presente |
| 4 | OSC y MIDI de entrada y salida | 4.1 | declarado fuera de alcance | ausente |
| 6 | Acordes como valor de una clave | 6.7 | \[c …\], colecciones con nombre | presente |
| 6, 16 | Interdependencia de parámetros (Pkey: dur = 20/freq) | 6.8, 16.1, 16.11 | ningún parámetro lee a otro | ausente |
| 6, 7 | Capas que reescriben claves de otra capa (Pchain, Pbindf) | 6.9, 7.18 | {} procesa audio, no parámetros | ausente |
| 6 | Patrones que se mutan al reproducirse (Prout) | 6.10, 6.11 | (…)G local y agentes & entre loops | parcial |
| 6, 18 | Render a archivo y partitura OSC no en tiempo real | 6.12, 18.2–18.5 | R: render offline estéreo y espacial | presente |
| 7 | Proxies: reemplazo en caliente con fundido | 7.3–7.11 | U W con Glide; crossfade de 50 ms | presente |
| 7 | Mapear una señal a un parámetro de otra voz (map, xmap) | 7.11 | no | ausente |
| 7 | Secuencia de nombres de frases (Psym) | 7.19, 7.20 | llamadas con nombre, secciones, L con @A= | presente |
| 7 | Frases recursivas (\\phrase, recursionLevel) | 7.22 | L reescribe; una función no se llama a sí misma | parcial |
| 7 | Aritmética de patrones (Pdefn(\\x) + 2, Ptuple) | 7.16 | o\* transpone por argumento; sin suma de patrones | parcial |
| 13 | Sonificación: tablas de datos a altura, densidad y espacio | 13.1–13.6 | solo listas literales | ausente |
| 13, extra | Gramáticas a tasa de audio (Dtag; palabra L en Dseq) | 13.7, sturmian | L a nivel evento, tope de 512 eventos | parcial |
| 14 | Panorámica: Pan2, PanAz, Splay | 14.3 | p estéreo, DBAP, rutas crudas; sin Splay | parcial |
| 14 | Multitap y delays sobre buffer (Tap, BufWr) | 14.6 | d: un eco con retorno 0,38 | ausente |
| 2, 14 | Convolución y reverbs paramétricas (GVerb, FreeVerb, IR) | 2.6, 14.7, 14.8 | r con mezcla y tamaño; sin IR propia | parcial |
| 2, 14 | VBAP, Ambisonics, WFS con retardo por distancia | 2.8, 14.10–14.16 | DBAP y crudo, sin retardos | ausente |
| 14 | Decorrelación y difusión espectral (FFT, PV\_\*) | 14.17, 14.19 | sin dominio espectral | ausente |
| 15 | Descriptores: altura, sonoridad, MFCC, onsets, beat, tonalidad | 15.1–15.7 | ninguno | ausente |
| 15 | Respuesta interactiva que aprende del intérprete | 15.8 | los agentes leen la partitura, no el sonido | ausente |
| 16 | Grano Gabor y ventanas (gauss, expodec, rexpodec) | 16.1, 16.6, 16.9 | e ADSR con ataque mínimo de 3 ms; sin ventanas | parcial |
| 16 | Umbrales perceptivos: silencios breves, orden, fusión | 16.2–16.4 | posible a mano con gates de ms | parcial |
| 16 | Nubes con densidad como parámetro (Penv, Pbrown, Pstutter) | 16.10–16.12 | sin operador de densidad | ausente |
| 16 | GrainFM, GrainBuf, glisson | 16.13–16.15 | no | ausente |
| 16 | Síntesis por pulsares | 16.16–16.18 | no | ausente |
| 16 | Time-stretch granular y granos de Q constante | 16.19–16.21 | l usa remuestreo; sin granular | ausente |
| 16 | Wavesets y transformaciones de Wishart | 16.22–16.31 | no | ausente |
| 17 | EDO, razones, subconjuntos, diamante, Bohlen-Pierce, octava estirada | 17.1–17.22 | u31, uBPJ, uHEX, u\[…\]:3/1, u\[f …\] | presente |
| 17 | Politemperamento simultáneo y tolerancia entre afinaciones | 17.16–17.19 | celdas politonales en la biblioteca; sin medida de tolerancia | parcial |
| 17 | Paseo por razones con plegado de octava (Plazy) | 17.23 | o fijo por expresión | ausente |
| 17 | Timbre derivado de la afinación (parciales = escala) | 17.27 | @g no conoce u | ausente |
| 20 | Canal de mezcla con envíos post-fader | 20.1 | buses en serie, sin envíos paralelos | ausente |
| 20 | Prototipos clonables con herencia (Proto, PR, BP) | 20.6–20.10 | funciones; A hereda motivos | parcial |
| 20 | Asignación de voces polifónicas (Voicer) | 20.3–20.5 | límite global de polifonía | parcial |
| 21 | Interfaz como partitura (EnvelopeView, nieve en MultiSlider) | 21.7, 21.12 | FOLD, Stocky, PLAY por teclado | parcial |
| 23 | Acople de parámetros por derivada (LastValue) | 23.2 | x solo dentro del feedback | ausente |
| 23 | Scheduler jerárquico y listas vagas | 23.7 | no | ausente |
| 23 | Generadores por comprensión de listas | 23.9 | no | ausente |
| 23 | Parser de subcadenas a eventos (minilenguaje) | 23.10 | syNo entero es este caso | presente |
| 25 | Escribir un UGen propio (Flanger) | 25.1, 25.2 | sin extensión DSP por el usuario | ausente |
| extra | Compuertas probabilísticas, flip-flop y distorsión (CoinGate, ToggleFF, distort) | Kabelscahden | \~? cubre la probabilidad; k solo en feedback | parcial |

Lo que syNo tiene y el libro no: crecimiento biológico (G A S H R K L), agentes que acumulan voces, macroarmonía con acordes nombrados, voz cantada con vocoder, salidas crudas por altavoz y rutas XYZ.

## Carencias estructurales, por prioridad

Las 27 ausencias se reducen a doce carencias. Las cuatro primeras son capas de lenguaje: cada una desbloquea varias filas del catálogo a la vez.

1. Señales de control continuas. En syNo todo movimiento es una rampa con puntos fijos (> < ^). Falta el oscilador o ruido que modula sin fin, y el bus de control que comparten varias voces. Cubre filas de los capítulos 1, 2, 7 y 16. Es la diferencia más profunda entre ambos paradigmas.
2. Parámetros que dependen de otros. Ninguna magnitud puede leer a otra: ni la duración del grano a su frecuencia (regla de Gabor), ni la panorámica a la altura, ni una voz a la amplitud de otra. Capítulos 6, 7, 16 y 23.
3. Escucha de la entrada. i trae audio pero no lo analiza: sin altura, amplitud ni onsets, el intérprete humano no puede gobernar la partitura. Capítulos 2 y 15.
4. Microsonido. Faltan ventanas de grano, densidad como parámetro, nubes, glissons, pulsares y wavesets. Capítulo 16, el más extenso del libro en código.
5. Resonadores como instrumento. Bancos modales escribibles, excitador + resonador, comb como altura. Capítulos 1, 2, 7, 13 y piezas extra.
6. Buffers como materia: puntero, velocidad, multitap, grabación en vivo de la entrada. Capítulos 1, 14 y 16.
7. Azar con memoria: paseo browniano, repetición de valores (Pstutter), iteración de una función, paseo por razones. Capítulos 1, 7, 16, 17 y 20.
8. Capas de parámetros y aritmética de frases: aplicar un campo de valores sobre frases ya escritas, transponer o sumar frases. Capítulos 6 y 7.
9. Espacio con tiempo: retardo por distancia (WFS), Ambisonics, VBAP, Splay, decorrelación espectral. Capítulo 14.
10. No linealidad fuera del feedback: k existe solo dentro de un circuito con g. Capítulo 2 y Kabelscahden.
11. Gramáticas por debajo del evento: L-systems y tag systems que generan disparos a tasa de audio, sin el tope de 512 eventos. Capítulo 13 y sturmian constellation.
12. Extensión del motor por el usuario: definir un operador DSP nuevo, análogo a escribir un UGen. Capítulo 25.

Quedan fuera, por decisión de diseño ya documentada: OSC y MIDI (capítulo 4) y las GUI de los capítulos 9–12.

## Capas 1 y 2: dos puntos como modulación de cualquier parámetro

Una sola regla cubre las dos capas: `:` modula el parámetro escrito justo a su izquierda. La FM actual pasa a ser un caso particular, porque en `s220:s55` el parámetro implícito del átomo es su frecuencia. No hace falta ningún signo nuevo; la regla reutiliza la gramática. Es una propuesta y todavía no está implementada.

### La regla

- A la izquierda de `:` va el parámetro modulado. Después de un átomo tonal (s t a q) es la frecuencia: la FM de hoy, sin cambios. Después de una letra de control (v p f d r) es ese control.
- El número escrito antes de `:` es el centro. Sin número, rige el valor por defecto de la Ley 1 (v3, p0); para f se propone 4,5, la mitad de la escala.
- A la derecha va la fuente: s t a q (periódicas), n1 n2 n3 (ruido), i1…i8 (entrada) o el nombre de una expresión (otra voz).
- `i` después de la fuente es la profundidad, en unidades del parámetro modulado. En la frecuencia sigue siendo el índice de FM. Sin `i`, la profundidad iguala al centro: modulación completa, recortada al rango.
- Las rampas valen en las tres partes: centro `v1>5`, tasa `s0.5>12'10`, profundidad `i0>3'8`.

### Ejemplos

| Escritura | Lectura | Fenómeno |
| --- | --- | --- |
| `s100v:s300` | volumen modulado a 300 Hz, profundidad completa | AM: la portadora a 100 Hz más bandas laterales a 200 y 400 Hz |
| `s100v3:s4i2` | v oscila entre 1 y 5, cuatro veces por segundo | trémolo |
| `s100v3:s0.5>40'12i3` | la tasa sube de 0,5 a 40 Hz en 12 s | el trémolo cruza los 20 Hz y se vuelve timbre |
| `n2f5:s0.3i2` | filtro centrado en 5, ±2, a 0,3 Hz | barrido lento |
| `n2f5:n3i2` | filtro guiado por ruido marrón | deriva irregular, análoga a LFNoise |
| `s220p:t0.1` | panorámica con un triángulo a 0,1 Hz | vaivén estéreo de 10 s |
| `{roll}d0.01:s0.2i0.005` | retardo de 10 ms ±5 ms a 0,2 Hz | flanger: el UGen de ejemplo del cap. 25, escrito como notación |
| `G234(s220v3:s4)` | la tasa de 4 Hz muta de nodo en nodo, como la altura | ramas que tiemblan a ritmos distintos |

### Capa 2: parámetros que dependen de otros

- Entre voces: si la fuente de `:` es una voz con nombre, `f:roll` modula el filtro con la señal de roll. Es feedback de parámetros sin cerrar un circuito de audio.
- Con el intérprete: `v:i1` modula el volumen con el micrófono, o sea una modulación en anillo con quien toca. Prepara la capa 3 (escucha).
- Consigo misma: `'o20` fija la duración en períodos de la propia frecuencia, en paralelo a `'n8` y `'b2`. Es la regla de Gabor del capítulo 16 (fig. 16.1): con 20 períodos un grano suena con altura; con 2, como un clic coloreado.

### Implementación en Web Audio

Un AudioParam acepta conexiones a tasa de audio y las suma a su valor. Cada modulación es entonces fuente → GainNode (profundidad) → parámetro, el mismo mecanismo que ya usa la FM.

| Parámetro | AudioParam | Escala |
| --- | --- | --- |
| v | GainNode.gain | lineal, como hoy |
| p | StereoPannerNode.pan | −1…1, recorte nativo |
| f | BiquadFilterNode.detune | cents: 1 unidad de f ≈ 1175 cents, conserva la escala perceptiva de 40 a 18000 Hz |
| d | DelayNode.delayTime | segundos |
| r | ganancia húmeda del bus | 0…9 |

h y e no son AudioParams continuos: el compilador los rechaza al principio. Las fuentes i y las voces con nombre ya son nodos de audio; hay que detectar ciclos, porque una voz que se modula a sí misma a través de otra es feedback, y en syNo el feedback solo lo habilita una g explícita. Prueba mínima que exige el README: renderizar `s100v:s300` offline y verificar picos en 100, 200 y 400 Hz.

### Decisiones

- Retención (sample-and-hold), propuesta: el parámetro implícito del ruido es su tasa de renovación. Entonces `n1:q4` es ruido renovado en cada flanco de un pulso a 4 Hz, y `f5:n1:q4i2` hace saltar el filtro a un valor nuevo cuatro veces por segundo. Es el LFNoise0 o el TRand por Impulse del libro (figs. 1.4, 1.24) sin usar el apóstrofo. Hoy no existe ruido con modulador, así que no hay choque. Queda afuera retener una señal periódica (Latch de una sierra): ahí `:` ya significa FM.
- Profundidad con entrada como fuente: decidido, va separada por coma: `f5:i1,2`.
- Cadenas: sin límite sintáctico. `v3:s4:s0.1:a0.02` es válido aunque sature. El límite es la CPU: cada eslabón agrega un oscilador y una ganancia por voz, con 256 voces como máximo.
- Ciclos: una cadena lineal no necesita nada más. Si una voz se modula a sí misma a través de otra, la especificación de Web Audio silencia todo ciclo que no contenga un DelayNode. El compilador tiene que insertar uno, de al menos un bloque de 128 muestras (2,7 ms a 48 kHz), y ese retardo pasa a ser parte del sonido.
- Señal o envolvente: `f:roll` modula con la forma de onda; seguir la amplitud de roll queda para la capa de escucha.

### Protección de la salida

Cadena actual, según engine.ts del snapshot del proyecto: master (ganancia 0,6) → compresor (umbral −12 dB, rodilla 12 dB, razón 12:1) → techo ±0,95 por WaveShaper → analizador. No existe un `!mon` ni en el código ni en el README.

| Ruta | Después del techo ±0,95 | Pico posible |
| --- | --- | --- |
| Grabación de video (V) | nada | ±0,95 |
| Render estéreo (R) | nada | ±0,95 |
| Render espacial (R) | sin compresor ni techo; después se atenúa todo junto si el pico pasa de 0,95 | normalizado |
| Parlantes en vivo | realce de agudos +2,5 dB y graves +1,5 dB, saturación tanh, ganancia +3 dB | ≈ 1,17: recorta el dispositivo |

Conclusión: la ruta de grabación está protegida y la de parlantes no del todo. El realce de monitor va después del techo y lo supera. Si se quiere que reviente, conviene que sea la saturación de syNo y no el recorte del dispositivo. El arreglo es mínimo: mover el techo al final de la ruta de monitor. Dos riesgos más. El compresor ataca en unos 3 ms (valor por defecto de Web Audio), así que los transitorios los frena solo el techo. Y una muestra no finita (NaN) se cuenta en el monitor AUDIO, pero nada la neutraliza. El techo protege a los parlantes de excesos digitales, no a los oídos del volumen: ruido sostenido a 0 dBFS sigue siendo posible.

### Lo especulativo

SuperCollider separa la tasa de control de la de audio por eficiencia (Parmenter, cap. 2, p. 56). syNo puede borrar esa frontera en la escritura y dejar la decisión al motor: `v3:s4` y `v:s300` son el mismo gesto a dos velocidades. El cruce de los 20 Hz, donde el ritmo se vuelve timbre, queda inscripto en un signo. Y cuando el modulador muta dentro de un crecimiento, el instrumento empieza a crecer por debajo de la nota: es el primer paso hacia la tesis.

## Capa 6: wavesets como genoma

Propuesta: `W`, una mayúscula libre junto a la familia G A S H R K, convierte un sonido en un genoma de wavesets y lo hace evolucionar generación tras generación. Las transformaciones de Wishart son sus mutaciones, y N U D gobiernan la evolución igual que en los otros crecimientos. Nada de esto está implementado.

### El gen

Un waveset es el tramo de señal entre un cruce por cero y el tercero. En un seno coincide con un período; en una señal aperiódica, su largo y su forma varían mucho (de Campo, cap. 16, p. 491). De Campo observa que Wishart usa los wavesets para transformar sonidos, pero que también sirven como depósito de segmentos de forma de onda para síntesis (p. 491). syNo toma esa segunda vía y la lleva a la genética: el gen es más chico que una nota y más grande que una muestra.

- Fuentes del genoma: la entrada grabada `W(i1'4)` (4 s del canal 1), un sample, o una voz del propio syNo `W(roll)`, renderizada primero. En este último caso el instrumento se alimenta de su propio sonido.
- Análisis: cruces por cero con precisión fraccional, largo y pico de cada waveset, como la clase Wavesets del libro (fig. 16.22, p. 494).
- Tamaño del gen: D waveset contiguos forman un gen. El grupo de 5 de la figura 16.24 es un gen de D = 5.

### Las mutaciones

La tabla 16.1 del libro (p. 493) enumera las transformaciones de Wishart. Cada una tiene una lectura genética y se escribe reutilizando signos que ya existen.

| Transformación de Wishart | Lectura genética | Escritura propuesta |
| --- | --- | --- |
| Estiramiento: repetir cada waveset n veces ("cuentas de altura") | duplicación en tándem | `W(i1'4)3` |
| Omisión: silencio cada m de n, o al azar | deleción | `W(i1'4)~?3` |
| Inversión temporal de cada waveset o grupo | inversión cromosómica | `W<(i1'4)` |
| Inversión de polaridad (medio waveset al revés) | alelo espejo | `W-(i1'4)` |
| Barajado de vecinos | translocación | `W?(i1'4)` |
| Sustitución: otra forma de onda con el largo y la amplitud del original | mutación puntual: cambia la forma, se conserva el ritmo de cruces | `W(i1'4):s` |
| Transferencia: tiempos de una fuente, formas de otra | quimera | `W(i1'4):W(roll)` |
| Intercalado de dos fuentes | recombinación sexual | `W(i1'4 roll)` |
| Distorsión armónica: copias a 2× y 3× superpuestas | poliploidía | `W(i1'4)[1 2 3]` |
| Encogimiento: conservar uno de cada n | selección, cuello de botella | `W(i1'4)/3` |
| Envolvente por grupo | expresión génica | `W(i1'4)e0254` |
| Estiramiento interpolado entre vecinos | mutación gradual | `W(i1'4)4>` |
| Distorsión por potencia | presión ambiental | `W(i1'4)k3` |
| Contorno de alturas aplanado o invertido (fig. 16.31) | domesticación: convergencia a la media | `W(i1'4)uDOR` ajusta cada período a la afinación activa |

La sustitución con `:` es coherente con la regla de las capas 1 y 2: el parámetro implícito de W es su forma de onda. Y como cualquier control acepta `:`, las mutaciones pueden respirar: `W(i1'4)~?3:s0.1` hace que la tasa de deleción oscile cada 10 s.

### Evolución: N U D

`W345(i1'4)~?3:s` se lee así:

- N, generaciones: en cada loop, la salida de la generación anterior es el genoma de la siguiente. Es la lógica de I am sitting in a room de Lucier, pero en el dominio del waveset.
- U, mutación: las transformaciones escritas se aplican siempre; U es la probabilidad de que cada gen sufra además una mutación elegida al azar del mismo conjunto, con semilla por loop.
- D, tamaño del gen: el dígito elige entre \[1 2 3 4 5 8 12 16 24 32\] waveset por gen.

Con A, las hijas clonales heredan el genoma ya mutado: `A534(W(i1'4)'2)`. A es reproducción asexual; el intercalado y la transferencia introducen la sexual. Ahí aparece una dialéctica nueva en la gramática: cruzar dos genomas de instrumentos, por ejemplo un violín con una esfera de feedback.

### Implementación en Web Audio

- Grabación: la entrada pasa por un AudioWorklet que escribe en un búfer circular; al cerrarse la compuerta `'4` se congela como AudioBuffer. El render offline sigue sin poder usar la entrada en vivo, pero sí un genoma ya grabado.
- Análisis en un Worker: cruces por cero fraccionales y tres arreglos Float32 (inicio, largo, pico). Costo lineal.
- Reproducción: un AudioWorkletProcessor por voz recibe el búfer y la lista de operaciones del loop, y concatena wavesets con precisión de muestra. No pueden ser eventos: 4 s de un sonido a 220 Hz son unos 880 wavesets, muy por encima del presupuesto de eventos.
- Determinismo: la lista de operaciones sale de la semilla y del número de loop, así que la misma partitura reproduce la misma evolución.
- Pruebas mínimas: `W(s220'1)` debe reconstruir la fuente salvo en los bordes fraccionales. `W(s220'1)3` debe durar 3 s y seguir sonando a 220 Hz, porque repetir wavesets estira el tiempo sin cambiar la altura.

### Lo especulativo

En una partitura W, la identidad del instrumento no está en un objeto sino en su inventario de wavesets, y ese inventario cambia en cada generación. El instrumento deja de ser una cosa y pasa a ser un linaje. La organología especulativa clasificaría linajes. Un genoma en la generación k de N es, literalmente, un instrumento que todavía no terminó de nacer. De Campo, con Wishart, cambia la arquitectura por la química (p. 464); W da el paso siguiente, de la química a la herencia.

### Decisiones

- Promediado: `%`, que quedó libre al generalizar `:`, se lee como porcentaje de convergencia de cada waveset hacia el promedio de su gen, en largo y en forma. D fija el vecindario. `W345(i1'4)%50` recorre medio camino; `%100` vuelve idénticos todos los wavesets del gen; `%0>100'20` es una herencia por mezcla que avanza durante 20 s. Lectura genética: regresión a la media.
- El genoma se renueva: en cada generación se vuelve a tomar la entrada, y la mutación opera sobre material vivo. `W(i1'4)` nunca queda congelado.
- Todo gen mutado sobrevive; no hay función de aptitud. Lo que decide es la escucha: qué linaje se sigue, se repite o se abandona lo determina el intérprete, y más adelante la capa de escucha (3) con los descriptores de la sala. La selección es perceptiva, no algorítmica.

## Estudio tras Imago (Wishart, 2002)

La pieza de Wishart que mejor encarna la capa 6 es Imago: 25 min 36 s de música fija derivados por completo de un solo sonido de 0,2 s, el choque de dos vasos ([Durham Research Online](https://dro.dur.ac.uk/4403); [IRCAM](https://brahms.ircam.fr/en/work/imago-2)). Es exactamente un genoma y su organismo. Wishart quería que la evolución del material fuera audible: la fuente se transforma hasta aludir a cantos de pájaros, el mar, la voz humana y un gamelán, sin perder nunca el vínculo con el origen ([UYMP](https://uymp.co.uk/publications/trevor-wishart-imago)).

### Qué se puede hacer y qué no

- No es una transcripción. Para estudio privado se usa un fragmento de 0,2 s de ...et ainsi de suite... de Harrison (la obra de la que Wishart tomó su fuente), guardado solo en output/, que git ignora. Una versión pública necesita permiso o dos vasos grabados por vos.
- Las descripciones públicas nombran las alusiones, pero no su orden ni sus tiempos: Durham y UYMP las listan en órdenes distintos. La forma hay que sacarla escuchando la grabación (CD ETC, Electronic Music Foundation, o la reedición Globalalia/Imago).
- Compilar, en sentido literal: CDP es código abierto desde 2014 bajo LGPL y la versión 8 está en GitHub ([ComposersDesktop/CDP8](https://github.com/ComposersDesktop/CDP8)). Compilarlo da un oráculo de prueba: la misma transformación de wavesets en CDP y en W debería sonar igual. Existe además un port a WebAssembly, pero ese envoltorio figura como GPL 3, incompatible con la licencia 0BSD de syNo; conviene usarlo como referencia y no incorporarlo.

### Mapa de alusiones a operaciones W

| Alusión | Operaciones (propuesta) | Por qué |
| --- | --- | --- |
| Vasos (origen) | `W(vasos)` | identidad: el genoma intacto |
| Pájaros | duplicación breve, transposición hacia arriba, deleción densa, contorno afinado | chírridos: cuentas de altura cortas, interrumpidas |
| Mar | barajado, promediado `%`, deleción alta, reverberación | el detalle se disuelve en una masa de ruido coloreado |
| Voz | sustitución con barrido de filtro modulado (`f:s`) | formantes en movimiento sobre el ritmo de cruces del vidrio |
| Gamelán | poliploidía `[1 2 3]`, ajuste a uPEL o uSLD, saturación | syNo ya tiene pelog y slendro: el vidrio se vuelve metalófono afinado |

### Borrador de partitura (sintaxis propuesta, no ejecutable hoy)

```
!t[Estudio tras Imago]
vasos="vasos.wav"
;origen
W(vasos)'0.2
;pajaros
W234(vasos)3uDOR/2~?4p?'40
;mar
W456(vasos)?%80~?6r7'120
;voz
W345(vasos):sf4:s0.2i3r3'90
;gamelan
W345(vasos)uPEL[1 2 3]k2r4'120
;regreso
W(vasos)'0.2
```

Duraciones y orden de secciones son provisionales hasta escuchar Imago. El regreso final sigue la indicación de que la pieza nunca abandona su fuente.

### Experimentos, primera tanda (6 de diciembre de 2026)

Carpeta del estudio: `library/pieces/2002-Trevor-Wishart-Imago/` (README, PROVENANCE, EXPERIMENTS, REFERENCES.bib y herramientas). No está registrada en la biblioteca porque W todavía no compila. El audio vive en `output/imago-2002/`.

El genoma: un choque aislado en el segundo 38,683 de ...et ainsi de suite..., elegido entre 101 candidatos por aislamiento, brillo y tonalidad. Es un solo golpe; los otros candidatos fuertes eran repiques de golpes rápidos.

| Medida | Valor |
| --- | --- |
| Duración | 0,200 s |
| Wavesets | 348, media 0,57 ms |
| Parcial principal | 1864 Hz |
| Par con batido | 1765 y 1780 Hz: dos vasos levemente desafinados entre sí |
| Parciales agudos | 3120 y 3365 Hz, alrededor de −22 dB |
| Ruido de sala | 87–142 Hz, se conserva en el genoma |

Prototipo: `tools/wavesets.py` implementa en numpy cada operación de W (análisis, las 14 mutaciones, afinación con los presets PEL, SLD y DOR copiados de tuning.ts, y evolución N U D con genoma renovado). Es la referencia contra la que se probará el AudioWorklet futuro.

Pruebas que pasan: la identidad es exacta muestra por muestra, y un seno de 220 Hz repetido ×3 dura 3 s con el pico espectral en 220 Hz.

Se renderizaron 23 experimentos: 14 mutaciones aisladas (E01–E14), cuatro bocetos de alusiones (E20 pájaros, E21 mar, E22 voz, E23 gamelán) y un linaje de 10 generaciones (E30, 57 s) en el que cada generación duplica sus genes y muta un cuarto al azar. En los espectrogramas pájaros, mar, gamelán y linaje se diferencian con claridad, y el linaje se densifica generación tras generación. La voz es débil: el movimiento de formantes apenas se ve y necesita otro enfoque, quizás el vocoder de l como portadora.

Nada se juzgó todavía de oído. Siguiente paso: sesión de escucha, orden de las alusiones tomado de la grabación de Imago y, con eso, la partitura provisional completa.

### Segunda tanda: el choque real y la forma según Wishart

La carpeta Trevor Wishart contiene los ejemplos sonoros de Sound Composition (2012). El capítulo 11 «Imago» (pp. 100–113), leído por OCR, da la forma en palabras del compositor, y el disco 2 trae 41 ejemplos de la pieza.

- El genoma real es el ejemplo 1: 0,089 s, mono, con parciales en 1762, 1861, 3120 y 3356 Hz. Son los mismos vasos que el fragmento elegido antes, pero no la misma ocurrencia: la correlación con la grabación de Harrison llega a 0,66. Los experimentos se volvieron a renderizar sobre este choque (223 wavesets).
- Hitos de tiempo que da Wishart: campanas lentas tipo vibráfono en 7:13, que vuelven en 16:25, y recapitulación del gran fugu en 22:50. La duración total es 25:36.
- Estructura: el párrafo 1 (unos 2:53) expone toda la agenda en seis frases: motivo, giro espacial, accelerando que se vuelve altura, secuencia espectral y fugu, caldero espectral con el dipper, pájaros. El párrafo 2 trae el clic, la canica y las colas que aletean. Después se desarrollan cuatro metamorfosis: gamelán, oráculo con voz, fugu con mar, y la coda.
- Varios procesos del CDP que nombra Wishart ya tienen equivalente en la propuesta: Distort replace es `W(...):s`, Mix inbetween es `%` y `>`, shudder es `v:n1p:n1`. Otros siguen pendientes porque viven en el dominio espectral: freeze, blur y stack sincronizado.

La biblioteca local ahora muestra la carpeta 2002 Trevor Wishart Imago con tres partituras que compilan sin errores: genoma, sala de escucha (23 renders) y ejemplos de Wishart (41 secciones con la descripción del libro). El mapa de forma y la partitura provisional completa, con unos 25 minutos en sintaxis propuesta, están en FORM-AND-PROVISIONAL-SCORE.md. El orden de las secciones del medio está inferido del capítulo y hay que confirmarlo con la grabación completa.

## Reinterpretaciones y mutaciones

Las capas 1 y 2 ya se resuelven con `:` (sección anterior). Para el resto del continente, la tabla esboza una reinterpretación y una mutación por carencia, con la misma consigna: reutilizar gramática antes de inventar signos. Toda esta sintaxis es propuesta y debe pasar por parser.ts y sus pruebas antes de existir.

Reinterpretar significa traducir la técnica a la lógica de syNo: un carácter, valores por defecto, contexto. Mutar significa llevarla a la gramática biológica, donde SuperCollider no tiene equivalente.

| Carencia | Reinterpretación syNo | Mutación | Esbozo de sintaxis |
| --- | --- | --- | --- |
| 1. Señales continuas | `:` modula cualquier control (ver capas 1 y 2) | El modulador muta por nodo dentro de un crecimiento | `v3:s4i2` · `n2f5:n3i2` |
| 2. Parámetros dependientes | fuente de `:` = otra voz o la entrada; tiempo en períodos propios | Voces que se escuchan entre sí | `f:roll` · `v:i1` · `'o20` |
| 3. Escucha | descriptores de la entrada (altura, amplitud, onset) como fuentes y disparadores | R tropismo crece hacia la altura que toca el intérprete: el instrumento acústico como sol de la planta | por definir; candidato: letras de descriptor después de i1 |
| 4. Microsonido | `M` nube: densidad en granos/s aplicada a un cuerpo; ventanas nombradas en e | A con D mayor a 2,5 ya dibuja esporas: que ese régimen suene como nube; apomixis granular | `M40>200'8(s?[300:3000]'o20eG)` · `eG` gauss, `eX` expodec, `eR` rexpodec |
| 5. Resonadores | `j[…]` banco modal como procesador de voz o de bus | Cada nodo de crecimiento aporta un modo: un instrumento imaginario que se afina al crecer | `{n1v3'0.004}j[220 607 1189],4` · `j[n1 3 5]` |
| 6. Buffers y wavesets | `W` opera sobre wavesets de una entrada grabada o un sample; transformaciones de la tabla 16.1 (p. 493) | Desarrollado en la sección Capa 6 | `W3,5(i1'4)` · `WU0.2` |
| 7. Azar con memoria | paso máximo dentro del corchete aleatorio: paseo browniano | La memoria sobrevive entre loops: deriva lenta, como un clima | `s?[110:880]/12` |
| 8. Capas de parámetros | `\|` aplica un campo de valores sobre frases ya escritas sin reescribirlas | El campo actúa como ambiente heredado entre secciones; U lo perturba | `(reich reichp)\|(v[2 4 1]f[3 7])` |
| 9. Espacio con tiempo | `p[w x y z]`: DBAP más retardo y atenuación por distancia a 343 m/s | Con rampas aparece el Doppler; la sala deja de ser geometría y se vuelve medio | `p[w -9 0 0]>[w 9 0 0]'6` |
| 10. No linealidad | `k` fuera de un circuito: saturación tanh de voz o bus | — | `{roll}k4r3` |
| 11. Gramáticas sub-evento | L compilado a señal de disparo cuando el paso es muy corto, fuera del tope de eventos | Profundidad de reescritura distinta por voz, como en sturmian constellation | `L[4:9]:0 0>01 1>0 @1=n1'0.002 '0.27` |
| 12. Órganos escritos por el agente | registro de operadores AudioWorklet con nombre | El agente propone un operador DSP y el compilador lo valida como hoy valida voces: el cocinero que se construye a sí mismo | `!organ[flanger]` |
| Extra: espera del intérprete | `;.` fermata: la sección siguiente espera un gesto | La fermata termina cuando la sala calla | `;.` |

Signos libres según la tabla de caracteres del README: j, m, y en minúscula; B C E F I J M O P Q T V W X Y Z en mayúscula; `$` `%` `|` como puntuación. z queda reservado para el operador de pulso y modulación de fase ya decidido. Con `:` generalizado, `$` y `%` quedan libres para capas posteriores.

Una partitura de prueba que combina las propuestas (no ejecutable hoy):

```
!t[Gabor en la sala]
!room[20 8 30] spkOCT
# capa 1: el tremolo acelera hasta volverse timbre
s110v3:s0.5>40'16i3'16
# capa 2: el filtro sigue al microfono; los granos duran 20 periodos
n2f5:i1'16
M20>120'12(s?[300:3000]'o20eG)
# capa 5: resonador que crece, sus modos son los nodos de G
G345 {n1v2'0.003}j[n1 3 5 8],6
;.
```

## Preguntas de investigación en tres capas

1. Analítica. ¿Qué fracción de las 318 figuras puede reescribirse en syNo sin extender la gramática, y cuántas pasan a ser expresables con cada signo propuesto (`%`, `$`, `|`, `M`, `j`, `W`)? Se mide reescribiendo cada figura y comparando su salida con un render de SuperCollider (descriptores espectrales y envolvente). Da un orden de implementación basado en datos, no en intuición.
2. Crítica. Importar señales continuas y dependencias entre parámetros acerca syNo al grafo de UGens, ¿y con eso disuelve lo que lo distingue: densidad de un carácter, valores por defecto (Ley 1) y gramática biológica? La sobrecarga de signos que hoy funciona como pianoforte tiene un límite de ambigüedad. Hay que medir cuándo un lector humano deja de poder predecir el sonido desde el texto.
3. Abductiva y especulativa. Si los wavesets son el genoma y las transformaciones de Wishart sus mutaciones, ¿puede un instrumento crecer por debajo de la nota, de modo que la organología especulativa describa órganos que se fabrican a sí mismos? Llevado al extremo: un lenguaje cuyo agente escribe sus propios operadores DSP (el capítulo 25 hecho por la máquina), y una organología que clasifica instrumentos que todavía no terminaron de nacer.

La tercera pregunta gobierna el proyecto; las dos primeras la controlan. La analítica impide que la especulación se vuelva retórica, y la crítica vigila que syNo no se convierta en un SuperCollider abreviado. El catálogo cuenta familias de técnicas, no su peso musical: una ausencia como Splay se resuelve en una tarde, mientras que la escucha de la entrada cambia la ontología de la partitura.

## Referencias

Las entradas del libro y sus páginas salen del índice del PDF leído hoy. Las demás son Training Data, sin verificar en la web; en los libros ajenos no se indican páginas porque no pude confirmarlas.

```bibtex
@book{wilson2011supercollider,
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  title     = {The SuperCollider Book},
  publisher = {MIT Press},
  address   = {Cambridge, MA},
  year      = {2011}
}

@incollection{mccartney2011foreword,
  author    = {McCartney, James},
  title     = {Foreword},
  booktitle = {The SuperCollider Book},
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  publisher = {MIT Press},
  year      = {2011},
  pages     = {ix--xii}
}

@incollection{cottle2011beginner,
  author    = {Cottle, David},
  title     = {Beginner's Tutorial},
  booktitle = {The SuperCollider Book},
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  publisher = {MIT Press},
  year      = {2011},
  pages     = {3--54}
}

@incollection{parmenter2011ugen,
  author    = {Parmenter, Joshua},
  title     = {The Unit Generator},
  booktitle = {The SuperCollider Book},
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  publisher = {MIT Press},
  year      = {2011},
  pages     = {55--80}
}

@incollection{rohrhuber2011jit,
  author    = {Rohrhuber, Julian and de Campo, Alberto},
  title     = {Just-in-Time Programming},
  booktitle = {The SuperCollider Book},
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  publisher = {MIT Press},
  year      = {2011},
  pages     = {207--236}
}

@incollection{decampo2011microsound,
  author    = {de Campo, Alberto},
  title     = {Microsound},
  booktitle = {The SuperCollider Book},
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  publisher = {MIT Press},
  year      = {2011},
  pages     = {463--504}
}

@incollection{rohrhuber2011dialects,
  author    = {Rohrhuber, Julian and Hall, Tom and de Campo, Alberto},
  title     = {Dialects, Constraints, and Systems within Systems},
  booktitle = {The SuperCollider Book},
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  publisher = {MIT Press},
  year      = {2011},
  pages     = {635--656}
}

@incollection{stowell2011ugens,
  author    = {Stowell, Dan},
  title     = {Writing Unit Generator Plug-ins},
  booktitle = {The SuperCollider Book},
  editor    = {Wilson, Scott and Cottle, David and Collins, Nick},
  publisher = {MIT Press},
  year      = {2011},
  pages     = {691--720}
}

@book{wishart1994audible,
  author    = {Wishart, Trevor},
  title     = {Audible Design: A Plain and Easy Introduction to Practical Sound Composition},
  publisher = {Orpheus the Pantomime},
  address   = {London},
  year      = {1994}
}

@misc{lucier1970sitting,
  author = {Lucier, Alvin},
  title  = {I Am Sitting in a Room},
  note   = {Composición para voz y cinta magnética},
  year   = {1970}
}

@misc{wishart2002imago,
  author = {Wishart, Trevor},
  title  = {Imago},
  note   = {Música fija, 25 min 36 s; estreno Weimar, 6 de junio de 2002; CD ETC, Electronic Music Foundation},
  year   = {2002}
}

@misc{cdp8,
  author = {{Composers Desktop Project}},
  title  = {CDP Release 8},
  note   = {Código abierto bajo LGPL desde 2014; https://github.com/ComposersDesktop/CDP8},
  year   = {2023}
}

@book{roads2001microsound,
  author    = {Roads, Curtis},
  title     = {Microsound},
  publisher = {MIT Press},
  address   = {Cambridge, MA},
  year      = {2001}
}

@article{gabor1947acoustical,
  author  = {Gabor, Dennis},
  title   = {Acoustical Quanta and the Theory of Hearing},
  journal = {Nature},
  volume  = {159},
  number  = {4044},
  pages   = {591--594},
  year    = {1947}
}

@article{stockhausen1959time,
  author  = {Stockhausen, Karlheinz},
  title   = {... How Time Passes ...},
  journal = {Die Reihe},
  volume  = {3},
  pages   = {10--40},
  year    = {1959}
}

@article{mccartney2002rethinking,
  author  = {McCartney, James},
  title   = {Rethinking the Computer Music Language: SuperCollider},
  journal = {Computer Music Journal},
  volume  = {26},
  number  = {4},
  pages   = {61--68},
  year    = {2002}
}

@book{sethares2005tuning,
  author    = {Sethares, William A.},
  title     = {Tuning, Timbre, Spectrum, Scale},
  edition   = {2},
  publisher = {Springer},
  address   = {London},
  year      = {2005}
}

@article{pulkki1997vbap,
  author  = {Pulkki, Ville},
  title   = {Virtual Sound Source Positioning Using Vector Base Amplitude Panning},
  journal = {Journal of the Audio Engineering Society},
  volume  = {45},
  number  = {6},
  pages   = {456--466},
  year    = {1997}
}

@inproceedings{lossius2009dbap,
  author    = {Lossius, Trond and Baltazar, Pascal and de la Hogue, Théo},
  title     = {{DBAP}: Distance-Based Amplitude Panning},
  booktitle = {Proceedings of the International Computer Music Conference},
  address   = {Montreal},
  year      = {2009}
}

@book{prusinkiewicz1990algorithmic,
  author    = {Prusinkiewicz, Przemysław and Lindenmayer, Aristid},
  title     = {The Algorithmic Beauty of Plants},
  publisher = {Springer},
  address   = {New York},
  year      = {1990}
}
```
