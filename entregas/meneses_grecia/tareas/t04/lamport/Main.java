import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        // 1. Crear los 3 servidores con listas mutables vacías
        List<Server> all = new ArrayList<>();
        Server s1 = new Server(1, new ArrayList<>(), 3, 42);
        Server s2 = new Server(2, new ArrayList<>(), 4, 42);
        Server s3 = new Server(3, new ArrayList<>(), 5, 42);
        all.add(s1); all.add(s2); all.add(s3);

        // 2. Rellenar las referencias "otros" de cada servidor
        //    (cada uno ve a los otros dos)
        for (Server s : all) {
            for (Server o : all) {
                if (s != o) {
                    // acceder a la lista mutable interna
                    getOthers(s).add(o);
                }
            }
        }

        System.out.println("=== Reloj de Lamport · 3 servidores ===");
        Thread t1 = new Thread(s1, "S1");
        Thread t2 = new Thread(s2, "S2");
        Thread t3 = new Thread(s3, "S3");
        t1.start(); t2.start(); t3.start();
        t1.join(); t2.join(); t3.join();
        System.out.println("=== fin ===");
    }

    // Helper feo pero efectivo: reflexión no, mejor exponer un getter
    private static List<Server> getOthers(Server s) {
        try {
            var f = Server.class.getDeclaredField("others");
            f.setAccessible(true);
            @SuppressWarnings("unchecked")
            List<Server> list = (List<Server>) f.get(s);
            return list;
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}