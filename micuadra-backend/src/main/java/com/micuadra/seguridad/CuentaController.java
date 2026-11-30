package com.micuadra.seguridad;

import com.micuadra.domain.Usuario;
import com.micuadra.repo.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Mi cuenta: datos, contraseña y baja. */
@RestController
@RequestMapping("/api/cuenta")
public class CuentaController {

    public record DatosRequest(@Size(max = 100) String nombre, @NotBlank @Email @Size(max = 255) String email) {}
    public record PasswordRequest(@NotBlank String actual, @NotBlank @Size(min = 8, max = 72) String nueva) {}
    public record BajaRequest(@NotBlank String password) {}

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final SesionUsuario sesion;

    public CuentaController(UsuarioRepository usuarios, PasswordEncoder encoder, SesionUsuario sesion) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.sesion = sesion;
    }

    @PutMapping
    @Transactional
    public AuthController.Yo datos(@Valid @RequestBody DatosRequest req, @AuthenticationPrincipal UsuarioActual yo,
                                   HttpServletRequest request, HttpServletResponse response) {
        Usuario u = usuarios.getReferenceById(yo.getId());
        String email = Cuentas.normalizar(req.email());
        if (!email.equals(u.getEmail()) && usuarios.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya hay una cuenta con ese email");
        }
        u.setEmail(email);
        u.setNombre(req.nombre() == null || req.nombre().isBlank() ? null : req.nombre().trim());
        var actualizado = UsuarioActual.de(u);
        sesion.iniciar(actualizado, request, response);
        return AuthController.Yo.de(actualizado);
    }

    /** Cambia la contraseña y cierra la sesión en el resto de dispositivos */
    @PutMapping("/password")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void password(@Valid @RequestBody PasswordRequest req, @AuthenticationPrincipal UsuarioActual yo,
                         HttpServletRequest request, HttpServletResponse response) {
        Usuario u = comprobar(yo, req.actual());
        u.setPassword(encoder.encode(req.nueva()));
        // Antes de renovar el id de esta sesión, que es el que hay guardado en la BD
        sesion.cerrarOtras(u.getUsername(), request.getSession().getId());
        sesion.iniciar(UsuarioActual.de(u), request, response);
    }

    /** Borra la cuenta y todo lo suyo (caballos, diario, salud, gastos, concursos) */
    @DeleteMapping
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void baja(@Valid @RequestBody BajaRequest req, @AuthenticationPrincipal UsuarioActual yo, HttpServletRequest request) {
        Usuario u = comprobar(yo, req.password());
        usuarios.delete(u);
        sesion.cerrarOtras(u.getUsername(), null);
        var actual = request.getSession(false);
        if (actual != null) actual.invalidate();
        SecurityContextHolder.clearContext();
    }

    private Usuario comprobar(UsuarioActual yo, String password) {
        Usuario u = usuarios.findById(yo.getId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (!encoder.matches(password, u.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña no es correcta");
        }
        return u;
    }
}
