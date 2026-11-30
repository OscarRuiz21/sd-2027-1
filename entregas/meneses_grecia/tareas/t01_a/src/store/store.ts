// Modelo de dominio. No sabe nada de JSON ni de protobuf.
export interface User {
  id: string;
  name: string;
  email: string;
}

// Error de negocio. Los controladores lo traducen a su formato.
export class NotFoundError extends Error {
  constructor(message = 'user not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

// Store es la ÚNICA implementación de la lógica de negocio.
export class Store {
  private data: Map<string, User> = new Map([
    ['1', { id: '1', name: 'Ana', email: 'ana@fi.unam' }],
    ['2', { id: '2', name: 'Beto', email: 'beto@fi.unam' }],
    ['3', { id: '3', name: 'Carla', email: 'carla@fi.unam' }],
  ]);

  // Lookup es la lógica. Recibe un ID, devuelve User o lanza NotFoundError.
  // NO sabe si lo llaman por HTTP o por gRPC.
  lookup(id: string): User {
    const user = this.data.get(id);
    if (!user) {
      throw new NotFoundError();
    }
    return user;
  }
}