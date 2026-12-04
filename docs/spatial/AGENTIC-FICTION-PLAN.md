# Ficción agéntica en WORLD: hacia un *Nothing, Forever* de livecoding

Estado: diseño, 2026-12-03. Nada de esto está implementado salvo lo marcado ✓. Ver [ENTITY-COMPONENTS](ENTITY-COMPONENTS.md).

## 0. Principio

Un único prompt fija la intención (emoción, contenido, curva dramática). Un agente director compone la escena **solo con el inventario que syNo ya tiene** (entidades, componentes, voces, presets) y lo escribe como texto syNo. El compilador valida cada edición antes de aplicarla. La arquitectura no cambia: el agente es un autor más del score, no un motor nuevo.

Tres consecuencias:

- El score es la memoria del mundo: el estado actual es el texto actual.
- Cada intervención es una edición registrada, con hash encadenado. Las llamadas al modelo no son deterministas; el log sí lo es, y permite reproducir la función.
- El agente no puede inventar tecnología: lo que no está en el manifiesto de capacidades no existe para él.

Referente: *Nothing, Forever* (Mismatch Media, 2022), sitcom generada sin fin y transmitida en vivo. La diferencia que importa aquí: allí el motor era un juego cerrado y el texto un guion; aquí el texto **es** el instrumento, y cada gesto del agente es notación legible y editable en vivo.

## 1. Ontología de la ficción → capas de syNo

| construcción audiovisual | en syNo | estado |
|---|---|---|
| personaje | `asset[...]` + `name[]` + `path[]` + `clip[]` + voz | ✓ (tres figuras, voz y lengua por frase) |
| relator en off | voz no adjunta (`pit`), `l_[...]` con subtítulos | ✓ |
| música extradiegética | voces no adjuntas, frontales | ✓ |
| sonido diegético / foley | `sound[]` y `part[]` en entidades, DBAP | ✓ (foley por evento: futuro) |
| voz diegética | `l[...]` adjunta a un personaje (`sound[]`) | ✓ |
| cámara y montaje | `cam[]`, secciones `;nombre`, cortes | ✓ |
| luz y tratamiento de imagen | `view[]` | ✓ |
| títulos, créditos, subtítulos | `credits[]`, `l_` | ✓ |
| ambiente (amanecer, día, ocaso, noche) | `env[...]` = cielo + luz sobre `view[]` + paisaje sonoro syNo | ✓ |
| prosodia y emoción | `l[@/whisper …]`, `!mood` | ✓ |
| curva dramática | envolvente de escena `arc[...]`, leída por el agente y por los moduladores | propuesta §5 |

## 2. Avatares

Hecho ✓ (2026-12-03): `spiralfigur01` y `scheibenfigur01`, más `sprechen` y `wenden` en las tres figuras. Ver [figuren](figuren.md). La figura no humanoide queda pendiente.

Mínimo dos más, generados como `kunstfigur01` (primitivas, skin rígida, metros, frente +Z) y con el **mismo nombre de joints y el mismo juego de clips**, para que el agente pueda intercambiarlos:

- clips estándar: `atem` (reposo), `marsch` (caminar), `geste`, `kreisel`, `kopf` (cabeza en loop: hablar/escuchar), más `sprechen` (hablar: mandíbula/cabeza con acentos) y `wenden` (girar).
- propuestas: `spiralfigur01` (cuerpo de espirales y conos, más alta), `scheibenfigur01` (discos, baja y ancha), y una no humanoide (`kugelwesen01`, esfera con apéndices) para probar que la gramática no presupone un cuerpo humano.
- cada avatar en la librería con su ficha (`docs/spatial/<id>.md`) y sus mapeos `extras.syno`.

## 3. Voces, lenguas y prosodia

Hecho ✓ (2026-12-03): `!lang`, `!voice`, `l[@voz]`, `l[@voz:lengua]`, `l[@:lengua]`; espeak-ng en el worker de voz; caché por voz y lengua. Estudio: Library → World 18.

Prosodia hecha ✓ (fase 3): `l[@/whisper …]`, `@/shout`, emociones `calm`, `urgent`, `sad`, `joy`, `cold` (una entrega y una emoción por frase), `!mood` como valor por defecto. Susurro = vocoder de 16 bandas con portadora de ruido + convolución con 40 ms de ruido + traza seca; grito = drive, presencia, compresión, +2 st; las emociones cambian velocidad de Kokoro (nuevo render en caché), altura (re-pitch con la duración escrita conservada) y filtros. Código: `src/core/voices.ts` (PROSODY), `src/audio/lyric-prosody.ts`.

Disponible en seshat (`packages/seshat/apps/web/src/scripts/read-aloud.ts`): Kokoro local con voces `af_heart`, `af_bella`, `am_michael` (inglés) y `ef_dora`, `em_alex`, `em_santa` (español), el español vía fonemizador `espeak-ng` (wasm) y llamada directa al modelo con el vector de estilo de la voz. Ese camino se porta a `src/audio/lyric-worker.ts`.

Lenguas: Kokoro v1.0 trae voces para inglés (EE. UU. y RU), español, francés, italiano, portugués de Brasil, hindi, japonés y chino (verificar la lista vigente al portar). **No trae alemán**: con `espeak-ng -v de` se obtienen los fonemas alemanes, pero leídos por una voz de otra lengua (acento); un alemán nativo requiere otro motor local (por ejemplo voces Piper en ONNX) — a evaluar.

Notación propuesta (no `!spklang`: `!spk` ya es la disposición de altavoces):

```syno
!lang es                        lengua por defecto del score
!voice dora                     voz por defecto
l[@alex Hola. ¿Me escuchás?]    voz por frase
l[@heart:en I am the figure.]   voz y lengua por frase
```

Prosodia (sobre la cadena existente, sin otro motor):

| gesto vocal | realización |
|---|---|
| susurro | voz → convolución con ruido (respiración) + filtro de banda, poca voz seca |
| grito | ganancia + `x` amp + compresión, formantes hacia arriba |
| canto | vocoder `:s[...]` ✓ |
| perfil emocional | velocidad, altura, energía y pausas por frase (`calmo`, `urgente`, `triste`, `irónico`), como preset nombrado |

Sintaxis a decidir: sufijo de prosodia en `l` (`l[...]~w` susurro, `~s` grito) o perfiles nombrados (`l[...]%sad`).

## 4. Moduladores de ambiente

Hecho ✓ (fase 3): `env[sunrise'12 sunshine'18 sunset'14 night'16]` (alias dawn, day, dusk) en `x[]`. Cada ambiente = color de cielo + offset de luz que se apila sobre `view[]` + paisaje sonoro escrito en syNo (grupo de 8 s repetido a lo largo del segmento). Un grupo del score con el nombre del ambiente reemplaza su paisaje. Crossfade de entrada min(5 s, mitad del segmento); el último se sostiene. Código: `src/packages/world/env-presets.ts`. Estudio: Library → World 19. Pendiente: niebla y luz en el renderer 3D, presets editables desde el score.

`env[sunshine'0 sunset'40 night'70]` en `x[]`: cada preset es (a) valores de `view[]` (luz, saturación, tono, colorizado, contraste), (b) un paisaje sonoro escrito en syNo como definición de librería (pájaros discretos, viento, grillos, ciudad lejana), (c) a futuro, color de fondo y niebla en el renderer. Transiciones por crossfade sobre el reloj del score. Los presets son datos editables, no código: `env.sunset=view[...] sound[...]`.

## 5. El gesto como meta-carácter

En syNo un carácter es un sonido o una operación. En la ficción, la unidad mínima ya no es un carácter sino un **gesto**: una intención que crea ficción y se despliega en varias capas a la vez (cuerpo, voz, cámara, luz, música). Tres niveles posibles:

1. Gestos nombrados como componentes: `meet[gelb,rosa]`, `flee[schwarz]`, `confess[rosa]`. Legibles, verbosos.
2. Glifos dramáticos con dígitos, como la abreviatura de crecimiento `G234`: un glifo de tensión/encuentro/ruptura con tres cifras (intensidad, distancia, duración). Compactos, fieles a la filosofía de un carácter; requieren un alfabeto propio que no choque con las mayúsculas biológicas.
3. Curvas: `arc[tension 0>9>3'98]` como envolvente de la escena que leen el agente, `env[]`, la música y la prosodia.

Recomendación inicial: 3 como base (una curva es notación musical), 1 para el vocabulario del agente, 2 como destilación posterior cuando el vocabulario esté estable.

El agente se invoca con el sigilo ya establecido, `&`, a nivel de mundo:

```syno
x&[a comedy of three bodies that slowly become a tragedy; tension rises, a night falls; Spanish]
```

## 6. Agente director recursivo

Hecho ✓ (fase 4, 2026-12-03): `x&[prompt]` con `lang xx` y `arc 1>3>8>2'240` opcionales. Código: `src/agents/director/director.ts` (manifiesto, mensajes, validación, puesta en escena, escritura del bloque, log), `OrfPod.svelte` (`directRegion`), parser (`x&[]`, escenario vacío inicial, región `target:'world'`). Operaciones: enter, exit, say (figura o narrator, con prosodia), move, approach, withdraw, gesture, env, music (silence, drone, pulse, chorale, tension), shot; sin shots, la cámara sigue el diálogo según la tensión. El bloque `#&{ x& director … #&} x& director` guarda `#& state` y `#& log` (SHA-256 encadenado sobre las operaciones). Las frases nuevas se renderizan mientras suena la escena actual (`engine.hotUpdate` ya no exige Play) y la escena entra en el próximo loop. Filtro: limpieza de texto + lista local `syno.director.denylist`; la instrucción de sistema pide contenido apto para público general. Estudio: Library → World 21.

Segunda vuelta ✓ (2026-12-03, propuestas 1–8):
1. Sin silencio muerto: una escena siempre preparada (no se pide otra mientras la adoptada espera el loop); respuesta tardía (80 % de la escena), fallida o rechazada → interludio escrito por código.
2. Memoria larga: sinopsis cada 5 escenas; fichas por personaje (deseo, miedo, rasgo, relaciones, motivo, figura, voz) en `#& state` y en una biblioteca local de elenco (`localStorage syno.cast.v1`): los personajes vuelven entre scores. Paso siguiente: base compartida.
3. Cuerpo y cara por la voz: envolvente real de cada frase (`speech-envelope.ts`, `engine.speechLevel`) → cabeza y halo de las figuras, mandíbula y labios de chimera. Paso siguiente: visemas desde los fonemas de espeak.
4. Forma por código: `arc` elige música, colorea líneas sin prosodia, fija el ritmo de cortes; `day N` mueve la luz.
5. Proxemia: distancia al oyente más cercano → reverb y volumen; personaje conocido fuera de escena habla desde la puerta.
6. Motivo de cuatro notas por personaje (del nombre y la figura) al entrar y salir; pasos sonoros al caminar. Pendiente: subagente compositor sobre la capa musical.
7. `x&+[texto]`: intervención del performer, usada una vez.
8. ❄ congelar: tomas `#& take` → score que se repite sin modelo, mismos hashes.

Tercera vuelta (después de la primera prueba larga, 2026-12-03): escenas sin relleno (duran lo que su acción, 6–40 s; frases encadenadas; música escrita a la longitud exacta de la escena; el paisaje sonoro de `env[]` se corta con su segmento), reglas de ritmo en el prompt (in medias res, 3–5 réplicas, conflicto antes de la escena 3), planos cortados sobre las réplicas, susurro 60 % voz / 40 % aliento y más bajo, a lo sumo un susurro y un grito por escena, reloj de cabecera con el tiempo total, objetos con significado y sonido (`object`, `find`), crecimiento paulatino del espacio por L-system.

Pendiente: personajes con su propio `&` (§8.3); moderación más fuerte que una lista local; base compartida de elenco.

Ciclo por sección (o cada N segundos):

1. Entrada: el prompt; el estado actual (resumen del IR de `x[]`: entidades, posiciones, quién habla, ambiente, curva); el **manifiesto de capacidades** generado desde el parser (entidades, componentes, assets de librería, clips, voces, presets, rangos); el log de lo ya ocurrido.
2. Salida: operaciones acotadas en JSON (`add_entity`, `remove_entity`, `walk`, `play_clip`, `say`, `shot`, `env`, `cue_music`, `section`), traducidas a texto syNo por código, no por el modelo.
3. Validación: compilar; si falla, se descarta y se registra. Si pasa, se aplica en el siguiente límite de sección (modo U loop), como hoy hacen los agentes `&`.
4. Registro: cada edición entra al log con hash encadenado.

Restricciones: usa el gateway y BYOA existentes (ningún backend nuevo); un filtro de contenido sobre el texto generado antes de que llegue a voz o subtítulos (*Nothing, Forever* fue suspendido por una línea generada); la build anónima no expone el agente identificado.

## 7. Fases

1. Voces y lenguas: portar el camino de seshat (español ya; francés, italiano y portugués vía espeak); `!lang`, `!voice`, `l[@voz ...]`; caché por voz y lengua ✓ ya preparado (la clave incluye voz).
2. Dos avatares más con el juego de clips estándar, incluido `sprechen`.
3. Prosodia (susurro, grito, perfiles) y `env[]` con tres o cuatro presets y sus paisajes sonoros.
4. Agente director `x&[...]` con manifiesto, operaciones, validación y log.
5. Otro ciclo: MediaPipe (rostro y manos) de agentes conectados.

## 8. Preguntas

1. Analítica. ¿Qué conjunto mínimo de operaciones (entrar, salir, caminar, decir, mirar, cambiar luz) basta para que un agente produzca escenas que un espectador describa con la curva dramática pedida? Medible: pedir curvas distintas, encuestar o anotar la tensión percibida por sección, comparar con `arc[]`.
2. Crítica / sintética. Si el agente escribe el score, ¿dónde queda la autoría: en el prompt, en el manifiesto que limita lo posible o en el log que lo hace reproducible? ¿Y qué distingue una ficción generada de una notación que se interpreta a sí misma?
3. Abductiva–especulativa (explícitamente especulativa). Un mundo en el que los personajes también tengan un `&` propio, con prompts que solo ellos leen: el director ya no escribe la escena, negocia con figuras que desean. La partitura dejaría de ser una obra y pasaría a ser una sociedad.
