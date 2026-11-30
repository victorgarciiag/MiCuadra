package com.micuadra.seguridad;

import com.micuadra.domain.Usuario;
import org.springframework.security.core.CredentialsContainer;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.io.Serial;
import java.util.Collection;
import java.util.List;

/** El usuario con sesión iniciada. Se guarda en la sesión (Postgres), por eso es serializable y ligero. */
public final class UsuarioActual implements UserDetails, CredentialsContainer {

    @Serial
    private static final long serialVersionUID = 1L;

    private final Long id;
    private final String username;
    private final String email;
    private final String nombre;
    private String password;

    private UsuarioActual(Long id, String username, String email, String nombre, String password) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.nombre = nombre;
        this.password = password;
    }

    public static UsuarioActual de(Usuario u) {
        return new UsuarioActual(u.getId(), u.getUsername(), u.getEmail(), u.getNombre(), u.getPassword());
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getNombre() { return nombre; }

    @Override public String getUsername() { return username; }
    @Override public String getPassword() { return password; }
    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return List.of(); }

    /** Tras autenticar, el hash no se queda en la sesión */
    @Override public void eraseCredentials() { password = null; }
}
