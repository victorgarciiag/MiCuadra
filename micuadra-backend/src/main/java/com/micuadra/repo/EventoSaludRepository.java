package com.micuadra.repo;

import com.micuadra.domain.EventoSalud;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface EventoSaludRepository extends JpaRepository<EventoSalud, Long> {
    List<EventoSalud> findByCaballo_IdOrderByFechaDesc(Long caballoId);
    List<EventoSalud> findByCaballo_Propietario_IdAndProximaFechaIsNotNull(Long usuarioId);
    List<EventoSalud> findByCaballo_Propietario_IdAndProximaFechaBetween(Long usuarioId, LocalDate desde, LocalDate hasta);
    Optional<EventoSalud> findByIdAndCaballo_Propietario_Id(Long id, Long usuarioId);
}
