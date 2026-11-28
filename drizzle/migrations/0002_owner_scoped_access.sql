ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS owner_id uuid;
CREATE INDEX IF NOT EXISTS businesses_owner_id_idx ON public.businesses (owner_id);
CREATE INDEX IF NOT EXISTS products_business_id_idx ON public.products (business_id);
CREATE INDEX IF NOT EXISTS customers_business_id_idx ON public.customers (business_id);
CREATE INDEX IF NOT EXISTS drops_business_id_idx ON public.drops (business_id);
CREATE INDEX IF NOT EXISTS orders_business_id_idx ON public.orders (business_id);
CREATE INDEX IF NOT EXISTS drop_targets_drop_id_idx ON public.drop_targets (drop_id);

CREATE OR REPLACE FUNCTION public.handle_new_user_business()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b uuid;
BEGIN
  SELECT id INTO b FROM public.businesses WHERE owner_id IS NULL ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF b IS NOT NULL THEN
    UPDATE public.businesses SET owner_id = NEW.id WHERE id = b;
  ELSE
    INSERT INTO public.businesses (name, owner_id) VALUES ('Mi negocio', NEW.id);
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_business() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS on_auth_user_created_business ON auth.users;
CREATE TRIGGER on_auth_user_created_business AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_business();

DROP POLICY IF EXISTS demo_all ON public.businesses;
DROP POLICY IF EXISTS demo_all ON public.products;
DROP POLICY IF EXISTS demo_all ON public.customers;
DROP POLICY IF EXISTS demo_all ON public.drops;
DROP POLICY IF EXISTS demo_all ON public.drop_targets;
DROP POLICY IF EXISTS demo_all ON public.orders;
REVOKE ALL ON public.businesses, public.products, public.customers, public.drops, public.drop_targets, public.orders FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.businesses, public.products, public.customers, public.drops, public.drop_targets, public.orders TO authenticated;
GRANT ALL ON public.businesses, public.products, public.customers, public.drops, public.drop_targets, public.orders TO service_role;

CREATE POLICY owner_select ON public.businesses FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY owner_update ON public.businesses FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));

CREATE POLICY owner_all ON public.products FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())));
CREATE POLICY owner_all ON public.customers FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())));
CREATE POLICY owner_all ON public.drops FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())));
CREATE POLICY owner_all ON public.orders FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid())));
CREATE POLICY owner_all ON public.drop_targets FOR ALL TO authenticated
  USING (drop_id IN (SELECT d.id FROM public.drops d WHERE d.business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid()))))
  WITH CHECK (drop_id IN (SELECT d.id FROM public.drops d WHERE d.business_id IN (SELECT id FROM public.businesses WHERE owner_id = (select auth.uid()))));

DROP POLICY IF EXISTS demo_menu_read ON storage.objects;
DROP POLICY IF EXISTS demo_menu_upload ON storage.objects;
CREATE POLICY menus_owner_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'menus' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.businesses WHERE owner_id = (select auth.uid())));
CREATE POLICY menus_owner_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'menus' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.businesses WHERE owner_id = (select auth.uid())));
CREATE POLICY menus_owner_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'menus' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.businesses WHERE owner_id = (select auth.uid())));
CREATE POLICY menus_owner_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'menus' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.businesses WHERE owner_id = (select auth.uid())));