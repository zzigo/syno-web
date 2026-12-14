# Ocho leyes musicales para un agente: forma abstracta y sondas

13 dic 2026 · a partir de las leyes del compositor. Herramienta:
`tools/laws/analyze.ts`; unidades mínimas: `tools/laws/units/`; test:
`npx tsx tools/laws/check.ts`.

## 0. La pregunta de la ley 1

«Hacer música» no es escuchar la voz de Dios ni fabricar una voz meta-humana. Es
articular tiempo con sonido de una manera que sostenga atención, expectativa y
memoria. El agente no necesita una metafísica: necesita un modelo de forma
audible. La ley 1, sola, es vacía; las otras siete son su contenido.

Un acorde de un segundo puede ser un objeto tímbrico hermoso, pero no es todavía
una forma. La primera decisión del algoritmo es distinguir **objeto** de
**forma**: si no hay span, las leyes 2, 3, 5 y 6 no se juzgan.

## 1. Las leyes, leídas en abstracto

**1.1 redundancia y variación.** No es una ley más: es la condición de
inteligibilidad. Sin repetición no hay norma que desviar; sin variación no hay
forma, solo bloque. Vale para cualquier dimensión (altura, ritmo, timbre,
espacio), no solo para el motivo tonal.

**2 desvío.** Es **error de predicción**: lo que ocurre no se deduce de lo
anterior. El desvío solo existe contra una expectativa y solo acumula tiempo
musical si hay retorno o resolución. No es «sorpresa» como shock: es sorpresa con
memoria.

**3 saturación y reinicio.** «Dominante» es un caso tonal, no la ley. La forma
profunda es: un proceso acumula tensión/desarrollo; en la saturación se
desestabiliza, desborda o florece; un **reset** introduce una premisa nueva, que
puede volver a acumular. Jo-ha-kyū, el build/drop del techno y la recitación que
desemboca en reexposición son casos de la misma curva.

**4 información y contexto (Shannon, leído por Galanter).** La música debe
transportar información y a la vez dar contexto. El valor no está en la máxima
entropía (ruido) ni en la mínima (período); está en una complejidad media con
memoria. La polifonía es una manera de producir información, no la ley.

**5 orden → entropía → nuevo orden.** No es «clásico vs barroco» como estilo. Es
una curva lenta: una premisa ordenada, un aumento de entropía/desorden, y un
orden nuevo —no necesariamente el mismo—. Los estilos son casos históricos de la
curva, no sus definiciones.

**6 silencio.** Es **ausencia de material sonando**, no un `~` escrito ni un
género. En una textura continua, la articulación puede ser una caída de densidad.
En música de frases, un gap de 0,2–2 s en un borde. La reverberación sigue
sonando: el silencio de la partitura no es el del audio.

**7 micro-desvío y prosodia.** La articulación, el ornamento y la micro-variación
acercan la música a la voz hablada con una distancia paradójica. En notación se
mide varianza de articulación, ornamentos y desvío de células repetidas; la
expresión queda en la performance.

**8 masa/tutti.** No es homofonía literal: una tormenta, un `M` de granos, una
masa densa son tuttis. Es el pico de masa sonora, el contrapeso del silencio. El
coro homorrítmico es un caso, no la definición.

## 2. Universalidad por abstracción

Leídas literalmente, las leyes son una gramática de la tradición de concierto.
Leídas en abstracto, caben Etenraku (jo-ha-kyū, ma, heterofonía), los ritmos
pigmeos (ciclo, variación, hocket), el gamelan (ciclo, densidad, silencio
estructural), el techno (repetición, build, drop, breakdown) o el drone (curva de
entropía a otra escala). Las menciones de estilos son **casos**, no definiciones.
La ley 1.1 se cumple en cualquier música con memoria; la 5 en cualquier música con
arco; la 8 en cualquier música con masa.

## 3. Jerarquía para el agente

Las leyes son restricciones blandas con prioridades, no un checklist:

1. **Ley 1 · forma audible.** Nunca dejar el silencio total ni detener la forma.
2. **1.1 · inteligibilidad.** Reconocible y variable.
3. **2/3 · desvío y saturación.** Sorpresa con retorno; acumulación que se
   reinicia.
4. **4 · información con contexto.** Complejidad media, no máxima.
5. **6/8 · silencio y masa.** Equilibrio de textura; se pueden sacrificar por 2/4.
6. **5 · curva de orden/entropía.** Parámetro lento, no identidad.
7. **7 · superficie.** Ornamento y prosodia; lo último, no lo primero.

Violar 6/8 para cumplir 2/4 es legítimo. Violar 1.1 para cumplir 2 puede destruir
la forma. Violar 1 por cualquier cosa es anti-syno.

## 4. Traducción algorítmica

El compilador entrega eventos; la sonda construye una **trayectoria de rasgos**
por ventana y por **bloque de frase** (2 s, máximo 8 bloques): densidad de
ataques, voces activas, clases de altura, registro, dinámica, disonancia por clase
de intervalo, sincronía, timbres y gaps. Sobre eso:

| Ley | Señal | Corrección típica |
| --- | --- | --- |
| 1.1 | periodicidad del pulso (autocorrelación) + bigramas de IOI + novedad | repetir una célula; variar un parámetro |
| 2 | novedad entre bloques + retorno a un bloque anterior | contraste y luego retorno |
| 3 | tensión z por bloque (registro, densidad, disonancia, dinámica); pico; reset | proliferar hasta saturar, reiniciar con material nuevo |
| 4 | entropía de Shannon de intervalos y ritmo (H) + contexto (periodicidad/motivo) | información media, no ruido ni período |
| 5 | trayectoria de H por bloque; pico; nuevo orden; giros | orden → entropía → orden nuevo |
| 6 | gaps de 0,2–2 s entre material sonando | silencio en un borde de frase |
| 7 | varianza de gates, ornamentos cortos junto a material largo | articular, no añadir notas |
| 8 | masa máxima de fuentes activas + densidad de ataques | tutti como clímax, no como estado |

**Puerta de escala.** Por debajo de ~6 s y ~3 bloques, 2/3/5/6 son N/A. Primero
crear span.

**El crítico.** El informe no dice «rechazado»: dice «no hay silencio
estratégico; colocá un gap de 0,4 s en un borde de frase» o «todo homofónico; que
una voz conserve su ritmo». Ese texto entra en el turno de corrección.

**Extensión de `&k`.** El peso puede pasar de forma/comportamiento a **espacio de
leyes**: `&3` = +33 % de desvío y complejidad; el planificador elige operadores
cuyo delta medido mueve el vector, y la capa segura sube la ley más baja sin
romper 1.1. El archivo guarda el vector antes/después.

## 5. Unidades mínimas

Cada archivo de `tools/laws/units/` aísla una ley. La matriz es la salida de
`check.ts` (9/9 unidades cumplen el perfil esperado):

```
unit                     1.1   2    3    4    5    6    7    8
01-repetition            0.82 0.00 0.10 0.37 0.00 0.00 0.00 0.23
02-variation             0.84 0.00 0.10 0.79 0.00 0.00 0.00 0.53
03-deviation-return      0.76 0.57 0.90 0.81 0.46 0.00 0.17 0.69
04-saturation-reset      0.57 0.50 1.00 0.81 0.59 0.00 0.41 0.52
05-order-entropy-order   0.74 0.27 0.90 0.84 0.79 0.00 0.59 1.00
06-silence               0.75 0.56 0.43 0.65 0.48 1.00 0.00 0.22
07-articulation          0.72  N/A 0.70 0.65  N/A 0.00 0.62 0.85
08-tutti-mass            0.40 0.00 0.10 0.47 0.00 0.00 0.00 1.00
09-vertical              0.37  N/A  N/A 0.71  N/A  N/A 0.85 1.00
```

Las leyes se solapan a propósito: el bloque B de 03 también sube la tensión
(ley 3), y una masa (08) tiene poca información (ley 4) por diseño. La matriz
prueba la sonda, no la música.

## 6. El test de un segundo

El score probado (tres cascadas FM con `&3` y una textura) dura 1 s:

```
1.1  0.37 · 2 N/A · 3 N/A · 4 0.71 · 5 N/A · 6 N/A · 7 0.85 · 8 1.00
```

Es un **objeto vertical**: una masa/tutti (8 = 1.00) con ornamentos (7 = 0.85),
información media (4 = 0.71), pero sin tiempo donde ocurran 2, 3, 5 o 6. No es un
fracaso de la ley 1: es un objeto, no una forma. El `&3` no tiene dónde actuar;
la primera reparación debería **crear span** —repetir con variación, contrastar,
abrir un silencio—, no añadir otra capa en `t=0`.

Contraste: un estudio puntillista como `After-Studie-I` (42 s) no se deja leer por
esta sonda (le atribuye periodicidad y motivos que el oído no llamaría así); un
bucle como `05-Accent-orbits` (19,2 s) obtiene 1.1 = 0.73 con periodo 1,6 s. La
sonda es una **sonda**, no un juez.

**Crecimiento temporal.** Para que el objeto de 1 s no se engrose, un `&k` con
peso sobre un score corto añade **una sección con la duración de la frase humana**
(1 s en el seed vertical) por mutación, separada por
`;`, con la frase humana como material y una variación (transposición + timbre).
El score pasa 1 s → 2 s → 3 s → … hasta 6 s; la frase original queda intacta y
después el modelo vuelve a escribir capas y comportamiento dentro del span. La
función es `src/core/temporal-growth.ts`; el prototipo de la carpeta es
`tools/laws/temporal.ts`. Es la respuesta del host a la puerta de escala: primero
tiempo, después densidad.

## 6b. La memoria de la forma (ghost)

`src/core/form-plan.ts` conjetura una curva macroformal: secciones, densidad,
registro, tutti, silencio y tensión. No es un gate; es una **memoria
proto-dinámica** de cómo el agente está pensando la forma. El pod de Agents
muestra un sparkline de esa curva y el NAVIGATOR la dibuja como bandas fantasmas
(azul cian, opacidad baja) detrás de las células reales. Un humano puede sumar
otro `&()` o editar el score: la performance puede desviarse del ghost, y el
botón `FORM` vuelve a conjeturar. Esa distancia entre plan y realización es
exactamente el lugar donde se negocia la forma; no hay nada más syNo que eso.

**Crecimiento multidimensional.** Una rama macroformal no basta: `branch`,
`extend` y `recall` deben crecer la forma **y** al menos dos dimensiones no
formales (espectral, rítmica, organológica, espacial). Un compás nuevo con la
misma timbrica se rechaza; el corrector pide FM/timbre, talea, feedback/bus o
movimiento espacial. La ley 1 no es una probabilidad: es desvío exigible.

## 7. Cultura y entorno (posterior)

La cultura no se codifica como estilo. Siguiendo la regla organológica, el
**environment** es un meta-modulador: leyes de propagación (real, espacial,
irreal, virtual, hiperreal) y containers culturales. Es fractal: los tunings ya
inyectan containers desde abajo. Por ahora las leyes llevan pesos y umbrales
globales; el environment quedará como parámetro de un meta-módulo posterior, no
como una etiqueta de género.

## 8. Límites

- Notación ≠ percepción. Falta audio (centroide, ataque, rugosidad) y performance.
- La segmentación por bloques de 2 s es una aproximación; la forma real es
  fraseológica.
- Las leyes se solapan; el vector no es ortogonal.
- El analizador es una sonda para corregir, no un gate ni un jurado.

## 9. Archivos

- `tools/laws/analyze.ts` — informe de las ocho leyes.
- `tools/laws/units/` — unidades mínimas.
- `tools/laws/check.ts` — matriz y verificación 9/9.
- `tools/laws/temporal.ts` — prototipo 1 s → 2 s → 3 s → 4 s.
- `library/autocode/agentic-laws/` — once estudios jugables (8 leyes + 3 leyes del host) en Library → Autocode → The 3 and 8 laws.
- `docs/agents/godel-weights.md` — el bucle de pesos y el parche de prompt.
