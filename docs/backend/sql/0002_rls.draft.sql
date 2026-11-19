-- DRAFT ONLY. Requires 0001 and Supabase roles. No remote execution authorized.
BEGIN;
GRANT USAGE ON SCHEMA brick TO anon,authenticated,service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA brick FROM PUBLIC,anon,authenticated;
GRANT SELECT ON brick.catalog_sets,brick.catalog_cards,brick.catalog_variants,brick.catalog_versions,brick.price_sources,brick.price_snapshots TO anon,authenticated;
GRANT SELECT ON brick.user_collections,brick.collection_entries,brick.sync_metadata,brick.sync_operations TO authenticated;
GRANT INSERT(id,owner_id,name) ON brick.user_collections TO authenticated;
GRANT UPDATE(name,deleted_at) ON brick.user_collections TO authenticated;
GRANT UPDATE(favorite) ON brick.collection_entries TO authenticated;
-- No client quantity write, ingestion write, sync-receipt write, physical deletion, or owner reassignment.
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA brick TO service_role;
DO $$ DECLARE table_name text; BEGIN
 FOREACH table_name IN ARRAY ARRAY['catalog_sets','catalog_cards','catalog_variants','user_collections','collection_entries','price_sources','price_snapshots','catalog_versions','sync_metadata','provider_variant_mappings','catalog_identifiers','sync_operations'] LOOP
 EXECUTE format('ALTER TABLE brick.%I ENABLE ROW LEVEL SECURITY',table_name);
 EXECUTE format('ALTER TABLE brick.%I FORCE ROW LEVEL SECURITY',table_name);
 END LOOP;
END $$;
CREATE POLICY catalog_sets_read ON brick.catalog_sets FOR SELECT TO anon,authenticated USING(licensed_read);
CREATE POLICY catalog_cards_read ON brick.catalog_cards FOR SELECT TO anon,authenticated USING(licensed_read AND EXISTS(SELECT 1 FROM brick.catalog_sets s WHERE s.id=set_id));
CREATE POLICY catalog_variants_read ON brick.catalog_variants FOR SELECT TO anon,authenticated USING(licensed_read AND EXISTS(SELECT 1 FROM brick.catalog_cards c WHERE c.id=card_id));
CREATE POLICY catalog_versions_read ON brick.catalog_versions FOR SELECT TO anon,authenticated USING(licensed_read);
CREATE POLICY price_sources_read ON brick.price_sources FOR SELECT TO anon,authenticated USING(authorization='authorized' AND public_read_allowed);
CREATE POLICY prices_read ON brick.price_snapshots FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM brick.price_sources s WHERE s.id=source_id) AND EXISTS(SELECT 1 FROM brick.catalog_variants v WHERE v.id=variant_id));
CREATE POLICY collections_owner_read ON brick.user_collections FOR SELECT TO authenticated USING(owner_id=(SELECT auth.uid()));
CREATE POLICY collections_owner_insert ON brick.user_collections FOR INSERT TO authenticated WITH CHECK(owner_id=(SELECT auth.uid()));
CREATE POLICY collections_owner_update ON brick.user_collections FOR UPDATE TO authenticated USING(owner_id=(SELECT auth.uid())) WITH CHECK(owner_id=(SELECT auth.uid()));
CREATE POLICY entries_owner_read ON brick.collection_entries FOR SELECT TO authenticated USING(owner_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM brick.user_collections c WHERE c.id=collection_id AND c.owner_id=(SELECT auth.uid())));
CREATE POLICY entries_owner_update ON brick.collection_entries FOR UPDATE TO authenticated USING(owner_id=(SELECT auth.uid())) WITH CHECK(owner_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM brick.user_collections c WHERE c.id=collection_id AND c.owner_id=(SELECT auth.uid())));
CREATE POLICY sync_metadata_owner_read ON brick.sync_metadata FOR SELECT TO authenticated USING(owner_id=(SELECT auth.uid()));
CREATE POLICY sync_operations_owner_read ON brick.sync_operations FOR SELECT TO authenticated USING(owner_id=(SELECT auth.uid()));
-- provider_variant_mappings: service_role only; no client grants or policies.
COMMIT;
