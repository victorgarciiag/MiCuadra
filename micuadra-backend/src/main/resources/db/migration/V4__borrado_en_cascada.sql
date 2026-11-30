-- Al borrar un concurso, un caballo o una cuenta entera, que se vayan también las inscripciones.
-- Las FKs de concurso_caballo las creó Hibernate con nombres aleatorios: se buscan y se rehacen.
do $$
declare r record;
begin
    for r in select conname from pg_constraint
             where conrelid = 'concurso_caballo'::regclass and contype = 'f' loop
        execute format('alter table concurso_caballo drop constraint %I', r.conname);
    end loop;
end $$;

alter table concurso_caballo
    add constraint concurso_caballo_concurso_fk foreign key (concurso_id) references concurso (id) on delete cascade,
    add constraint concurso_caballo_caballo_fk  foreign key (caballos_id) references caballo (id) on delete cascade;

create index if not exists concurso_caballo_caballo_idx on concurso_caballo (caballos_id);
