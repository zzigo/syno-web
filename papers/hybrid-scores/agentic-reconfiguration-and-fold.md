# Y&, reconfiguración del sistema y lectura en FOLD

Nota de diseño, 16 de diciembre de 2026. Propuesta motivada por la pregunta de
Luciano sobre autorreconfiguración y por su referencia a UPPAAL. Esta nota no
implementa nuevas capacidades de runtime ni un verificador formal.

## Alcance actual y ampliación propuesta

Y& ya delega propuestas al agente existente. Actualmente admite capas de audio
acumulativas dentro de un régimen activo. El host valida fuente, semilla, época
de transición, revisión, parentesco, preservación musical y presupuestos. Sus
mensajes de propuesta no pueden modificar el controlador ni el scaffold.

La observación de Luciano amplía el objetivo. Un sistema híbrido agéntico podría
proponer modificaciones de su propia organización, además de producir material.
La agencia actual no demuestra todavía esa capacidad. Conviene distinguir:

1. Adaptación del estado. Memoria y umbral evolucionan según la ley ya escrita.
2. Desarrollo del material. El agente añade capas dentro de las condiciones actuales.
3. Reconfiguración del mecanismo. El agente propone cambiar controles, relaciones,
   guardas, regímenes o sus conexiones.

El tercer nivel responde a la autorreconfiguración planteada. No exige eliminar
los dos primeros. La gramática puede mantener Y& como entrada compacta, con las
capacidades autorizadas expandidas e inspeccionables. No se decide una sintaxis
nueva en esta nota.

## Cambios que conviene distinguir

| Propuesta | Ejemplo compositivo | Qué debe establecer su adopción |
|---|---|---|
| Cambiar controles | Variar memoria o duración de transición | Rango, momento efectivo y estado que se conserva |
| Cambiar dependencias | Hacer que dos parámetros antes independientes compartan una fuente | Grafo causal nuevo, tipos y límites de cálculo |
| Cambiar transiciones | Modificar una guarda o incorporar una conexión entre regímenes | Estados alcanzables, coherencia temporal y revisión del controlador |
| Cambiar regímenes | Incorporar una nueva configuración sonora | Identidad, procedencia, recursos y política de activación |
| Cambiar rieles compositivos | Ampliar cierto presupuesto o permitir otro mecanismo | Qué cambios de rieles autorizó el compositor y sus límites |

La posibilidad de revisar rieles compositivos puede ser parte de la obra. Las
condiciones externas de autorización, validez del programa y recursos de ejecución
siguen siendo responsabilidad del host. Esa separación debe ser explícita y
configurable por autoría, sin permitir que una propuesta se declare válida a sí
misma.

La admisión debe reutilizar el protocolo del agente, parser, validador y transporte
existentes. Una propuesta estructurada referencia la revisión del sistema y
expresa un cambio. El host valida el candidato, prepara el grafo cuando haga
falta, y vuelve a comprobar las precondiciones al adoptarlo. Sólo entonces publica
la nueva revisión y su relación con la anterior. Los tickets de la revisión
anterior pierden vigencia. Para cada clase de cambio hay que definir migración
de estado, reinicio o crossfade, con esas diferencias visibles en el registro.

Una transición de A a B y una modificación de la regla A→B son hechos diferentes.
La genealogía debe poder registrar tanto capas nuevas como revisiones de
controladores, manteniendo tipos e identidades separados.

## Qué ofrece UPPAAL como referencia

UPPAAL proviene de la colaboración entre Aalborg, Dinamarca, y Uppsala, Suecia.
Su entorno reúne edición de modelos, simulación y verificación. Sus autómatas
permiten leer estados y transiciones con condiciones y relojes. Esa combinación
es una referencia pertinente para nuestro problema de legibilidad.
[Presentación oficial](https://uppaal.org/features/).

Su simulador concreto añade paneles de variables, procesos, secuencias de mensajes
y Gantt. Lo interesante para FOLD es relacionar estructura y ejecución temporal.
[Documentación del simulador](https://docs.uppaal.org/gui-reference/concrete-simulator/).

La referencia visual no implica que un render de FOLD pruebe propiedades del
sistema. Una integración futura de verificación necesitaría un modelo formal
explícito, una abstracción del runtime y supuestos registrados. Las pruebas
actuales de admisión y replay no equivalen a explorar todos los estados posibles.

## Propuesta de lectura integrada en FOLD

Mantener el componente Growth/FOLD y sus coordenadas e interacciones. Añadir una
lectura del sistema híbrido vinculada al organismo seleccionado, usando sus
snapshots y registros existentes. La vista sólo observa y nunca avanza el reloj
ni vuelve a ejecutar el controlador.

- **Regímenes.** Mostrar sus identidades y enlaces. Marcar separadamente el régimen
  discreto activo y los pesos de mezcla, porque durante un crossfade difieren.
- **Condiciones de transición.** Inspeccionar umbral, histéresis, memoria y tiempo
  desde el último cambio. Las etiquetas se obtienen de las leyes realmente
  implementadas, no de una reconstrucción decorativa.
- **Historia temporal.** Una banda alineada con el transporte muestra transiciones,
  solicitudes, respuestas, rechazos y adopciones. Diferenciar el tiempo de una
  propuesta del tiempo en que empieza a afectar al sonido.
- **Propuestas.** Representar el candidato como pendiente, sin presentarlo como
  parte del grafo audible. Adoptarlo añade una revisión con su procedencia.
  Rechazarlo deja el grafo intacto y conserva el motivo en el registro.
- **Genealogía.** Mantener relaciones de descendencia musical y enlazar las futuras
  revisiones de mecanismos, con una apariencia distinguible.

Los datos actuales permiten una primera vista de regímenes, variables, genealogía
y registro de admisiones. La reconfiguración del controlador necesita ampliar
antes su representación y el contrato de propuestas. Una vista de sólo lectura
puede implementarse y probarse por separado sin fingir que el agente ya dispone
de esas facultades.

## Experimentos que esta propuesta permite formular

Comparar las mismas propuestas con admisión sólo de material y con reconfiguración
permitida. Registrar qué reglas y dependencias cambiaron, revisiones y parentescos,
continuidad del estado, uso de recursos y consecuencias audibles. No equiparar
más cambios con mayor interés musical. Para la vista, comprobar que abrirla,
cambiar de tamaño o recorrer la historia no modifica el audio ni el controlador.


## Implementation follow-up

The first read-only projection is now implemented as !vsystems in the existing
Growth/FOLD pod. Regime snapshots, mix weights, guards, trace, current genealogy
and recent admission/rejection records are visible. Source/seed identity gates
which history is shown. During Play switching Systems/geometry changes UI state without
editing source or cancelling pending audio changes. The controller reconfiguration
contract above remains proposed work. See docs/hybrid-systems/README.md and the
systems-view browser result for the executable scope and verification.
