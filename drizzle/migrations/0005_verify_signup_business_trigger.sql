DO $verify$
DECLARE
  first_owner uuid := gen_random_uuid();
  second_owner uuid := gen_random_uuid();
  first_business uuid;
  second_business uuid;
  accounts_before bigint;
  src uuid := '11111111-1111-1111-1111-111111111111';
  sd uuid := '22222222-2222-2222-2222-222222222222';
BEGIN
  SELECT count(*) INTO accounts_before FROM auth.users;
  BEGIN
    CREATE TEMP TABLE _signup_trigger_probe (id uuid NOT NULL) ON COMMIT DROP;
    CREATE TRIGGER signup_probe AFTER INSERT ON _signup_trigger_probe
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_business();
    INSERT INTO _signup_trigger_probe VALUES (first_owner), (second_owner);
    SELECT id INTO STRICT first_business FROM public.businesses WHERE owner_id = first_owner;
    SELECT id INTO STRICT second_business FROM public.businesses WHERE owner_id = second_owner;
    IF first_business = second_business OR first_business = src OR second_business = src THEN
      RAISE EXCEPTION 'Signup must create independent businesses';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = src AND owner_id IS NULL) THEN
      RAISE EXCEPTION 'Signup must not claim the shared demo';
    END IF;
    IF (SELECT count(*) FROM public.products WHERE business_id = first_business) <> 3
       OR (SELECT count(*) FROM public.products WHERE business_id = second_business) <> 3
       OR (SELECT count(*) FROM public.customers WHERE business_id = first_business) <> 3
       OR (SELECT count(*) FROM public.customers WHERE business_id = second_business) <> 3 THEN
      RAISE EXCEPTION 'Signup demo products or customers missing';
    END IF;
    IF (SELECT count(*) FROM public.drops WHERE business_id IN (first_business, second_business)) <> 2
       OR (SELECT count(*) FROM public.drop_targets t JOIN public.drops d ON d.id=t.drop_id WHERE d.business_id IN (first_business, second_business)) <> 6 THEN
      RAISE EXCEPTION 'Signup demo drops or targets missing';
    END IF;
    IF EXISTS (SELECT 1 FROM public.drop_targets t JOIN public.drops d ON d.id=t.drop_id JOIN public.customers c ON c.id=t.customer_id WHERE d.business_id IN (first_business, second_business) AND d.business_id <> c.business_id) THEN
      RAISE EXCEPTION 'Signup target linked to another business';
    END IF;
    IF (SELECT count(*) FROM auth.users) <> accounts_before THEN
      RAISE EXCEPTION 'Probe must never create Auth accounts';
    END IF;
    RAISE EXCEPTION USING ERRCODE = 'ZX001', MESSAGE = 'Verified; discard all probe writes';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    NULL;
  END;
  IF EXISTS (SELECT 1 FROM public.businesses WHERE owner_id IN (first_owner, second_owner)) THEN
    RAISE EXCEPTION 'Probe writes were not discarded';
  END IF;
END $verify$;