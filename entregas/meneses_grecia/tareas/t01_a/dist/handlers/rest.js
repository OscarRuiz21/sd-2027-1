"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RESTHandler = void 0;
const store_1 = require("../store/store");
// RESTHandler solo traduce HTTP <-> llamada a Store.lookup.
class RESTHandler {
    store;
    constructor(store) {
        this.store = store;
    }
    getUser = (req, res) => {
        const id = req.query.id;
        if (!id) {
            res.status(400).json({ error: 'id requerido' });
            return;
        }
        try {
            const user = this.store.lookup(id); // ← misma lógica
            res.json(user);
        }
        catch (err) {
            if (err instanceof store_1.NotFoundError) {
                res.status(404).json({ error: 'no hay datos' });
                return;
            }
            res.status(500).json({ error: 'error interno' });
        }
    };
}
exports.RESTHandler = RESTHandler;
