# Procesos continuos, sistemas híbridos y Glitch Systems

Nota de investigación, 16 de diciembre de 2026. Lectura del corpus local de Micaela
Trombini y fuentes históricas. Las relaciones propuestas son afinidades analíticas.
No establecen influencias biográficas sobre Mica ni una transmisión histórica directa.
No se ejecutaron ni modificaron sus prototipos en esta lectura.

## Una distinción necesaria

Un proceso continuo puede mantener oscilación, filtrado y memoria sin producir
notas separadas. Un sistema dinámico híbrido combina evolución de variables con
cambios discretos de régimen. Un instrumento analógico/digital también se llama
híbrido, aunque esa combinación tecnológica no basta para demostrar el modelo
matemático anterior. La teoría formal de autómatas híbridos se consolidó durante
los años noventa. Los músicos habían construido dispositivos con continuidades,
conmutaciones y realimentaciones mucho antes. Véase [HyTech, Berkeley](https://ptolemy.berkeley.edu/projects/embedded/research/hytech/).

En audio digital, «continuo» describe aquí un flujo musical y una instancia que
conserva estado entre muestras y bloques. El cálculo sigue siendo discreto. Un
cruce de umbral puede cambiar un régimen sin reiniciar sus filtros o su delay.
Feedback, azar y caos tampoco son sinónimos. La saturación puede estabilizar un
lazo. La presencia de ruido no demuestra caos determinista.

## La intervención de Micaela Trombini

El README de Experimental Glitch Systems presenta una investigación sobre cómo
reglas y relaciones internas generan inestabilidad y discontinuidades. La copia
local contiene 25 archivos .scd distribuidos en cinco familias. Cuatro archivos
de chaotic-dynamics instancian el SynthDef del primero, por lo que no deben
contarse como 25 motores independientes.

| Familia local | Operación observada | Relación con nuestra investigación |
|---|---|---|
| threshold-dynamics | Señal lenta, diferencia respecto de .5, Delay1, detección de cruces, Dust/TDuty y regímenes A/B | Eventos que nacen de un proceso y cambios coordinados de densidad/timbre |
| nonlinear-recursion | LocalIn/LocalOut, delay, saturación, memoria de audio | La historia del sistema interviene en su salida |
| parameter-degeneration | Mezcla de controles independientes con controles derivados de una fuente común | Componer la pérdida de independencia entre variables |
| chaotic-dynamics | Recurrencia logística y mapeos a síntesis; variantes de parámetros | Separar la dinámica generadora y sus consecuencias audibles |
| state-space-discontinuities | Demand, Select, estados indexados, elecciones y caminatas | Regímenes discretos que reorganizan simultáneamente varios parámetros |

La tercera familia merece atención particular. En
`03-parameter-degeneration/01-parameter-degeneration.scd`, las variables de grano
proceden inicialmente de fuentes distintas y se mezclan con versiones derivadas
de `parameter`. La propuesta compositiva puede formularse como una contracción
de la independencia entre dimensiones de control. Esa formulación es una
interpretación del código. La disminución efectiva de dimensionalidad requiere
medir covarianzas o dependencias y escuchar sus consecuencias.

También hay que distinguir comentarios y funcionamiento. En la versión 03 de
state-space-discontinuities, `Select.kr(transSel < sticky, [stateIdx, stateIdx])`
selecciona el mismo valor en ambos casos. Esa línea no implementa por sí misma
la persistencia regulada por sticky. La matriz de transición descrita en los
comentarios necesita verificación independiente. Esto no invalida la investigación,
pero impide tomar sus nombres como resultados experimentales establecidos.

La observación de Mica sobre syNo —el contraste entre su experiencia de flujos y
la primera impresión de eventos medidos— intervino directamente en nuestro problema
de investigación. El SynthDef subFilterSwitch aportó un caso concreto para probar
umbral, transiciones, memoria y persistencia. Debe recibir crédito como aporte
conceptual y técnico, además de ser citado como fuente del prototipo. El mensaje
privado aportado por Luciano se conserva aquí únicamente como contexto de trabajo,
sin reproducir correspondencia ni datos de contacto. La relación de autoría de un
paper conjunto todavía no está definida por este registro.

## De dónde viene esta práctica

**La electrónica de control aporta sus operaciones.** Osciladores, integradores,
comparadores, disparadores, sample-and-hold y conmutadores permiten convertir
trayectorias en eventos y eventos en nuevas trayectorias. En un patch, una señal
puede ser sonido, control o condición para otra operación. El Serge DUSG, cuya
primera versión sitúa el fabricante en 1976, es un ejemplo especialmente claro.
Su descendiente GTS conecta pendientes, disparos y ciclos en un mismo módulo.
El [manual del fabricante](https://serge-modular.com/docs/Serge%20GTS%20user%20manual.pdf)
permite estudiar esas operaciones sin reducirlas a una metáfora biológica.

**La composición experimental convierte el circuito en forma musical.** En
Gordon Mumma, el propio diseño cybersonic integra producción sonora, respuesta y
condiciones de actuación. Hornpipe (1967) es un antecedente especialmente pertinente
para pensar adaptación al espacio. Véanse el [archivo del compositor](https://www.brainwashed.com/mumma/music.htm)
y [Cybersonic Arts](https://www.jstor.org/stable/10.5406/j.ctt17w8g01).
En Rainforest de David Tudor, iniciado en 1968 y desarrollado colectivamente,
materiales físicos resonantes participan en la transformación del sonido. Es una
afín investigación de comportamientos y acoplamientos materiales. La [documentación
de The Kitchen](https://thekitchen.org/on-file/rainforest/) describe esta operación.

**La autonomía tiene una historia musical anterior a los modelos actuales.**
Roland Kayn desarrolla proyectos de música cibernética como Simultan. La
[biografía de su archivo](https://kayn.nl/biography/) sitúa su trabajo entre
improvisación, electrónica y organización de sistemas. El SAL-MAR de Salvatore
Martirano y su equipo de ingenieros, iniciado en 1969, ofrece un caso material
preciso de hibridación. Lógica TTL dirige módulos analógicos y el intérprete
orienta secuencias y rutas en tiempo real. Su [documentación oficial](https://martirano.github.io/salmar.html)
identifica además 291 interruptores táctiles y distribución entre 24 altavoces.
La afinidad con & se encuentra en la distribución del control, sin equiparar esa
lógica electrónica con un agente lingüístico.

**La continuidad también se compone mediante escucha sostenida.** Adnos I (1974),
de Éliane Radigue, trabaja con ARP 2500 y cinta. Es un antecedente para pensar
transformaciones lentas, duración y escucha del detalle, sin atribuirle un
controlador de estados que la obra no declara. Véanse [IRCAM](https://medias.ircam.fr/en/work/adnos-i)
y el [catálogo instrumental del National Music Centre](https://collections.nmc.ca/objects/203/arp-2500).
Music on a Long Thin Wire (1977), de Alvin Lucier, dispone un oscilador y un
monocordio electrónico como situación de escucha de un proceso físico.
El [catálogo del compositor](https://condor.wesleyan.edu/alucier/discography.html)
identifica el dispositivo. Estas prácticas explican por qué la persistencia de
una instancia puede ser compositivamente importante aunque no haya conmutaciones.

**La síntesis algorítmica y la ecología sonora aportan dos relaciones distintas.**
Gendy3 (1991), de Xenakis, pertenece a su síntesis estocástica y muestra un
antecedente de generación del propio material por procesos computacionales.
[IRCAM](https://ressources.ircam.fr/en/work/gendy3) documenta la obra y su
[recorrido del compositor](https://brahms.ircam.fr/en/composer/iannis-xenakis/workcourse)
contextualiza GENDYN. Para contexto que participa causalmente en el comportamiento,
Agostino Di Scipio es una referencia aún más próxima. Su artículo
[Sound is the interface](https://doi.org/10.1017/S1355771803000244), de 2003,
explica acoplamientos entre procesamiento, ruido y ambiente. Su AESI utilizaba
Kyma 5.2. Audible Ecosystemics n.2 / Feedback Study (2003) es una escucha pertinente;
una [realización reciente en Faust](https://zenodo.org/records/18898899) estudia
precisamente la interpretación de su especificación entre máquinas.

**El glitch convierte las desviaciones técnicas en decisiones estéticas.**
The Aesthetics of Failure (2000), de Kim Cascone, ayuda a situar el campo al que
Mica se refiere. Una [conversación posterior del propio Cascone](https://pmc.ncbi.nlm.nih.gov/articles/PMC7811792/)
revisa sus alcances y problemas. El código de Mica desplaza aquí nuestra atención
hacia la generación de discontinuidades mediante relaciones internas. Hace falta
analizar cada caso para distinguir fallo accidental, inestabilidad diseñada y
simulación de una sonoridad de error.

**El live coding vuelve esas relaciones modificables durante la actuación.**
SuperCollider distingue la definición del grafo y su instancia activa. Su
[Synth](https://doc.sccode.org/Classes/Synth.html) admite controles sobre nodos;
[NodeProxy](https://doc.sccode.org/Classes/NodeProxy.html) permite recombinar y
sustituir fuentes mientras suenan. Estas operaciones no implican preservar
automáticamente toda la historia interna de un grafo reemplazado. Renick Bell,
referencia explícita de Mica para su interfaz, aporta una línea de construcción
de instrumentos de programación propios. Su [registro de software](https://renickbell.net/doku.php?id=software)
distingue Conductive, en Haskell, y Konduktiva, en JavaScript. No corresponde
presentarlo simplemente como una TUI de SuperCollider.

## Qué aporta este cruce a syNo

La contribución que podemos investigar es una notación compacta que haga
componibles y observables estas relaciones. Las señales compartidas sostienen
flujos con identidad. Y organiza regímenes y un controlador con memoria y
plasticidad. & introduce propuestas cuya admisión depende del régimen y de
rieles y genealogía comprobados por el host. Son tres funciones distintas.

El caso de Mica sugiere ampliar el objeto de estudio hacia la evolución de las
relaciones entre parámetros. Un cambio de régimen puede modificar independencia,
acoplamiento y condiciones de generación, además de la mezcla audible de dos ramas.
La implementación actual de Y mezcla ramas. La plasticidad de su umbral no
establece que esas dependencias se estén reescribiendo. La genealogía de capas
admitidas tampoco demuestra desarrollo biológico.

Hipótesis para el paper, pendiente de evaluación comparativa y escucha:

> Una partitura puede especificar las condiciones de continuidad, transición y
> transformación de un sistema sonoro, con distintos grados de autonomía y con
> relaciones de control inspeccionables.

Este marco reconoce la intervención contemporánea de Mica sin convertirla en
una ilustración de un linaje prefijado, y permite reconocer los antecedentes sin
atribuir a syNo la invención de la continuidad, el feedback o la música autónoma.
