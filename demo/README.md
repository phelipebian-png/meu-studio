# Demonstração do Salão

Prévia para mostrar o app a possíveis clientes, com dados fictícios (clientes, agenda, caixa, estoque, despesas, bloqueios, fotos). Endereço: `…/meu-studio/demo/`.

- **Mesmo código do app real.** `demo/index.html`, `demo/sw.js` e `demo/manifest.webmanifest` são GERADOS por `node tools/build-demo.js` a partir de `index.html`. Depois de mudar o app, rode o comando de novo (e `node tools/build-demo.js --check` para conferir).
- **Isolada do app real**, mesmo estando no mesmo endereço (`github.io` compartilha o armazenamento): localStorage `meustudio.demo.v1`, IndexedDB `studio-demo-photos`, cache `demo-vNN`, service worker e manifest próprios (escopo `/demo/`). O `sw.js` do app real ignora `/demo/` e só apaga caches `studio-*`.
- **Dados de exemplo** são gerados em `demo/demo.js` com datas relativas a hoje; se a data do aparelho mudou desde a última abertura, a demo se regenera. Em Configurações > Demonstração (e no cartão de boas-vindas) há "Restaurar dados de exemplo".
- A build remove da demo as listas de materiais/despesas/preços da Ana e falha se sobrar texto dela.
