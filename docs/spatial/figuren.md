# Figuren: la familia de avatares de WORLD

Estado: 2026-12-03. Tres figuras en la Library, generadas con `tools/world-assets/` (solo numpy):

| id | después de | cuerpo | ley sonora en `extras.syno` |
|---|---|---|---|
| `kunstfigur01` | Schlemmer, *Mensch und Kunstfigur* (1925); Schmidt, *Mechanisches Ballett* (1923) | muñeco articulado, 1.96 m | falda-sirena 25/30/35 agujeros → parciales 5:6:7 |
| `spiralfigur01` | figura espiral del *Triadisches Ballett* (1922) | cónica, 2.33 m con la aguja | falda espiral de siete vueltas → velocidad de un glissando de Shepard–Risset |
| `scheibenfigur01` | bailarín de discos del *Triadisches Ballett* | discos, ancho y bajo, 1.73 m | pecho-gong (golpe al girar), falda-sirena 19/13, manos-címbalo |

Ninguna reconstruye un vestuario histórico: son estudios conjeturales.

## Contrato común

- 19 joints con los mismos nombres y la misma jerarquía (`figur.JOINTS`), piel rígida, malla `body` y líneas `wire.<joint>`.
- Siete clips con los mismos nombres: `atem` 4 s, `marsch` 1 s, `kreisel` 8 s, `geste` 6 s, `kopf` 2 s, `sprechen` 4 s (acentos de cabeza y una mano que marca, curva determinista), `wenden` 4 s (girar y volver).
- Cada figura los realiza con su propio estilo (`standard_clips(style)`): la espiral se desliza (marsch LINEAR, pasos cortos, giro más rápido); el disco camina en STEP con balanceo lateral.
- El contrato permite que una escena, o un agente, cambie una figura por otra sin reescribir `clip[...]`.

## Regenerar

```sh
cd tools/world-assets
python3 build_kunstfigur.py    # kunstfigur01.glb (añade sprechen y wenden desde figur.py)
python3 build_figuren.py       # spiralfigur01.glb, scheibenfigur01.glb y sus *.mapping.json
cp *.glb ../../public/library/world/assets/
```

Una figura del mismo alias soltada antes en el navegador (IndexedDB) tiene precedencia sobre la de la Library: para ver los clips nuevos de `kunstfigur01`, quitar esa copia local o soltar el archivo nuevo.

## Pendiente

- El runtime todavía no lee los mapeos por joint (`extras.syno`): el sonido sale del ancla de la figura.
- `sprechen` es un loop; sincronizarlo con la envolvente real de la voz (amplitud del buffer de `l`) es el paso siguiente.
