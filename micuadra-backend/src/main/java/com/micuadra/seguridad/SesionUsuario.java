package com.micuadra.seguridad;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;
import org.springframework.stereotype.Component;

/** Iniciar, refrescar y cerrar sesiones del usuario (las sesiones viven en Postgres con Spring Session). */
@Component
public class SesionUsuario {

    private final SecurityContextRepository contexto;
    private final FindByIndexNameSessionRepository<? extends Session> sesiones;

    public SesionUsuario(SecurityContextRepository contexto, FindByIndexNameSessionRepository<? extends Session> sesiones) {
        this.contexto = contexto;
        this.sesiones = sesiones;
    }

    public void iniciar(Authentication auth, HttpServletRequest request, HttpServletResponse response) {
        // Id de sesión nuevo al autenticarse (evita la fijación de sesión)
        if (request.getSession(false) != null) request.changeSessionId();
        var ctx = SecurityContextHolder.createEmptyContext();
        ctx.setAuthentication(auth);
        SecurityContextHolder.setContext(ctx);
        contexto.saveContext(ctx, request, response);
    }

    /** Vuelve a guardar el usuario en la sesión (p. ej. tras cambiar su nombre) */
    public void iniciar(UsuarioActual usuario, HttpServletRequest request, HttpServletResponse response) {
        usuario.eraseCredentials();
        iniciar(UsernamePasswordAuthenticationToken.authenticated(usuario, null, usuario.getAuthorities()), request, response);
    }

    /** Cierra las sesiones de este usuario en otros dispositivos (todas, si actual es null) */
    public void cerrarOtras(String username, String actual) {
        sesiones.findByPrincipalName(username).keySet().stream()
                .filter(id -> !id.equals(actual))
                .forEach(sesiones::deleteById);
    }
}
