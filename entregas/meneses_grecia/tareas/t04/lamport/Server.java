import java.util.List;
import java.util.Random;

/** Un servidor con su reloj de Lamport y su cola de mensajes. */
public class Server implements Runnable {
    private final int id;
    private final LamportClock clock = new LamportClock();
    private final List<Server> others;
    private final Random rnd;
    private final int messagesToSend;

    public Server(int id, List<Server> others, int messagesToSend, long seed) {
        this.id = id;
        this.others = others;
        this.messagesToSend = messagesToSend;
        this.rnd = new Random(seed + id);
    }

    public int getId() { return id; }

    /** Recibe un mensaje de otro servidor. */
    public synchronized void deliver(int from, long remoteClock) {
        long t = clock.receive(remoteClock);
        log("recv", "de S" + from + " (remoto=" + remoteClock + ")", t);
    }

    private void log(String kind, String detail, long t) {
        System.out.printf("S%d  %-5s  L=%-3d  %s%n", id, kind, t, detail);
    }

    @Override
    public void run() {
        for (int i = 0; i < messagesToSend; i++) {
            // Evento local
            long localT = clock.tick();
            log("local", "evento #" + i, localT);

            // Envío: +1 y manda ese valor
            long sendT = clock.tick();
            Server target = others.get(rnd.nextInt(others.size()));
            log("send", "a S" + target.getId(), sendT);
            target.deliver(id, sendT);

            try { Thread.sleep(20 + rnd.nextInt(40)); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }
    }
}