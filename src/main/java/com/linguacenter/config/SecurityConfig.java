package com.linguacenter.config;

import com.linguacenter.security.JwtAuthFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {
    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/index.html", "/css/**", "/js/**", "/h2-console/**").permitAll()
                .requestMatchers("/api/health", "/api/auth/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/courses/**", "/api/classes/**").permitAll()
                // Báo cáo điều hành & tài chính: Giám đốc & Kế toán
                .requestMatchers("/api/reports/**").hasAnyRole("ADMIN", "STAFF", "ACADEMIC")
                // Nhân sự & Học viên
                .requestMatchers("/api/users/**").hasAnyRole("ADMIN", "STAFF", "ACADEMIC")
                // Chỉ Phòng Giáo vụ (ACADEMIC) mới được Thêm/Sửa/Xóa Khóa học & Mở lớp/Phân công Giảng viên
                .requestMatchers(HttpMethod.POST, "/api/courses/**", "/api/classes/**").hasRole("ACADEMIC")
                .requestMatchers(HttpMethod.PUT, "/api/courses/**", "/api/classes/**").hasRole("ACADEMIC")
                .requestMatchers(HttpMethod.DELETE, "/api/courses/**", "/api/classes/**").hasRole("ACADEMIC")
                // Ghi danh: Bộ phận Ghi danh (STAFF) hoặc Học viên (STUDENT) tự đăng ký
                .requestMatchers(HttpMethod.POST, "/api/enrollments/**").hasAnyRole("STAFF", "STUDENT")
                // Thu tiền học phí: chỉ Kế toán / Thu ngân (STAFF)
                .requestMatchers(HttpMethod.POST, "/api/payments/**").hasAnyRole("STAFF", "STUDENT")
                .requestMatchers(HttpMethod.GET, "/api/payments/**").hasAnyRole("ADMIN", "STAFF", "STUDENT")
                // Điểm danh & Chấm điểm: chỉ Giảng viên (TEACHER) phụ trách lớp
                .requestMatchers(HttpMethod.POST, "/api/academic/**").hasRole("TEACHER")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
