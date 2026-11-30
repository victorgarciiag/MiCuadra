package com.micuadra.repo;

import com.micuadra.domain.Sesion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SesionRepository extends JpaRepository<Sesion, Long> {
    List<Sesion> findByCaballo_IdOrderByFechaDescIdDesc(Long caballoId);
    List<Sesion> findByCaballo_Propietario_IdAndFechaBetween(Long usuarioId, LocalDate desde, LocalDate hasta);
    Optional<Sesion> findByIdAndCaballo_Propietario_Id(Long id, Long usuarioId);
}
