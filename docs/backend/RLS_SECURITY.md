# Autorização futura

Catálogo: leitura anon/authenticated somente de dados liberados por licença, incluindo liberação dos pais set/card. Nenhuma escrita pública. Preços: leitura condicionada à fonte autorizada/liberada e à variante licenciada; ingestão é exclusiva de operações confiáveis no servidor.

Coleções: owner vem de auth.uid(), nunca de uma declaração livre no corpo HTTP. SELECT/UPDATE usam USING e WITH CHECK; a FK composta bloqueia uma entrada vinculada a coleção de outro dono. Permissões de coluna impedem troca de owner e alterações diretas de quantidade. Não há DELETE privado concedido ao cliente: remoção futura é operação com tombstone. anon não possui privilégios de leitura privada.

service_role é um papel privilegiado usado somente por funções servidor que já verificaram o JWT real e ownership do usuário. Nunca usar secret key/service role/password em EXPO_PUBLIC_* ou no bundle. O cliente é um ambiente não confiável, mesmo com código ofuscado. Nenhuma criptografia própria foi adicionada. SQLite e cache de preços são separados de credenciais; o armazenamento local continua protegido pelos mecanismos existentes de sandbox da plataforma, não por autorização de servidor.

## Testes negativos reais planejados
sql/tests/rls_negative.draft.sql contém asserções SQL de engine, dentro de transação revertida: usuário A não lê/altera coleção/entrada de B; tentativa de forjar dono falha; troca de owner e quantidade direta falham; escrita de catálogo e ingestão de preços falham; usuário anônimo não lê dados privados; favorito próprio funciona.

Esses testes NÃO foram executados: falta um PostgreSQL/Supabase local descartável com roles/auth schema. São um bloqueio de integração futura, não prova de RLS aprovada. Claims SQL são fixtures de teste e não substituem verificação de assinatura JWT no gateway/Edge Function. Os testes Jest de namespace SQLite também não comprovam autorização cloud.

## Superfícies a revisar antes de conectar
JWT expirado/aud/iss, owner falsificado, IDOR por entry/collection/device, replay com mesmo UUID e payload diferente, troca de account, chave de ingestão exposta, políticas herdadas/permissivas, schema exposto e concessões de coluna. O teste com conta autenticada nunca deve usar service_role para simular um usuário normal.
