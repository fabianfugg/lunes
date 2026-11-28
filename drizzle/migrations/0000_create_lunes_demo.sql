CREATE TABLE public.businesses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL DEFAULT '', tone text DEFAULT 'cercano', description text DEFAULT '', phone text DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.products (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE, name text NOT NULL DEFAULT '', price numeric NOT NULL DEFAULT 0, description text DEFAULT '', active bool NOT NULL DEFAULT true);
CREATE TABLE public.customers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE, name text NOT NULL DEFAULT '', phone text DEFAULT '', email text, last_purchase text, last_purchase_at timestamptz, notes text);
CREATE TABLE public.drops (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE, week_of date, title text, offer_text text, price numeric, product_ids uuid[] DEFAULT '{}', status text NOT NULL DEFAULT 'draft', insight text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.drop_targets (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), drop_id uuid NOT NULL REFERENCES public.drops(id) ON DELETE CASCADE, customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE, message text, sms_status text, call_status text, conversation_id text, outcome text);
CREATE TABLE public.orders (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE, customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL, drop_id uuid REFERENCES public.drops(id) ON DELETE SET NULL, items jsonb DEFAULT '[]', total numeric NOT NULL DEFAULT 0, status text NOT NULL DEFAULT 'pendiente', payment_link text, channel text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ON public.products(business_id); CREATE INDEX ON public.customers(business_id); CREATE INDEX ON public.drops(business_id); CREATE INDEX ON public.drop_targets(drop_id); CREATE INDEX ON public.drop_targets(customer_id); CREATE INDEX ON public.orders(business_id, created_at desc); CREATE INDEX ON public.orders(customer_id); CREATE INDEX ON public.orders(drop_id);
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['businesses','products','customers','drops','drop_targets','orders'] LOOP
EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO anon, authenticated', t);
EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
EXECUTE format('CREATE POLICY "demo_all" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)', t);
END LOOP; END $$;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.drop_targets;
INSERT INTO public.businesses (id,name,tone,description,phone) VALUES ('11111111-1111-1111-1111-111111111111','Panadería La Espiga','cercano','Pan dulce artesanal y café de olla en la colonia Roma.','5512345678');
INSERT INTO public.products (business_id,name,price,description) VALUES
('11111111-1111-1111-1111-111111111111','Concha de vainilla',18,'Recién horneada cada mañana'),
('11111111-1111-1111-1111-111111111111','Rosca de canela',65,'Para compartir en familia'),
('11111111-1111-1111-1111-111111111111','Café de olla 1L',85,'Con piloncillo y canela');
INSERT INTO public.customers (business_id,name,phone,last_purchase,last_purchase_at) VALUES
('11111111-1111-1111-1111-111111111111','María López','5511112222','Rosca de canela',now()-interval '9 days'),
('11111111-1111-1111-1111-111111111111','Jorge Ramírez','5533334444','Café de olla 1L',now()-interval '15 days'),
('11111111-1111-1111-1111-111111111111','Ana Torres','5555556666','6 conchas',now()-interval '4 days');