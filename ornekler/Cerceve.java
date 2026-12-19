import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

// Java 17+ | java Cerceve.java
public final class Cerceve {
    static final int LIMIT = 65536;

    static void yaz(DataOutputStream out, String metin) throws IOException {
        byte[] veri = metin.getBytes(StandardCharsets.UTF_8);
        if (veri.length > LIMIT) throw new IOException("Uzun mesaj");
        out.writeInt(veri.length);
        out.write(veri);
    }

    static String oku(DataInputStream in) throws IOException {
        int n = in.readInt();
        if (n < 0 || n > LIMIT) throw new IOException("Boyut geçersiz");
        byte[] veri = new byte[n];
        in.readFully(veri);
        return StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(veri)).toString();
    }

    static void reddet(byte[] veri, Class<? extends IOException> tur) {
        try {
            oku(new DataInputStream(new ByteArrayInputStream(veri)));
            throw new AssertionError("Bozuk mesaj kabul edildi");
        } catch (IOException ex) {
            if (!tur.isInstance(ex)) throw new AssertionError(ex);
        }
    }

    public static void main(String[] args) throws IOException {
        String[] mesajlar = {"Şu", "OK", "", "Ağaç"};
        var tampon = new ByteArrayOutputStream();
        var out = new DataOutputStream(tampon);
        for (String mesaj : mesajlar) yaz(out, mesaj);

        // Ağın her seferinde en çok bir bayt döndürdüğü durumu canlandır.
        var akim = new ByteArrayInputStream(tampon.toByteArray()) {
            @Override public int read(byte[] dst, int off, int len) {
                return super.read(dst, off, Math.min(1, len));
            }
        };
        var in = new DataInputStream(akim);
        for (String beklenen : mesajlar) {
            String gelen = oku(in);
            if (!beklenen.equals(gelen)) throw new AssertionError(gelen);
            System.out.printf("%d bayt | %s%n", gelen.getBytes(StandardCharsets.UTF_8).length, gelen);
        }
        reddet(new byte[]{0,0,0,3,65}, EOFException.class);
        reddet(new byte[]{0,1,0,1}, IOException.class);
        reddet(new byte[]{-1,-1,-1,-1}, IOException.class);
        reddet(new byte[]{0,0,0,1,(byte)0xc5}, java.nio.charset.CharacterCodingException.class);
        System.out.println("Tüm kontroller geçti.");
    }
}
