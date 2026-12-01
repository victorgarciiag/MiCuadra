package com.micuadra.repo;

import com.micuadra.domain.Caballo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CaballoRepository extends JpaRepository<Caballo, Long> {
    List<Caballo> findByPropietario_IdOrderByNombreAsc(Long usuarioId);
    Optional<Caballo> findByIdAndPropietario_Id(Long id, Long usuarioId);
}
