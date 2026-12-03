---
title: kunstfigur01 — avatar conjetural SYNO WORLD
date: 2026-12-03
status: prototipo (no integrado en syno-web)
tags: [syno, world, fyrdrom, rigging, bauhaus, hyperreality]
---

# kunstfigur01

Avatar .glb conjetural para la fase 2 de SYNO WORLD (sound entities), después de [[SYNO-FYRDRØM-HANDOFF]]. Linaje: Schlemmer, *Mensch und Kunstfigur* (1925); Kurt Schmidt et al., *Das mechanische Ballett* (1923).

Archivos (en el chat de Claude, 2026-12-03): `kunstfigur01.glb`, `kunstfigur01.syno-rig.json`, `kunstfigur01-viewer.html`, `build_kunstfigur.py` (regenera el glb: `python3 build_kunstfigur.py`, sólo numpy). Visor: https://claude.ai/artifact/H87xPtg9LDcKxV1Wb1zDTU

## 1. Especificación

- glTF 2.0 binario, validado con Khronos glTF-Validator: 0 errores, 0 warnings.
- 1 unidad = 1 m, +Y arriba, frente +Z, izquierda del personaje = +X. Altura ≈ 1.96 m con el anillo de la cabeza.
- 19 joints, una skin (`kunstfigur01.rig`), pesos rígidos: cada vértice pertenece a un único joint (Gliederpuppe: cada pieza es un sólido).
- Dos representaciones: `body` (malla skinned, triángulos planos, 1920 tris) y `wire.<joint>` (LINES hijas de cada joint, la estética wireframe de WORLD; animan también en visores que no skinnean líneas).
- 4 clips: `atem` 4 s · `marsch` 1 s, interpolación STEP, 120 pasos/min, eventos step_L/step_R · `kreisel` 8 s, aceleración de la falda 0→4 rev/s · `geste` 6 s.
- Cada nodo-joint lleva `extras.syno` = {law, source, range, target, map, out, unit, real}. El esquema es `syno.rig/0`.

## 2. Las cuatro leyes de Schlemmer como dominios sonoros

| ley (Schlemmer 1925) | partes | dominio sonoro |
|---|---|---|
| wandelnde Architektur | root, spine, chest (caja) | espacio: posición, ancho, reverb |
| Gliederpuppe | hips, shoulders, elbows, knees, neck | articulación: ganancia, FM, envolvente, transposición |
| technischer Organismus | skirt, thighs, ankles | rotación y ciclo: siren, fase de paso, triggers |
| Entmaterialisierung | head, wrists | percepción: oyente, intervalo, filtro |

## 3. Mapeos

| joint | fuente | destino | mapeo |
|---|---|---|---|
| skirt | ω (rad/s) | 3 parciales | f_k = n_k ω / 2π, n = 25, 30, 35 → 5:6:7 |
| hips | Δy ∈ [−0.25, 0] m | transposición | lineal −12…0 st |
| spine | \|yaw\| | ancho estéreo | 0…1 |
| chest | pitch | reverb | 0.1…0.9 |
| shoulder_L/R | abducción | ganancia mano | 0…1 |
| elbow_L | flexión | índice FM | 0…8 |
| elbow_R | flexión | ratio FM | cuantizado {0.5, 1, 1.5, 2, 3, 3.5} |
| wrist_L | d(wrist_L, wrist_R) ∈ [0.2, 1.8] m | intervalo | 0…24 st |
| wrist_R | altura ∈ [0.6, 2.3] m | cutoff | exp 200…8000 Hz |
| knee_L / knee_R | flexión | decay / attack | exp |
| head | cuaternión | orientación del oyente | identidad |
| ankle_L/R | y < 0.09 m | trigger | evento → walk[] |

## 4. Paralelo material (hyperreality)

Los ids de joint son los ids de los nodos-sensor del vestuario real: IMU en cada segmento articulado, contacto piezo/FSR en los pies, distancia UWB/ultrasonido entre las manos-disco, mics binaurales en el casco esférico. La falda es una sirena de Seebeck: tres discos con 25/30/35 agujeros y un chorro de aire producirían físicamente los mismos parciales que el avatar calcula. Rig virtual y vestuario comparten nombre, medida (m) y mapeo: el mismo score puede leer cualquiera de los dos, o ambos en paralelo.

## 5. Sintaxis hipotética (no implementada)

```text
figA=a[kunstfigur01]
x[
  room0
  player[room0[.5,.5,.85]]
  figA[room0[.5,0,.5], clip[kreisel]]
]
```

Coherente con §6 del handoff (file drop → asset id → manifiesto → invocación). No entra en el MVP: WORLD sigue en Canvas 2D sin GLB ni animación esquelética.

## 6. Pendiente

- Decidir si los mapeos viven en el glb (`extras.syno`) o en el manifiesto externo; hoy están en ambos.
- Fuente `rotation.y.velocity` requiere derivar ángulo con unwrap; definirlo en el runtime, no en el asset.
- Probar import en Blender (armature + líneas emparentadas a huesos) y retargeting desde un IMU suit.
