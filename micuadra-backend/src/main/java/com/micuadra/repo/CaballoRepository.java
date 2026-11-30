package com.micuadra.repo;

import com.micuadra.domain.Caballo;
import com.micuadra.domain.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CaballoRepository extends JpaRepository<Caballo, Long> {
    List<Caballo> findByPropietario_IdOrderByNombreAsc(Long usuarioId);
    Optional<Caballo> findByIdAndPropietario_Id(Long id, Long usuarioId);

    @Modifying
    @Query("update Caballo c set c.propietario = :usuario where c.propietario is null")
    int asignarSinPropietario(@Param("usuario") Usuario usuario);
}
