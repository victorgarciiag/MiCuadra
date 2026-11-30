package com.micuadra.seguridad;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Frena la fuerza bruta: tras 5 fallos con el mismo usuario, 15 minutos sin poder intentarlo. En memoria (una instancia). */
@Component
public class LimitadorLogin {

    private static final int MAX_FALLOS = 5;
    private static final Duration BLOQUEO = Duration.ofMinutes(15);
    private static final int MAX_ENTRADAS = 10_000;

    private record Intentos(int fallos, Instant desde) {
        boolean caducado(Instant ahora) { return desde.plus(BLOQUEO).isBefore(ahora); }
    }

    private final Map<String, Intentos> intentos = new ConcurrentHashMap<>();

    public void comprobar(String login) {
        var i = intentos.get(login);
        if (i != null && i.fallos() >= MAX_FALLOS && !i.caducado(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Demasiados intentos. Vuelve a probar dentro de unos minutos.");
        }
    }

    public void fallo(String login) {
        Instant ahora = Instant.now();
        if (intentos.size() > MAX_ENTRADAS) intentos.values().removeIf(i -> i.caducado(ahora));
        intentos.compute(login, (k, i) -> i == null || i.caducado(ahora)
                ? new Intentos(1, ahora)
                : new Intentos(i.fallos() + 1, i.desde()));
    }

    public void exito(String login) {
        intentos.remove(login);
    }
}
