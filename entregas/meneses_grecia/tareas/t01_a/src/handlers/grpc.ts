import * as grpc from '@grpc/grpc-js';
import { Store, NotFoundError } from '../store/store';

interface GetUserRequest { id: string; }
interface User { id: string; name: string; email: string; }
interface GetUserResponse { user: User; }

// GRPCHandler solo traduce protobuf <-> llamada a Store.lookup.
export class GRPCHandler {
  constructor(private readonly store: Store) {}

  getUser = (
    call: grpc.ServerUnaryCall<GetUserRequest, GetUserResponse>,
    callback: grpc.sendUnaryData<GetUserResponse>
  ): void => {
    try {
      const user = this.store.lookup(call.request.id); // ← misma lógica
      callback(null, { user });
    } catch (err) {
      if (err instanceof NotFoundError) {
        callback({
          code: grpc.status.NOT_FOUND,
          message: 'no hay datos',
        });
        return;
      }
      callback({
        code: grpc.status.INTERNAL,
        message: 'error interno',
      });
    }
  };
}