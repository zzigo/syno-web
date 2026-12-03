# Sims: procedencia y alcance

2026-12-02. Referencia del usuario leída como datos, sin ejecutar ni modificar su HTML:

`/Users/zztt/projects/26-interactiveExperiments/karl-sims-evolution.html`

SHA-256: `ff1a6e7fb05738102f7cfbe034b2b51f517b4b74f3827c28f89bada94b02b93d`.

El prototipo combina Three.js, cadenas de cajas articuladas, osciladores, selección por desplazamiento, torneo/cruce/mutación y una simulación simplificada. Su HUD, generación con Math.random, integración por frame y motor HRTF separado no se trasladan al instrumento. Se escribió un módulo nuevo determinista: `src/packages/world/sims.ts`. El archivo original no se copia a la biblioteca pública ni se interpreta como instrucciones del proyecto.

```syno
x[sims[room0[1.5,1.5,1.5],1,seed[42],evolve[4,8],name[creature01]]]
```

Defaults: tamaño 1 m, 4 generaciones, población 8, semilla del score salvo `seed[]`. Límites: 0–12 generaciones, 2–16 individuos, 2–8 segmentos, semilla uint32. Cada candidato se evalúa durante 120 pasos fijos a 1/60 s. Generación 0 también se evalúa. Selección por torneo de 3, cruce uniforme, elitismo de un campeón y mutación de dimensiones/osciladores/lados/estructura. Fitness: desplazamiento X positivo + .05 del desplazamiento Z absoluto en una sustitución de gravedad, suelo/fricción y reacción de resortes/osciladores. No es un simulador general de cuerpos rígidos ni una medida física validada.

Actualización 2026-12-03: el campeón ahora se mueve con Play. `sims-motion.ts` integra motores de resorte/amortiguación a 60 Hz, gravedad y contactos con suelo/límites de sala, con reacción simplificada de los osciladores. Conserva la escala envolvente del cuerpo. No hay contactos entre criaturas, fricción/masas de un solver de cuerpos rígidos, redes neuronales o aprendizaje online. La evaluación genética rápida anterior se conserva; no se afirma que su fitness reproduzca exactamente esta nueva dinámica de contacto geométrico.

Una caché acotada comparte estados/checkpoints deterministas entre vistas y audio, independiente de la secuencia/frecuencia de consultas. Three y Canvas utilizan las mismas poses. Sims quedan quietos antes de Play; Stop/panic restaura spawn y pose inicial. El transporte existente corre también para Sims sin voces, hasta Stop; no se añade un segundo reloj ni un contexto de audio propio. Con música, movimiento y sonido siguen el tiempo del transporte y continúan entre loops. No se exporta todavía un GLB del campeón.

`part[0,sound[voz]]`, `part[1,sound[otra]]`, etc. definen buses independientes en los centros móviles de los segmentos. Sin asignación no hay voz; `sound[]` a nivel criatura añade un bus raíz opcional. El compilador valida índices con el campeón determinista. DBAP usa la misma trayectoria incluso con WORLD cerrado; el render offline automatiza ganancias cada 50 ms. El listener offline sigue siendo el escrito en la partitura. No se trasladó el HRTF/AudioEngine del HTML original; se mantiene el motor musical existente.

La referencia histórica es [Evolved Virtual Creatures](https://www.karlsims.com/evolved-virtual-creatures.html), Karl Sims, 1994, y su [paper](https://www.karlsims.com/papers/siggraph94.pdf). El trabajo original evoluciona morfología y control para múltiples tareas en simulación. Esta implementación es un estudio pequeño inspirado en ese enfoque y en el experimento del usuario, **no una reproducción de su sistema de 1994 ni de sus criaturas**. No se distribuye código o material de Karl Sims ni se le atribuye este nuevo algoritmo.
