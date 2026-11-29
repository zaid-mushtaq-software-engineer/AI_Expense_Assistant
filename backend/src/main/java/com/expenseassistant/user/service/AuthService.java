package com.expenseassistant.user.service;

import com.expenseassistant.common.exception.EmailAlreadyExistsException;
import com.expenseassistant.common.exception.InvalidCredentialsException;
import com.expenseassistant.security.JwtService;
import com.expenseassistant.user.dto.AuthResponse;
import com.expenseassistant.user.dto.LoginRequest;
import com.expenseassistant.user.dto.RegisterRequest;
import com.expenseassistant.user.dto.UserResponse;
import com.expenseassistant.user.entity.User;
import com.expenseassistant.user.repository.UserRepository;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyExistsException();
        }
        String hash = passwordEncoder.encode(request.password());
        User user = new User(request.name().trim(), email, hash);
        user = userRepository.save(user);
        return buildAuthResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        User user =
                userRepository
                        .findByEmail(email)
                        .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                        .orElseThrow(InvalidCredentialsException::new);
        return buildAuthResponse(user);
    }

    @Transactional
    public void logout(long userId) {
        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(InvalidCredentialsException::new);
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
    }

    private AuthResponse buildAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        UserResponse userResponse = new UserResponse(user.getId(), user.getName(), user.getEmail());
        return AuthResponse.of(token, jwtService.getExpiresInSeconds(), userResponse);
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}