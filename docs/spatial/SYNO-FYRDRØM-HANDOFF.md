# SyNo Spatial / FYRDRØM — transferencia a Codex

Fecha: 2026-12-02. Documento de continuidad conceptual y técnica de la conversación en ChatGPT. Conserva el planteamiento original, la discusión arquitectónica y las decisiones de implementación; las respuestas largas se consolidan en texto y tablas (no es una exportación literal de todos los widgets gráficos). La tarea inmediata es sincronizar y verificar el trabajo en la carpeta local existente, no crear otro proyecto.

## 0. Instrucción inmediata para Codex

Trabaja sobre el checkout local existente de SyNo, presumiblemente `~/projects/26-syno-web` (confirmar ruta real). Repositorio remoto verificado: `https://github.com/zzigo/syno-web`. No crear una segunda carpeta ni un segundo repositorio. Inspeccionar `git status`, `git remote -v`, rama y HEAD; preservar todos los cambios locales y no sobrescribir archivos sin revisar. La rama remota experimental `feat/spatial-world-step1` fue creada desde `main` en el commit base `3770421c5ed2ad0942dfde8cb0bc28742835a45c`. El commit experimental es `7cb5bcd666df65bc295e0523ef712ea931c416bc`.

1. Leer AGENTS.md y las convenciones actuales del repositorio. Revisar el diff remoto frente al estado local. Si hay divergencia, integrar conservando trabajo local; no reset --hard, force push ni checkout destructivo.
2. Sincronizar la rama experimental en el checkout existente. Revisar posibles errores de tipos, parser, dependencias, UI y pruebas. No dar por verificado nada únicamente porque el commit existe.
3. Ejecutar `npm run check`, `npm test`, `npm run build`; arrancar `npm run dev` y probar WORLD en navegador de escritorio y viewport móvil. Usar el gestor y lockfile existentes.
4. Verificar el score de ejemplo, navegación, cambio de habitación, rechazo de expresiones inválidas, coexistencia con audio y preservación del flujo de eventos de scores anteriores. Revisar especialmente el efecto Svelte que sincroniza world/camera, el ciclo de render, la apertura/cierre y popout del pod, colisiones de x[] con sintaxis existente y el manejo de scores puramente espaciales con duración cero. Comprobar si se debe registrar el ejemplo en la biblioteca local identificada sin incluir material identificador en la versión anónima.
5. Corregir fallos reales con cambios mínimos. Actualizar documentación y estado en el repositorio; commit de correcciones y sincronización GitHub siguiendo las convenciones existentes. No desplegar la rama a la web de revisión anónima ni cambiar `main` sin decisión explícita. Informar qué se ejecutó y resultados concretos.

Links:
- https://github.com/zzigo/syno-web/tree/feat/spatial-world-step1
- https://github.com/zzigo/syno-web/commit/7cb5bcd666df65bc295e0523ef712ea931c416bc

Comandos orientativos (sólo si status y rama local permiten el cambio):

```sh
git status --short --branch
git remote -v
git fetch origin
git log --oneline --left-right HEAD...origin/feat/spatial-world-step1
git diff HEAD..origin/feat/spatial-world-step1 --stat
# Si el árbol está limpio y la rama local no existe:
git switch --track origin/feat/spatial-world-step1
npm ci
npm run check
npm test
npm run build
npm run dev
```

## 1. Planteamiento original del compositor (transcripción)

> bien ahora la discusión seria como hacer esto en syno, primera cuestion, hasta que punto puedo pretender que un framwork online de livecoding para musica se concvierta en un proto unreal engine antes de que todo explote? , tal vez es una pregunta vieja, pero en mi mente, aun pienso en el overloading of skills de un proyecto inconmensurable. 2. la fuerta que contrasta esto es que hay herramientas que ya habre hecho entre 4 y 5 veces, ensi, hylon, apomixis, syno , didas, todas tienen text-scores que manejan tiempo, timecode, elementos que se organizan libremente, no veo tampoco mucho problema en pretender esto , siempre y cuando tenga un pattern design digamos saludable, creo que en ese sentido la noción de package es la mas potente, porque puedo reutilizar las herramientas aqui y alla.
>
> No faltará tanto para que pretenda usar syno para componer ensi, (audioloopers de video) o aenxarlo a musiki.
>
> Yendo mas al grano se me ocurre todo un lenguaje syno-procedural para gaming environments con las 5 reglas de syno , poder file-dropear .glb y .flb y empezar a hacer una libreria interna de assets y props 3d musicales , me parece muy pertinente para fyredrom hacer todo esto en estos entornos, especialmente syno o alguno nuevo, browser based, podemos estudiar las limitaciones, por ejemplo no me preocuparia obviar todo el tema texturas y lighting a gran escala y mantenerme en el wiredrame aesthetic, cabe perfectamente a la filosifia syno, y ahi creo que ahorrariamos muchisimo computo.
>
> para hacer un primer draft, imagino algo asi :
>
> walksoundA=t[100:200]>20'1
> voiceA=l[?, voiceLuc]
> x[player[walk[walksoundA], speak[voiceA], goal[sphere[room0[0.5,0.2,1]]]
>
> siguiendo a syno, los rooms se crean automatico como cubos de 1x1 units (los haria sandard de 3 metros o 3 puntos de dimension de openGL ), pero tambien podria crear un espacio como un L-system???
>
> !xspace=L F>-L+ ... etc
>
> player es un asset default player (aqui copiaria taxonomia de comportamiento y arquitectura de unreal engine y unity y logica de videogames)
>
> a lo que me aparece :
>
> que de toda la teoria ya nos sirve como taxonomia innovadora incluso sin mencionar la ya existente (por ejemplo espacios no-euclidianos by default??) es full speculative)
>
> que de minecraft, arcade, one-shoot-player, galaxy, pacman , taxonomies podemos sintetizar en syno-lang?
>
> aqu i tambien estoy dando por sentado que hyperreality=ar=vr=gamehistory=gamification y creo firmenmente que deben compartir un campo.
>
> podriamos usar la cam de hydra que ya esta cableada y meterla como textura en assets y ahi tenemos el primitive ar.
> ---
> en esta primera interaccion analizemos los pro-cons de dicha idea, la potencial concrecion para el concierto real de fyredrom, por ejemplo un caveat interesante es multi-display, en unreal de hace 5 años esto era una parafernalia tremenda, podemos ir a un modelo multi-laptops running same session of syno transmitting only coordinates and messages thorugh webrtc as vrchat??
>
> si decidimos incrustar esto en syno :
> un posible design-pattern ,
>
> si decidimos ir por fuera y crear un nuevo servicio , design pattern y formas de conectarlo con syno.

Referencia adjunta en el chat: `tenor2027-syno-v0.8.pdf`, 8 páginas. Copiar este PDF al contexto de Codex si no está ya en la carpeta de investigación. La gramática propuesta y el estado del código no deben confundirse.

## 2. Discusión: escala, recurrencia y arquitectura

No construir un Unreal Engine generalista. Construir un lenguaje de composición que opera sobre entornos espaciales, temporales, sonoros y agenciales. ENSI, HYLON, APOMIXIS, DIDAS y SyNo comparten representación textual ejecutable, timecode, scheduling, entidades parametrizables, generación y transformación, vínculos simbólico-audiovisuales, agentes humanos/algorítmicos/materiales y separación entre composición y realización. Aislar esa estructura para evitar reimplementarla. La preocupación del compositor es el overloading of skills, no sólo la carga computacional.

| Subsistema | Estrategia discutida |
|---|---|
| Notación y gramática | SyNo |
| Tiempo, scheduling, seed, tipos | Núcleo reutilizable |
| Generación procedural / agentes | Packages específicos |
| Rendering 3D | Three.js como backend posible; primer prototipo Canvas 2D perspectivo |
| Síntesis | Web Audio / SyNo existente |
| Video | Hydra existente |
| Networking | LiveKit / WebRTC; WebSocket local como alternativa |
| Assets | GLB/glTF; FBX opcional (interpretación de .flb, no confirmado) |
| Física, luces, materiales realistas, editor 3D industrial | Fuera del MVP |
| XR | Futuro, WebXR |

Tres opciones consideradas:
- A: Spatial incrustado como módulo de SyNo; integración rápida, pero riesgo de acoplar audio, UI y gráficos.
- B: aplicación independiente con shared kernel, ports/adapters, pub/sub y protocolo versionado; aislamiento mejor, pero coste inicial de integración y posibilidad de duplicar infraestructura.
- C (preferida): packages internos, aplicaciones externas ligeras. Un monorepo como dirección futura, no reestructuración obligatoria inmediata. La misma gramática y datos pueden alimentar SyNo Live, HYLON, ENSI, musiki, FYRDRØM y clientes de pantalla.

Arquitectura conceptual:

```
SyNo Core (grammar, clock, seed, types, IR)
  ├─ audio
  ├─ spatial/world
  ├─ media (Hydra, video)
  ├─ biology (growth, mutation)
  ├─ agents
  ├─ assets
  └─ network
Shared event protocol / runtime
  ├─ SyNo Live
  ├─ HYLON
  ├─ ENSI
  ├─ FYRDRØM
  └─ spatial-player (display-only client)
```

Design patterns: microkernel/plugins; adapter; Entity–Component–System (ECS); command; event bus; lazy loading; shared kernel; event sourcing; schema versioning. Los packages deben ampliar tipos/operaciones, no cambiar arbitrariamente la gramática. Cada package declara operadores, defaults, tipos, validación, evaluación. La salida del compilador es datos intermedios, no objetos de Three.js, AudioNodes ni llamadas de red. Contrato preliminar discutido (no implementado):

```ts
interface SynoPackage {
  id: string;
  version: string;
  operators: OperatorDefinition[];
  defaults: Record<string, unknown>;
  evaluate(node: ASTNode, context: EvalContext): Event[];
}
interface Event {
  time: number;
  domain: string;
  target: string;
  operation: string;
  parameters: unknown;
}
```

El repositorio real no tiene aún el monorepo conceptual; la propuesta inicial adopta sus convenciones y crea `src/packages/world`. No introducir una reescritura general sólo para materializar el diagrama.

## 3. Continuidad con TENOR v0.8

El paper adjunto contiene siete premisas (sección 3.1), no cinco: resolución de defaults explícito > variable > operador > global, variables/funciones unificadas con =, * y coma, primitivas de un carácter e identificadores de dos o más, cadenas y separación de acciones por espacio, interpolación < >, FM :, tiempo ', recurrencia con paréntesis y distinción de mayúsculas/minúsculas, procesos biológicos. Respetar la semántica efectivamente implementada en el repo, que evolucionó más allá del paper.

Correspondencias: score as data → world as data; seed determinista → generación reproducible; genealogy → world genealogy; late binding → assets y agentes vinculados en ejecución; operadores biológicos → crecimiento espacial; operativity → texto construye/modifica el espacio; density → complejidad espacial por carácter; mutators → modificación controlada del mundo.

FOLD (sección 4.5 y figuras pp. 3, 5) ya sitúa notas en un cubo de pitch, brightness y balance odd/even. No es un mundo navegable, pero proporciona antecedente conceptual. El paper §7 advierte: “The eighteen letters of the biological table leave few uppercase letters for other uses, and a notation that spends most of its capital on one domain may be a poor general language.” Esto motiva dominios tipados y namespaces. No reasignar F de fertility al forward de una tortuga salvo contexto delimitado. El mutator de §8 (&, @smol, @ga, @rnd, @me, validación, hash chain) es una propuesta en el paper; el repositorio actual ya tiene mecanismos de agentes, por lo que corresponde verificar cuál existe realmente antes de ampliar.

## 4. Gramática espacial y ECS

El draft original `walksoundA`, `voiceA`, `x[player[walk[…], speak[…], goal[…]]]` expresa procesos sonoros, agentes, comportamientos, geometría y coordenadas. Walk es acción multimodal: trayectoria, ritmo de pasos, intensidad, orientación y escucha. No forzar una jerarquía rígida de clases. ECS reducido: Entity (identidad) + Transform (posición/orientación) + Geometry + Sound + Behaviour + Goal + Perception; sistemas actualizan movimiento, audio, IA, rendering. Un instrumento puede caminar, escuchar, reproducirse, emitir sonido, modificar su geometría o volverse habitable. Relación con MOAIE (Material, Object, Agent, Interaction, Environment): MOAIE es marco ontológico y analítico, ECS es mecanismo computacional, no son equivalentes.

Una posible taxonomía de operaciones reutilizables extraída de videojuegos, en lugar de copiar géneros:

| Referente | Mecanismo | Operaciones |
|---|---|---|
| Minecraft | construcción discreta, ocupación y modificación | place/remove/occupy/grow |
| Pac-Man | navegación en grafos, persecución y consumo | traverse/seek/flee/consume |
| Galaga | coreografía poblacional, formaciones | spawn/flock/emit/repeat |
| Quake / FPS | percepción situada | look/aim/move/collide |
| Elite (1984) | navegación y generación procedural, wireframe | generate/connect/orbit/explore |
| Portal | discontinuidad y transformación local | link/transform/enter/exit |
| HyperRogue | geometría hiperbólica | metric/curvature/neighbourhood |

Familias: existencia; espacio; movimiento; percepción; relación; acción; cognición; ecología; temporalidad; topología; comunicación. K, R, I, A, L de la tabla biológica del paper (colonización, tropismo, inhibición, apomixis, L-system) podrían operar en alturas, espacio y grafos. Ejemplo común: P(x)=sum_{y in S} 1/(1+d(x,y)^2), donde la distancia puede ser interválica, espacial o de grafo. Generalizar mecanismos, no duplicarlos. Examinar B (boids) ya implementado en el repo; el paper y el código pueden diferir en asignación de letras.

## 5. Espacios no euclidianos, rooms y L-systems

Distinguir geometría local, topología global y métrica. Decisión inicial: geometría local cartesiana, topología global arbitraria futura, métrica configurable futura. Una habitación es un nodo y una arista una transición. Conexiones no locales, recurrencia, espacios dependientes del tiempo, geometría dependiente de agentes, portales y fertilidad espacial. No llamar a toda conexión no local una geometría no euclidiana: curvatura, topología y discontinuidad son conceptos distintos.

Un metro por unidad de motor, posiciones normalizadas [0,1] en cada sala de 3 m por lado. `room0[.5,.2,1]` corresponde a (1.5,0.6,3) m, origen en una esquina, Y arriba. Coherente con glTF en metros. Las rooms son creadas bajo demanda. L-system de ejemplo: axioma F, regla F → F[+F]F[-F]F, interpretación de segmentos como habitaciones/conexiones, 2D o 3D con yaw/pitch/roll. Un backend puede materializar habitaciones; otro, trayectorias musicales; otro, geometría imprimible. Sintaxis exploratoria NO implementada:

```text
!lib=syNo/spatial
!space=lsystem
worldA=L[F,F[+F]F[-F]F,3]
x[worldA]
```

No introducir todavía una nueva gramática L-system: inspeccionar `src/core/lsystem.ts`, `src/core/lsystem-turtle.ts` y bibliotecas L existentes.

## 6. Assets y entidades musicales

La biblioteca futura no sería sólo de meshes, sino de entidades audiovisuales y performativas. GLB como representación normalizada, FBX como posible importación. File drop → asset id → manifiesto de componentes → invocación en score. Ejemplo conceptual:

```yaml
id: bass01
asset: bass01.glb
components:
  geometry:
    scale: 1
  acoustic:
    model: physical
    fundamental: 41.2
  interaction:
    actions: [bow, pluck, strike]
  behaviour:
    mobility: false
  interface:
    inputs: [pressure, velocity, position]
```

Defaults potenciales: player, room, sphere, cube, speaker, microphone, instrument, screen, portal, sensor, score, camera, organism. Un score puede existir dentro de un mundo y ser encontrado, leído, ejecutado, modificado o transportado. Manifiestos como organogramas computacionales. En el MVP sólo room/cube/sphere/player; assets externos se aplazan.

## 7. Hyperreality y Hydra

VR, AR, mixed reality, videojuegos, gamification e hyperreality comparten infraestructura pero no son equivalentes. VR: experiencia situada virtual; AR: elementos virtuales registrados con percepción real; MR: relación real/virtual; game: reglas, acciones y estados; gamification: elementos lúdicos en contextos no lúdicos; hyperreality: relaciones entre simulación, representación y realidad. Campo operativo propuesto: programmable performative environments, composición de percepción, interacción, tiempo, agencia y materialización. Hyperreality como concepto artístico rector.

Hydra cámara → canvas/video → textura sobre objeto 3D. Three.js CanvasTexture/VideoTexture serían adapters futuros. No es AR espacial en sentido estricto sin tracking y registro. Ejemplo hipotético:

```text
faceA=hydra0
x[sphere[texture[faceA]]]
x[player[texture[faceA]]]
x[room0[wall[faceA]]]
```

El repo ya tiene Hydra external sources s0–s3, initCam/initScreen/initImage/initVideo, FOLD en s4, iframe y CSP. Ver `docs/50-hydra.md`, `library/visuals/07-Hydra-camera.syn`, `src/core/hydra.ts`, `src/visuals/hydra-layer.ts`. No duplicar cámara ni introducir permisos prematuramente.

## 8. Multidisplay y networking para FYRDRØM

Modelo de ejecución distribuida: performer/autoridad → sesión común (score, seed, cues, event log, estado y reloj) → laptops A/B/C renderizando localmente perspectivas distintas. No transmitir video renderizado salvo material de cámara u otros medios que lo requieran. Reliable para cambios estructurales/score/cues; lossy para coordenadas continuas. LiveKit admite canales fiables y no fiables; lossy recomienda paquetes pequeños (~1300 bytes, verificar documentación vigente). Ejemplo de estado:

```json
{"id":"player0","t":132.45,"room":"room3","p":[0.5,0.2,0.8],"q":[0,0,0,1]}
```

Si las trayectorias son deterministas, transmitir parámetros y tiempo de inicio, no todas las posiciones. Ejemplo de payload bruto: 40 entidades × 20 Hz × 64 bytes × 8 = 409600 bit/s = 0.4096 Mbps por receptor, sin overhead, audio/video o assets; 3 receptores = 1.2288 Mbps de salida agregada del distribuidor. No es benchmark.

Relojes: session clock, simulation clock, AudioContext clock, display clock. WebAudio currentTime/getOutputTimestamp no sincronizan máquinas por sí solos. Autoridad temporal única, paso fijo, scheduling anticipado, interpolación visual, snapshots para reconexión, audio centralizado hacia PA y red local autónoma (posible LiveKit local; evaluar si WebSocket es suficiente para estado). Perspectivas independientes antes que panorámica continua con frame lock, blending y calibración. Las pantallas pueden ser clientes sin editor. El networking no forma parte del paso 1.

## 9. Wireframe y alcance del concierto

Estética estructural, afín a la notación. Prescindir de PBR, shadows, iluminación dinámica, texturas estáticas extensas, física rígida, animación esquelética, terrenos y edición industrial. Wireframe no garantiza rendimiento: mallas densas y miles de draw calls pueden seguir siendo costosas. Geometría simple, líneas agrupadas, instancing, presupuestos de complejidad. Three.js WireframeGeometry/InstancedMesh como backend futuro. El paso 1 optó por Canvas 2D con proyección perspectiva, decisión de implementación tomada por el asistente al comprobar que SyNo usa Canvas y no depende de Three.js. Esto no debe bloquear la migración a WebGL/Three.js cuando GLB o texturas lo justifiquen.

MVP artístico FYRDRØM: rooms y conexiones procedurales, primitivas y eventualmente GLB, player y agentes autónomos, walk/seek/flee/emit, síntesis SyNo, una fuente Hydra/cámara, intervención IA en escala composicional no a 60 Hz, dos displays con perspectivas distintas, interacción performer y público opcional, score/seed/cues/log. Fuera: VR, body tracking, física generalista, avatares complejos, sistemas de inventario y economías.

Roadmap (cada fase debe producir un resultado autónomo):

1. WORLD — rooms y primitivas desde texto, mundo local navegable. Fase actual.
2. Sound entities — objetos sonoros, movimiento, eventos de interacción.
3. Procedural — L-systems, crecimiento, inhibición, topología.
4. Shared session — reloj, protocolo, snapshots, dos renderers.
5. Hyperreality — Hydra/cámara, superficies audiovisuales.
6. Agential score — mutaciones controladas, comportamientos autónomos, performance.

## 10. Preguntas de investigación

Analítica: ¿qué conjunto mínimo de operaciones, tipos y estructuras temporales permite representar síntesis, generación espacial y comportamiento agencial mediante una gramática? Medir longitud, legibilidad, número de operaciones, reproducibilidad, reutilización.

Crítica/sintética: ¿qué diferencias ontológicas entre instrumento, partitura, agente y entorno permanecen cuando son descritos por una infraestructura común? SyNo como dispositivo experimental de MOAIE, sin confundir implementación y ontología.

Abductiva-especulativa: ¿puede componerse un mundo cuyas leyes geométricas, acústicas, temporales y agenciales constituyan la partitura? Ejemplo: coste de accesibilidad derivado de relaciones interválicas; quintas acercan, disonancias alejan, modulaciones alteran conexiones. Esto es una función artística arbitraria, no una métrica validada ni un modelo psicoacústico. El mundo no como contenedor de música sino como composición musical ejecutable.

## 11. Decisión explícita del compositor

> bueno ok, me parece bien codear directamente en syno como package, avancemos con el paso 1

Se eligió implementar directamente en SyNo como package. No crear un servicio nuevo en esta etapa. Se ofreció transferir a Work mode y no se aceptó; se usó entonces GitHub para modificar una rama experimental, no la carpeta local.

## 12. Inspección del repositorio real y cambios efectuados

Repo: `zzigo/syno-web`, rama default main, acceso de escritura confirmado en el conector. Svelte 5 + Vite + Dockview + CodeMirror; TypeScript, tests `tsx --test tests/*.test.ts`. No dependencia Three.js en package.json. Existen `src/core/spatial.ts`, `src/audio/spatial.ts`, `src/visuals/spatial.ts` para espacialización acústica/speakers; no confundir con el nuevo mundo. `src/core/parser.ts` ya tiene bloques `h[]` para Hydra, rooms acústicos, operadores growth y AST. `src/components/Workspace.svelte` registra pods y `src/App.svelte` registra comandos y ribbon. `AGENTS.md` exige determinismo, score data, validación y anonimato de la review. `scripts/check-review.mjs` busca identificadores prohibidos en dist. La versión identificada y la revisión anónima deben mantenerse separadas.

Archivos del commit `7cb5bcd666df65bc295e0523ef712ea931c416bc` (creación del árbol y rama verificada por GitHub):

| Archivo | Cambio |
|---|---|
| `src/packages/world/model.ts` | Modelo puro World/Room/Prop/Player/Vec3, parser x[], defaults, validación y conversión a metros |
| `src/packages/world/renderer.ts` | Proyección perspectiva Canvas 2D, clipping near plane, cajas/esferas wireframe, cámara y movimiento limitado a room |
| `src/components/World.svelte` | WORLD dock, preview de score válido, navegación teclado/pointer/touch buttons, room selector, reset |
| `src/core/parser.ts` | Nodo AST world, integración de x[], exclusión de auto-sections/root-loop audio, aceptación de world-only, diagnóstico y rechazo de duplicados |
| `src/core/types.ts` | Campo opcional CompiledScore.world y PodId world |
| `src/components/Workspace.svelte` | Registro y mount del pod WORLD |
| `src/App.svelte` | Icono Box, ribbon y Cmd/Ctrl+5 |
| `tests/world.test.ts` | Defaults, rooms implícitos, normalización, audio eventData invariance, errores, límites de cámara |
| `library/pieces/2026-syNo-FYRDRØM/01-World.syn` | Primer score espacial, no registrado en biblioteca pública de revisión |
| `docs/world/` | Sintaxis, arquitectura y límites |

La rama existe y se verificó HEAD. No se ejecutaron tests, check, build ni navegador en ChatGPT. No se sincronizó la carpeta local, no se fusionó a main, no se desplegó. La interfaz no está verificada visualmente. La afirmación de implementación se refiere a código escrito, no a funcionamiento confirmado.

### 12.1. Sintaxis actualmente escrita (experimental)

```text
x[]
```

Crea room0 (3×3×3 m) y player predeterminado. Ejemplo:

```text
x[
  room0
  cube[room0[.25,.5,.35]]
  sphere[room0[.75,.5,.65],.5]
  player[room0[.5,.5,.85]]
  room1[6,3,6]
  sphere[room1[.5,.5,.35],1]
]
```

RoomN se crea al referenciarlo, posición omitida de prop = centro, dimensiones default 3m, size default .35 m (lado de cube o diámetro de sphere), room custom .1–100 m por eje, size .01–10 m, max 32 rooms/256 props. Un player; posición por defecto si no se declara: [.5,.5,.85], mirando hacia -Z; si se escribe `player[room0]`, posición centro por la regla de location. Una única declaración x[] en nivel raíz. No evalúa JavaScript ni altera eventos sonoros. Audio y mundo pueden coexistir; la interacción temporal no está implementada. No existe declaración !lib para este package en el commit. WORLD se abre mediante Cmd/Ctrl+5 o icono. WASD, Q/E vertical, flechas, arrastrar para mirar, botones móviles, selector room y reset. El selector no es un portal. Sin física de props, GLB, sonido ligado, L-system espacial, red, AI o cues temporales. La cámara interactiva es estado local, no parte de un log reproducible aún.

### 12.2. Riesgos concretos a inspeccionar en Codex

- El `$effect` de World.svelte llama a enter(), que lee world y puede resetear la cámara en cada cambio de score. Verificar dependencias y preservar cámara durante cambios compatibles; evitar loops reactivos.
- El renderer reconstruye segmentos por frame, usa Canvas 2D; optimizar sólo según necesidad, evitar carga cuando el panel esté oculto. El módulo está importado estáticamente, no lazy-loaded en este commit.
- El parser central tiene una extensión localizada, no un sistema de plugins general. Verificar que x[] no colisione con cross-feedback x u otras convenciones, ni con tooling de editor, comentarios, secciones, número roles y export.
- Verificar scores world-only con duration=0: preview debe funcionar sin Play; que Play no inicie un bucle inválido ni distorsione audio. Determinar semántica antes de extender scheduling.
- Validación actual de props permite geometría que atraviese límites si su centro es válido. Colisiones sólo de cámara con límites de room. No prometer simulación física.
- Revisar popout, teclado global, accesibilidad móvil y lifecycle RAF. Tests actuales no cubren navegador.
- La carpeta de pieza incluye FYRDRØM y se dejó sin registrar en biblioteca de revisión. Revisar build/copia de public/library y anonimato: no desplegar hasta decidir cómo aislar proyecto identificado.
- Los tests de CI se disparan en push y PR según `.github/workflows/check.yml`; su resultado no fue consultado. Verificar.

## 13. Mensajes siguientes del compositor y problema de continuidad

> si importante tambien sincronices con la carpeta local eh!!

Respuesta de ChatGPT: el commit está en GitHub, la Mac no está sincronizada. Se propuso `git status`, `git fetch origin`, `git switch feat/spatial-world-step1`, `npm run check`, `npm test`, `npm run dev`, preservando cambios locales. Se propuso flujo local-first.

> y aca viene el caveat de chatgpt que mantiene chagpt y codex como dos mundos separados... que estupidez atomica!

Respuesta: separar memoria conceptual (chats), formal (papers, especificaciones) y estado ejecutable (repo) produce discontinuidad. Usar el repositorio como memoria persistente y registrar decisiones junto al código. Estructura sugerida, no crearla de forma redundante sin inspeccionar AGENTS/docs existentes:

```
26-syno-web/
  AGENTS.md
  research/ THEORY.md GRAMMAR.md REFERENCES.bib
  docs/ ARCHITECTURE.md DECISIONS.md ROADMAP.md
  projects/FYRDRØM/ CONCEPT.md SPEC.md STATUS.md
  src/packages/
```

> entonces no puedes escribir nada en el local ni hacer archivos? haz un archivo bajando todo nuestro chat y yo migro a codex

Este documento responde a esa solicitud. El usuario quiere migrar el trabajo a Codex local, no continuar con dos versiones aisladas. Mantener el contexto de investigación, desarrollar y verificar en local, sincronizar con GitHub.

## 14. Referencias iniciales discutidas

Links de trabajo (no constituyen verificación nueva en esta exportación):
- Gibber: https://github.com/gibber-cc/gibber — precedente audiovisual de live coding browser.
- Three.js: https://threejs.org/ — rendering, geometría, cámaras, loaders.
- LiveKit: https://docs.livekit.io/transport/data/ — datos de sesión.
- Game Ontology Project: https://gameontology.org/ — descomposición ontológica.
- glTF: https://registry.khronos.org/glTF/ — assets interoperables.
- Game Programming Patterns: https://gameprogrammingpatterns.com/ — patrones.

```bibtex
@book{nystrom2014,
  author = {Robert Nystrom},
  title = {Game Programming Patterns},
  year = {2014},
  publisher = {Genever Benning}
}
@inproceedings{hunicke2004,
  author = {Robin Hunicke and Marc LeBlanc and Robert Zubek},
  title = {MDA: A Formal Approach to Game Design and Game Research},
  year = {2004}
}
@article{milgram1994,
  author = {Paul Milgram and Fumio Kishino},
  title = {A Taxonomy of Mixed Reality Visual Displays},
  journal = {IEICE Transactions on Information and Systems},
  volume = {E77-D},
  number = {12},
  pages = {1321--1329},
  year = {1994}
}
```

Para un paper posterior, verificar bibliografía y estado de la técnica (Gibber, game ontology, ECS, distributed virtual environments, non-Euclidean rendering, musical agency), no afirmar novedad por la mera integración audiovisual.

## 15. Criterio rector

SyNo es el lenguaje sintético. SyNo Spatial/WORLD es un package de composición espacial y agencial. FYRDRØM es una obra y entorno performativo que usa esos packages. Evitar que cada necesidad artística de FYRDRØM se vuelva una obligación permanente del lenguaje. No avanzar a fase 2 hasta que el paso 1 esté sincronizado, probado y entendido.
