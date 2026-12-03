# Referencias para formas abstractas, criaturas y GLB

Revisado 2026-12-02. La afinidad estética es una recomendación curatorial, no una garantía de licencia, formato descargable o rig. Una obra que se ve en un sitio no se convierte por eso en un asset libre.

| Lugar / artista | Por qué mirarlo | Qué se puede usar realmente |
|---|---|---|
| [New Art City](https://info.newart.city/file-format-guidelines) | Mejor punto de partida para comunidad de exposiciones y arte espacial experimental; usa GLB/GLTF como formatos preferidos | Plataforma/comunidad y obras para recorrer. No es un catálogo de GLB libres; consultar a cada artista por modelos y permisos. [FAQ](https://info.newart.city/faq) documenta animación baked |
| [Raven Kwok](https://ravenkwok.com/about/) | Formas algorítmicas, criaturas y sistemas visuales; especialmente cercano al vocabulario geométrico que buscamos | Su sitio enlaza código en OpenProcessing; revisar licencia de cada sketch. [5158, But Figurative](https://ravenkwok.com/5158-but-figurative/) usa Processing y plegado recursivo. No se verificó un pack GLB rigged descargable |
| [Alan Warburton — Primitives](https://alanwarburton.co.uk/primitives) | Movimiento, agencia y coreografía como materia artística: biblioteca de mocap personalizada para una multitud digital | Referencia conceptual de animación/control, no catálogo libre de rigs GLB. No asumir descarga ni permiso para reutilizar las obras |
| [Entangled Others — Argomorphs](https://entangledothers.studio/liquid-strata-argomorphs/) | Morfologías quiméricas entre instrumento, organismo y datos; buena referencia para cuerpos abstractos habitables | Obra artística, esculturas y vídeo; inspiración formal. No se encontró distribución abierta de GLB/rigs |
| [Mesh2Motion](https://mesh2motion.org/) | Herramienta abierta para riggear formas propias, experimentar y exportar clips dentro de un GLB | Código MIT; modelos/animaciones fuente publicados bajo CC0 según su documentación. Puede servir para un cuerpo propio asimétrico; no promete que todo esqueleto sirva para cualquier abstracción |
| [Keijiro — Metamesh](https://github.com/keijiro/Metamesh) | Generación de mallas sencillas y [Metawire](https://github.com/keijiro/Metawire) como vocabulario wireframe | Metamesh es código Unity bajo Unlicense. Requiere crear/exportar el resultado: no son GLB ya riggeados |
| [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) | Laboratorio técnico abierto para contrastar skins, morphs y clips antes de usar una escultura propia | Modelos y licencias por carpeta; buscar SimpleSkin, RiggedSimple y AnimatedMorphCube. Es un banco de pruebas, no una selección de arte contemporáneo |
| [Poly Pizza](https://poly.pizza/docs/tos) | Alternativa accesible low-poly si hace falta una base para intervenir | Descargas con licencias por modelo. Ejemplo de atribución [CC-BY](https://poly.pizza/l/O0jI03nozi/credits). Más cercano a assets convencionales; no es mi primera elección estética para este proyecto |

## Ruta propuesta

Empezaría por **New Art City + Raven Kwok** para lenguaje y comunidad, **Mesh2Motion o Blender** para convertir cuerpos propios en rigs GLB, y **Khronos** para ensayar la mecánica del importador. `sims[]` ya aporta una familia de cuerpos generativos sin buscar personajes terminados. Para colaboración artística, Warburton y Entangled Others son referencias precisas de movimiento/agencia y morfología, respectivamente; no se verificó que distribuyan GLB abiertos.

La primera importación de WORLD pide GLB 2 autocontenido sin compresión Draco/Meshopt/KTX2. Un archivo `.glb` puede ser una malla estática: el rig y los clips son opcionales en [glTF](https://www.khronos.org/gltf/). Constraints, drivers y modificadores de autoría deben hornearse cuando corresponda. Exportar geometría simple y una acción corta antes de probar un personaje complejo. WORLD conserva el original con sus materiales, pero esta etapa muestra el cuerpo en wireframe.
