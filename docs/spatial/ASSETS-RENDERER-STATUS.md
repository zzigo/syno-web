# WORLD — Three.js, Canvas, GLB, taxonomía y Sims

Historical snapshot: Sims Play-driven motion and segment voices now supersede the anchored-preview limits below; see [SIMS-PLAY-PARTS-STATUS.md](SIMS-PLAY-PARTS-STATUS.md).

2026-12-02. Trabajo local autorizado por el compositor. Sin commit, push ni despliegue. Se preservaron los cambios concurrentes de SCORE, instrumentos y secuencias. Este registro sucede a las capturas históricas STEP1 / STEP2 / DBAP-PROCEDURAL.

## Resultado

- Three.js 0.187.0 por defecto, lazy-loaded; mismo lenguaje wireframe, cámara, controles y paleta SPK. `!xcanvasmode` conserva la vista inicial y `!xthreemode` vuelve a Three. Son mensajes de vista: no reinician las voces. Sin Three.PositionalAudio, HRTF o ambisonics.
- Importación GLB desde drop sobre cualquier superficie del editor y desde el picker existente. Validación previa; original exacto y metadatos en IndexedDB; deduplicación SHA-256. Inserción en una transacción reversible con nombre incremental, sala/posición explícitas y fit de los bounds completos. WORLD se abre automáticamente. Los errores aparecen en un aviso descartable también en móvil.
- GLB conserva transformaciones internas, materiales originales, skins y clips en almacenamiento. Three dibuja la malla wireframe, clona rigs por instancia y reproduce `clip[index]` optativo. Canvas presenta una caja etiquetada. Un recurso local ausente tiene proxy y mensaje de restauración. Tamaño máximo 50 MiB; sin buffers/imágenes externos o decodificadores de compresión en esta entrega.
- `sims[roomN[x,y,z],size,seed[42],evolve[4,8],name[id],sound[voice]]`: evolución pequeña y determinista, fitness sustituta a paso fijo, torneo/cruce/mutación/elitismo, campeón articulado animado en ambos renderers. Campeón anclado al transform de la instancia; no locomoción viva ni reproducción del sistema neural/físico original de 1994.
- `sound[]` en assets y Sims utiliza exactamente la integración de buses y DBAP ya existente. Ningún contexto/motor de audio adicional. La representación visual no modifica los eventos musicales.
- Library → World: nueve estudios. Nuevos 07 Original Canvas, 08 Sims genetic creatures, 09 Drop a GLB. Los seis previos se mantienen. Los scores identificados del compositor siguen fuera de la biblioteca anónima.
- HELP sigue en su capítulo propio final 10; README generado sincronizado. [world.md](../world.md), [matriz de entidades/componentes](ENTITY-COMPONENTS.md), [procedencia Sims](SIMS-PROVENANCE.md) y [referencias de assets abstractos](ABSTRACT-ASSET-REFERENCES.md) documentan implementación y propuestas por separado.

## Archivos de esta ampliación

- Notación/IR: `src/core/types.ts`, `parser.ts`, `visualization.ts`, `context-command.ts`; `src/packages/world/model.ts`.
- Gráficos: `src/components/World.svelte`, `renderer.ts`, nuevos `three-renderer.ts`, `three-resources.ts`, `gltf.ts` dentro de `src/packages/world/`.
- Recursos/importación: nuevos `asset-format.ts`, `asset-store.ts`, `placement.ts`, `src/editor/world-assets.ts`; integración en `src/components/Editor.svelte` y `src/App.svelte`.
- Procedural: nuevo `src/packages/world/sims.ts`; tests nuevos `tests/world-assets.test.ts`.
- Dependencias/entrega: `package.json` + lock, `@types/three` sólo desarrollo; Vite prebundles de loaders para evitar recargas de descubrimiento durante el primer drop en dev. CSP permite recursos locales data/blob, conservando restricciones de scripts. MIT de Three copiada íntegra a `vendor/THREE-LICENSE.txt` y distribuida en `public/licenses/three-MIT.txt`; THIRD_PARTY_NOTICES actualizado.
- Ejemplos y documentación citados arriba; scripts/manifiestos de Library y README/HELP sincronizados. No se editó el HTML original suministrado; su hash está en SIMS-PROVENANCE.

## Check

`npm run check`: exit 0, 0 errores / 0 warnings. `git diff --check`: limpio.

## Tests

`npm test`: **629 tests, 629 aprobados**. Siete pruebas nuevas cubren mensajes de vista sin cambio musical, componentes y presupuestos, inserción/nombres/fit completo en salas pequeñas, colocación con origen compartido, rechazo de GLB inválidos/externos/cíclicos/comprimidos y presupuestos, evolución reproducible/elitismo/poses finitas, y equivalencia musical de primitivas/GLB/Sims con sound[].

## Build

`npm run build`: exit 0; control de anonimato aprobado. Aviso Vite por chunks >500 kB: el chunk compartido de Three ocupa ~596 kB minificado / 148 kB gzip y se carga bajo demanda; persiste también el bundle principal grande anterior. No se desplegó el resultado.

## Navegador

Chromium local, Playwright instalado en el equipo. Evidencia reproducible ignorada en `output/spatial/`:

- `world-assets-browser.mjs`, `assets-browser-results.json`: **11 grupos**. Three/WebGL real por defecto; drop sobre zona orbit; GLB rigged exacto en IndexedDB; dedup y Undo de instancia; deformación de malla por clip; popout/navegación/redock; recarga; Canvas ↔ Three; Sims animado; cambio de renderer con audio vivo sin reconstrucción de voces; móvil 380 px; ninguna excepción de runtime.
- `world-dbap-browser.mjs`, `dbap-browser-results.json`: **8 grupos**. Nueve estudios; SPK y último mundo válido; PCM offline de ocho canales igual al kernel DBAP para voz/reverb/feedback; array fijo al rotar; cambio de alcance con WORLD cerrado sin reconstruir voces; tránsito L; gestos táctiles; ninguna excepción.
- `world-production-browser.mjs`, `production-browser-results.json`: **4 grupos** sobre el bundle compilado servido localmente con la CSP del proyecto. Picker móvil real, GLB abstracto con PNG embebido, bytes persistidos exactos, recursos blob cargados, WebGL sin errores; GLB inválido conserva score y muestra aviso visible/descartable a 380 px; ninguna excepción/error de consola/violación CSP. Sólo se sustituye la consulta ajena de inventario AI por una respuesta vacía, pues ese servidor estático no sirve API; no se simulan gráficos, archivos, IndexedDB o audio.

Capturas inspeccionadas: `world-rigged-glb.png`, `world-sims-three.png`, `world-production-mobile.png`; también se guardan Canvas/móvil y las escenas previas. El dev habitual permanece en http://127.0.0.1:5191/.

## Límites explícitos

Los originales pertenecen al almacenamiento del origen/browser: `.syn` y links contienen referencias, no el GLB. Guardar los originales con su nombre original junto al score para restaurarlos en otro origen. No hay aún bundle portable, administrador/exportación de recursos, retargeting, control de avatar, sensores/objetivos, emisión por hueso, físicas/colisiones, evolución online o exportación GLB del campeón. El fit garantiza bounds iniciales, no la envolvente de toda animación importada. Los datos de rig no convierten por sí solos una escultura en agente.

La salida multicanal se verificó numéricamente, no en una interfaz/PA física. Se preservan los límites documentados del monitor estéreo y del registro de trayectorias.
