-- Marketplace : jouer une vente entière tout seul. En mode test, l'autre personne répond, paie, envoie, et le temps avance.
-- Chaque geste passe par les mêmes fonctions qu'une vraie vente. Rien de tout cela ne marche une fois Stripe relié.
create function private.demo(who uuid) returns boolean language sql immutable set search_path = '' as $$ select coalesce(who between '00000000-0000-4000-8000-100000000000' and '00000000-0000-4000-8000-1000000000ff', false) $$;
create or replace function private.market_in() returns boolean language sql stable security definer set search_path = '' as $$
  select s.phase = 'ouvert' or private.is_team() or exists (select 1 from public.market_testers where member = auth.uid())
    or (s.phase = 'fondateurs' and exists (select 1 from public.profiles where id = auth.uid() and num <= 100)) or (s.pay = 'essai' and private.demo(auth.uid())) from public.market_settings s $$;
-- Une annonce d'essai peut montrer une photo du site au lieu d'une photo déposée.
create function private.slides_demo(list jsonb) returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(list) = 'array' and jsonb_array_length(list) between 1 and 10 and not exists (select 1 from jsonb_array_elements(list) e where jsonb_typeof(e) <> 'object' or coalesce(e ->> 'p', '') !~ '^montres/[a-z0-9-]+\.jpg$' or jsonb_typeof(e -> 'w') is distinct from 'number' or jsonb_typeof(e -> 'h') is distinct from 'number') $$;
do $$ declare c text; begin
  select conname into strict c from pg_constraint where conrelid = 'public.listings'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%slides_ok%';
  execute format('alter table public.listings drop constraint %I', c);
end $$;
alter table public.listings add constraint photos_ok check (jsonb_array_length(photos) > 0 and (private.slides_ok(photos, seller, 10) or (test and private.slides_demo(photos))));

create function private.market_ad(who uuid, b text, m text, y int, s text, p int, pic text, bx boolean, pap boolean, abr boolean, plc text, t text, ago_ interval) returns uuid language sql security definer set search_path = '' as $$
  insert into public.listings (seller, brand, model, year, state, price, photos, box, papers, abroad, place, body, test, created_at)
  select who, b, m, y, s, p, jsonb_build_array(jsonb_build_object('p', 'montres/' || pic || '.jpg', 'w', 1000, 'h', 1000)), bx, pap, abr, plc, t, true, now() - ago_
  where exists (select 1 from public.profiles where id = who) and exists (select 1 from public.brands where slug = b) returning id $$;
create function private.market_seed() returns void language plpgsql security definer set search_path = '' as $$
declare d text := '00000000-0000-4000-8000-10000000000';
begin
  perform private.market_ad((d || '1')::uuid, 'rolex', 'Submariner Date', 2019, 'excellent', 10900, 'submariner', true, true, true, 'Genève', 'Portée le week-end, jamais polie. Toute petite trace sur le fermoir.', interval '3 hours');
  perform private.market_ad((d || '4')::uuid, 'omega', 'Speedmaster Professional', 2016, 'tres-bon', 4650, 'speedmaster-noire', true, true, false, 'Fribourg', 'Révisée en 2024, facture dans la boîte. Verre hésalite repoli.', interval '9 hours');
  perform private.market_ad((d || '2')::uuid, 'grand-seiko', 'Heritage', 2021, 'excellent', 3900, 'grand-seiko', true, true, true, 'Lugano', 'Cadran clair, difficile à photographier tellement il change avec la lumière.', interval '1 day');
  perform private.market_ad((d || '3')::uuid, 'nomos-glashutte', 'Club Campus', 2022, 'excellent', 1150, 'nomos', true, true, true, 'Zurich', 'Cadran bleu, petite seconde orange. Je la vends parce que je porte toujours la même autre montre.', interval '2 days');
  perform private.market_ad((d || '6')::uuid, 'tudor', 'Pelagos', 2018, 'bon', 2950, 'tudor-pelagos', false, true, false, 'Lyon', 'La bleue, en titane. Elle a plongé, elle a vécu, tout fonctionne parfaitement.', interval '3 days');
  perform private.market_ad((d || '7')::uuid, 'seiko', 'SKX007', 2013, 'bon', 380, 'seiko-skx', false, false, true, 'Brest', 'Bracelet Jubilé d’origine. Avance de six secondes par jour.', interval '4 days');
  perform private.market_ad((d || '5')::uuid, 'jaeger-lecoultre', 'Reverso', 1996, 'tres-bon', 5200, 'reverso', true, false, true, 'Lausanne', 'Achetée d’occasion il y a dix ans. Bracelet changé cet automne.', interval '5 days');
  perform private.market_ad((d || '1')::uuid, 'breitling', 'Superocean Heritage Chronographe', 2015, 'tres-bon', 3400, 'superocean', true, true, false, 'Genève', 'Belle présence au poignet. Quelques micro-rayures sur la boucle.', interval '6 days');
  perform private.market_ad((d || '3')::uuid, 'tissot', 'Tradition Chronographe', 2020, 'excellent', 290, 'tissot', true, true, true, 'Zurich', 'Cadeau peu porté, pile changée en novembre.', interval '7 days');
  perform private.market_ad((d || '2')::uuid, 'longines', 'HydroConquest', 2017, 'tres-bon', 690, 'longines', false, true, true, 'Lugano', 'Trois maillons en plus. Aiguilles et lunette impeccables.', interval '8 days');
  perform private.market_ad((d || '4')::uuid, 'hamilton', 'Vintage à remontage manuel', 1965, 'a-reviser', 240, 'hamilton', false, false, true, 'Fribourg', 'Elle marche mais s’arrête la nuit : à réviser. Prix en conséquence.', interval '10 days');
  perform private.market_ad((d || '7')::uuid, 'casio', 'G-Shock GA-2100', 2023, 'neuve', 85, 'g-shock-2100', true, true, true, 'Brest', 'Reçue en double, jamais portée.', interval '12 days');
end $$;
-- Tout effacer, puis reposer les annonces de démonstration.
create function public.market_reset() returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if; if not private.market_test() then raise exception 'marche_etat'; end if;
  delete from public.market_orders where test; delete from public.listings where test; perform private.market_seed();
end $$;

-- L'autre personne --------------------------------------------------------
-- Prendre sa place le temps d'un geste, puis la rendre.
create function private.act_as(who uuid) returns void language sql security definer set search_path = '' as $$
  select set_config('request.jwt.claim.sub', who::text, true), set_config('request.jwt.claims', jsonb_build_object('sub', who, 'role', 'authenticated')::text, true) $$;
create function private.market_words(t text, x public.listings, buying boolean) returns text language sql immutable set search_path = '' as $$
  select case
    when buying then case when t ~* '(photo|voici|facture)' then 'Merci, c’est très clair. Je regarde et je vous fais une offre.' when t ~* '(offre|prix|chf)' then 'Je comprends. Je vous fais une proposition juste en dessous.' when t ~* '(bonjour|salut|merci)' then 'Bonjour, merci d’avoir répondu si vite. Elle garde bien l’heure ?' else 'D’accord, merci pour la précision.' end
    when t ~* '(révis|revis|entretien|service|facture)' then case when x.state = 'a-reviser' then 'Non, elle est à réviser. C’est compté dans le prix.' else 'Oui, tout est à jour. Je mets la facture dans le colis.' end
    when t ~* '(photo|fond|dos|image)' then 'Bien sûr. Je vous la prends demain matin, à la lumière du jour.'
    when t ~* '(bo[iî]te|papier|carte|certificat)' then case when x.box and x.papers then 'J’ai la boîte et les papiers, tout part avec.' when x.papers then 'J’ai les papiers, mais plus la boîte.' when x.box then 'J’ai la boîte, mais pas les papiers.' else 'Non, ni boîte ni papiers. Le prix en tient compte.' end
    when t ~* '(prix|offre|dernier|négo|nego|chf|baisse)' then 'Le prix peut bouger un peu. Faites-moi une offre avec le bouton, je vous réponds tout de suite.'
    when t ~* '(main propre|rencontr|virement|cash|whatsapp|téléphone)' then 'Je préfère rester sur 10-10 : on est protégés tous les deux.'
    when t ~* '(envoi|envoy|livr|poste|colis)' then 'Je l’envoie en recommandé avec assurance, le lendemain du paiement.'
    when t ~* '(dispo|vendre|toujours)' then 'Oui, elle est toujours disponible.'
    when t ~* '(rayure|état|etat|défaut|defaut|choc)' then 'Elle est comme sur les photos. Rien de caché, posez-moi toutes vos questions.'
    when t ~* '(heure|avance|retard|précis)' then 'Oui, je l’ai comparée toute la semaine : quelques secondes par jour.'
    when t ~* '(bonjour|salut|hello)' then 'Bonjour ! Oui, elle est disponible. Que voulez-vous savoir ?' else 'Bonne question. Je vérifie et je vous redis ça ce soir.' end $$;

-- « what » : le geste. « id » : une annonce, une conversation ou une commande selon le geste. Rend la conversation ou la commande touchée.
create function public.market_play(what text, id uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need(); was text := current_setting('request.jwt.claims', true); sub text := current_setting('request.jwt.claim.sub', true);
  x public.listings; c public.market_chats; o public.market_orders; f public.market_offers; m public.market_messages; who uuid; buying boolean; n int; r uuid := id;
begin
  if not private.market_test() then raise exception 'marche_etat'; end if;
  if what in ('question', 'offre', 'achat') then -- un acheteur s'intéresse à mon annonce
    select * into x from public.listings l where l.id = $2 and l.seller = me and l.test; 
    if x.id is null then select l.* into x from public.listings l join public.market_chats k on k.listing = l.id where k.id = $2 and k.seller = me and l.test; select k.buyer into who from public.market_chats k where k.id = $2; end if;
    if x.id is null then raise exception 'marche_etat'; end if; if x.status <> 'active' then raise exception 'marche_pris'; end if;
    if who is not null and not private.demo(who) then raise exception 'marche_etat'; end if;
    who := coalesce(who, (select k.buyer from public.market_chats k where k.listing = x.id and private.demo(k.buyer) order by k.last_at desc limit 1),
      (select p.id from public.profiles p where private.demo(p.id) and not private.apart(p.id, me) order by md5(p.id::text || x.id::text) limit 1));
    if who is null then raise exception 'marche_etat'; end if;
    perform private.act_as(who); r := public.market_ask(x.id);
    if what = 'question' then perform public.market_say(r, 'Bonjour, elle est toujours disponible ? Elle me plaît beaucoup.');
    elsif what = 'offre' then perform public.market_offer(r, greatest(20, case when x.price >= 500 then (round(x.price * .92 / 10) * 10)::int else round(x.price * .92)::int end));
    else r := public.market_buy(x.id, '{"name":"Camille Rochat","street":"Rue du Simplon 12","zip":"1006","city":"Lausanne","country":"CH"}'); perform public.market_pay_test(r); end if;
  elsif what = 'repond' then -- il répond au dernier message ou à l'offre
    select * into c from public.market_chats k where k.id = $2 and me in (k.buyer, k.seller); who := case when me = c.buyer then c.seller else c.buyer end; buying := me = c.seller;
    if c.id is null or not private.demo(who) then raise exception 'marche_etat'; end if; select * into x from public.listings l where l.id = c.listing;
    select * into m from public.market_messages k where k.chat = c.id and k.kind <> 'fait' order by k.id desc limit 1; if m.author is distinct from me then return r; end if;
    perform private.act_as(who); select * into f from public.market_offers k where k.chat = c.id and k.author = me and k.status = 'ouverte' and k.ends_at > now();
    if m.kind = 'offre' then
      if f.id is null or x.status <> 'active' then null;
      elsif (buying and f.amount <= x.price) or (not buying and f.amount >= x.price * .93) then perform public.market_answer(f.id, true); perform public.market_say(c.id, case when buying then 'Ça me va. Je passe au paiement.' else 'D’accord pour ce prix. Vous pouvez payer, je prépare le colis.' end);
      elsif not buying and f.amount >= x.price * .78 then n := (f.amount + x.price) / 2; if x.price >= 500 then n := (n / 10) * 10; end if; perform public.market_offer(c.id, n);
      else perform public.market_answer(f.id, false); perform public.market_say(c.id, case when buying then 'C’est au-dessus du prix affiché, je préfère passer.' else 'C’est trop bas pour moi, désolé.' end); end if;
    else perform public.market_say(c.id, case when m.kind = 'photo' then 'Merci pour la photo, on voit bien les détails.' else private.market_words(m.body, x, buying) end); end if;
  else -- la suite de la commande
    select * into o from public.market_orders k where k.id = $2 and k.test and me in (k.buyer, k.seller); if o.id is null then raise exception 'marche_etat'; end if;
    who := case when me = o.buyer then o.seller else o.buyer end;
    if what = 'temps' then
      update public.market_orders k set pay_by = case when status = 'a_payer' then now() - interval '1 second' else pay_by end, ship_by = case when status = 'payee' then now() - interval '1 second' else ship_by end, confirm_by = case when status = 'envoyee' then now() - interval '1 second' else confirm_by end where k.id = o.id and status in ('a_payer', 'payee', 'envoyee');
      if not found then raise exception 'marche_etat'; end if; perform private.market_tick();
    else
      if not private.demo(who) then raise exception 'marche_etat'; end if; perform private.act_as(who);
      case what when 'paie' then perform public.market_pay_test(o.id);
        when 'envoie' then perform public.market_ship(o.id, 'La Poste', '99.60.' || lpad((floor(random() * 1e6))::int::text, 6, '0') || '.' || lpad((floor(random() * 1e8))::int::text, 8, '0'));
        when 'valide' then perform public.market_receive(o.id);
        when 'probleme' then perform public.market_problem(o.id, 'Le verre a une rayure profonde à 4 h qui n’est pas sur les photos.');
        else raise exception 'marche_etat'; end case;
    end if;
  end if;
  perform set_config('request.jwt.claims', coalesce(was, ''), true), set_config('request.jwt.claim.sub', coalesce(sub, ''), true); return r;
end $$;
-- Mettre en vente une montre d'exemple, sans avoir à la photographier.
create function public.market_sample() returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need();
begin
  if not private.market_test() then raise exception 'marche_etat'; end if;
  if (select count(*) from public.listings where seller = me and created_at > now() - interval '1 hour') >= 20 then raise exception 'trop_rapide'; end if;
  return private.market_ad(me, 'omega', 'Seamaster Planet Ocean Chronographe', 2014, 'tres-bon', 3600, 'planet-ocean-chrono', true, true, true, 'Lausanne', 'Révisée l’an dernier. Bracelet acier complet, une petite trace sur la lunette.', interval '0');
end $$;
select private.market_seed();
revoke execute on function private.demo(uuid), private.slides_demo(jsonb), private.market_ad(uuid, text, text, int, text, int, text, boolean, boolean, boolean, text, text, interval), private.market_seed(), private.act_as(uuid), private.market_words(text, public.listings, boolean), public.market_reset(), public.market_play(text, uuid), public.market_sample() from public, anon, authenticated;
grant execute on function private.slides_demo(jsonb), public.market_reset(), public.market_play(text, uuid), public.market_sample() to authenticated;
