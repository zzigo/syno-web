# klee[] · del Kreislauf al Knäul

Estado: 2026-12-05. Código: `src/packages/world/klee.ts`; estudios: Library → World 22 y 23.

## Referencias

- Paul Klee, *Thema als Kreislauf durch 6 Ebenen* (1931), tinta sobre papel, Guggenheim, Nueva York.
- Paul Klee, *Loser Knäul* (1932), acuarela, Guggenheim, Nueva York.
- Paul Klee, *Pädagogisches Skizzenbuch* (Bauhausbücher 2, 1925): la línea que sale a pasear; la espiral.
- Las lecciones de la Bauhaus sobre lo *dividual* y lo *individual* (en *Das bildnerische Denken*, ed. Jürg Spiller, 1956).

Estudios conjeturales: no reconstruyen las obras.

## Dividual e individual

Klee oponía lo dividual —unidades estructurales que se repiten y se pueden dividir sin pérdida: una retícula, un metro, un módulo— a lo individual —lo orgánico, que no se puede dividir sin destruirlo—. `klee[]` separa sus parámetros con esa distinción:

| capa | qué es | parámetros |
|---|---|---|
| dividual | el módulo: el mismo cuadrado y los mismos nueve segmentos rectos en cada plano | `planes`, `turns`, `grow` (aumentación), `stretch` (deformación, aparte a propósito) |
| bisagra | la relación entre módulos | `gap` (el enlace crece, los cuadrados siguen cuadrados), `twist`, `tilt` |
| individual | la línea que camina entre módulos | `coil` (hacia el ovillo), `noise` (deriva lenta, el `?` de syNo), `smooth` (redondea los ángulos), la pluma (`speed`, `draw`, `sound`) |

## El módulo

En coordenadas del plano (u a lo largo, v hacia arriba), con `turns[1]` y separación g = ¼:

(1,1) → (0,1) → (0,¼) → (¾,¼) → (¾,¾) → (¼,¾) → (¼,0) → (−¼,0) → (−¼,1)

Ocho segmentos en el plano; el noveno sube por la bisagra, donde empieza el plano siguiente con su (1,1). Sin diagonales; todas las separaciones iguales. Con más vueltas, g = 1/(2·turns+2). En cada bisagra la línea gira 360°/n (seis planos cierran un hexágono a 60°; dos forman una L a 90°; uno es un solo módulo, un camino, por ejemplo para una cámara).

## Espacio y tiempo

Todo parámetro que dobla la figura es una rampa `a>b` leída sobre una sola fase x + t/T: x es el lugar en la obra (índice de plano o longitud de arco, 0…1), t el tiempo del score. Sin `'T` la rampa crece a lo largo de la obra; con `'T` la misma rampa recorre el circuito, a…b…a. El circuito se cierra cuando nada lo dobla; si no, la pluma vuelve a empezar.

## Cámara

`cam[follow[nombre,atrás,altura]]` viaja sobre la línea, detrás de la pluma, mirando hacia adelante.

## Sonido

Los estudios 22 y 23 no usan alturas sorteadas: la pluma lleva un circuito de feedback sembrado por modulación de pulsos, con delays que se estiran y se repliegan, dos bandas resonantes en ruido suave y trenes de pulsos con saltos amplios. En 23 todo sigue el ciclo Kreislauf → Knäul → Kreislauf. La música y las texturas del director `x&` usan el mismo lenguaje (floración en feedback, resonancias politonales de dos bandas, pulso irregular, PM extrema, granos FM por un delay transicional).

## Pendiente

- Que el sonido de la pluma dependa del estado de la línea (por ejemplo, glissandi cuando `coil` crece).
- Un `klee` dentro de las escenas del director `x&`.
