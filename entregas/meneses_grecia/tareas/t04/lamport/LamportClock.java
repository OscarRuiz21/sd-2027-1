import java.util.concurrent.atomic.AtomicLong;

/** Reloj de Lamport: +1 en evento local/envío, max(local,recibido)+1 al recibir. */
public class LamportClock {
    private final AtomicLong value = new AtomicLong(0);

    /** Evento local o envío: incrementa y devuelve. */
    public long tick() {
        return value.incrementAndGet();
    }

    /** Recepción de mensaje con reloj remoto: max(local,remoto)+1. */
    public long receive(long remote) {
        long local = value.get();
        long next = Math.max(local, remote) + 1;
        value.set(next);
        return next;
    }

    public long get() {
        return value.get();
    }
}