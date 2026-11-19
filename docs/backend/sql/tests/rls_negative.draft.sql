-- EXECUTABLE TEST DRAFT, NOT RUN IN THIS PHASE.
-- Only a disposable LOCAL Supabase PostgreSQL test database, AFTER 0001/0002.
-- Uses DB role/JWT-claim fixtures; does not test JWT signature verification or real Auth.
BEGIN;
INSERT INTO auth.users(id,email) VALUES
 ('00000000-0000-0000-0000-000000000001','brick-test-a@example.invalid'),
 ('00000000-0000-0000-0000-000000000002','brick-test-b@example.invalid');
INSERT INTO brick.catalog_sets(id,name,licensed_read) VALUES('00000000-0000-0000-0000-000000000010','Fixture set',true);
INSERT INTO brick.catalog_cards(id,set_id,collector_number,name,licensed_read) VALUES('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000010','025/198','Fixture card',true);
INSERT INTO brick.catalog_variants(id,card_id,language,finish,printing_reference,licensed_read) VALUES('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000011','EN','holo','fixture-print',true);
INSERT INTO brick.user_collections(id,owner_id,name) VALUES
 ('00000000-0000-0000-0000-000000000020','00000000-0000-0000-0000-000000000001','A'),
 ('00000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000002','B');
INSERT INTO brick.collection_entries(id,collection_id,owner_id,card_id,variant_id,condition,quantity) VALUES
 ('00000000-0000-0000-0000-000000000030','00000000-0000-0000-0000-000000000020','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012','near_mint',1),
 ('00000000-0000-0000-0000-000000000031','00000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012','near_mint',2);
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}',true);
DO $$ DECLARE affected integer; BEGIN
 IF (SELECT count(*) FROM brick.user_collections)<>1 THEN RAISE EXCEPTION 'cross-user collection read'; END IF;
 IF (SELECT count(*) FROM brick.collection_entries)<>1 THEN RAISE EXCEPTION 'cross-user entry read'; END IF;
 UPDATE brick.user_collections SET name='forbidden' WHERE id='00000000-0000-0000-0000-000000000021';
 GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>0 THEN RAISE EXCEPTION 'cross-user collection update'; END IF;
 UPDATE brick.collection_entries SET favorite=true WHERE id='00000000-0000-0000-0000-000000000031';
 GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>0 THEN RAISE EXCEPTION 'cross-user entry update'; END IF;
 UPDATE brick.collection_entries SET favorite=true WHERE id='00000000-0000-0000-0000-000000000030';
 GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>1 THEN RAISE EXCEPTION 'own favorite should work'; END IF;
 BEGIN
  INSERT INTO brick.user_collections(owner_id,name) VALUES('00000000-0000-0000-0000-000000000002','forged owner');
  RAISE EXCEPTION 'forged owner accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  UPDATE brick.collection_entries SET quantity=999 WHERE id='00000000-0000-0000-0000-000000000030';
  RAISE EXCEPTION 'direct quantity bypass accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  UPDATE brick.user_collections SET owner_id='00000000-0000-0000-0000-000000000002';
  RAISE EXCEPTION 'owner reassignment accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  INSERT INTO brick.catalog_sets(name) VALUES('untrusted catalog write');
  RAISE EXCEPTION 'catalog write accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  UPDATE brick.price_sources SET authorization='authorized';
  RAISE EXCEPTION 'price ingestion accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN PERFORM 1 FROM brick.collection_entries; RAISE EXCEPTION 'anonymous private read'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
ROLLBACK;
