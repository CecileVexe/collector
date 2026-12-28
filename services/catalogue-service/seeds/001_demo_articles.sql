WITH data (id, title, description, price, seller_id, category) AS (
  VALUES
    ('c0000000-0000-4000-8000-000000000001'::uuid, 'Carte Dracaufeu holographique', 'Édition 1999, très bon état', 4000, 'a11ce000-0000-4000-8000-000000000001', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000002'::uuid, 'Carte Mewtwo promotionnelle', 'Carte promo, sous protection', 3000, 'b0b00000-0000-4000-8000-000000000002', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000003'::uuid, 'Lot de cartes Magic', 'Une centaine de cartes des années 1990', 6000, 'a11ce000-0000-4000-8000-000000000001', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000004'::uuid, 'Carte Dragon Blanc aux Yeux Bleus', 'Première édition française', 3500, 'a11ce000-0000-4000-8000-000000000001', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000005'::uuid, 'Carte Pikachu édition rouge', 'Coins légèrement usés', 2500, 'b0b00000-0000-4000-8000-000000000002', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000006'::uuid, 'Booster scellé Set de base', 'Jamais ouvert', 5500, 'b0b00000-0000-4000-8000-000000000002', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000007'::uuid, 'Figurine Star Wars 1978', 'Dark Vador, figurine d’origine', 12000, 'a11ce000-0000-4000-8000-000000000001', 'Figurines'),
    ('c0000000-0000-4000-8000-000000000008'::uuid, 'Figurine robot japonais années 1970', 'Métal moulé, boîte d’origine', 8500, 'b0b00000-0000-4000-8000-000000000002', 'Figurines'),
    ('c0000000-0000-4000-8000-000000000009'::uuid, 'Vinyle des Beatles, pressage original', 'Pochette en bon état', 15000, 'b0b00000-0000-4000-8000-000000000002', 'Vinyles'),
    ('c0000000-0000-4000-8000-000000000010'::uuid, 'Vinyle électro français 1997', 'Double album, première édition', 9000, 'a11ce000-0000-4000-8000-000000000001', 'Vinyles'),
    ('c0000000-0000-4000-8000-000000000011'::uuid, 'Train électrique 1950', 'Locomotive et trois wagons', 22000, 'b0b00000-0000-4000-8000-000000000002', 'Jouets anciens'),
    ('c0000000-0000-4000-8000-000000000012'::uuid, 'Timbre Cérès 1849', 'Oblitéré, belles marges', 30000, 'a11ce000-0000-4000-8000-000000000001', 'Timbres'),
    ('c0000000-0000-4000-8000-000000000013'::uuid, 'Carte Ronflex édition Jungle', 'Version holographique', 2800, 'b0b00000-0000-4000-8000-000000000002', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000014'::uuid, 'Carte Mox Sapphire (réimpression)', 'Bord noir, encadrée', 4500, 'a11ce000-0000-4000-8000-000000000001', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000015'::uuid, 'Classeur de cartes de football 1998', 'Environ 200 cartes', 3200, 'b0b00000-0000-4000-8000-000000000002', 'Cartes à collectionner'),
    ('c0000000-0000-4000-8000-000000000016'::uuid, 'Figurine de super-héros articulée 1985', 'Complète avec accessoires', 6500, 'a11ce000-0000-4000-8000-000000000001', 'Figurines'),
    ('c0000000-0000-4000-8000-000000000017'::uuid, 'Figurine de chevalier en plomb', 'Peinte à la main, années 1950', 4000, 'b0b00000-0000-4000-8000-000000000002', 'Figurines'),
    ('c0000000-0000-4000-8000-000000000018'::uuid, 'Figurine de jeu vidéo édition collector', 'Boîte numérotée', 9500, 'a11ce000-0000-4000-8000-000000000001', 'Figurines'),
    ('c0000000-0000-4000-8000-000000000019'::uuid, 'Lot de soldats de plomb', 'Douze pièces, cavalerie napoléonienne', 7500, 'b0b00000-0000-4000-8000-000000000002', 'Figurines'),
    ('c0000000-0000-4000-8000-000000000020'::uuid, 'Figurine de dinosaure vintage', 'Plastique, années 1980', 3000, 'a11ce000-0000-4000-8000-000000000001', 'Figurines'),
    ('c0000000-0000-4000-8000-000000000021'::uuid, 'Vinyle jazz Blue Note années 1960', 'Pressage américain', 11000, 'a11ce000-0000-4000-8000-000000000001', 'Vinyles'),
    ('c0000000-0000-4000-8000-000000000022'::uuid, 'Vinyle bande originale de film culte', 'Édition limitée, vinyle coloré', 4500, 'b0b00000-0000-4000-8000-000000000002', 'Vinyles'),
    ('c0000000-0000-4000-8000-000000000023'::uuid, 'Coffret vinyle de chanson française', 'Trois disques, livret inclus', 7000, 'a11ce000-0000-4000-8000-000000000001', 'Vinyles'),
    ('c0000000-0000-4000-8000-000000000024'::uuid, 'Vinyle rock progressif 1973', 'Pochette ouvrante', 8000, 'b0b00000-0000-4000-8000-000000000002', 'Vinyles'),
    ('c0000000-0000-4000-8000-000000000025'::uuid, 'Maxi 45 tours disco 1978', 'Très bon état', 2500, 'a11ce000-0000-4000-8000-000000000001', 'Vinyles'),
    ('c0000000-0000-4000-8000-000000000026'::uuid, 'Voiture miniature en métal 1965', 'Boîte d’origine', 6000, 'a11ce000-0000-4000-8000-000000000001', 'Jouets anciens'),
    ('c0000000-0000-4000-8000-000000000027'::uuid, 'Poupée en porcelaine début du siècle', 'Vêtements d’époque', 18000, 'b0b00000-0000-4000-8000-000000000002', 'Jouets anciens'),
    ('c0000000-0000-4000-8000-000000000028'::uuid, 'Jeu de construction en métal', 'Boîte numéro 5, complète', 9000, 'a11ce000-0000-4000-8000-000000000001', 'Jouets anciens'),
    ('c0000000-0000-4000-8000-000000000029'::uuid, 'Toupie en tôle lithographiée', 'Années 1930, fonctionne', 3500, 'b0b00000-0000-4000-8000-000000000002', 'Jouets anciens'),
    ('c0000000-0000-4000-8000-000000000030'::uuid, 'Console de jeux 8 bits en boîte', 'Avec deux manettes', 12000, 'a11ce000-0000-4000-8000-000000000001', 'Jouets anciens'),
    ('c0000000-0000-4000-8000-000000000031'::uuid, 'Carnet Marianne 1960', 'Neuf, non plié', 4500, 'b0b00000-0000-4000-8000-000000000002', 'Timbres'),
    ('c0000000-0000-4000-8000-000000000032'::uuid, 'Lot de timbres coloniaux', 'Environ 150 timbres', 6000, 'a11ce000-0000-4000-8000-000000000001', 'Timbres'),
    ('c0000000-0000-4000-8000-000000000033'::uuid, 'Timbre aérien 1930', 'Oblitération premier vol', 15000, 'b0b00000-0000-4000-8000-000000000002', 'Timbres'),
    ('c0000000-0000-4000-8000-000000000034'::uuid, 'Bloc-feuillet philatélique 1964', 'Neuf avec gomme', 8000, 'a11ce000-0000-4000-8000-000000000001', 'Timbres'),
    ('c0000000-0000-4000-8000-000000000035'::uuid, 'Enveloppe premier jour 1950', 'Cachet illustré', 2000, 'b0b00000-0000-4000-8000-000000000002', 'Timbres')
),
inserted AS (
  INSERT INTO articles (id, title, description, price, seller_id, category_id)
  SELECT data.id, data.title, data.description, data.price, data.seller_id, categories.id
  FROM data
  JOIN categories ON categories.name = data.category
  ON CONFLICT (id) DO NOTHING
  RETURNING id, seller_id, category_id, price, gen_random_uuid() AS event_id
)
INSERT INTO outbox (id, routing_key, payload, occurred_at)
SELECT
  inserted.event_id,
  'article.created.v1',
  jsonb_build_object(
    'eventId', inserted.event_id,
    'articleId', inserted.id,
    'sellerId', inserted.seller_id,
    'categoryId', inserted.category_id,
    'price', inserted.price,
    'occurredAt', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ),
  now()
FROM inserted;
