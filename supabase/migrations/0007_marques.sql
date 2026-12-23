-- Toutes les marques pour les collections et les publications ; seules celles à « salon » ont une discussion.
alter table public.brands add column salon boolean not null default true;
insert into public.brands (slug, name, salon) values
  ('accutron', 'Accutron', false), ('aevig', 'Aevig', false), ('alain-silberstein', 'Alain Silberstein', false), ('alexander-shorokhoff', 'Alexander Shorokhoff', false),
  ('alpina', 'Alpina', false), ('alsta', 'Alsta', false), ('angelus', 'Angelus', false), ('anonimo', 'Anonimo', false),
  ('anordain', 'anOrdain', false), ('aquastar', 'Aquastar', false), ('archimede', 'Archimede', false), ('aristo', 'Aristo', false),
  ('armand-nicolet', 'Armand Nicolet', false), ('armani', 'Emporio Armani', false), ('armin-strom', 'Armin Strom', false), ('arnold-son', 'Arnold & Son', false),
  ('artya', 'ArtyA', false), ('askania', 'Askania', false), ('atelier-wen', 'Atelier Wen', false), ('atlantic', 'Atlantic', false),
  ('autodromo', 'Autodromo', false), ('axios', 'Axios', false), ('ball', 'Ball', false), ('balmain', 'Balmain', false),
  ('bamford', 'Bamford London', false), ('beaubleu', 'Beaubleu', false), ('benrus', 'Benrus', false), ('bertucci', 'Bertucci', false),
  ('beuchat', 'Beuchat', false), ('boldr', 'Boldr', false), ('bomberg', 'Bomberg', false), ('boucheron', 'Boucheron', false),
  ('bovet', 'Bovet', false), ('breil', 'Breil', false), ('bremont', 'Bremont', false), ('briston', 'Briston', false),
  ('burberry', 'Burberry', false), ('calvin-klein', 'Calvin Klein', false), ('candino', 'Candino', false), ('carl-f-bucherer', 'Carl F. Bucherer', false),
  ('carl-suchy', 'Carl Suchy & Söhne', false), ('charlie-paris', 'Charlie Paris', false), ('charriol', 'Charriol', false), ('chaumet', 'Chaumet', false),
  ('christiaan-van-der-klaauw', 'Christiaan van der Klaauw', false), ('chronoswiss', 'Chronoswiss', false), ('cimier', 'Cimier', false), ('circula', 'Circula', false),
  ('claude-bernard', 'Claude Bernard', false), ('clemence', 'Clemence', false), ('concord', 'Concord', false), ('coros', 'Coros', false),
  ('credor', 'Credor', false), ('cuervo-y-sobrinos', 'Cuervo y Sobrinos', false), ('cvstos', 'Cvstos', false), ('cwc', 'CWC', false),
  ('cyma', 'Cyma', false), ('damasko', 'Damasko', false), ('dan-henry', 'Dan Henry', false), ('daniel-roth', 'Daniel Roth', false),
  ('daniel-wellington', 'Daniel Wellington', false), ('davosa', 'Davosa', false), ('deep-blue', 'Deep Blue', false), ('dekla', 'Dekla', false),
  ('delma', 'Delma', false), ('depancel', 'Depancel', false), ('dewitt', 'DeWitt', false), ('diesel', 'Diesel', false),
  ('dior', 'Dior', false), ('direnzo', 'Direnzo', false), ('dodane', 'Dodane', false), ('eberhard', 'Eberhard & Co.', false),
  ('echo-neutra', 'Echo/Neutra', false), ('edox', 'Edox', false), ('elka', 'Elka', false), ('elliot-brown', 'Elliot Brown', false),
  ('enicar', 'Enicar', false), ('epos', 'Epos', false), ('farer', 'Farer', false), ('favre-leuba', 'Favre-Leuba', false),
  ('fears', 'Fears', false), ('formex', 'Formex', false), ('frederic-jouvenot', 'Frédéric Jouvenot', false), ('furlan-marri', 'Furlan Marri', false),
  ('gallet', 'Gallet', false), ('gavox', 'Gavox', false), ('gerald-charles', 'Gerald Charles', false), ('gerald-genta', 'Gérald Genta', false),
  ('gevril', 'Gevril', false), ('glycine', 'Glycine', false), ('google', 'Google', false), ('graham', 'Graham', false),
  ('greubel-forsey', 'Greubel Forsey', false), ('gronefeld', 'Grönefeld', false), ('gruen', 'Gruen', false), ('gub', 'GUB Glashütte', false),
  ('gucci', 'Gucci', false), ('guess', 'Guess', false), ('habring', 'Habring²', false), ('hajime-asaoka', 'Hajime Asaoka', false),
  ('hamtun', 'Hamtun', false), ('hanhart', 'Hanhart', false), ('harry-winston', 'Harry Winston', false), ('hautlence', 'Hautlence', false),
  ('helm', 'Helm', false), ('hemel', 'Hemel', false), ('henry-archer', 'Henry Archer', false), ('herbelin', 'Herbelin', false),
  ('heron', 'Héron', false), ('holthinrichs', 'Holthinrichs', false), ('huawei', 'Huawei', false), ('hyt', 'HYT', false),
  ('ice-watch', 'Ice-Watch', false), ('ikepod', 'Ikepod', false), ('ingersoll', 'Ingersoll', false), ('invicta', 'Invicta', false),
  ('iron-annie', 'Iron Annie', false), ('isotope', 'Isotope', false), ('jack-mason', 'Jack Mason', false), ('jacques-bianchi', 'Jacques Bianchi', false),
  ('jacques-lemans', 'Jacques Lemans', false), ('jaquet-droz', 'Jaquet Droz', false), ('jean-marcel', 'Jean Marcel', false), ('jeanrichard', 'JeanRichard', false),
  ('junkers', 'Junkers', false), ('juvenia', 'Juvenia', false), ('kienzle', 'Kienzle', false), ('kronaby', 'Kronaby', false),
  ('kudoke', 'Kudoke', false), ('kuoe', 'Kuoe', false), ('kurono', 'Kurono Tokyo', false), ('laco', 'Laco', false),
  ('lacoste', 'Lacoste', false), ('lemania', 'Lemania', false), ('locman', 'Locman', false), ('lorenz', 'Lorenz', false),
  ('lorier', 'Lorier', false), ('lorus', 'Lorus', false), ('louis-erard', 'Louis Erard', false), ('louis-moinet', 'Louis Moinet', false),
  ('lum-tec', 'Lüm-Tec', false), ('luminox', 'Luminox', false), ('magrette', 'Magrette', false), ('marathon', 'Marathon', false),
  ('marcello-c', 'Marcello C', false), ('march-lab', 'March LA.B', false), ('marvin', 'Marvin', false), ('mathey-tissot', 'Mathey-Tissot', false),
  ('maurice-de-mauriac', 'Maurice de Mauriac', false), ('meistersinger', 'MeisterSinger', false), ('melbourne', 'Melbourne Watch Company', false), ('merci', 'Merci', false),
  ('michael-kors', 'Michael Kors', false), ('micromilspec', 'Micromilspec', false), ('minerva', 'Minerva', false), ('minus-8', 'Minus-8', false),
  ('mk-ii', 'MK II', false), ('monta', 'Monta', false), ('moritz-grossmann', 'Moritz Grossmann', false), ('muhle-glashutte', 'Mühle-Glashütte', false),
  ('nautica', 'Nautica', false), ('nezumi', 'Nezumi', false), ('nivada', 'Nivada Grenchen', false), ('nixon', 'Nixon', false),
  ('nodus', 'Nodus', false), ('oak-oscar', 'Oak & Oscar', false), ('obris-morgan', 'Obris Morgan', false), ('ochs-junior', 'Ochs und Junior', false),
  ('ollech-wajs', 'Ollech & Wajs', false), ('ophion', 'Ophion', false), ('otsuka-lotec', 'Otsuka Lotec', false), ('out-of-order', 'Out of Order', false),
  ('pagani-design', 'Pagani Design', false), ('paul-picot', 'Paul Picot', false), ('paulin', 'Paulin', false), ('pequignet', 'Pequignet', false),
  ('perseo', 'Perseo', false), ('philip-watch', 'Philip Watch', false), ('phoibos', 'Phoibos', false), ('pierre-lannier', 'Pierre Lannier', false),
  ('polar', 'Polar', false), ('police', 'Police', false), ('poljot', 'Poljot', false), ('porsche-design', 'Porsche Design', false),
  ('prim', 'Prim', false), ('prometheus', 'Prometheus', false), ('pulsar', 'Pulsar', false), ('qlocktwo', 'Qlocktwo', false),
  ('raidillon', 'Raidillon', false), ('ralf-tech', 'Ralf Tech', false), ('ralph-lauren', 'Ralph Lauren', false), ('rebellion', 'Rebellion', false),
  ('rec', 'REC Watches', false), ('redux', 'Redux', false), ('ressence', 'Ressence', false), ('revue-thommen', 'Revue Thommen', false),
  ('roamer', 'Roamer', false), ('romain-jerome', 'Romain Jerome', false), ('rotary', 'Rotary', false), ('rsw', 'RSW', false),
  ('rze', 'RZE', false), ('samsung', 'Samsung', false), ('san-martin', 'San Martin', false), ('sandoz', 'Sandoz', false),
  ('schaumburg', 'Schaumburg', false), ('scurfa', 'Scurfa', false), ('sector', 'Sector', false), ('selten', 'Selten', false),
  ('serica', 'Serica', false), ('sevenfriday', 'Sevenfriday', false), ('shinola', 'Shinola', false), ('skagen', 'Skagen', false),
  ('smiths', 'Smiths', false), ('speake-marin', 'Speake Marin', false), ('spinnaker', 'Spinnaker', false), ('steinhart', 'Steinhart', false),
  ('stowa', 'Stowa', false), ('straton', 'Straton', false), ('straum', 'Straum', false), ('strela', 'Strela', false),
  ('stuhrling', 'Stührling', false), ('suunto', 'Suunto', false), ('swiss-military', 'Swiss Military Hanowa', false), ('tactical-frog', 'Tactical Frog', false),
  ('technomarine', 'TechnoMarine', false), ('tiffany', 'Tiffany & Co.', false), ('titan', 'Titan', false), ('tockr', 'Tockr', false),
  ('tommy-hilfiger', 'Tommy Hilfiger', false), ('traser', 'Traser', false), ('trilobe', 'Trilobe', false), ('triwa', 'Triwa', false),
  ('tutima', 'Tutima', false), ('tw-steel', 'TW Steel', false), ('typsim', 'Typsim', false), ('u-boat', 'U-Boat', false),
  ('unimatic', 'Unimatic', false), ('union-glashutte', 'Union Glashütte', false), ('urban-jurgensen', 'Urban Jürgensen', false), ('vaer', 'Vaer', false),
  ('van-der-bauwede', 'Van der Bauwede', false), ('vario', 'Vario', false), ('venezianico', 'Venezianico', false), ('venturo', 'Venturo', false),
  ('vero', 'Vero', false), ('versace', 'Versace', false), ('vincero', 'Vincero', false), ('visitor', 'Visitor', false),
  ('vulcain', 'Vulcain', false), ('waltham', 'Waltham', false), ('wancher', 'Wancher', false), ('wenger', 'Wenger', false),
  ('withings', 'Withings', false), ('wittnauer', 'Wittnauer', false), ('wolbrook', 'Wolbrook', false), ('xeric', 'Xeric', false),
  ('xiaomi', 'Xiaomi', false), ('zelos', 'Zelos', false), ('zeno', 'Zeno-Watch Basel', false), ('zeppelin', 'Zeppelin', false),
  ('zrc', 'ZRC', false)
on conflict (slug) do nothing;
create policy salon_ouvert on public.threads as restrictive for insert to authenticated with check (exists (select 1 from public.brands b where b.slug = brand and b.salon));

-- Accepter un salon peut ouvrir celui d'une marque déjà connue.
create or replace function private.open_salon(request uuid, title text) returns text language plpgsql security definer set search_path = '' as $$
declare n text; s text;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  select name into n from public.salon_requests where id = request;
  if n is null then raise exception 'demande introuvable'; end if;
  title := btrim(title);
  if char_length(title) not between 2 and 40 then raise exception 'nom invalide'; end if;
  s := btrim(regexp_replace(translate(lower(title), 'àáâãäåçèéêëìíîïñòóôõöøùúûüýÿ', 'aaaaaaceeeeiiiinoooooouuuuyy'), '[^a-z0-9]+', '-', 'g'), '-');
  if s = '' then raise exception 'nom invalide'; end if;
  s := coalesce((select slug from public.brands where not salon and lower(name) = lower(title)), s);
  update public.brands set salon = true where slug = s and not salon;
  if not found then insert into public.brands (slug, name) values (s, title); end if;
  insert into public.brand_follows (member, brand) select member, s from public.salon_requests where lower(btrim(name)) = lower(btrim(n)) on conflict do nothing;
  insert into public.notifications (member, actor, kind, brand) select member, auth.uid(), 'salon', s from public.salon_requests where lower(btrim(name)) = lower(btrim(n)) and member <> auth.uid();
  delete from public.salon_requests where lower(btrim(name)) = lower(btrim(n));
  return s;
end $$;
