"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Store = exports.NotFoundError = void 0;
// Error de negocio. Los controladores lo traducen a su formato.
class NotFoundError extends Error {
    constructor(message = 'user not found') {
        super(message);
        this.name = 'NotFoundError';
    }
}
exports.NotFoundError = NotFoundError;
// Store es la ÚNICA implementación de la lógica de negocio.
class Store {
    data = new Map([
        ['1', { id: '1', name: 'Ana', email: 'ana@fi.unam' }],
        ['2', { id: '2', name: 'Beto', email: 'beto@fi.unam' }],
        ['3', { id: '3', name: 'Carla', email: 'carla@fi.unam' }],
    ]);
    // Lookup es la lógica. Recibe un ID, devuelve User o lanza NotFoundError.
    // NO sabe si lo llaman por HTTP o por gRPC.
    lookup(id) {
        const user = this.data.get(id);
        if (!user) {
            throw new NotFoundError();
        }
        return user;
    }
}
exports.Store = Store;
