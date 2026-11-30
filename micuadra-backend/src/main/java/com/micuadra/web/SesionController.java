package com.micuadra.web;

import com.micuadra.domain.Sesion;
import com.micuadra.domain.TipoSesion;
import com.micuadra.repo.SesionRepository;
import com.micuadra.seguridad.UsuarioActual;
import com.micuadra.service.Refs;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
public class SesionController {

    public record SesionRequest(LocalDate fecha, @NotNull TipoSesion tipo, Integer duracionMin,
                                @Min(1) @Max(5) Integer valoracion, String notas) {}

    private final SesionRepository sesiones;
    private final Refs refs;

    public SesionController(SesionRepository sesiones, Refs refs) {
        this.sesiones = sesiones;
        this.refs = refs;
    }

    @GetMapping("/caballos/{caballoId}/sesiones")
    public List<Sesion> listar(@PathVariable Long caballoId, @AuthenticationPrincipal UsuarioActual yo) {
        refs.caballo(caballoId, yo);
        return sesiones.findByCaballo_IdOrderByFechaDescIdDesc(caballoId);
    }

    @PostMapping("/caballos/{caballoId}/sesiones")
    @ResponseStatus(HttpStatus.CREATED)
    public Sesion crear(@PathVariable Long caballoId, @Valid @RequestBody SesionRequest req, @AuthenticationPrincipal UsuarioActual yo) {
        var s = new Sesion();
        s.setCaballo(refs.caballo(caballoId, yo));
        return sesiones.save(aplicar(s, req));
    }

    @PutMapping("/sesiones/{id}")
    public Sesion actualizar(@PathVariable Long id, @Valid @RequestBody SesionRequest req, @AuthenticationPrincipal UsuarioActual yo) {
        return sesiones.save(aplicar(propia(id, yo), req));
    }

    @DeleteMapping("/sesiones/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id, @AuthenticationPrincipal UsuarioActual yo) {
        sesiones.delete(propia(id, yo));
    }

    private Sesion propia(Long id, UsuarioActual yo) {
        return sesiones.findByIdAndCaballo_Propietario_Id(id, yo.getId()).orElseThrow(() -> Refs.noExiste("Sesión", id));
    }

    private static Sesion aplicar(Sesion s, SesionRequest req) {
        s.setFecha(req.fecha() == null ? LocalDate.now() : req.fecha());
        s.setTipo(req.tipo());
        s.setDuracionMin(req.duracionMin());
        s.setValoracion(req.valoracion());
        s.setNotas(req.notas());
        return s;
    }
}
