package com.micuadra.repo;

import com.micuadra.domain.Gasto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface GastoRepository extends JpaRepository<Gasto, Long> {
    List<Gasto> findByCaballo_IdOrderByFechaDescIdDesc(Long caballoId);
    List<Gasto> findByCaballo_Propietario_IdAndFechaBetweenOrderByFechaDescIdDesc(Long usuarioId, LocalDate desde, LocalDate hasta);
    Optional<Gasto> findByIdAndCaballo_Propietario_Id(Long id, Long usuarioId);
}
