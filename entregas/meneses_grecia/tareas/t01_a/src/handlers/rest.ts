import { Request, Response } from 'express';
import { Store, NotFoundError } from '../store/store';

// RESTHandler solo traduce HTTP <-> llamada a Store.lookup.
export class RESTHandler {
  constructor(private readonly store: Store) {}

  getUser = (req: Request, res: Response): void => {
    const id = req.query.id as string | undefined;
    if (!id) {
      res.status(400).json({ error: 'id requerido' });
      return;
    }

    try {
      const user = this.store.lookup(id); // ← misma lógica
      res.json(user);
    } catch (err) {
      if (err instanceof NotFoundError) {
        res.status(404).json({ error: 'no hay datos' });
        return;
      }
      res.status(500).json({ error: 'error interno' });
    }
  };
}