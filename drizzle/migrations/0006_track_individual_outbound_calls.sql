ALTER TABLE public.drop_targets
  ADD COLUMN IF NOT EXISTS call_error text,
  ADD COLUMN IF NOT EXISTS call_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS call_consent_at timestamptz;

COMMENT ON COLUMN public.drop_targets.call_error IS 'Sanitized provider or confirmation error for the latest individual outbound call attempt.';
COMMENT ON COLUMN public.drop_targets.call_requested_at IS 'Timestamp of the latest atomic outbound call reservation.';
COMMENT ON COLUMN public.drop_targets.call_consent_at IS 'Timestamp when the business owner confirmed the customer consented to the individual call.';