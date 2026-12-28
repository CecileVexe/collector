CREATE TABLE processed_events (
  event_id uuid PRIMARY KEY,
  processed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE article_prices (
  article_id uuid PRIMARY KEY,
  seller_id text NOT NULL,
  category_id uuid NOT NULL,
  price integer NOT NULL CHECK (price > 0),
  updated_at timestamptz NOT NULL
);

CREATE INDEX article_prices_category_idx ON article_prices (category_id);

CREATE TABLE price_changes (
  id bigserial PRIMARY KEY,
  article_id uuid NOT NULL,
  changed_at timestamptz NOT NULL
);

CREATE INDEX price_changes_article_idx ON price_changes (article_id, changed_at);

CREATE TABLE alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  article_id uuid NOT NULL,
  seller_id text NOT NULL,
  category_id uuid NOT NULL,
  rule text NOT NULL CHECK (rule IN ('VARIATION_BRUTALE', 'PRIX_ANORMAL', 'CHANGEMENTS_REPETES')),
  details jsonb NOT NULL,
  status text NOT NULL DEFAULT 'OUVERTE' CHECK (status IN ('OUVERTE', 'TRAITEE')),
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz,
  handled_by text,
  UNIQUE (event_id, rule)
);

CREATE INDEX alerts_status_idx ON alerts (status, created_at DESC);
