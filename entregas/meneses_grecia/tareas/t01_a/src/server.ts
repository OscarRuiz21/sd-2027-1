import express from 'express';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'path';

import { Store } from './store/store';
import { RESTHandler } from './handlers/rest';
import { GRPCHandler } from './handlers/grpc';

const PROTO_PATH = path.join(__dirname, '..', 'proto', 'user.proto');

async function main(): Promise<void> {
  const store = new Store(); // ← UNA sola instancia de la lógica

  // --- REST en :8080 ---
  const app = express();
  const restHandler = new RESTHandler(store);
  app.get('/user', restHandler.getUser);
  app.listen(8080, () => console.log('REST escuchando en :8080'));

  // --- gRPC en :50051 ---
  const packageDef = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const proto = grpc.loadPackageDefinition(packageDef) as any;
  const grpcServer = new grpc.Server();
  const grpcHandler = new GRPCHandler(store);
  grpcServer.addService(proto.user.UserService.service, {
    getUser: grpcHandler.getUser,
  });
  grpcServer.bindAsync(
    '0.0.0.0:50051',
    grpc.ServerCredentials.createInsecure(),
    (err, port) => {
      if (err) { console.error(err); process.exit(1); }
      console.log(`gRPC escuchando en :${port}`);
    }
  );
}

main().catch((e) => { console.error(e); process.exit(1); });