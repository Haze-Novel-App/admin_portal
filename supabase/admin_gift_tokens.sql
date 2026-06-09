CREATE TABLE IF NOT EXISTS admin_token_gifts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reader_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  gifted_by UUID NOT NULL REFERENCES profiles(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE admin_token_gifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin only insert"
  ON admin_token_gifts FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE OR REPLACE FUNCTION gift_tokens_to_reader(
  p_reader_id UUID,
  p_admin_id UUID,
  p_amount INTEGER,
  p_reason TEXT DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE profiles
  SET wallet_balance = COALESCE(wallet_balance, 0) + p_amount,
      tokens = COALESCE(tokens, 0) + p_amount
  WHERE id = p_reader_id;

  INSERT INTO admin_token_gifts (reader_id, gifted_by, amount, reason)
  VALUES (p_reader_id, p_admin_id, p_amount, p_reason);
END;
$$;
