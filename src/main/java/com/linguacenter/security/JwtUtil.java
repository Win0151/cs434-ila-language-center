package com.linguacenter.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Component
public class JwtUtil {
    @Value("${app.jwt.secret}")
    private String secret;

    @Value("${app.jwt.expiration-ms}")
    private long expirationMs;

    public String generateToken(Long userId, String email, String role) {
        long now = System.currentTimeMillis();
        long exp = now + expirationMs;
        String header = base64Url("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");
        String payload = base64Url(String.format(
                "{\"sub\":\"%s\",\"uid\":%d,\"role\":\"%s\",\"iat\":%d,\"exp\":%d}",
                email, userId, role, now / 1000, exp / 1000
        ));
        String signature = sign(header + "." + payload);
        return header + "." + payload + "." + signature;
    }

    public String extractEmail(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 3) return null;
        if (!sign(parts[0] + "." + parts[1]).equals(parts[2])) return null;
        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        return extractClaim(payloadJson, "\"sub\":\"");
    }

    public String extractRole(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 3) return null;
        if (!sign(parts[0] + "." + parts[1]).equals(parts[2])) return null;
        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        return extractClaim(payloadJson, "\"role\":\"");
    }

    private String extractClaim(String json, String key) {
        int idx = json.indexOf(key);
        if (idx < 0) return null;
        int start = idx + key.length();
        int end = json.indexOf("\"", start);
        return end > start ? json.substring(start, end) : null;
    }

    private String base64Url(String input) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(input.getBytes(StandardCharsets.UTF_8));
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new RuntimeException("Lỗi ký JWT", e);
        }
    }
}
