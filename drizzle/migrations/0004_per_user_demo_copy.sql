CREATE OR REPLACE FUNCTION public.handle_new_user_business()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  src uuid := '11111111-1111-1111-1111-111111111111';
  nb uuid;
  sd uuid := '22222222-2222-2222-2222-222222222222';
  nd uuid;
BEGIN
  INSERT INTO public.businesses (name, tone, description, phone, owner_id)
  SELECT name, tone, description, phone, NEW.id FROM public.businesses WHERE id = src AND owner_id IS NULL
  RETURNING id INTO nb;
  IF nb IS NULL THEN
    INSERT INTO public.businesses (name, owner_id) VALUES ('Mi negocio', NEW.id);
    RETURN NEW;
  END IF;
  INSERT INTO public.products (business_id, name, price, description, active)
  SELECT nb, name, price, description, active FROM public.products WHERE business_id = src;
  CREATE TEMP TABLE IF NOT EXISTS _cmap (old_id uuid, new_id uuid) ON COMMIT DROP;
  DELETE FROM _cmap;
  WITH src_c AS (SELECT *, gen_random_uuid() AS nid FROM public.customers WHERE business_id = src),
  ins AS (
    INSERT INTO public.customers (id, business_id, name, phone, email, last_purchase, last_purchase_at, notes)
    SELECT nid, nb, name, phone, email, last_purchase, last_purchase_at, notes FROM src_c RETURNING id
  )
  INSERT INTO _cmap SELECT id, nid FROM src_c;
  INSERT INTO public.drops (business_id, week_of, title, offer_text, price, status, insight)
  SELECT nb, week_of, title, offer_text, price, status, insight FROM public.drops WHERE id = sd AND business_id = src
  RETURNING id INTO nd;
  IF nd IS NOT NULL THEN
    INSERT INTO public.drop_targets (drop_id, customer_id, message, sms_status, call_status)
    SELECT nd, m.new_id, t.message, t.sms_status, t.call_status
    FROM public.drop_targets t JOIN _cmap m ON m.old_id = t.customer_id WHERE t.drop_id = sd;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_business() FROM public, anon, authenticated;