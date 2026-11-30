package com.micuadra.service;

import com.micuadra.domain.Caballo;
import com.micuadra.domain.Usuario;
import com.micuadra.repo.CaballoRepository;
import com.micuadra.repo.UsuarioRepository;
import com.micuadra.seguridad.UsuarioActual;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Resuelve ids a entidades del usuario actual o lanza 404 (también si existen pero son de otro). */
@Component
public class Refs {

    private final CaballoRepository caballos;
    private final UsuarioRepository usuarios;

    public Refs(CaballoRepository caballos, UsuarioRepository usuarios) {
        this.caballos = caballos;
        this.usuarios = usuarios;
    }

    public Caballo caballo(Long id, UsuarioActual yo) {
        return caballos.findByIdAndPropietario_Id(id, yo.getId()).orElseThrow(() -> noExiste("Caballo", id));
    }

    public Usuario usuario(UsuarioActual yo) {
        return usuarios.getReferenceById(yo.getId());
    }

    public static ResponseStatusException noExiste(String nombre, Long id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, nombre + " " + id + " no existe");
    }
}
