package br.com.ibsystems.checkin.device;

import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import java.util.HexFormat;

final class DeviceKeys {

    private static final byte[] ED25519_SPKI_PREFIX = HexFormat.of().parseHex("302a300506032b6570032100");
    private static final int ED25519_KEY_LENGTH = 32;

    private DeviceKeys() {}

    static PublicKey parse(String base64) {
        byte[] raw;
        try {
            raw = Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException e) {
            throw new InvalidDeviceKeyException();
        }
        if (raw.length != ED25519_KEY_LENGTH) {
            throw new InvalidDeviceKeyException();
        }
        var encoded = new byte[ED25519_SPKI_PREFIX.length + raw.length];
        System.arraycopy(ED25519_SPKI_PREFIX, 0, encoded, 0, ED25519_SPKI_PREFIX.length);
        System.arraycopy(raw, 0, encoded, ED25519_SPKI_PREFIX.length, raw.length);
        try {
            return KeyFactory.getInstance("Ed25519").generatePublic(new X509EncodedKeySpec(encoded));
        } catch (GeneralSecurityException e) {
            throw new InvalidDeviceKeyException();
        }
    }

    static boolean verify(String publicKey, byte[] message, String signature) {
        if (signature == null || signature.isBlank()) {
            return false;
        }
        try {
            var verifier = Signature.getInstance("Ed25519");
            verifier.initVerify(parse(publicKey));
            verifier.update(message);
            return verifier.verify(Base64.getDecoder().decode(signature));
        } catch (GeneralSecurityException | IllegalArgumentException | InvalidDeviceKeyException e) {
            return false;
        }
    }

    static final class InvalidDeviceKeyException extends RuntimeException {
        InvalidDeviceKeyException() {
            super("Invalid Ed25519 public key");
        }
    }
}
