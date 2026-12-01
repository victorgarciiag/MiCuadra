package com.micuadra.seguridad;

import com.micuadra.domain.Usuario;
import com.micuadra.repo.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

@Service
public class Cuentas {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;

    public Cuentas(UsuarioRepository usuarios, PasswordEncoder encoder) {
        this.usuarios = usuarios;
        this.encoder = encoder;
    }

    /** Usuario y email se guardan y comparan en minúsculas y sin espacios */
    public static String normalizar(String texto) {
        return texto == null ? "" : texto.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public Usuario registrar(String username, String email, String password, String nombre) {
        String un = normalizar(username);
        String e = normalizar(email);
        if (usuarios.existsByUsername(un)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese nombre de usuario ya está cogido");
        }
        if (usuarios.existsByEmail(e)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya hay una cuenta con ese email");
        }
        var u = new Usuario();
        u.setUsername(un);
        u.setEmail(e);
        u.setPassword(encoder.encode(password));
        u.setNombre(nombre == null || nombre.isBlank() ? null : nombre.trim());
        return usuarios.save(u);
    }
}
