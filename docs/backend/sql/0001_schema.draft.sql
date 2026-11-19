-- DRAFT ONLY. Not imported by the app, not applied locally or remotely.
-- Target: a reviewed Supabase PostgreSQL environment, with auth.users and standard roles.
BEGIN;
CREATE SCHEMA brick;
REVOKE ALL ON SCHEMA brick FROM PUBLIC;
CREATE TABLE brick.catalog_sets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK(length(name) BETWEEN 1 AND 300),
 series text, licensed_read boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE brick.catalog_cards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), set_id uuid NOT NULL REFERENCES brick.catalog_sets(id) ON DELETE RESTRICT,
 collector_number text NOT NULL CHECK(length(collector_number) BETWEEN 1 AND 100), name text NOT NULL CHECK(length(name) BETWEEN 1 AND 300),
 rarity text, licensed_read boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
-- Collector number is not unique: alternate records/printings must not be collapsed.
CREATE INDEX catalog_cards_set_number ON brick.catalog_cards(set_id,collector_number);
CREATE INDEX catalog_cards_name ON brick.catalog_cards(lower(name));
CREATE TABLE brick.catalog_variants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), card_id uuid NOT NULL REFERENCES brick.catalog_cards(id) ON DELETE RESTRICT,
 language text NOT NULL CHECK(length(language) BETWEEN 1 AND 80), finish text NOT NULL CHECK(length(finish) BETWEEN 1 AND 100),
 printing_reference text NOT NULL CHECK(length(printing_reference) BETWEEN 1 AND 200),
 licensed_read boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id,card_id), UNIQUE(card_id,language,finish,printing_reference)
);
CREATE TABLE brick.user_collections (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
 name text NOT NULL CHECK(length(name) BETWEEN 1 AND 100), deleted_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,owner_id)
);
CREATE INDEX user_collections_owner ON brick.user_collections(owner_id);
CREATE TABLE brick.collection_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), collection_id uuid NOT NULL, owner_id uuid NOT NULL,
 card_id uuid NOT NULL, variant_id uuid NOT NULL,
 condition text NOT NULL CHECK(condition IN ('mint','near_mint','lightly_played','moderately_played','heavily_played','damaged','unknown')),
 quantity integer NOT NULL CHECK(quantity BETWEEN 0 AND 999), favorite boolean NOT NULL DEFAULT false,
 revision bigint NOT NULL DEFAULT 0 CHECK(revision>=0), deleted_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(collection_id,owner_id) REFERENCES brick.user_collections(id,owner_id) ON DELETE RESTRICT,
 FOREIGN KEY(variant_id,card_id) REFERENCES brick.catalog_variants(id,card_id) ON DELETE RESTRICT,
 UNIQUE(collection_id,variant_id,condition),
 CHECK((quantity=0 AND deleted_at IS NOT NULL) OR (quantity>0 AND deleted_at IS NULL))
);
CREATE INDEX collection_entries_owner_revision ON brick.collection_entries(owner_id,revision,id);
CREATE TABLE brick.price_sources (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,
 authorization text NOT NULL DEFAULT 'unverified' CHECK(authorization IN ('unverified','authorized','revoked')),
 public_read_allowed boolean NOT NULL DEFAULT false, offline_cache_allowed boolean NOT NULL DEFAULT false,
 attribution text NOT NULL, fresh_for_seconds integer CHECK(fresh_for_seconds>=0), retain_for_seconds integer CHECK(retain_for_seconds>=0),
 minimum_refresh_seconds integer CHECK(minimum_refresh_seconds>=0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(fresh_for_seconds IS NULL OR retain_for_seconds IS NULL OR fresh_for_seconds<=retain_for_seconds)
);
CREATE TABLE brick.price_snapshots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_id uuid NOT NULL REFERENCES brick.price_sources(id) ON DELETE RESTRICT,
 variant_id uuid NOT NULL REFERENCES brick.catalog_variants(id) ON DELETE RESTRICT,
 condition text NOT NULL CHECK(condition IN ('mint','near_mint','lightly_played','moderately_played','heavily_played','damaged')),
 currency text NOT NULL CHECK(currency ~ '^[A-Z]{3}$'), price_kind text NOT NULL CHECK(price_kind IN ('asking','completed_sales')),
 minimum_minor bigint CHECK(minimum_minor BETWEEN 0 AND 9007199254740991), average_minor bigint CHECK(average_minor BETWEEN 0 AND 9007199254740991), maximum_minor bigint CHECK(maximum_minor BETWEEN 0 AND 9007199254740991),
 offer_count integer CHECK(offer_count>=0), provider_reference text NOT NULL,
 matching_confidence text NOT NULL CHECK(matching_confidence='verified_exact'),
 observed_at timestamptz, fetched_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(source_id,variant_id,condition,currency,price_kind,fetched_at),
 CHECK(num_nonnulls(minimum_minor,average_minor,maximum_minor)>0),
 CHECK(minimum_minor IS NULL OR average_minor IS NULL OR minimum_minor<=average_minor),
 CHECK(average_minor IS NULL OR maximum_minor IS NULL OR average_minor<=maximum_minor),
 CHECK(minimum_minor IS NULL OR maximum_minor IS NULL OR minimum_minor<=maximum_minor),
 CHECK(observed_at IS NULL OR observed_at<=fetched_at)
);
CREATE INDEX price_snapshots_lookup ON brick.price_snapshots(variant_id,condition,currency,source_id,fetched_at DESC);
CREATE TABLE brick.catalog_versions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_reference text NOT NULL, version text NOT NULL,
 schema_version integer NOT NULL CHECK(schema_version>0), checksum text NOT NULL,
 published_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), licensed_read boolean NOT NULL DEFAULT false,
 UNIQUE(source_reference,version)
);
CREATE TABLE brick.sync_metadata (
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT, device_id uuid NOT NULL,
 cursor text, schema_version integer NOT NULL CHECK(schema_version>0), last_successful_sync_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner_id,device_id)
);
-- Mapping is explicit and reviewed; provider IDs never become canonical UUIDs by parsing a name/number.
CREATE TABLE brick.provider_variant_mappings (
 source_id uuid NOT NULL REFERENCES brick.price_sources(id) ON DELETE RESTRICT, provider_reference text NOT NULL,
 variant_id uuid NOT NULL REFERENCES brick.catalog_variants(id) ON DELETE RESTRICT,
 condition text NOT NULL CHECK(condition IN ('mint','near_mint','lightly_played','moderately_played','heavily_played','damaged')), verified_at timestamptz NOT NULL, PRIMARY KEY(source_id,provider_reference,condition)
);
CREATE TABLE brick.catalog_identifiers (
 provider text NOT NULL, provider_reference text NOT NULL, entity_kind text NOT NULL CHECK(entity_kind IN ('set','card','variant')),
 set_id uuid REFERENCES brick.catalog_sets(id) ON DELETE RESTRICT,
 card_id uuid REFERENCES brick.catalog_cards(id) ON DELETE RESTRICT,
 variant_id uuid REFERENCES brick.catalog_variants(id) ON DELETE RESTRICT,
 verified_at timestamptz NOT NULL, PRIMARY KEY(provider,entity_kind,provider_reference),
 CHECK(num_nonnulls(set_id,card_id,variant_id)=1),
 CHECK((entity_kind='set' AND set_id IS NOT NULL) OR (entity_kind='card' AND card_id IS NOT NULL) OR (entity_kind='variant' AND variant_id IS NOT NULL))
);
-- Server-only idempotency receipts. Payload/owner/schema validation belongs in the future transactional endpoint.
CREATE TABLE brick.sync_operations (
 id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
 device_id uuid NOT NULL, client_sequence bigint NOT NULL CHECK(client_sequence>0),
 entity_id uuid NOT NULL, operation_kind text NOT NULL CHECK(operation_kind IN ('quantity_delta','favorite_set','tombstone','restore')),
 payload_hash text NOT NULL, applied_revision bigint NOT NULL CHECK(applied_revision>=0), applied_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(owner_id,device_id,client_sequence)
);
CREATE INDEX sync_operations_owner ON brick.sync_operations(owner_id,applied_revision);
CREATE FUNCTION brick.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=brick,pg_temp AS $$
BEGIN NEW.updated_at=clock_timestamp(); RETURN NEW; END $$;
DO $$ DECLARE table_name text; BEGIN
 FOREACH table_name IN ARRAY ARRAY['catalog_sets','catalog_cards','catalog_variants','user_collections','collection_entries','price_sources','sync_metadata'] LOOP
 EXECUTE format('CREATE TRIGGER touch_updated_at BEFORE UPDATE ON brick.%I FOR EACH ROW EXECUTE FUNCTION brick.touch_updated_at()',table_name);
 END LOOP;
END $$;
COMMIT;
