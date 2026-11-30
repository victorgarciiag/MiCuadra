package com.micuadra.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Entity
@Getter @Setter
public class Concurso {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Usuario propietario;

    @Column(nullable = false)
    private String nombre;

    private String lugar;

    @Column(nullable = false)
    private LocalDate fechaInicio;

    @JsonIgnoreProperties({"foto", "notas"})
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "concurso_caballo")
    private Set<Caballo> caballos = new HashSet<>();
}
