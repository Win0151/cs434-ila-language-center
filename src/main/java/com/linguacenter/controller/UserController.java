package com.linguacenter.controller;

import com.linguacenter.entity.User;
import com.linguacenter.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    public record CreateUserRequest(String fullName, String email, String password, String phone, String role) {}

    @GetMapping
    public ResponseEntity<?> getAll(@RequestParam(required = false) String role, Authentication auth) {
        User actor = userRepo.findByEmail(auth.getName()).orElse(null);
        if (actor != null && "ACADEMIC".equals(actor.getRole())) {
            // Giáo vụ xem danh sách Giảng viên để phân công lớp
            return ResponseEntity.ok(userRepo.findByRole("TEACHER"));
        }
        if (role != null && !role.isBlank()) {
            return ResponseEntity.ok(userRepo.findByRole(role.toUpperCase()));
        }
        return ResponseEntity.ok(userRepo.findAll());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CreateUserRequest req, Authentication auth) {
        if (req.fullName() == null || req.email() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Thiếu họ tên hoặc email."));
        }
        String targetRole = req.role() != null ? req.role().toUpperCase() : "STUDENT";
        User actor = userRepo.findByEmail(auth.getName()).orElse(null);
        if (actor == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        if ("STAFF".equals(actor.getRole()) && !"STUDENT".equals(targetRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Nhân viên ghi danh chỉ được tạo tài khoản Học viên."));
        }
        if ("ACADEMIC".equals(actor.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Phòng Giáo vụ không có quyền tạo tài khoản nhân sự."));
        }
        if (userRepo.existsByEmail(req.email())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Email đã tồn tại."));
        }
        User u = new User();
        u.setFullName(req.fullName());
        u.setEmail(req.email());
        u.setPhone(req.phone());
        u.setRole(targetRole);
        u.setPasswordHash(passwordEncoder.encode(req.password() != null && !req.password().isBlank() ? req.password() : "123456"));
        return ResponseEntity.status(HttpStatus.CREATED).body(userRepo.save(u));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication auth) {
        User actor = userRepo.findByEmail(auth.getName()).orElse(null);
        if (actor == null || !"ADMIN".equals(actor.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Chỉ Giám đốc mới được xóa tài khoản."));
        }
        if (!userRepo.existsById(id)) return ResponseEntity.notFound().build();
        userRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("deleted", true));
    }
}
