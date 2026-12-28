INSERT INTO categories (name) VALUES
  ('Cartes à collectionner'),
  ('Figurines'),
  ('Vinyles'),
  ('Jouets anciens'),
  ('Timbres')
ON CONFLICT (name) DO NOTHING;
