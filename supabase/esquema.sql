-- On mengem? · esquema de Supabase
-- Enganxa-ho sencer a l'editor SQL de Supabase i prem «Run». Es pot tornar a executar sense perill.

-- 1. Taules -------------------------------------------------------------

create table if not exists public.restaurants (
  id      text primary key,
  nom     text not null check (length(trim(nom)) > 0),
  cuina   text[] not null default '{}',
  zona    text not null default '',
  preu    text not null default '' check (preu in ('', '€', '€€', '€€€', '€€€€')),
  estat   text not null default 'pendent' check (estat in ('suggeriment', 'pendent', 'provat')),
  demanar text not null default '',
  maps    text not null default '',
  notes   text not null default '',
  creat   bigint not null,
  editat  bigint not null
);

-- Les categories de cuina que crees tu, amb el seu emoji. Les 14 predefinides viuen al codi.
create table if not exists public.cuines (
  nom   text primary key check (length(trim(nom)) > 0),
  emoji text not null default '🍴',
  creat bigint not null
);

-- 2. Seguretat: qualsevol amb l'enllaç (clau anon) pot llegir i escriure -----

alter table public.restaurants enable row level security;
alter table public.cuines enable row level security;

drop policy if exists "anon_tot" on public.restaurants;
create policy "anon_tot" on public.restaurants for all to anon using (true) with check (true);

drop policy if exists "anon_tot" on public.cuines;
create policy "anon_tot" on public.cuines for all to anon using (true) with check (true);

grant select, insert, update, delete on public.restaurants, public.cuines to anon;

-- 3. Sincronització en directe (Realtime) --------------------------------

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'restaurants') then
    alter publication supabase_realtime add table public.restaurants;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'cuines') then
    alter publication supabase_realtime add table public.cuines;
  end if;
end $$;

-- 4. Dades inicials: 34 suggeriments d'Osona -----------------------------

insert into public.restaurants (id, nom, cuina, zona, preu, estat, demanar, maps, notes, creat, editat) values
  ('a0f8626c-54ba-5ab9-92f6-7ac2909070c3', 'Indústria 52', array['Japonès']::text[], 'Vic', '', 'suggeriment', 'Sushi', '', 'Molt ben valorat com a japonès de qualitat a Vic.', 1796083200000, 1796083200000),
  ('cb7b4e7c-a0b5-55d5-a6c3-63c8a97012a3', 'Gensõ by Izakaya Sushi Bar', array['Japonès']::text[], 'Vic', '', 'suggeriment', '', '', 'Sushi bar amb decoració de manga i katanes.', 1796083140000, 1796083140000),
  ('3b4b3f2f-0f62-5dc6-81be-f2b083c5901f', 'Hachiware', array['Japonès']::text[], 'Vic', '', 'suggeriment', 'Chashu don', '', 'Petita izakaya casolana al nucli antic. Temàtica de gats.', 1796083080000, 1796083080000),
  ('5a08de2b-3c35-546c-ac75-fc002bc3e3df', 'UDON Vic', array['Asiàtic']::text[], 'Vic', '€', 'suggeriment', 'Fideus, ramen', '', 'Cadena de fideus i plats asiàtics.', 1796083020000, 1796083020000),
  ('96c667ff-ec71-54e6-affc-2c7820c7b473', 'Sakura II', array['Japonès', 'Bufet']::text[], 'Vic', '€', 'suggeriment', '', '', 'Bufet lliure de sushi. Menú diari i de cap de setmana.', 1796082960000, 1796082960000),
  ('96b92f8b-4a44-5565-ac85-11862f14583f', 'Mr Ji Sushi', array['Japonès', 'Bufet']::text[], 'Vic', '€', 'suggeriment', '', '', 'Bufet lliure de sushi, local ampli.', 1796082900000, 1796082900000),
  ('7a9ac390-0f35-5b01-b108-5d9427f59914', 'Big Bao', array['Xinès']::text[], 'Vic', '€', 'suggeriment', 'Dim sum', '', 'C/ Nord, 1. Racions abundants i terrassa.', 1796082840000, 1796082840000),
  ('1617d20f-f62e-5c96-a1f0-5ad2629a7fa2', 'Palacio de Oriente', array['Xinès']::text[], 'Vic', '€', 'suggeriment', '', '', 'Xinès clàssic de Vic.', 1796082780000, 1796082780000),
  ('2536b6b9-805e-5914-9090-403c883c4a7e', 'Mandarin', array['Xinès', 'Japonès']::text[], 'Vic', '', 'suggeriment', '', '', 'Oriental: sushi, ramen, marisc.', 1796082720000, 1796082720000),
  ('4805af8c-3cc5-5d1e-9ca6-5d241298b7cb', 'La Flama', array['Pizza']::text[], 'Vic', '', 'suggeriment', 'Pizzes i pastís de formatge', '', 'Dels més ben valorats de Vic. Bo per a grups grans.', 1796082660000, 1796082660000),
  ('b0f5d77c-9a07-5a64-817d-52885eb519ce', 'La Gruta', array['Pizza', 'Pasta']::text[], 'Vic', '', 'suggeriment', 'Pizza, tiramisú', '', 'Plaça del Pes, 5. Amb terrassa.', 1796082600000, 1796082600000),
  ('5f70fa53-990f-54d8-b277-d89070f82857', 'Amici miei', array['Pizza', 'Pasta']::text[], 'Vic', '€', 'suggeriment', '', '', 'Italo-argentí, bon preu.', 1796082540000, 1796082540000),
  ('746ad10b-1f8a-59ff-9475-66cb68c02141', 'Pizzeria Carbonell', array['Pizza']::text[], 'Manlleu', '€', 'suggeriment', '', '', 'Senzill i ben valorat.', 1796082480000, 1796082480000),
  ('5adf0a91-ad46-5706-bbd3-eed9880ff2eb', 'Nou Baviera', array['Hamburguesa']::text[], 'Vic', '€', 'suggeriment', 'Hamburguesa mechada o petxugona, braves casolanes', '', 'Hamburgueses i frankfurts de tota la vida.', 1796082420000, 1796082420000),
  ('8988157a-b2d6-52ac-810e-3de8f731a779', 'La Saleta Vic Burger', array['Hamburguesa']::text[], 'Vic', '€', 'suggeriment', '', '', 'Hamburgueses elaborades i bona cervesa.', 1796082360000, 1796082360000),
  ('3a31a032-3a59-562f-9ec8-4bfcfbf5238b', 'Beive', array['Hamburguesa']::text[], 'Vic', '€', 'suggeriment', '', '', 'A la plaça Major.', 1796082300000, 1796082300000),
  ('201eaa05-4b69-5b29-9480-256ce46cd5b6', 'Insòlit', array['Degustació']::text[], 'Vic', '€€€', 'suggeriment', '', '', 'C/ Corretgers, 4. Cuina creativa, a la Guia Michelin. Menú de migdia i menú de vespre més elaborat.', 1796082240000, 1796082240000),
  ('ade4f407-db33-58cc-927e-4ac55fef95fb', 'VIA', array['Degustació', 'Cuina catalana']::text[], 'Vic', '€€', 'suggeriment', 'Peix i marisc del dia', '', 'C/ Riera, 25 (antic Ca l''U), casa senyorial amb frescos. A la Guia Michelin.', 1796082180000, 1796082180000),
  ('b4453bab-ab4b-50a1-8de6-1c96bfb9a109', 'Sala', array['Degustació', 'Cuina catalana']::text[], 'Olost', '€€€', 'suggeriment', 'Llebre a la royal (temporada de caça)', '', 'Plaça Major, 17. Una estrella Michelin. Reservar.', 1796082120000, 1796082120000),
  ('a22cc12a-8d5a-5869-afb8-995638975c06', 'L''Horta', array['Degustació', 'Cuina catalana']::text[], 'Tavertet', '', 'suggeriment', '', '', 'Petit i senzill, amb menú del dia i menú degustació. El xef va treballar amb Nandu Jubany.', 1796082060000, 1796082060000),
  ('b43e308c-a599-5dec-97e8-e154399d64be', 'Divicnus', array['Cuina catalana']::text[], 'Vic', '', 'suggeriment', '', '', 'Darrere la plaça Major, cuina local molt ben valorada.', 1796082000000, 1796082000000),
  ('b405bb15-8e34-5ee7-8409-fdd608265de9', 'El Jardinet', array['Cuina catalana']::text[], 'Vic', '', 'suggeriment', '', '', 'C/ Corretgers, 8. Mediterrani amb terrassa bonica.', 1796081940000, 1796081940000),
  ('1e1f46d0-67fc-5b91-9edd-ce58b08f83fa', 'Tresona XXI', array['Platillos', 'Cuina catalana']::text[], 'Vic', '', 'suggeriment', 'Embotits de la casa amb una copa de vi', '', 'C/ Argenters, 4. Lligat a Ca la Teresona, xarcuteria històrica de 1837.', 1796081880000, 1796081880000),
  ('40a8f03e-d298-525c-a74a-e8dbc4457f8a', 'El Mutet', array['Vermut', 'Platillos']::text[], 'Vic', '€', 'suggeriment', 'Vermut de la casa i tapes', '', 'Al costat de la plaça Major. Els dijous fan tapes especials.', 1796081820000, 1796081820000),
  ('e470eb89-d3b9-541a-a14c-3b4ee37dd434', 'El Celler d''en Miquel', array['Esmorzar de forquilla', 'Cuina catalana']::text[], 'Vic', '€', 'suggeriment', '', '', 'Un clàssic de Vic per esmorzars, menú de migdia i entrepans a la nit.', 1796081760000, 1796081760000),
  ('1bd763ce-3bb8-50fa-bc2c-dcf27c11d5a0', 'El Serradet', array['Brasa', 'Esmorzar de forquilla']::text[], 'Sora', '€', 'suggeriment', 'Peus de porc a la brasa, galtes', '', 'Punt de trobada de ciclistes i boletaires. Obre per esmorzar i dinar.', 1796081700000, 1796081700000),
  ('570a4b5c-3b22-55cf-b988-6d3e41eb29c2', 'Hostal Serrasolsas', array['Brasa', 'Cuina catalana']::text[], 'Vidrà', '', 'suggeriment', 'Conill, patates farcides', '', 'Carns a la brasa i guisats de muntanya.', 1796081640000, 1796081640000),
  ('cf0915bc-33f9-5b94-a1dc-5be5a2317b06', 'El Tinell', array['Brasa']::text[], 'Seva', '€€', 'suggeriment', 'Pollastre a l''ast, carn a la brasa', '', 'Local bonic i fàcil d''aparcar. La carta no mostra preus.', 1796081580000, 1796081580000),
  ('ca977830-6405-5715-ac54-75d39ac2cea9', 'Cal Batlle Celler i Rebost', array['Cuina catalana']::text[], 'Manlleu', '', 'suggeriment', '', '', 'El més ben valorat de Manlleu. Bones vistes.', 1796081520000, 1796081520000),
  ('e96c21f1-6fe6-554b-96a7-10ba300deddd', 'Cal Nan', array['Cuina catalana']::text[], 'Torelló', '€€', 'suggeriment', '', '', 'Al mercat cobert, amb vistes al Ter. Menú del dia.', 1796081460000, 1796081460000),
  ('45f3c387-6464-5eec-8fd8-b2d629606450', 'El Castell del Brull', array['Cuina catalana']::text[], 'El Brull', '€€', 'suggeriment', '', '', 'Masia rústica amb llar de foc i vistes a la plana de Vic.', 1796081400000, 1796081400000),
  ('f03295ee-72e2-5182-87b2-51ecdcd0cabb', 'Ca l''Ignasi', array['Cuina catalana', 'Brasa']::text[], 'Cantonigròs', '', 'suggeriment', 'Arrossos, garrí, xai', '', 'Cuina d''Osona al Collsacabra.', 1796081340000, 1796081340000),
  ('366965cd-3489-52db-82c8-85d1ec3bf3be', 'Toubkal', array['Del món']::text[], 'Manlleu', '€', 'suggeriment', '', '', 'Cuina marroquina ben valorada.', 1796081280000, 1796081280000),
  ('49b5492a-c17f-5ae6-aafb-b45d59c47093', 'BareKu', array['Del món']::text[], 'Vic', '', 'suggeriment', '', '', 'Fusió mediterrània i mexicana.', 1796081220000, 1796081220000)
on conflict (id) do nothing;
