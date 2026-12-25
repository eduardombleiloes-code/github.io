# GCs PADRÃO MB

Site de ferramentas da MB Leilões (geradores de GC, catálogos, editores de foto e vídeo). Publicado pelo GitHub Pages.

## Como os arquivos estão organizados

| Pasta / arquivo | O que tem |
|---|---|
| `index.html` | A estrutura das páginas (abas, cartões, formulários). |
| `css/site.css` | Todo o visual do site (cores, tema escuro, layout). |
| `js/dados.js` | Planilhas modelo (xlsx) e imagens usadas nos geradores. |
| `js/geradores.js` | Geradores de GC (Corte, Tropa, P.O, Matrizes, APAE, Capão, Sesmarias, Aurora) e navegação entre abas. |
| `js/catalogo-corte.js` | Montagem do catálogo em PDF. |
| `js/gc-no-video.js` | Colocar GC no vídeo. |
| `js/extrator-frames.js` | Extrator de frames. |
| `js/backup.js` | Backup e restauração do que fica salvo no navegador. |
| `js/companheiros.js` | Os bichinhos que andam pela tela. |
| `js/tutorial.js` | Página de tutorial, busca rápida (Ctrl+K) e aviso de novidades. |
| `js/vendor/jszip.min.js` | Biblioteca JSZip (ler e gerar arquivos .zip e .xlsx). |
| `editores/foto.html` | Editor de fotos (abre dentro da aba Outros). |
| `editores/video.html` | Editor de vídeo (abre dentro da aba Outros). |
| `assets/fonts/` | Fontes Poppins usadas no site. |
| `assets/img/` | Logos das fazendas e ícone do site. |
| `assets/tutorial/` | Imagens do passo a passo do tutorial. |

Os scripts são carregados no fim do `index.html`, nesta ordem: JSZip, dados, geradores, catálogo e o resto. A ordem importa, porque os arquivos usam o que os anteriores definem.

## Testar no computador

O site precisa ser aberto por um servidor (não com duplo clique no arquivo), porque o editor de fotos e o de vídeo são arquivos separados:

```
python3 -m http.server 8000
```

Depois abra http://localhost:8000 no navegador.
