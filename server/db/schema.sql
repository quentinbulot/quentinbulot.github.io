-- Table des projets : une ligne = un projet (mêmes champs que content/projets/*.json)
CREATE TABLE IF NOT EXISTS projets (
  id           TEXT PRIMARY KEY,              -- identifiant court, ex. 'sportvision' (sert aussi dans l'URL)
  ordre        INTEGER NOT NULL DEFAULT 0,    -- position dans la grille
  titre        TEXT NOT NULL,
  accroche     TEXT NOT NULL,
  realisations TEXT[] NOT NULL DEFAULT '{}',  -- TEXT[] = liste de textes (tableau PostgreSQL)
  langages     TEXT[] NOT NULL DEFAULT '{}',
  outils       TEXT[] NOT NULL DEFAULT '{}',
  liens        JSONB  NOT NULL DEFAULT '[]',  -- JSONB : liste d'objets {label, url, info}
  visuel       TEXT,                          -- chemin de la capture, ex. 'assets/projets/sportvision.jpg'
  cree_le      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Étape 4 (espace admin) : la capture d'un projet ajouté depuis le site est rangée dans la base
-- (le disque de Render s'efface). ADD COLUMN IF NOT EXISTS : sans effet si la colonne existe déjà.
ALTER TABLE projets ADD COLUMN IF NOT EXISTS image      BYTEA; -- BYTEA = octets bruts (le fichier image)
ALTER TABLE projets ADD COLUMN IF NOT EXISTS image_type TEXT;  -- 'image/png', 'image/jpeg' ou 'image/webp'
