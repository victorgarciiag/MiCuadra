package com.micuadra.repo;

import com.micuadra.domain.Concurso;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ConcursoRepository extends JpaRepository<Concurso, Long> {
    List<Concurso> findByPropietario_IdAndFechaInicioGreaterThanEqualOrderByFechaInicioAsc(Long usuarioId, LocalDate desde);
    List<Concurso> findByPropietario_IdAndFechaInicioLessThanOrderByFechaInicioDesc(Long usuarioId, LocalDate antes);
    List<Concurso> findByPropietario_IdAndFechaInicioBetween(Long usuarioId, LocalDate desde, LocalDate hasta);
    Optional<Concurso> findByIdAndPropietario_Id(Long id, Long usuarioId);
    List<Concurso> findByCaballos_Id(Long caballoId);
}
