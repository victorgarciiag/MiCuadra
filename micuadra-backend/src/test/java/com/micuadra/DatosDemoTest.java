package com.micuadra;

import com.micuadra.repo.CaballoRepository;
import com.micuadra.repo.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;

/** El usuario "demo" se crea solo, una vez, con la contraseña del entorno y datos de ejemplo. */
@SpringBootTest(properties = {"micuadra.datos-demo=true", "micuadra.demo-password=clave-del-entorno"})
@Testcontainers
class DatosDemoTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired DatosDemo datosDemo;
    @Autowired UsuarioRepository usuarios;
    @Autowired CaballoRepository caballos;
    @Autowired PasswordEncoder encoder;

    @Test
    void creaElUsuarioDemoUnaSolaVez() {
        datosDemo.run();   // ya se ejecutó al arrancar: volver a lanzarlo no duplica nada

        var demo = usuarios.findByUsername(DatosDemo.USUARIO).orElseThrow();
        assertThat(encoder.matches("clave-del-entorno", demo.getPassword())).isTrue();
        assertThat(caballos.findByPropietario_IdOrderByNombreAsc(demo.getId())).hasSize(2);
        assertThat(usuarios.count()).isEqualTo(1);
    }
}
