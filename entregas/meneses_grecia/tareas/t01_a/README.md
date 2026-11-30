# Comparación REST vs gRPC

## 1. Descripción

Esta tarea implementa dos formas de comunicación entre un cliente y un servidor utilizando Node.js y TypeScript:

- **REST:** comunicación mediante HTTP y respuestas en formato JSON.
- **gRPC:** comunicación mediante HTTP/2 y mensajes serializados con Protocol Buffers.

Ambos servicios realizan la misma operación: consultar un usuario a partir de su identificador (`id`).

## 2. Tecnologías utilizadas

- Node.js
- TypeScript
- Express
- @grpc/grpc-js
- @grpc/proto-loader
- Protocol Buffers
- Docker y Docker Compose

## 3. Estructura del proyecto

```text
t01_a/
├── src/
│   ├── client.ts
│   ├── server.ts
│   ├── handlers/
│   │   ├── grpc.ts
│   │   └── rest.ts
│   ├── store/
│   │   └── store.ts
│   └── metrics/
│       └── grpcMeter.ts
├── proto/
│   └── user.proto
├── package.json
├── tsconfig.json
├── pnpm-lock.yaml
├── Dockerfile.client
├── Dockerfile.server
└── docker-compose.yml
```

## 4. Instalación y ejecución con pnpm

### Requisitos

- Node.js 22.13 o superior.
- pnpm 11.15.1.
- Dos terminales para ejecutar el servidor y el cliente.

### Paso 1. Instalar pnpm

Si todavía no tienes pnpm instalado:

```bash
npm install -g pnpm@11.15.1
```

Verifica la instalación:

```bash
node -v
pnpm -v
```

### Paso 2. Instalar las dependencias

Desde la raíz del proyecto:

```bash
pnpm install
```

Este comando instala las dependencias definidas en `package.json`.

### Paso 3. Compilar el proyecto

```bash
pnpm build
```

Este comando ejecuta TypeScript (`tsc`) y genera los archivos JavaScript dentro de la carpeta `dist/`.

### Paso 4. Iniciar el servidor

En la primera terminal:

```bash
pnpm dev:server
```

El servidor inicia los dos servicios:

- REST en el puerto `8080`.
- gRPC en el puerto `50051`.

Salida esperada:

```text
REST escuchando en :8080
gRPC escuchando en :50051
```

### Paso 5. Ejecutar el cliente

En una segunda terminal:

```bash
pnpm dev:client
```

El cliente realiza tres consultas a cada servicio:

- `id=1`: usuario Ana.
- `id=2`: usuario Beto.
- `id=99`: usuario inexistente.

También muestra las mediciones de bytes de las peticiones y respuestas y genera el archivo `measurement-report.md`.

### Alternativa: ejecutar los archivos compilados

Después de ejecutar `pnpm build`, se puede iniciar el servidor y el cliente con:

```bash
pnpm start:server
```

Y, en otra terminal:

```bash
pnpm start:client
```

## 5. Ejecución con Docker

También es posible iniciar los servicios utilizando Docker Compose:

```bash
docker compose up --build
```

Para detener los contenedores:

```bash
docker compose down
```

## 6. Medición de bytes REST vs gRPC

La medición se realiza automáticamente al ejecutar:

```bash
pnpm dev:client
```

El cliente consulta los tres identificadores (`1`, `2` y `99`) utilizando ambos protocolos.

Los resultados se muestran en la terminal y se guardan en:

```text
measurement-report.md
```

Este archivo contiene los promedios de bytes de petición y respuesta de REST y gRPC.

Para repetir la medición, basta con volver a ejecutar:

```bash
pnpm dev:client
```

Los resultados anteriores se sobrescriben con los nuevos valores.


## 5. Resultados funcionales

Los dos protocolos realizan las mismas consultas.

| Identificador | REST | gRPC |
|---|---|---|
| 1 | HTTP 200 | OK |
| 2 | HTTP 200 | OK |
| 99 | HTTP 404 | NOT_FOUND (código 5) |

Los dos servicios permiten consultar usuarios existentes y manejan correctamente los identificadores inexistentes.

## 6. Medición de bytes REST vs gRPC

### Objetivo

Comparar el tamaño de los datos intercambiados al realizar la misma operación mediante REST y gRPC.

Se utilizaron las tres consultas (`id=1`, `id=2` e `id=99`) y se contabilizaron los bytes de las peticiones y respuestas.

### Cómo se realizó la medición

**REST**

La medición se realizó desde el cliente Node.js.

Para la petición se utilizó `Buffer.byteLength()` sobre una representación construida manualmente de la solicitud HTTP/1.1, incluyendo:

- Línea de petición (`GET /user?id=... HTTP/1.1`).
- Encabezado `Host`.
- Encabezado `User-Agent`.
- Encabezado `Accept`.
- Encabezado `Connection`.
- Separadores CRLF.

Para la respuesta se utilizó:

```typescript
const body = await res.text();
const respBytes = Buffer.byteLength(body, 'utf8');
```

Esto permite medir los bytes del cuerpo JSON recibido.

La cantidad de bytes de la petición es una estimación basada en los encabezados construidos manualmente y no una captura exacta de los encabezados enviados por `fetch`.

**gRPC**

La medición se realizó desde el cliente utilizando las funciones de serialización proporcionadas por `@grpc/proto-loader`.

Para la petición:

```typescript
const requestBytes =
  methodDefinition.requestSerialize({ id }).length;
```

Para la respuesta:

```typescript
const responseBytes =
  methodDefinition.responseSerialize(resp).length;
```

Estas funciones serializan los objetos utilizando Protocol Buffers y permiten obtener el tamaño del mensaje binario en bytes.

Las respuestas con estado `NOT_FOUND` no contienen un mensaje Protobuf de respuesta, por lo que se registran como errores y no como respuestas exitosas.

## Resultados de la ejecución

Se realizaron tres solicitudes para consultar usuarios con los identificadores `1`, `2` y `99`.

### Resultados funcionales

| ID | REST | gRPC |
|---|---|---|
| 1 | HTTP 200 – Ana | OK – Ana |
| 2 | HTTP 200 – Beto | OK – Beto |
| 99 | HTTP 404 – no hay datos | NOT_FOUND (código 5) – no hay datos |

Ambos protocolos obtuvieron los mismos resultados: dos consultas exitosas y una consulta para un usuario inexistente.

### Comparación de tamaños

Los siguientes valores corresponden a la ejecución realizada en Windows:

| Protocolo | Llamadas | Respuestas exitosas | Request promedio (B) | Response promedio (B) |
|---|---:|---:|---:|---:|
| REST/JSON | 3 | 2 | 105.3 | 38.7 |
| gRPC/Protobuf | 3 | 2 | 3.3 | 24.0 |

En esta ejecución, el payload Protobuf de gRPC fue menor que la representación HTTP/JSON medida. La diferencia es especialmente notable en las solicitudes, debido a que REST utiliza una línea de petición y headers HTTP, mientras que Protobuf representa los datos de forma binaria y compacta.

### Consideraciones sobre la medición

Los valores anteriores no representan una captura exacta de todos los bytes transmitidos por la red:

- **REST:** el tamaño de la solicitud se estima construyendo manualmente una petición HTTP/1.1 con su línea de petición y headers. No corresponde a una captura de los headers enviados realmente por `fetch`. El tamaño de respuesta considera únicamente el cuerpo JSON.
- **gRPC:** se mide el tamaño de los mensajes después de serializarlos con Protobuf. No se incluyen los headers HTTP/2 ni el framing del protocolo.
- Cada mensaje gRPC incluye 5 bytes de framing, además de los frames y headers propios de HTTP/2.
- Los promedios de respuesta se calculan únicamente sobre las dos consultas exitosas. La consulta del ID `99` devuelve un error y no contiene un mensaje Protobuf de respuesta.

Por lo tanto, estos resultados permiten comparar el tamaño de las representaciones de datos utilizadas por ambos protocolos, pero no deben interpretarse como una medición completa del tráfico de red.

## 7. Ejecución con Docker

También es posible iniciar los servicios utilizando Docker Compose:

```bash
docker compose up --build
```

Para detener los contenedores:

```bash
docker compose down
```

### Conclusión

En esta prueba, ambos protocolos resolvieron correctamente las consultas y manejaron el caso de un usuario inexistente. gRPC presentó mensajes serializados más compactos que la representación REST/JSON medida, especialmente en las solicitudes.

REST, por su parte, ofrece una interfaz basada en HTTP y JSON que resulta sencilla de consumir y depurar. gRPC utiliza Protocol Buffers y una comunicación basada en HTTP/2, lo que puede reducir el tamaño de los mensajes y ofrecer ventajas en escenarios donde se realizan numerosas comunicaciones entre servicios.

La elección entre ambos depende de los requisitos del sistema, la interoperabilidad, la facilidad de integración y el rendimiento esperado.

