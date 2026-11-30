"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const grpc = __importStar(require("@grpc/grpc-js"));
const protoLoader = __importStar(require("@grpc/proto-loader"));
const path_1 = __importDefault(require("path"));
const PROTO_PATH = path_1.default.join(__dirname, '..', 'proto', 'user.proto');
const REST_URL = process.env.REST_URL || 'http://localhost:8080';
const GRPC_ADDR = process.env.GRPC_ADDR || 'localhost:50051';
async function callRest(id) {
    const res = await fetch(`${REST_URL}/user?id=${id}`);
    const body = await res.text();
    console.log(`REST  id=${id.padEnd(3)} HTTP ${res.status}  ${body}`);
}
function callGrpc(client, id) {
    return new Promise((resolve) => {
        client.getUser({ id }, (err, resp) => {
            if (err) {
                console.log(`gRPC  id=${id.padEnd(3)} ${err.code}  ${err.details}`);
            }
            else {
                console.log(`gRPC  id=${id.padEnd(3)} OK  ${resp.user.name} <${resp.user.email}>`);
            }
            resolve();
        });
    });
}
async function main() {
    const ids = ['1', '2', '99']; // 99 no existe: prueba "no hay datos"
    console.log('=== REST ===');
    for (const id of ids) {
        try {
            await callRest(id);
        }
        catch (e) {
            console.log(`REST  id=${id} error: ${e}`);
        }
    }
    console.log('\n=== gRPC ===');
    const packageDef = protoLoader.loadSync(PROTO_PATH, {
        keepCase: true, longs: String, enums: String, defaults: true, oneofs: true,
    });
    const proto = grpc.loadPackageDefinition(packageDef);
    const client = new proto.user.UserService(GRPC_ADDR, grpc.credentials.createInsecure());
    for (const id of ids) {
        await callGrpc(client, id);
    }
    client.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
