# ILUMI | Gerador de Artes

Ferramenta para representantes criarem artes com os dados e as fotos oficiais do Banco de Produtos.

## Onde fica

- Gerador: https://ilumibrasil.github.io/gerador-de-arte/ (GitHub Pages deste repositório, ramo `main`, pasta raiz)
- Banco de Produtos: https://ilumibrasil.github.io/banco-de-produtos/

Nada muda no banco. O gerador só lê o `index.html` dele a cada abertura: produto, foto ou ficha que mudar lá muda aqui. Se o banco não abrir, a tela avisa e oferece "Tentar de novo".

O endereço do banco está em `BANCO_URL`, no `config.js`. Se o banco mudar para outro domínio, ajuste ali; o servidor dele precisa liberar a leitura (CORS).

Não funciona com dois cliques no arquivo: precisa ser aberto por um endereço `http` ou `https`.

## Abrir direto em um produto

Acrescente `?p=CODIGO` ao endereço, por exemplo `.../gerador-de-arte/?p=1431`. Serve para um botão "Criar arte" na página do produto no banco.

## Regras dos dados

- Entram só produtos ativos e com foto oficial no banco.
- Informação que falta na ficha não aparece na arte.
- A certificação só aparece com certificado, número e validade em dia.
- Preço e condição só aparecem se o representante escrever.
- O nome tem as abreviações escritas por extenso (PT vira "cor preta") e é dividido em título e dados técnicos. O nome original aparece abaixo do campo.
- Dados do representante e histórico (30 artes) ficam só no navegador do aparelho de cada um (armazenamento local, sem servidor). Limpar os dados do navegador apaga; outro celular ou navegador começa vazio.
- A legenda para publicação é montada com os mesmos dados da arte e pode ser editada antes de copiar.

## Arquivos

| Arquivo | Função |
|---|---|
| `config.js` | Endereço do banco e tamanhos |
| `banco.js` | Leitura do banco, busca, fotos |
| `templates.js` | Formatos, cores e modelos das artes |
| `app.js` | Telas, exportação, histórico |
| `index.html` | Página e estilos |

## Como criar um modelo novo

Em `templates.js`, acrescente um item à lista `TEMPLATES`:

```js
{ id: 'novo', nome: 'Nome do modelo', resumo: 'Frase curta', campos: ['chamada'], desenhar(a) { /* ... */ } }
```

`campos` define o que o representante pode editar: `chamada`, `impacto`, `sub` (dados técnicos), `desc`, `dif`, `specs`. O modelo aparece sozinho na tela e em "Gerar os 3 modelos", cujo texto deve ser ajustado em `index.html` e `app.js`. O banco não é tocado.

Ao alterar um arquivo `.js`, aumente o número `?v=` no fim do `index.html` para os celulares carregarem a versão nova.

## Serviços externos

Fotos do Google Drive (as mesmas do banco), fonte Montserrat (Google Fonts) e, só ao usar PDF ou QR Code, duas bibliotecas do cdnjs.
