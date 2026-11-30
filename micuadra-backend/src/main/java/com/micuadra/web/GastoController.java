package com.micuadra.web;

import com.micuadra.domain.CategoriaGasto;
import com.micuadra.domain.Gasto;
import com.micuadra.repo.GastoRepository;
import com.micuadra.seguridad.UsuarioActual;
import com.micuadra.service.Refs;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api")
public class GastoController {

    public record GastoRequest(LocalDate fecha, @NotNull CategoriaGasto categoria, String concepto,
                               @NotNull @PositiveOrZero BigDecimal importe) {}

    private final GastoRepository gastos;
    private final Refs refs;

    public GastoController(GastoRepository gastos, Refs refs) {
        this.gastos = gastos;
        this.refs = refs;
    }

    /** Gastos de todos los caballos en un mes ("2026-11"); por defecto, el actual. */
    @GetMapping("/gastos")
    public List<Gasto> delMes(@RequestParam(required = false) String mes, @AuthenticationPrincipal UsuarioActual yo) {
        YearMonth m = mes == null || mes.isBlank() ? YearMonth.now() : YearMonth.parse(mes);
        return gastos.findByCaballo_Propietario_IdAndFechaBetweenOrderByFechaDescIdDesc(yo.getId(), m.atDay(1), m.atEndOfMonth());
    }

    @GetMapping("/caballos/{caballoId}/gastos")
    public List<Gasto> deCaballo(@PathVariable Long caballoId, @AuthenticationPrincipal UsuarioActual yo) {
        refs.caballo(caballoId, yo);
        return gastos.findByCaballo_IdOrderByFechaDescIdDesc(caballoId);
    }

    @PostMapping("/caballos/{caballoId}/gastos")
    @ResponseStatus(HttpStatus.CREATED)
    public Gasto crear(@PathVariable Long caballoId, @Valid @RequestBody GastoRequest req, @AuthenticationPrincipal UsuarioActual yo) {
        var g = new Gasto();
        g.setCaballo(refs.caballo(caballoId, yo));
        return gastos.save(aplicar(g, req));
    }

    @PutMapping("/gastos/{id}")
    public Gasto actualizar(@PathVariable Long id, @Valid @RequestBody GastoRequest req, @AuthenticationPrincipal UsuarioActual yo) {
        return gastos.save(aplicar(propio(id, yo), req));
    }

    @DeleteMapping("/gastos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable Long id, @AuthenticationPrincipal UsuarioActual yo) {
        gastos.delete(propio(id, yo));
    }

    private Gasto propio(Long id, UsuarioActual yo) {
        return gastos.findByIdAndCaballo_Propietario_Id(id, yo.getId()).orElseThrow(() -> Refs.noExiste("Gasto", id));
    }

    private static Gasto aplicar(Gasto g, GastoRequest req) {
        g.setFecha(req.fecha() == null ? LocalDate.now() : req.fecha());
        g.setCategoria(req.categoria());
        g.setConcepto(req.concepto());
        g.setImporte(req.importe());
        return g;
    }
}
