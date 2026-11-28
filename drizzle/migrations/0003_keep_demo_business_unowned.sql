CREATE OR REPLACE FUNCTION public.handle_new_user_business()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.businesses (name, owner_id) VALUES ('Mi negocio', NEW.id);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_business() FROM public, anon, authenticated;