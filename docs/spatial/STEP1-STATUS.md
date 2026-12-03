# SyNo Spatial — etapa 1 / integración local

Historical integration snapshot. Current Three.js / Canvas / GLB / Sims behavior and verification supersede renderer and asset limits here: see [ASSETS-RENDERER-STATUS.md](ASSETS-RENDERER-STATUS.md) and [world.md](../world.md).

Fecha: 2026-12-02. Checkout: `/Users/zztt/projects/26-syno-web`, rama `codex/initial-web`. Sin commit, push ni despliegue; el compositor coordina un commit conjunto con otro agente. La etapa 2 fue autorizada explícitamente después y se registra por separado en STEP2-STATUS.md.

## Comparación y preservación

HEAD inicial: `3b18a7b`. El único cambio local inicial era la carpeta no rastreada `docs/spatial/`; sus documentos se conservaron. Se leyeron AGENTS.md, el handoff, el prompt y los dos PDFs de contexto. Se recuperó también el chat referenciado.

Se obtuvo `origin/feat/spatial-world-step1`, commit `7cb5bcd666df65bc295e0523ef712ea931c416bc`, cuya base es `3770421c5ed2ad0942dfde8cb0bc28742835a45c`. Comparar árboles completos habría eliminado cambios más nuevos del pod SCORE. Se aplicó únicamente el diff del commit espacial sobre su padre. App, Workspace y tipos se integraron manualmente, agregando WORLD sin reemplazar las entradas actuales. No hubo cambio de rama, reset, stash ni cherry-pick.

Durante el trabajo aparecieron cambios concurrentes de otro agente en SCORE, notación, modal/audio, biblioteca y CSP. No forman parte de la implementación Spatial ni se restauraron. Las verificaciones globales describen el árbol compartido al ejecutarse, no atribuyen esos cambios a Spatial.

## Implementación Spatial

- `src/packages/world/model.ts`: rooms implícitos de 3 m, cube/sphere/player, límites y datos deterministas. Por decisión posterior del compositor, coordenadas directas en metros (incluidos valores negativos), salas de hasta 1e9 m por eje y navegación libre sin colisión. Corregida la inferencia del tipo de prop del commit remoto.
- `src/packages/world/renderer.ts`: perspectiva wireframe, clipping cercano, cámara y límites de habitación.
- `src/packages/world/ranges.ts`: rangos léxicos, incluidos drafts incompletos, excluyendo literales/comentarios/samples de otros dominios.
- `src/core/parser.ts` / `types.ts`: AST y salida world, una declaración raíz, world-only válido sin tiempo musical, exclusión de secciones automáticas y del conteo de acciones en loops raíz; diagnósticos sin mundo parcial.
- `src/components/World.svelte`: preview, teclado, drag, gestos táctiles, cambio de sala por teclado y R de reset sin barras fijas. El efecto evita seguir camera/room como dependencias y conserva la navegación durante cambios compatibles; document/player nuevos restablecen spawn. Frames usan la ventana propietaria y no dibujan canvases ocultos.
- App / Workspace: icono, palette, dock y **Cmd/Ctrl+6**, conservando todos los pods/atajos anteriores. El Cmd+5 del commit remoto ya estaba ocupado por Agents.
- `state.svelte.ts`: Play world-only informa preview sin iniciar el motor sonoro.
- `visualization.ts`: x[] se excluye de identidad musical para no ensuciar/reiniciar audio por cambios espaciales.
- `number-roles.ts`, `context-command.ts`, `editor/syntax.ts`: WORLD se resalta y documenta como dominio espacial; sus números no se ofrecen como controles musicales PLAY. HELP se ubicó en un capítulo propio final (10), no en Getting Started.
- Ejemplo identificado local en `library/pieces/2026-syNo-FYRDRØM/01-World.syn` y `02-Z-tunnel.syn`; no se agrega al manifiesto anónimo. `docs/world.md` es la referencia actual de gramática y límites.

## Verificación

Resultados finales en «Cierre verificado» abajo; logs y capturas locales en `output/spatial/` (ignorado por git).

## Alcance cerrado

Solo rooms, primitivas y navegación local. Etapa 1 no agrega enlaces sonoros, assets externos, L-system espacial, topología/portales, red ni agentes. El usuario autorizó luego objetos sonoros por proximidad como primer alcance de etapa 2. El proyecto artístico conserva sus propuestas como investigación, no como funcionalidades ya implementadas.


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
