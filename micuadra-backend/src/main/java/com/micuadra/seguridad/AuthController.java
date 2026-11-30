package com.micuadra.seguridad;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    /** usuario: el nombre de usuario (o el email) */
    public record LoginRequest(@NotBlank String usuario, @NotBlank String password) {}

    public record RegistroRequest(@NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{3,30}",
                                          message = "De 3 a 30 caracteres: letras, números, punto, guion o guion bajo") String username,
                                  @NotBlank @Email @Size(max = 255) String email,
                                  // BCrypt solo usa los primeros 72 bytes
                                  @NotBlank @Size(min = 8, max = 72) String password,
                                  @Size(max = 100) String nombre) {}

    public record Yo(Long id, String username, String email, String nombre) {
        public static Yo de(UsuarioActual u) { return new Yo(u.getId(), u.getUsername(), u.getEmail(), u.getNombre()); }
    }

    private final AuthenticationManager autenticador;
    private final SesionUsuario sesion;
    private final LimitadorLogin limitador;
    private final Cuentas cuentas;

    public AuthController(AuthenticationManager autenticador, SesionUsuario sesion,
                          LimitadorLogin limitador, Cuentas cuentas) {
        this.autenticador = autenticador;
        this.sesion = sesion;
        this.limitador = limitador;
        this.cuentas = cuentas;
    }

    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public Yo registro(@Valid @RequestBody RegistroRequest req, HttpServletRequest request, HttpServletResponse response) {
        var usuario = UsuarioActual.de(cuentas.registrar(req.username(), req.email(), req.password(), req.nombre()));
        sesion.iniciar(usuario, request, response);
        return Yo.de(usuario);
    }

    @PostMapping("/login")
    public Yo login(@Valid @RequestBody LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        String login = Cuentas.normalizar(req.usuario());
        limitador.comprobar(login);
        Authentication auth;
        try {
            auth = autenticador.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(login, req.password()));
        } catch (AuthenticationException e) {
            limitador.fallo(login);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos");
        }
        limitador.exito(login);
        sesion.iniciar(auth, request, response);
        return Yo.de((UsuarioActual) auth.getPrincipal());
    }

    @GetMapping("/yo")
    public Yo yo(@AuthenticationPrincipal UsuarioActual usuario) {
        return Yo.de(usuario);
    }
}
