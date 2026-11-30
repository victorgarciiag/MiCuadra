package com.micuadra.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Getter @Setter
public class Usuario {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Con lo que se entra. Siempre en minúsculas */
    @Column(nullable = false, unique = true, length = 30)
    private String username;

    /** Siempre en minúsculas */
    @Column(nullable = false, unique = true)
    private String email;

    /** Hash (BCrypt), nunca la contraseña */
    @Column(nullable = false)
    private String password;

    @Column(length = 100)
    private String nombre;

    @Column(nullable = false)
    private Instant creadoEn = Instant.now();
}
