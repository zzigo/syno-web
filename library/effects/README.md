# Effects · delays medidos

En la Library: **Timbre → Effects → 07 · Measured delay**.
El [estudio ejecutable](07-Measured-delay.syn) tiene ocho secciones para
comparar segundos, figuras, tuplets, puntillos, metros aditivos, buses y rampas.
Se carga con Loop desactivado; Navigator permite escuchar una sección sola.

`d` sin unidad expresa segundos. Con `n` o `b`, el tiempo del delay se calcula
con el `!b` escrito, igual que las duraciones de syNo:

| Escritura | Lectura | Con `!b120` |
| --- | --- | --- |
| `d.25` | 0.25 segundos, independiente del tempo | 0.25 s |
| `dn1` | redonda | 2 s |
| `dn2` | blanca | 1 s |
| `dn4` | negra | 0.5 s |
| `dn8` | corchea | 0.25 s |
| `dn16` | semicorchea | 0.125 s |
| `dn3` | un tercio de pulso, regla de tuplets de syNo | 1/6 s |
| `dn5` | un quinto de pulso | 0.1 s |
| `dn8.` | corchea con puntillo | 0.375 s |
| `db2` | dos pulsos | 1 s |
| `dn8*3+3+2` | ocho corcheas, agrupadas 3+3+2 | 2 s |

Por ejemplo, `dn8` pasa a 0.5 segundos con `!b60`; `d.25` sigue siendo
0.25 segundos. Las figuras se resuelven al compilar con el tempo escrito,
y deben respetar el rango existente del delay: 0.001–9 segundos.

## En una voz o un instrumento

```syno
!b120
s440v2e0'0.08dn8
```

```syno
!b120
ban[pc 047]v3:n8dn8
```

El `:n8` del segundo ejemplo separa los ataques por corcheas. El `dn8`
establece el intervalo de los ecos. También se puede aplicar a una sola nota:

```syno
!b120
ban[pc 0 4dn8 7]:n4
```

## En el bus de varias voces

```syno
!b120
{s330v2'0.08 t495v2'0.08}dn8.
```

Un solo delay recibe la mezcla de ambas voces. El orden de los procesadores
se conserva: `}dn8r3` retrasa y luego reverbera; `}r3dn8` hace el recorrido
inverso. [04 · Bus room & delay](04-Bus-room-and-delay.syn) usa `dn8` junto a
una reverberación compartida.

## Metro y cambios del tiempo de eco

```syno
!b120
s220v2e0'0.08dn8*3+3+2
```

El metro suma 3+3+2 unidades de corchea para un único intervalo de eco;
no genera ocho taps distintos.

```syno
!b120
s220v2e0'4dn8>n4
```

El intervalo crece de corchea a negra durante los cuatro segundos de la voz.
Se pueden mezclar figuras y segundos: `dn8>.4`; `<` invierte el recorrido y
`^` usa interpolación exponencial. Los sufijos de llamadas y los grupos
`(…)` admiten las mismas figuras.

En un circuito de feedback con `g`, `d` conserva su función de demora del
retorno. Dos retornos pueden llevar tiempos distintos: `dn8,n4` (una sola
`d`, seguida de ambos valores). Esa topología se estudia en Routing →
Feedback & buses.

## Para una etapa posterior: talea de ecos

Una lista de `.` y `x` podría describir un delay multitap rítmico: `.` deja una
posición sin eco y `x` crea un tap. **Todavía no está implementado.** Falta
acordar qué aporta la unidad de lectura, dónde cae la primera celda, los
niveles de los taps y si el feedback repite el patrón completo. El parser
actual puede aceptar algunas listas después de `d`, pero eso no crea una
talea de ecos.
