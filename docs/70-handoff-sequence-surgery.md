# Handoff · sequence surgery (portamento, legato, `:` durations, local arp)

Paste the block below as the first message of a fresh session in
`/Users/zztt/projects/26-syno-web`.

---

Somos syNo (synthetic Notation), instrumento web en
`/Users/zztt/projects/26-syno-web` (Svelte 5 + Vite; npm test = `tsx --test`,
`npm run check`, `npm run build` anónimo y `npm run build:identified`).
Hoy: **745 tests verdes**, svelte-check 0, default de secuencias **articulado**
(`!sa` sigue aceptado como alias deprecado sin efecto; `!sc` sigue aceptado como
alias legacy de glide, ya no aparece en Library/Help; `!sx` se conserva). Último
deploy: Pages `bef65f5f` y VPS `syno.zztt.org`, commit `9d4c755`.

Leé primero, en este orden: `docs/26-plan-sequence-modes.md`,
`docs/25-plan-arp-rhythm.md` §7, `library/inputs/PLAN.md`, `src/core/arp-note.ts`,
`tests/arp-note.test.ts`, y la sección del emisor de secuencias en
`src/core/parser.ts` (~3130–3400: `sequenceLeaves`, slots, `durationPath`).

## Tarea (en este orden, un commit por paso, tests entre medio)

1. **Portamento `(…)_` y legato `((…))`** en secuencias.
   - Parser de celdas: `src/core/sequences.ts` (`Cell`/`SeqLeaf`) + `sequence()`
     en `src/core/parser.ts`.
   - Emisor: donde un grupo de celdas se convierte en slots. `_` colapsa el
     grupo en un solo barrido de frecuencia (primera → última celda); `((…))`
     conecta las notas sin reataque (legato). Default sigue articulado.
   - Tests: sólo el grupo marcado cambia; el resto y la duración total quedan
     igual; regresión del arp de acorde (`s[cm gm]'arp5s`).
2. **`'` total vs `:` por celda.** `s100[n4 1 2 3 4]:n4` = cada celda n4
   (total 5 negras); `]'n1` = total n1 repartido; `]:[n4 n8 n8 n4 n4]` = lista
   por celda; escribir ambos = error preciso. El `:` de FM/vocoder no se toca.
3. **Arp local**: `s[n3 1 2 3 4'arp5]'n1` (sólo la 4ta celda arpegia) y
   `s[n3 1 2 3 4?1['arp5']]'n1` (10%). Usar `src/core/arp-note.ts`
   (`parseArpNote`, `arpNoteOffsets`, `arpNoteUnitSeconds`), que ya está testeado.
   El arp de una nota suelta (`s220'1'arp7'/2)3`) ya funciona y no se toca.
4. **Clef**: `n1` al inicio de una lista es **clef con octava** (contexto, no
   suena). Hoy se toca como nota: corregir con tests de aceptación
   (`s[n1 3 5 3]` → 3 notas, no 4).
5. **Decisión pendiente, no cambiar en silencio**: el Help dice default C4 =
   261.6256 Hz, pero el parser usa `root=110`. Preguntar antes de tocar; si se
   cambia el default, transpone toda la Library (auditoría de hashes/eventos).
6. **Portamento retro**: los 15 ex-`!sc` fueron migrados a articulado a
   propósito; re-agregar `_` sólo a los que lo necesiten (el diff de `9d4c755`
   los lista).
7. Recién al final: quitar “planned” del Help/README para `:` y `_` **sólo si
   funcionan**, deployar ambos destinos y actualizar `deployment.json`.

## Reglas de trabajo

- **No reescribir el bloque `onMount` de `Workspace.svelte`** (ya rompió la app
  una vez); ediciones aditivas y verificadas con `npm test` + `npm run check`.
- **Nunca** usar `git add -A` (se cuelan `docs/spatial/*.pdf` y
  `experiments/sc-tweet/*.wav`); stagear por archivo.
- Tests primero: escribir el test de aceptación que falla, después el código.
- Deploy: `npm run build` → `npx wrangler pages deploy dist --project-name=notation-review-27 --branch=main`
  → `npm run build:identified` → `chmod -R a+rX dist` →
  `rsync -a --delete dist/ root@46.225.154.68:/opt/syno/dist/` →
  `ssh … 'caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile && systemctl reload caddy'`
  → verificar index/api/SPA 200 en ambos hosts → `deployment.json` → commit/push.
- Español para hablar con el compositor; comentarios de Library desde lo
  musical primero y el engineering después, como en `library/rhythms/`.

Empezá por: `npm test` (línea base), leer el emisor, y escribir los tests de
aceptación de portamento/legato antes de tocar producción.
