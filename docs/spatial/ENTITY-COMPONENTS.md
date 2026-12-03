# WORLD: entidades, recursos y componentes

Actualizado 2026-12-03. Contrato inicial implementado; las columnas futuras son diseño, no sintaxis disponible.

Una **entidad** es una presencia concreta en el mundo. Un **recurso** es material reutilizable: el GLB original, una expresión sonora o un genoma. Un **componente** aporta una capacidad a la entidad. Importar una escultura no la convierte automáticamente en personaje, avatar o agente. Esos roles dependen de control, comportamiento y percepción, además de su forma.

## Relación entre entidades y componentes

✓ implementado · — no corresponde · futuro = propuesta sin implementación.

| Entidad / recurso | Identidad | Transformación | Forma / topología | Rig / articulación | Animación | Sonido | Comportamiento / control | Percepción / objetivo |
|---|---|---|---|---|---|---|---|---|
| Room | `roomN` | dimensiones + `place[]` | caja; `link[]`; generación `L[]` | — | — | delimita conectividad, sin acústica física | recorrido libre | — |
| Speaker | ID de fila `!spk` | metros del array físico | marcador `x[spk]` | — | — | canal discreto DBAP ✓ | array fijo | — |
| Player / listener | uno por mundo | `player[roomN[x,y,z]]`; cámara viva | cámara, sin cuerpo visible | futuro | navegación táctil/teclado ✓; `cam[]` dirige vista y oyente sobre el reloj del score ✓ | escucha / `hear[]` ✓ | usuario ✓; avatar visual futuro | distancia ✓; sensores futuros |
| Primitive instance | `name[]` opcional | sala, posición, tamaño | `cube[]` / `sphere[]` | — | estática | `sound[]` opcional ✓ | futuro | futuro |
| GLB asset instance | alias de recurso + `name[]` | sala, posición, tamaño máximo | malla(s) GLB ✓ | huesos / skin si el archivo los trae ✓ | `clip[...]` por índice o nombre, rate, programas con fade sobre el reloj del score ✓ | `sound[]` opcional ✓ | aún decorativa; control autónomo futuro | futuro |
| Sims creature instance | `name[]`; semilla | sala, posición, tamaño envolvente | cadena generada de cajas ✓ | jerarquía articulada procedural ✓ | motores articulados con Play ✓ | `sound[]` y `part[index,sound[]]` ✓ | evolución acotada al construir; gravedad/contactos/locomoción simplificada ✓ | fitness sustituta interna ✓; sensores vivos futuros |
| GLB original (recurso) | SHA-256 completo; alias | transformación interna preservada | bytes originales + bounds/metadatos | conserva datos originales | lista de clips | audio incrustado no conectado | sin entidad propia | — |
| Musical definition (recurso) | identificador SyNo previo | la instancia WORLD aporta ubicación | no requiere malla | — | reloj musical existente | expresión, efectos, buses, feedback ✓ | controles musicales existentes | — |
| Genome (recurso interno) | semilla + `evolve[]` + semilla del score | usado por instancia Sims | 2–8 segmentos | ejes, longitudes, lados | frecuencia, amplitud, fase | ningún sintetizador propio | selección / cruce / mutación ✓ | fitness sustituta ✓ |

## Composición disponible

```syno
drone=s110v.7e0'30
x[hear[12,2] room0[6,4,8]
  cube[room0[1,2,2],.4,name[marker01]]
  sims[room0[3,2,3],2,seed[42],evolve[4,8],name[creature01],sound[drone]]
  player[room0[3,2,6]]]
```

Un drop añade, por ejemplo, `asset[sculpture_ab12cd34,room0[3,2,4.5],1,name[sculpture01]]`. El alias real se obtiene del archivo importado. Añadir `clip[0]` o `clip[kreisel]` activa un clip embebido; `clip[atem'4 kreisel'8,1,.3]` encadena clips con crossfade sobre el reloj del score; añadir `sound[drone]` utiliza el mismo audio y DBAP de las primitivas. `name[]` es etiqueta editable, no símbolo musical ni dirección de control; las inserciones automáticas evitan nombres ya presentes. No hay aún un resolvedor ECS genérico, scripts adjuntos o consultas por nombre.

El tamaño de asset es su máxima dimensión en metros; el de Sims es una envolvente conservadora, no la longitud exacta del cuerpo. Las primitivas conservan borde/diámetro. Las coordenadas explícitas son libres, incluso fuera de la sala; sólo la colocación automática del importador hace fit y clamp al interior.

## Separación de responsabilidades

- Notación → parser → IR puro de WORLD. La compilación no lee IndexedDB, no necesita WebGL y no ejecuta el GLB ni el HTML de referencia.
- Archivo GLB → validación → metadatos → original inmutable en IndexedDB. Las instancias guardan un alias en `.syn`, nunca bytes ni una URL remota.
- Three.js interpreta geometría, skin y clips. Canvas conserva perspectiva/primitivas/Sims y representa GLB por una caja etiquetada. Ambos consumen la misma IR y cámara.
- `sound[]` → motor musical existente → bus mono por objeto → DBAP discreto. La malla, huesos y clips no crean un contexto de audio ni cambian el array.
- Sims produce un campeón determinista al construir; Play integra su movimiento a paso fijo compartido por vistas y DBAP por segmento. La evolución no sucede dentro del compilador ni altera los eventos musicales.

## Extensiones por decidir

Los próximos componentes podrían ser controlador de avatar, trayectoria, sensores de proximidad, objetivos, estados, emisión desde huesos GLB y comportamiento de personaje. También persistencia portable de recursos, elección de materiales y evolución interactiva. No se reservan comandos ficticios para ellos. Primero conviene probar una misma entidad abstracta como escultura sonora, criatura procedural y avatar controlado; el formato GLB sólo transporta representación y animación, no intenciones.

El cambio de renderer es independiente: Three.js por defecto; `!xcanvasmode` conserva la etapa Canvas; `!xthreemode` vuelve a Three. Ninguna vista utiliza Three.PositionalAudio ni ambisonics.
