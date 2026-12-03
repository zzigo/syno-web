# Sims — Play y sonido por partes

2026-12-03. Trabajo local, sin commit/push/despliegue. Preservado el trabajo concurrente de SCORE, secuencias y otros instrumentos. Sucede a la etapa de preview anclado registrada en ASSETS-RENDERER-STATUS.

## Implementado

- Sims queda quieto antes de Play. El transporte existente activa motores articulados de resorte/amortiguación a 60 Hz, gravedad, contacto de los bounds del cuerpo con suelo y límites de sala, reflexión amortiguada y reacción horizontal simplificada de los motores. Stop/panic restaura spawn y pose inicial. Three y Canvas comparten las mismas poses, sin integraciones por frame de UI.
- Sims sin voces también acepta Play y sigue hasta Stop, independientemente de Loop. No se inventa un evento sonoro o un sintetizador silencioso para lograrlo: el scheduler existente mantiene el transporte. Otras escenas puramente geométricas conservan su preview. Las escenas con música conservan duración/Loop; la trayectoria continúa entre loops musicales.
- `part[0,sound[body]],part[1,sound[limb]]`: una expresión musical previa y un bus independiente por segmento. Índice base cero, raíz=0, primer hijo=1. Cada salida toma el centro articulado escalado en metros. Partes no asignadas silenciosas; `sound[]` de criatura sigue siendo una salida raíz adicional. Se preservan efectos, feedback y el kernel DBAP físico/virtual existente; no Three audio, HRTF o ambisonics.
- El compilador rechaza índices duplicados, fraccionarios, fuera de 0–7 o inexistentes para el campeón/semilla elegidos y voces inválidas. Informa el número real de segmentos. Buses etiquetados `worldProp` + `worldPart`; cambios de binding pertenecen a la identidad musical; posiciones, tamaño, semilla y configuración genética siguen siendo ediciones espaciales si sus bindings continúan válidos. Se mantienen límites globales de voces/buses.
- El scheduler actualiza el audio a 25 ms aunque WORLD esté cerrado, con el último listener. Live usa el tiempo del contexto para la emisión y tiempo audible para la vista; ganancias suavizadas a 25 ms. Offline usa la misma trayectoria y automatiza ganancias cada 50 ms, interpoladas por Web Audio, con el listener escrito/default.
- Nuevos `src/packages/world/sims-motion.ts` y `tests/world-sims.test.ts`; ampliados modelo/parser/OutputBus/identidad musical, renderer Canvas/Three, WORLD, listening/emitter, engine y guard de Play. Cachés acotadas de estado/checkpoints permiten consultas repetibles desde vistas y audio sin dependencia de su orden.
- Ejemplo `library/world/10-Sims-parts.syn` (quad, dos voces, 9 s, Loop ON) en Library → World, que ahora tiene diez entradas. El ejemplo 08 explica Play/Stop. HELP permanece en capítulo propio final 10; README, docs/world, matriz de componentes y procedencia Sims sincronizados.

## Alcance físico

Es una dinámica motora/contacto simplificada inspirada en el experimento del usuario, no el solver de cuerpos rígidos/control neural de Karl Sims 1994. La selección genética rápida previa se conserva; su fitness no es una medida exacta de la nueva dinámica geométrica. No hay contactos entre criaturas, reacción de masa por articulación, objetivos/sensores, evolución online ni binding de huesos GLB. Los cuerpos más grandes que su sala no pueden quedar contenidos físicamente. La cámara continúa libre de colisiones.

## Check

`npm run check`: 0 errores, 0 warnings. `git diff --check`: limpio.

## Tests

`npm test`: **640/640 aprobados** en el checkout compartido. Cinco pruebas nuevas verifican buses/efectos/feedback por parte, validación de índices y voces, identidad musical frente a ediciones geométricas, determinismo independiente de consultas/rewind, caída/contactos/propulsión/poses finitas y coincidencia entre centro dibujado y emisor DBAP móvil. Los 207 presets registrados compilan. La verificación detectó y corrigió el delimitador de repetición dentro de la definición musical del ejemplo nuevo.

## Build

`npm run build`: aprobado, incluido control de anonimato. Persiste el aviso de chunks >500 kB. No se desplegó.

## Navegador

`output/spatial/world-sims-browser.mjs` / `sims-browser-results.json`: **9 grupos aprobados**, sin excepciones de runtime. Reposo previo; Play geométrico por más de un segundo; Stop/restauración; equivalencia de transporte en Canvas/Three; dos voces por parte con WORLD cerrado; render PCM de cuatro salidas separando las frecuencias 200/600 Hz y comparando su distribución con DBAP en t=.3 y 2 s (error normalizado <.025); rechazo de parte ausente/retención del mundo válido; móvil 380 px y panic; ninguna excepción. Capturas `world-sims-play.png` y `world-sims-parts-mobile.png`.

Regresión `output/spatial/world-dbap-browser.mjs`: **8 grupos aprobados**. Diez estudios, SPK y draft inválido; ocho canales offline para voz/reverb/feedback; invariancia del array frente a yaw; cambios de alcance con WORLD cerrado sin reconstrucción de voces; recorrido L; gestos táctiles; ninguna excepción. Evidencia en `dbap-browser-results.json`. Se usó Chromium/Playwright local; salida PA/interfaz física no probada.

Dev permanece en http://127.0.0.1:5191/.
