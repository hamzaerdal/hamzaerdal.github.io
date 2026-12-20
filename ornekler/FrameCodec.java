import java.io.*;
import java.util.Arrays;

public final class FrameCodec {
    static final int MAX_BYTES = 65536;

    static void writeFrame(DataOutputStream output, byte[] payload) throws IOException {
        if (payload.length > MAX_BYTES) throw new IOException("Frame too large");
        output.writeInt(payload.length);
        output.write(payload);
    }

    static byte[] readFrame(DataInputStream input) throws IOException {
        int length = input.readInt();
        if (length < 0 || length > MAX_BYTES) throw new IOException("Invalid length: " + length);
        byte[] payload = new byte[length];
        input.readFully(payload);
        return payload;
    }

    static void expectFailure(byte[] bytes, Class<? extends IOException> type) {
        try {
            readFrame(new DataInputStream(new ByteArrayInputStream(bytes)));
            throw new AssertionError("Invalid frame accepted");
        } catch (IOException error) {
            if (!type.isInstance(error)) throw new AssertionError(error);
            System.out.println("Rejected: " + type.getSimpleName());
        }
    }

    public static void main(String[] args) throws IOException {
        // UTF-8 for "Şu", "OK", then an empty frame
        byte[][] messages = {{(byte) 0xc5, (byte) 0x9e, 0x75}, {79, 75}, {}};
        var buffer = new ByteArrayOutputStream();
        var output = new DataOutputStream(buffer);
        for (byte[] message : messages) writeFrame(output, message);

        // Force partial reads even though all bytes are available.
        var stream = new ByteArrayInputStream(buffer.toByteArray()) {
            @Override public int read(byte[] target, int offset, int length) {
                return super.read(target, offset, Math.min(1, length));
            }
        };
        var input = new DataInputStream(stream);
        for (byte[] expected : messages) {
            byte[] actual = readFrame(input);
            if (!Arrays.equals(expected, actual)) throw new AssertionError("Frame mismatch");
            System.out.println(actual.length + " bytes | " + Arrays.toString(actual));
        }
        expectFailure(new byte[]{0,0,0,3,65}, EOFException.class);
        expectFailure(new byte[]{0,1,0,1}, IOException.class);
        expectFailure(new byte[]{-1,-1,-1,-1}, IOException.class);
        System.out.println("All frame checks passed.");
    }
}
