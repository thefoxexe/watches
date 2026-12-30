-- Le prix commence à 1, pour les annonces comme pour les offres.
alter table public.listings drop constraint listings_price_check, add constraint listings_price_check check (price between 1 and 500000);
alter table public.market_offers drop constraint market_offers_amount_check, add constraint market_offers_amount_check check (amount between 1 and 500000);
