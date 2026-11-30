package com.micuadra.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDate;

@Entity
@Getter @Setter
public class Caballo {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Usuario propietario;

    @Column(nullable = false)
    private String nombre;

    private String raza;
    private String sexo;
    private String capa;
    private LocalDate fechaNacimiento;

    /** Identificación y documentación */
    private String microchip;
    private String ueln;
    private String licenciaRfhe;

    /** Foto reducida en el navegador y guardada como data URL (suficiente para la primera versión). */
    @Column(columnDefinition = "text")
    private String foto;

    @Column(length = 2000)
    private String notas;
}
