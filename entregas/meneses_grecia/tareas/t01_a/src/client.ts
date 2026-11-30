import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import * as fs from 'fs';
import * as path from 'path';

const PROTO_PATH = path.join(__dirname, '..', 'proto', 'user.proto');
const REST_URL = process.env.REST_URL || 'http://localhost:8080';
const GRPC_ADDR = process.env.GRPC_ADDR || 'localhost:50051';
const IDS = ['1', '2', '99'];

interface RestMeasure {
  id: string;
  status: number;
  reqBytes: number;
  respBytes: number;
}

async function measureRest(id: string): Promise<RestMeasure> {
  const url = `${REST_URL}/user?id=${id}`;
  const req = new Request(url, { method: 'GET' });
  // Tamaño del request tal como lo enviamos (línea de petición + headers por defecto)
  const reqBytes = Buffer.byteLength(
    `GET /user?id=${id} HTTP/1.1\r\nHost: ${new URL(REST_URL).host}\r\n` +
    `User-Agent: node-fetch\r\nAccept: */*\r\nConnection: close\r\n\r\n`,
    'utf8'
  );
  const res = await fetch(req);
  const body = await res.text();
  const respBytes = Buffer.byteLength(body, 'utf8');
  console.log(`REST  id=${id.padEnd(3)} HTTP ${res.status}  ${body}`);
  return { id, status: res.status, reqBytes, respBytes };
}

async function measureGrpc() {
  const packageDef = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });

  const proto = grpc.loadPackageDefinition(packageDef) as any;

  const client = new proto.user.UserService(
    GRPC_ADDR,
    grpc.credentials.createInsecure()
  );

  const method = (client as any).getUser;
  const meter = {
    calls: 0,
    successfulResponses: 0,
    reqBytes: 0,
    respBytes: 0,
  };

  for (const id of IDS) {
    const request = { id };

    // Serialización Protobuf real de la petición.
    const requestBytes = method.requestSerialize(request);
    meter.reqBytes += requestBytes.length;
    meter.calls++;

    await new Promise<void>((resolve) => {
      client.getUser(request, (err: any, resp: any) => {
        if (err) {
          console.log(
            `gRPC  id=${id.padEnd(3)} ${err.code}  ${err.details}`
          );
        } else {
          // Serialización Protobuf real de la respuesta.
          const responseBytes = method.responseSerialize(resp);
          meter.respBytes += responseBytes.length;
          meter.successfulResponses++;
          
          console.log(
            `gRPC  id=${id.padEnd(3)} OK  ${resp.user.name} <${resp.user.email}>`
          );
        }

        resolve();
      });
    });
  }

  client.close();

  const avgReq = meter.calls
    ? meter.reqBytes / meter.calls
    : 0;

  const avgResp = meter.successfulResponses
    ? meter.respBytes / meter.successfulResponses
    : 0;

  console.log(
    `[gRPC] calls=${meter.calls} ` +
    `successful=${meter.successfulResponses} ` +
    `req=${meter.reqBytes}B (avg ${avgReq.toFixed(1)}B) ` +
    `resp=${meter.respBytes}B (avg ${avgResp.toFixed(1)}B)`
  );

  return meter;

}

async function main() {
  console.log('=== REST ===');

  const rest: RestMeasure[] = [];

  for (const id of IDS) {
    rest.push(await measureRest(id));
  }

  console.log('\n=== gRPC ===');

  const grpcMeter = await measureGrpc();

  const restReq = rest.reduce((a, m) => a + m.reqBytes, 0) / rest.length;
  const restResp = rest.reduce((a, m) => a + m.respBytes, 0) / rest.length;

  const grpcReqAvg = grpcMeter.calls
    ? grpcMeter.reqBytes / grpcMeter.calls
    : 0;

  const grpcRespAvg = grpcMeter.successfulResponses
    ? grpcMeter.respBytes / grpcMeter.successfulResponses
    : 0;

  const report = `
# Reporte de medición

Medido desde Windows con:
- REST: fetch de Node y estimación manual de la petición HTTP/1.1.
- gRPC: serialización de mensajes mediante los serializadores Protobuf del método.

| Protocolo | Llamadas | Respuestas exitosas | Req prom (B) | Resp prom (B) |
|---|---:|---:|---:|---:|
| REST/JSON | ${rest.length} | ${rest.filter(m => m.status === 200).length} | ${restReq.toFixed(1)} | ${restResp.toFixed(1)} |
| gRPC/Protobuf | ${grpcMeter.calls} | ${grpcMeter.successfulResponses} | ${grpcReqAvg.toFixed(1)} | ${grpcRespAvg.toFixed(1)} |

## Notas

- REST incluye una estimación de la línea de petición y headers HTTP/1.1; no es una captura exacta del tráfico de red.
- La respuesta REST mide únicamente el cuerpo JSON.
- gRPC mide únicamente el payload Protobuf serializado.
- El tamaño real transmitido por gRPC también incluye el framing de 5 bytes por mensaje y las cabeceras y frames de HTTP/2.
- Los promedios de respuesta se calculan sobre respuestas exitosas. Las respuestas de error no contienen un mensaje Protobuf de respuesta.
`;

  fs.writeFileSync(
    path.join(__dirname, '..', 'measurement-report.md'),
    report
  );

  console.log('\nReporte escrito en measurement-report.md');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
