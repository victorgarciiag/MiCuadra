package com.micuadra.web;

import com.micuadra.domain.Concurso;
import com.micuadra.repo.ConcursoRepository;
import com.micuadra.seguridad.UsuarioActual;
import com.micuadra.service.Refs;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/concursos")
public class ConcursoController {

    public record ConcursoRequest(@NotBlank String nombre, String lugar, @NotNull LocalDate fechaInicio,
                                  List<Long> caballoIds) {}

    private final ConcursoRepository concursos;
    private final Refs refs;

    public ConcursoController(ConcursoRepository concursos, Refs refs) {
        this.concursos = concursos;
        this.refs = refs;
    }

    /** Próximos concursos (desde hoy); con pasados=true, los ya celebrados (del más reciente al más antiguo). */
    @GetMapping
    public List<Concurso> listar(@RequestParam(defaultValue = "false") boolean pasados, @AuthenticationPrincipal UsuarioActual yo) {
        return pasados
                ? concursos.findByPropietario_IdAndFechaInicioLessThanOrderByFechaInicioDesc(yo.getId(), LocalDate.now())
                : concursos.findByPropietario_IdAndFechaInicioGreaterThanEqualOrderByFechaInicioAsc(yo.getId(), LocalDate.now());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Concurso crear(@Valid @RequestBody ConcursoRequest req, @AuthenticationPrincipal UsuarioActual yo) {
        var c = new Concurso();
        c.setPropietario(refs.usuario(yo));
        return concursos.save(aplicar(c, req, yo));
    }

    @PutMapping("/{id}")
    public Concurso actualizar(@PathVariable Long id, @Valid @RequestBody ConcursoRequest req, @AuthenticationPrincipal UsuarioActual yo) {
        return concursos.save(aplicar(propio(id, yo), req, yo));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id, @AuthenticationPrincipal UsuarioActual yo) {
        concursos.delete(propio(id, yo));
    }

    private Concurso propio(Long id, UsuarioActual yo) {
        return concursos.findByIdAndPropietario_Id(id, yo.getId()).orElseThrow(() -> Refs.noExiste("Concurso", id));
    }

    private Concurso aplicar(Concurso c, ConcursoRequest req, UsuarioActual yo) {
        c.setNombre(req.nombre());
        c.setLugar(req.lugar());
        c.setFechaInicio(req.fechaInicio());
        c.getCaballos().clear();
        if (req.caballoIds() != null) req.caballoIds().forEach(id -> c.getCaballos().add(refs.caballo(id, yo)));
        return c;
    }
}
