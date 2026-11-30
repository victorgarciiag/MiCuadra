package com.micuadra.repo;

import com.micuadra.domain.Concurso;
import com.micuadra.domain.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ConcursoRepository extends JpaRepository<Concurso, Long> {
    List<Concurso> findByPropietario_IdAndFechaInicioGreaterThanEqualOrderByFechaInicioAsc(Long usuarioId, LocalDate desde);
    List<Concurso> findByPropietario_IdAndFechaInicioLessThanOrderByFechaInicioDesc(Long usuarioId, LocalDate antes);
    List<Concurso> findByPropietario_IdAndFechaInicioBetween(Long usuarioId, LocalDate desde, LocalDate hasta);
    Optional<Concurso> findByIdAndPropietario_Id(Long id, Long usuarioId);
    List<Concurso> findByCaballos_Id(Long caballoId);

    @Modifying
    @Query("update Concurso c set c.propietario = :usuario where c.propietario is null")
    int asignarSinPropietario(@Param("usuario") Usuario usuario);
}
