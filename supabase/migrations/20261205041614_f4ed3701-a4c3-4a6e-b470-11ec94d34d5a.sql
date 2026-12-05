ALTER TABLE public.booking_transactions
  ADD COLUMN IF NOT EXISTS coc_upi_amount numeric NOT NULL DEFAULT 0;

UPDATE public.booking_transactions
SET coc_upi_amount = upi_amount
WHERE upi_provider = 'coc_upi'
  AND coc_upi_amount = 0;

COMMENT ON COLUMN public.booking_transactions.coc_upi_amount IS 'Portion of upi_amount received through the COC UPI ID.';