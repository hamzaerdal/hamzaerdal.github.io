import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

// Java 17+ | java Paylar.java 10.00 3
public final class Paylar {
    static List<BigDecimal> bol(BigDecimal tutar, int kisi) {
        if (kisi < 1 || kisi > 1000 || tutar.signum() < 0) {
            throw new IllegalArgumentException("Pozitif kişi sayısı (1–1000) ve negatif olmayan tutar girin.");
        }
        var kurus = tutar.movePointRight(2).setScale(0, RoundingMode.UNNECESSARY);
        var sonuc = kurus.divideAndRemainder(BigDecimal.valueOf(kisi));
        int kalan = sonuc[1].intValueExact();
        var paylar = new ArrayList<BigDecimal>();
        for (int i = 0; i < kisi; i++) {
            var pay = i < kalan ? sonuc[0].add(BigDecimal.ONE) : sonuc[0];
            paylar.add(pay.movePointLeft(2));
        }
        return List.copyOf(paylar);
    }

    static void kontrol(String deger, int kisi) {
        var tutar = new BigDecimal(deger);
        var liste = bol(tutar, kisi);
        var toplam = liste.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        var fark = liste.get(0).subtract(liste.get(kisi - 1));
        if (liste.size() != kisi || toplam.compareTo(tutar) != 0
                || fark.compareTo(new BigDecimal("0.01")) > 0 || fark.signum() < 0) {
            throw new AssertionError(liste);
        }
    }

    public static void main(String[] args) {
        kontrol("0.00", 2);
        kontrol("0.03", 5);
        kontrol("10.00", 3);
        kontrol("12345678901234567890.99", 7);
        if (!bol(BigDecimal.TEN, 3).toString().equals("[3.34, 3.33, 3.33]")) {
            throw new AssertionError("Kalan ilk paya verilmeli.");
        }
        try {
            bol(new BigDecimal("1.555"), 2);
            throw new AssertionError("Kesirli kuruş kabul edildi.");
        } catch (ArithmeticException expected) {
            // Tam kuruşa çevrilemeyen tutar reddedildi.
        }
        BigDecimal tutar = new BigDecimal(args.length > 0 ? args[0] : "10.00");
        int kisi = args.length > 1 ? Integer.parseInt(args[1]) : 3;
        System.out.println(bol(tutar, kisi));
    }
}
