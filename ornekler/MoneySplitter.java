import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

// Java 17+ | java MoneySplitter.java 10.00 3
public final class MoneySplitter {
    static List<BigDecimal> split(BigDecimal amount, int people) {
        if (people < 1 || people > 1000 || amount.signum() < 0) {
            throw new IllegalArgumentException("Use 1 to 1000 people and a non-negative amount.");
        }
        var cents = amount.movePointRight(2).setScale(0, RoundingMode.UNNECESSARY);
        var division = cents.divideAndRemainder(BigDecimal.valueOf(people));
        int remainder = division[1].intValueExact();
        var shares = new ArrayList<BigDecimal>();
        for (int i = 0; i < people; i++) {
            var share = i < remainder ? division[0].add(BigDecimal.ONE) : division[0];
            shares.add(share.movePointLeft(2));
        }
        return List.copyOf(shares);
    }

    static void verify(String value, int people) {
        var amount = new BigDecimal(value);
        var shares = split(amount, people);
        var sum = shares.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        var spread = shares.get(0).subtract(shares.get(people - 1));
        if (shares.size() != people || sum.compareTo(amount) != 0
                || spread.compareTo(new BigDecimal("0.01")) > 0 || spread.signum() < 0) {
            throw new AssertionError(shares);
        }
    }

    public static void main(String[] args) {
        verify("0.00", 2);
        verify("0.03", 5);
        verify("10.00", 3);
        verify("12345678901234567890.99", 7);
        if (!split(BigDecimal.TEN, 3).toString().equals("[3.34, 3.33, 3.33]")) {
            throw new AssertionError("Remainder must go to the first share.");
        }
        try {
            split(new BigDecimal("1.555"), 2);
            throw new AssertionError("Fractional cent accepted.");
        } catch (ArithmeticException expected) {
            // Fractional amounts must be rejected.
        }
        BigDecimal amount = new BigDecimal(args.length > 0 ? args[0] : "10.00");
        int people = args.length > 1 ? Integer.parseInt(args[1]) : 3;
        System.out.println(split(amount, people));
    }
}
