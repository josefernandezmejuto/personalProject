
package com.tuempresa.proyecto.config;

import jakarta.servlet.DispatcherType;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    public SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
            // Configuracion CORS.
            .cors(cors -> cors.configurationSource(
                corsConfigurationSource()))

            // API REST con autenticacion JWT.
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session -> session
                .sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS))

            .authorizeHttpRequests(auth -> auth

                // Procesamiento interno de errores.
                .dispatcherTypeMatchers(DispatcherType.ERROR)
                    .permitAll()

                // Endpoints de monitorizacion.
                .requestMatchers(HttpMethod.GET,
                    "/actuator/health",
                    "/actuator/health/liveness",
                    "/actuator/health/readiness")
                    .permitAll()

                // Endpoints publicos de autenticacion.
                .requestMatchers("/api/auth/**")
                    .permitAll()

                // El resto requiere autenticacion JWT.
                .anyRequest()
                    .authenticated()
            )

            .addFilterBefore(
                jwtFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    @Bean
    public UrlBasedCorsConfigurationSource
            corsConfigurationSource() {

        CorsConfiguration configuration =
            new CorsConfiguration();

        // Origenes autorizados.
        configuration.setAllowedOrigins(List.of(
            "http://localhost:4200",         
            "http://127.0.0.1:4200",         
            "http://192.168.0.16:4200",      
            "https://tintoreria.mejuto.party"        ));

        // Metodos HTTP autorizados.
        configuration.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
            "HEAD"
        ));

        // Cabeceras autorizadas.
        configuration.setAllowedHeaders(List.of(
            "Authorization",
            "Content-Type",
            "Accept"
        ));

        // No utilizamos cookies para la autenticacion.
        configuration.setAllowCredentials(false);

        // Cache de las solicitudes preflight.
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
            "/api/**", configuration);

        return source;
    }
}

