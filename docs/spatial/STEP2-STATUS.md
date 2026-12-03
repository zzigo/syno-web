# SyNo Spatial — etapa 2 / objetos sonoros por proximidad

Historical integration snapshot. Current Three.js / Canvas / GLB / Sims behavior and verification supersede renderer and asset limits here: see [ASSETS-RENDERER-STATUS.md](ASSETS-RENDERER-STATUS.md) and [world.md](../world.md).

> Historical snapshot of the initial stereo delivery. The later authorized DBAP/array/procedural extension supersedes its stereo-only restrictions; see DBAP-PROCEDURAL-STATUS.md and docs/world.md for current behavior.

2026-12-02. El compositor autorizó avanzar desde etapa 1 y eligió primero «Objetos sonoros: escucharlos al acercarse y recorrerlos». Todo local, sin commit, push ni despliegue.

## Contrato ejecutable

`drone=s110v2e0'60` define música ordinaria. `sphere[room0[2,1.5,3],.5,sound[drone]]` la instancia en un objeto. `cube[room0,sound[drone]]` usa tamaño/posición por defecto. La expresión debe estar definida antes del bloque; se aceptan parámetros con default. No se agrega un segundo sintetizador ni intérprete de música. Coordenadas y dimensiones son metros directos.

Se reutiliza el compilador de named calls bajo un bus exterior por objeto. Las voces y sus efectos pasan por un adaptador estéreo de escucha: amplitud 1/max(1,distancia), paneo por orientación horizontal, silencio entre rooms, suavizado de 25 ms. Los props sonoros son ámbar en el wireframe. Player/cámara es el listener local; no modifica la partitura ni reinicia voces al desplazarse. El audio usa el mundo aplicado del documento en reproducción; otro editor no lo controla. Cerrar WORLD conserva la última escucha.

## Archivos propios de etapa 2

- `src/packages/world/model.ts`: referencia tipada `SoundBinding`, lectura validada de sound[name].
- `src/packages/world/listening.ts`: listener y función pura de distancia/pan/aislamiento de room.
- `src/packages/world/audio.ts`: adaptador Web Audio Gain + StereoPanner con cleanup y suavizado.
- `src/core/parser.ts` / `types.ts`: compilación a named calls y buses existentes con referencia al prop.
- `src/core/visualization.ts`: identidad musical incluye las referencias sonoras, excluye los cambios de geometría.
- `src/audio/engine.ts`: crea y libera adaptadores por bus, recibe listener local, incluye el mismo camino en render offline.
- `src/components/World.svelte`: envía listener solo para el editor dueño de la reproducción.
- `src/packages/world/renderer.ts`: color de objetos sonoros.
- `tests/world-sound.test.ts`: compilación, reutilización, buses/feedback, diagnósticos, identidad musical, distancias, paneo y rooms.
- `library/pieces/2026-syNo-FYRDRØM/03-Sound-objects.syn`: tres objetos en dos salas; no se registra en la Library anónima.
- `src/core/help-content.ts` / `README.md` y `docs/world.md`: capítulo 10 propio al final de HELP y referencia sincronizada.

## Límites explícitos

Escucha estéreo, sin HRTF, oclusión, Doppler ni acústica física. !spk se rechaza en scores con objetos sonoros. No hay movimiento autónomo, walk/goal, disparadores de acciones, portales, assets, red ni IA espacial. No se afirma completado el roadmap artístico entero de etapa 2. Las frases cortas repiten con el loop global, no con un reloj autónomo. Render offline usa el player escrito/default a yaw 0; captura estéreo en vivo sí recibe los cambios de escucha, pero no guarda un log de trayectoria.

## Verificación

14 tests propios de WORLD y sonido pasan. La prueba de navegador comprueba los gestos touch reales y la señal sonora (RMS en vivo y render offline). Resultados finales en el cierre de este documento y evidencia local en `output/spatial/`.


## Cierre verificado — 2026-12-02

### Check

`npm run check`: exit 0, 0 errores y 0 warnings de Svelte/TypeScript.

### Tests

`npm test`: 613 tests, 613 aprobados, 0 fallidos. Incluye 14 tests propios de WORLD/sonido. El fallo transitorio en 19-vl del árbol compartido ya no aparece en esta ejecución final; no se modificó ese preset desde Spatial.

### Build

`npm run build`: exit 0. Pasó `check-review.mjs`: sin identificadores conocidos, dominios personales, branding del gateway ni source maps en assets de revisión. Vite conserva el aviso de chunks mayores de 500 kB. Los ejemplos identificados FYRDRØM no están registrados en la biblioteca pública.

### Navegador

Chromium local con Playwright: 20 comprobaciones aprobadas, sin errores de runtime. Canvas sin barras, R, teclado en metros, conservación de cámara, drafts inválidos, cambio de sala, wheel/drag, Play geométrico sin audio, un dedo, pinch y traslación de dos dedos mediante eventos touch reales de CDP, 380 px, popout/redock, cerrar/reabrir, Cmd/Ctrl+6, sonido por proximidad, posición editada sin reinicio de voces, panic, audio offline y HELP capítulo 10 al final. Señal RMS en vivo: 0.000905 lejos → 0.008390 cerca. Render offline verificó ratio de amplitud ≈10 entre 1 m y 10 m, y mayor energía derecha para un emisor a la derecha.

Evidencia reproducible local (ignorada por git): `output/spatial/world-browser.mjs`, `browser-results.json`, `verification.json`, logs y capturas `world-desktop.png` / `world-mobile.png`. El script de navegador usa el Playwright ya instalado en el runtime de Codex y Chromium local; no agregó dependencias al proyecto.

Dev activo: http://127.0.0.1:5191/ (loopback, Cmd/Ctrl+6 abre WORLD). Se preservó el servidor y trabajo del otro agente. No se creó commit, no se hizo push ni despliegue. El árbol compartido contiene también cambios de SCORE/modal/biblioteca del otro agente; no deben atribuirse a Spatial.
