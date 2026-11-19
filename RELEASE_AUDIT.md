# Brick Club TCG Liquid Edition — diagnóstico inicial

Expo 58.0.25, React Native 0.88.1, TypeScript 6.0.3. Expo Router e Animated existentes, SQLite para coleção, SecureStore para sessão, expo-camera para fotografia. A auditoria interrompida anterior terminou com 114 testes passando e bundles Android/iOS exportados; a documentação estava incompleta.

P0: preservar as correções de integridade existentes e verificar a build após mudanças.
P1: o acervo ainda exigia conta conectada; completar armazenamento local isolado sem login, sem enviar a fila local a serviços.
P2: adicionar blur compatível, superfícies com fallback, motion reduzido e navegação flutuante sem cobrir conteúdo.
P3: perfil preview deve gerar APK release. Assets originais aprovados ausentes: apenas recortes pequenos de mockup. Não redesenhar nem ativar esses recortes como marca oficial. Não há Java/ADB local detectado; conta Expo parece presente, será verificada pelo EAS.

Não há promessa de FPS, refratividade física ou teste em aparelho neste diagnóstico.
