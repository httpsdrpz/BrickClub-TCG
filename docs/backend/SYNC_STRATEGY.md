# Sincronização futura — desenho, não implementação

O guest permanece local, sem login. Não enviar automaticamente dados por aparecer uma sessão. A fila legada atual de quantidade continua preservada, mas não deve ser interpretada como protocolo multiaparelho completo.

| Entidade | Conflito e recuperação propostos |
| --- | --- |
| Quantidade | operações delta com UUID, owner/device/seq e hash do payload; servidor aplica uma vez em transação e revisa limites; nunca LWW de valor absoluto |
| Favorito | set booleano idempotente com compare-and-swap da revisão esperada; revisão desatualizada devolve CONFLICT com valor atual, e o usuário confirma/reaplica antes de nova operação |
| Condição/variante | mudança exige controle de revisão; conflito/colisão deve ser resolvido pelo usuário, sem reclassificação silenciosa ou soma indevida |
| Remoção/restauração | tombstones versionados; conflito com novo delta/restauração explícito, evitando ressuscitar/excluir por relógio do dispositivo |
| Nome da coleção | compare-and-swap por campo/revisão; edição concorrente exige confirmação, sem relógio do aparelho |
| Preferências de interface | permanecem locais nesta proposta; não entram na sincronização sem contrato específico |
| Catálogo | snapshots imutáveis, checksum, aliases e troca atômica; source ID verificado, nunca número/nome como PK |
| Preço | observações por variante/fonte/condição/moeda/tipo; não fundir preço de prints diferentes; falha externa não toca coleção |

Operações confirmadas são reconhecidas por UUID e hash; replay igual devolve o mesmo resultado, replay diferente é rejeitado. Cursor precisa de ordem total de revisão mais ID, não apenas updated_at, e isolamento por owner. Operações locais ficam pendentes até ACK durável; queda entre commit servidor e ACK é resolvida por replay, não por novo UUID. A aplicação não deve alterar silenciosamente deltas quando o limite de quantidade gerar conflito.

## Guest → conta, com consentimento
Mostrar origem/destino, contagens, duplicidades, variantes não resolvidas e regra de merge antes de enviar. Oferecer manter separado, copiar com soma confirmada ou cancelar. Criar migrationId estável, snapshot/backup local e plano de operações com IDs idempotentes. Servidor verifica owner pelo JWT, não pelo scopeId local. Ao terminar, validar totais e favoritos e guardar recibo; não apagar guest/backup sem ação explícita. Cancelamento/erro mantém estado local intacto.

## Migrações
O estado legado atual tem uma linha agregada por cardId e não registra condição/variante nem datas originais. Referência legacy_composite é estável para leitura, mas não é UUID remoto. Draft local de identidade adiciona um sidecar; geração de UUID por expo-crypto e preenchimento parametrizado deverão ser feitos numa futura migração transacional testada. Datas não conhecidas continuam null. Schema mais novo é recusado com mensagem recuperável; dados inválidos não são descartados. Rollback conserva tabelas/aliases não utilizados ou restaura cópia verificada, sem DROP da coleção.

Nenhum timer de sincronização Supabase, upload de coleção, auth novo ou chamada de rede foi adicionado neste Prompt 10.
