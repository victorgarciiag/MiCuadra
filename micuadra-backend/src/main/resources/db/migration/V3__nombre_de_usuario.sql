-- Login con nombre de usuario; el email queda como dato de la cuenta.
alter table usuario add column username varchar(30);

-- Cuentas que ya existían: usuario = lo que va antes de la @ (con un número si se repite)
update usuario u
set username = d.base || case when d.n > 1 then d.n::text else '' end
from (select id,
             left(regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 26) as base,
             row_number() over (partition by left(regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 26) order by id) as n
      from usuario) d
where u.id = d.id;

alter table usuario alter column username set not null;
alter table usuario add constraint usuario_username_key unique (username);
