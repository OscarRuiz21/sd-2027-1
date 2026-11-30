
# Reporte de medición

Medido desde Windows con:
- REST: fetch de Node y estimación manual de la petición HTTP/1.1.
- gRPC: serialización de mensajes mediante los serializadores Protobuf del método.

| Protocolo | Llamadas | Respuestas exitosas | Req prom (B) | Resp prom (B) |
|---|---:|---:|---:|---:|
| REST/JSON | 3 | 2 | 105.3 | 38.7 |
| gRPC/Protobuf | 3 | 2 | 3.3 | 24.0 |

## Notas

- REST incluye una estimación de la línea de petición y headers HTTP/1.1; no es una captura exacta del tráfico de red.
- La respuesta REST mide únicamente el cuerpo JSON.
- gRPC mide únicamente el payload Protobuf serializado.
- El tamaño real transmitido por gRPC también incluye el framing de 5 bytes por mensaje y las cabeceras y frames de HTTP/2.
- Los promedios de respuesta se calculan sobre respuestas exitosas. Las respuestas de error no contienen un mensaje Protobuf de respuesta.
