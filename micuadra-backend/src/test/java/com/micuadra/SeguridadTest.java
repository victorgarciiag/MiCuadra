package com.micuadra;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Login, CSRF y que cada usuario solo vea lo suyo, contra un Postgres real (Testcontainers). */
@SpringBootTest(properties = "micuadra.datos-demo=false")
@AutoConfigureMockMvc
@Testcontainers
class SeguridadTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    MockMvc mvc;

    @Test
    void sinSesionDevuelve401() throws Exception {
        mvc.perform(get("/api/caballos")).andExpect(status().isUnauthorized());
    }

    @Test
    void sinTokenCsrfDevuelve403() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"x\",\"password\":\"12345678\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void registroValidaLosDatos() throws Exception {
        mvc.perform(post("/api/auth/registro").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"a b\",\"email\":\"no-es-email\",\"password\":\"corta\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void usuarioOEmailDuplicadoDevuelve409() throws Exception {
        registrar("repe");
        registro("REPE", "otro@test.com").andExpect(status().isConflict());
        registro("otro", "Repe@Test.com").andExpect(status().isConflict());
    }

    @Test
    void loginYSesion() throws Exception {
        registrar("eva");
        login("eva", "incorrecta").andExpect(status().isUnauthorized());
        login("eva@test.com", "contraseña-segura").andExpect(status().isOk());

        Cookie sesion = login(" Eva ", "contraseña-segura")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("eva"))
                .andExpect(jsonPath("$.email").value("eva@test.com"))
                .andReturn().getResponse().getCookie("SESSION");
        assertThat(sesion).isNotNull();
        assertThat(sesion.isHttpOnly()).isTrue();

        mvc.perform(get("/api/auth/yo").cookie(sesion)).andExpect(jsonPath("$.username").value("eva"));
        mvc.perform(post("/api/auth/logout").cookie(sesion).with(xsrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/yo").cookie(sesion)).andExpect(status().isUnauthorized());
    }

    @Test
    void bloqueaTrasCincoFallos() throws Exception {
        registrar("bruto");
        for (int i = 0; i < 5; i++) login("bruto", "mal" + i).andExpect(status().isUnauthorized());
        login("bruto", "contraseña-segura").andExpect(status().isTooManyRequests());
    }

    @Test
    void cadaUsuarioSoloVeLoSuyo() throws Exception {
        Cookie ana = registrar("ana");
        Cookie luis = registrar("luis");

        String body = mvc.perform(post("/api/caballos").cookie(ana).with(xsrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":\"Quijote\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = ((Number) JsonPath.read(body, "$.id")).longValue();

        mvc.perform(get("/api/caballos").cookie(luis)).andExpect(jsonPath("$").isEmpty());
        mvc.perform(get("/api/caballos/" + id).cookie(luis)).andExpect(status().isNotFound());
        mvc.perform(get("/api/caballos/" + id + "/sesiones").cookie(luis)).andExpect(status().isNotFound());
        mvc.perform(post("/api/caballos/" + id + "/gastos").cookie(luis).with(xsrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"categoria\":\"OTRO\",\"importe\":10}"))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/caballos/" + id).cookie(luis).with(xsrf())).andExpect(status().isNotFound());

        mvc.perform(get("/api/caballos").cookie(ana)).andExpect(jsonPath("$[0].nombre").value("Quijote"));
    }

    @Test
    void editarYBorrarSoloLoPropio() throws Exception {
        Cookie ana = registrar("ana2");
        Cookie luis = registrar("luis2");
        long caballo = crearCaballo(ana, "Bruma");

        String body = mvc.perform(post("/api/caballos/" + caballo + "/gastos").cookie(ana).with(xsrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"categoria\":\"HERRADOR\",\"importe\":90}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long gasto = ((Number) JsonPath.read(body, "$.id")).longValue();

        String cambio = "{\"categoria\":\"HERRADOR\",\"importe\":95}";
        mvc.perform(put("/api/gastos/" + gasto).cookie(luis).with(xsrf()).contentType(MediaType.APPLICATION_JSON).content(cambio))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/gastos/" + gasto).cookie(ana).with(xsrf()).contentType(MediaType.APPLICATION_JSON).content(cambio))
                .andExpect(status().isOk()).andExpect(jsonPath("$.importe").value(95));

        // Un caballo inscrito en un concurso se puede borrar
        mvc.perform(post("/api/concursos").cookie(ana).with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"CSN\",\"fechaInicio\":\"2030-05-01\",\"caballoIds\":[" + caballo + "]}"))
                .andExpect(status().isCreated());
        mvc.perform(delete("/api/caballos/" + caballo).cookie(ana).with(xsrf())).andExpect(status().isNoContent());
    }

    @Test
    void cambiarPasswordYDarseDeBaja() throws Exception {
        Cookie movil = registrar("marta");
        Cookie portatil = login("marta", "contraseña-segura").andReturn().getResponse().getCookie("SESSION");
        crearCaballo(movil, "Lucero");

        String json = "{\"actual\":\"mal\",\"nueva\":\"otra-contraseña\"}";
        mvc.perform(put("/api/cuenta/password").cookie(movil).with(xsrf()).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isBadRequest());
        json = "{\"actual\":\"contraseña-segura\",\"nueva\":\"otra-contraseña\"}";
        Cookie movilNueva = mvc.perform(put("/api/cuenta/password").cookie(movil).with(xsrf())
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isNoContent()).andReturn().getResponse().getCookie("SESSION");

        // Sigue dentro en el dispositivo desde el que la cambió, y fuera en el otro
        mvc.perform(get("/api/auth/yo").cookie(movilNueva != null ? movilNueva : movil)).andExpect(status().isOk());
        mvc.perform(get("/api/auth/yo").cookie(portatil)).andExpect(status().isUnauthorized());
        login("marta", "otra-contraseña").andExpect(status().isOk());

        Cookie sesion = movilNueva != null ? movilNueva : movil;
        mvc.perform(delete("/api/cuenta").cookie(sesion).with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"otra-contraseña\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/yo").cookie(sesion)).andExpect(status().isUnauthorized());
        login("marta", "otra-contraseña").andExpect(status().isUnauthorized());
    }

    private long crearCaballo(Cookie sesion, String nombre) throws Exception {
        String body = mvc.perform(post("/api/caballos").cookie(sesion).with(xsrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":\"" + nombre + "\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    private ResultActions registro(String username, String email) throws Exception {
        return mvc.perform(post("/api/auth/registro").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"email\":\"" + email + "\",\"password\":\"contraseña-segura\"}"));
    }

    private Cookie registrar(String username) throws Exception {
        return registro(username, username + "@test.com").andExpect(status().isCreated()).andReturn().getResponse().getCookie("SESSION");
    }

    private ResultActions login(String usuario, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"usuario\":\"" + usuario + "\",\"password\":\"" + password + "\"}"));
    }

    /** Lo mismo que hace Angular: cookie XSRF-TOKEN y el mismo valor en la cabecera X-XSRF-TOKEN */
    private static RequestPostProcessor xsrf() {
        return req -> {
            String token = "token-de-prueba";
            Cookie[] actuales = req.getCookies() == null ? new Cookie[0] : req.getCookies();
            Cookie[] todas = Arrays.copyOf(actuales, actuales.length + 1);
            todas[actuales.length] = new Cookie("XSRF-TOKEN", token);
            req.setCookies(todas);
            req.addHeader("X-XSRF-TOKEN", token);
            return req;
        };
    }
}
