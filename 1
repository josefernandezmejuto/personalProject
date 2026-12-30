
package com.tuempresa.proyecto.service;

import com.tuempresa.proyecto.config.JwtUtil;
import com.tuempresa.proyecto.dto.JwtResponse;
import com.tuempresa.proyecto.dto.LoginRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final JwtUtil jwtUtil;

    @Value("${auth.username}")
    private String authUsername;

    @Value("${auth.password}")
    private String authPassword;

    public AuthService(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    public JwtResponse login(LoginRequest request) {

        // 1. Validar los campos obligatorios.
        if (request == null
                || request.getUsername() == null
                || request.getUsername().isBlank()
                || request.getPassword() == null
                || request.getPassword().isBlank()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Usuario y contraseña son obligatorios."
            );
        }

        // 2. Validar las credenciales.
        if (!authUsername.equals(request.getUsername())
                || !authPassword.equals(request.getPassword())) {

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Usuario o contraseña incorrectos."
            );
        }

        // 3. Generar el JWT.
        String token = jwtUtil.generarToken(
            request.getUsername()
        );

        return new JwtResponse(token);
    }
}

