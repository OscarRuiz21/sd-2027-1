# T04 · ¿Qué reloj usan las tecnologías que conoces?

*Qué haces. Eliges tres tecnologías que te gusten o que hayas usado y escribes, para cada una y con tus palabras:*

*Qué es y para qué se usa.*
*Qué tiempo usa para ordenar: ¿reloj físico (de pared o monotónico), reloj lógico (estilo Lamport o vectorial), un híbrido, o un número de secuencia que asigna alguien?*
*Qué orden te garantiza y hasta dónde: ¿dentro de una partición, de una llave, de un proceso, en todo el sistema?*
*Qué pasa cuando los relojes no coinciden: ¿sincroniza con NTP, espera, desempata, lo ignora?*

## Redis

### Qué es y para qué se usa

Redis (REmote DIctionary Server) es un base de datos de tipo clave-valor no relacional que reside en memoria y que se utiliza principalmente como caché de aplicaciones o como base de datos de respuesta rápida.

Se utiliza principalmente cuando se tienen datos externos y al escalar una aplicación para evitar hacer un cuello de botella y que no afecte al rendimiento ni al tiempo de acceso y las operaciones que se hacen sobre la información al almacenar los datos en memoria y al ordenar por entidad porque procesa solicitudes de manera secuencial. 

### Qué tiempo usa para ordenar: ¿reloj físico (de pared o monotónico), reloj lógico (estilo Lamport o vectorial), un híbrido, o un número de secuencia que asigna alguien?

Redis utiliza un reloj monotónico de manera determinada porque se compila utilizando clock_gettime de POSIX, pero se puede emplear el reloj interno del procesador si se quiere. Pero, Redis Streams (una estructura de datos dentro de Redis que es un log únicamnete de inserción) usa un ID por entrada con formato <milisegundos>-<secuencia>, asignado por el nodo que recibe la escritura en el momento del XADD. En sí, es un contador monolítico con ancla temporal. Los milisegundos se obtienen reloj del sistema del nodo; mientras que, el de secuencia es un contador local para desempatar dentro del mismo milisegundo que en grupos de consumidores, con esto se respetan los órdenes de lectura e inserción de los IDs.

La combinación de ID de replicación y offset permite identificar una versión exacta del conjunto de datos dentro de esa historia.

### Qué orden te garantiza y hasta dónde: ¿dentro de una partición, de una llave, de un proceso, en todo el sistema?

Con el mecanismo de la segunda pregunta (procesamiento secuencial de operaciones), se puede garantizar orden total dentro de un único stream. Si todos los eventos de una entidad van al mismo stream, se leen en el orden en que fueron insertados. En un Redis Cluster, no hay orden global y cada stream es su propia secuencia independiente, cada partición tiene su nodo principal e historia de replicación. Por tanto, el orden es principalmente por instancia o por historia de replicación, no un orden total global entre todas las claves.

### Qué pasa cuando los relojes no coinciden: ¿sincroniza con NTP, espera, desempata, lo ignora?

Redis no sincroniza relojes para ordenar; de hecho, si se quiere utilizar NTP, en la documentación de Redis nos instruyen a utilizar Chrony. El orden por stream depende del ID asignado por el nodo que hizo el XADD. Si dos nodos tienen relojes desfasados, los IDs de streams distintos no son comparables de forma significativa, pero dentro de un mismo stream el orden sigue siendo correcto porque el ID lo asigna un único nodo de forma local. Si una aplicación almacena fechas como valores, esas fechas sí pueden quedar desordenadas debido a diferencias entre relojes.

En la replicación, Redis utiliza el ID y el offset para determinar qué cambios faltan, no compara las horas de los servidores. Si una réplica pierde el historial necesario, puede requerir una sincronización completa. 


## CockroachDB

### Qué es y para qué se usa. 

CockroachDB ó CRDB es una base de datos relacional SQL distribuida, escalable y compatible con ACID, diseñada para sobrevivir a fallos de centros de datos completos. Almacena datos en diferentes nodos y acepta las operaciones de lectura y escritura en todos ellos. Se usa cuando se necesita consistencia fuerte y disponibilidad global incluso cuando hay fallos de máquinas o redes por medio de transacciones, replicación y MVCC.

### Qué tiempo usa para ordenar: ¿reloj físico (de pared o monotónico), reloj lógico (estilo Lamport o vectorial), un híbrido, o un número de secuencia que asigna alguien?

CockroachDB usa un reloj híbrido lógico (HLC). Un timestamp HLC tiene dos partes: el tiempo físico (wallClockTime) basado en el reloj de pared del nodo y el tiempo lógico (logicalCounter). Se compara primero por el tiempo de pared y, si empatan, por el contador lógico. Esto le da la monotonicidad y preservación de causalidad de un reloj de Lamport, pero anclado a una fecha real, lo que permite consultas AS OF SYSTEM TIME. En cada evento local, el HLC lee el reloj del sistema; si el tiempo de pared no avanzó (o retrocedió por un ajuste de NTP), incrementa solo el contador lógico. Cuando un nodo recibe un timestamp de otro nodo, actualiza su reloj híbrido para tener en cuenta ese evento.

En general, ayuda a rastrear la causalidad de eventos relacionados de manera similar a los relojes vectoriales, pero con menos gastos generales.

### Qué orden te garantiza y hasta dónde: ¿dentro de una partición, de una llave, de un proceso, en todo el sistema?

CockroachDB busca serializabilidad estricta (strict serializability) para transacciones por medio de la asignación de timestamps. Garantiza monotonicidad estricta dentro de un mismo nodo, incluso a través de reinicios para no emitir timestamps menores que los ya usados. Para transacciones que tocan la misma clave, usa intervalos de incertidumbre: cada transacción recibe un timestamp provisional y un intervalo. Si al leer encuentra un valor dentro de ese intervalo, hace un uncertainty restart y mueve su timestamp hacia adelante, tratando ese valor como un write del pasado. Esto preserva la linealizabilidad por clave. El orden global entre transacciones concurrentes en claves distintas no está garantizado: dos transacciones sin relación causal pueden ordenarse de cualquier manera, porque el HLC solo da un orden parcial.

### Qué pasa cuando los relojes no coinciden: ¿sincroniza con NTP, espera, desempata, lo ignora?

CockroachDB acota el desfase con el parámetro MaxOffset. Si el desfase entre dos nodos supera ese límite, la consistencia se rompe: una transacción en un nodo con reloj atrasado podría no ver una escritura reciente y servir una lectura obsoleta, violando la linealizabilidad. Para evitarlo, CockroachDB implementa commit-wait: tras asignar el timestamp de commit, el coordinador espera hasta que su reloj local supere ese timestamp antes de confirmar la transacción al cliente. Así, cuando el cliente recibe la confirmación, ningún nodo con un reloj dentro del MaxOffset puede tener un timestamp menor. La estabilidad de los relojes físicos es, por tanto, un requisito operativo crítico; Cockroach Labs recomienda Chrony con fuentes NTP redundantes y geográficamente locales para mantener el desfase controlado.

## Chrony
*Qué orden te garantiza y hasta dónde: ¿dentro de una partición, de una llave, de un proceso, en todo el sistema?*
*Qué pasa cuando los relojes no coinciden: ¿sincroniza con NTP, espera, desempata, lo ignora?*

## Qué es y para qué se usa.

Chrony es una implementación del Network Time Protocol (NTP) que sincroniza el reloj del sistema Linux con servidores de tiempo, relojes de referencia o entrada manual. Está diseñado para funcionar bien aún con redes intermitentes, congestión, cambios de temperatura y máquinas virtuales. Además, puede funcionar como cliente o servidor NTP.

### Qué tiempo usa para ordenar: ¿reloj físico (de pared o monotónico), reloj lógico (estilo Lamport o vectorial), un híbrido, o un número de secuencia que asigna alguien?

Chrony no ordena eventos. Únicamente sincroniza el reloj físico de pared (el que en Linux se lee con CLOCK_REALTIME). No asigna números de secuencia ni mantiene un reloj lógico. Ajusta el reloj del sistema para que se acerque lo más posible a UTC, pero no participa en la ordenación de eventos distribuidos.

### Qué orden te garantiza y hasta dónde: ¿dentro de una partición, de una llave, de un proceso, en todo el sistema?

Garantiza que el reloj de una máquina individual avance de forma monótona y se acerque a la referencia de tiempo. No garantiza nada sobre el orden entre máquinas distintas. Dos servidores sincronizados con Chrony pueden seguir teniendo un desfase de milisegundos, suficiente para invertir el orden de eventos muy próximos. Además, Chrony puede ajustar el reloj de dos formas: slew (acelerar o frenar el reloj poco a poco, sin saltos) o step (saltar directamente a la hora correcta, lo que puede hacer que el reloj de pared vaya hacia atrás) .

### Qué pasa cuando los relojes no coinciden: ¿sincroniza con NTP, espera, desempata, lo ignora?

Chrony mide el desfase continuamente y lo corrige. Chrony mantiene un diálogo constante con los servidores NTP y ajusta el reloj periódicamente. Por defecto prefiere slew para no romper la monotonicidad del reloj de pared, pero puede hacer step si el desfase es grande como al arrancar después de mucho tiempo apagado. Cockroach Labs recomienda explícitamente Chrony como cliente NTP para sus nodos, por encima de ntpd (deprecado) y timesyncd (demasiado simple para topologías multi-región).

## Referencias

IBM. (s.f.). What is Redis? https://www.ibm.com/think/topics/redis

Redis. (2026). Official Github Repository. https://github.com/redis/redis

Redis. (2026). Redis Streams. Redis Official Documentation. https://redis.io/docs/latest/develop/data-types/streams/

nawazdhandala. (s.f.). How to Implement Message Ordering Guarantees with Redis Streams. OneUptime Blog. https://github.com/OneUptime/blog https://raw.githubusercontent.com/OneUptime/blog/refs/heads/master/posts/2026-03-31-redis-stream-message-ordering-guarantees/README.md#1

Redis. (2026). Redis replication. Redis Official Documentation. https://redis.io/docs/latest/operate/oss_and_stack/management/replication/

Michelle Gienow. (2026). What is CockroachDB (CRDB)? Cockroach Labs. https://www.cockroachlabs.com/blog/what-is-crdb/

Tobias Grieger. (2022). Design for cockroach. Github Repository Documentation. https://github.com/cockroachdb/cockroach/blob/master/docs/design.md

Julie Sydow. (2022). Transactions in NewSQL. Master's thesis in Computer Science. Norwegian University of Science and Technology. https://nva.sikt.no/registration/0198eb015bac-6e1a7b06-56c1-40e5-841c-2b260ba0c9fa#4#7#4

Alex Entin. (2025). Clock Management in CockroachDB: Good Timekeeping is Key. Cockroach Labs. https://www.cockroachlabs.com/blog/clock-management-cockroachdb/

Go Dev. (2025). hlc package documentation. CockroachDB. https://pkg.go.dev/github.com/seaweedfs/cockroachdb-parser/pkg/util/hlc

Nathan VanBenschoten, et all. (2022). Enabling the Next Generation of Multi-Region Applications with CockroachDB. SIGMOD. DOI:
https://doi.org/10.1145/3514221.3526053. https://www.cockroachlabs.com/pdf/SIGMOD2022.pdf


Ubuntu Server. (2026) About time synchronization. Ubuntu Official Documentation. https://ubuntu.com/server/docs/explanation/networking/about-time-synchronisation/


Richard P. Curnow y Miroslav Lichvar. (2022) Chrony. Debian. Gitlab Repository. https://browse.dgit.debian.org/chrony.git/plain/README

