# Minha biblioteca

Painel do catálogo pessoal: busca por título, autor ou código, posição na estante, status de leitura, exemplares e valores.

- Este repositório tem só o código. O catálogo é importado dentro do aplicativo e fica privado em um projeto do Firebase só da biblioteca (regras em firestore.rules).
- Dados vêm de dois arquivos: a planilha `.xlsx` (códigos, categorias e mapa das estantes) e o CSV exportado da Libib (status, datas, avaliação, valor e exemplares).
- Valor total de uma obra = valor por exemplar × exemplares.
- Endereço: https://acervo-jsc.pages.dev (Cloudflare Pages, publica sozinho a cada mudança na branch main). O endereço antigo redireciona para ele.
