/* ===== Tutorial: passo a passo de tudo que o site faz ===== */
(()=>{
const $=id=>document.getElementById(id);
const TUT=[
{g:'Começando',it:[
 {id:'inicio',ic:'🧭',t:'Conhecendo o site',ab:'#home',
  o:'Visão geral de onde fica cada coisa. Tudo roda no seu navegador: nada é enviado para a internet.',
  s:['Todas as páginas'],
  p:[['site_abas','Use as abas lá em cima','<b>MB</b>, <b>Capão de Angico</b>, <b>Nelore Sesmarias</b>, <b>Nelore Aurora</b> e <b>APAE</b> têm os geradores de GC de cada marca. <b>Catálogos</b> tem os catálogos em PDF. <b>Outros</b> tem as ferramentas (editor de vídeo, editor de fotos, extrator de frames, texto dos lotes, foto do lote, companheiros, backup e este tutorial).'],
     ['site_cards','Escolha o que quer fazer','Dentro de cada aba aparecem cartões com uma prévia. Clique em <b>Abrir gerador</b> (ou Abrir catálogo / Abrir) para entrar.'],
     ['site_bt','Ache qualquer coisa pela busca','Clique em <b>🔍 Buscar</b> lá em cima (ou aperte <b>Ctrl+K</b>) e escreva o que procura: <b>corte apae</b>, <b>catálogo aurora</b>… Escolha com as setas ↑ ↓ e aperte <b>Enter</b>, ou clique no resultado. Também funciona dentro dos editores de vídeo e de fotos, e não precisa de acento.'],
     ['site_bt','Tela cheia e modo escuro','<b>Tela cheia</b> esconde a barra do navegador. <b>Dark mode</b> deixa o site escuro (fica salvo). Para voltar de qualquer página, use o link <b>← Voltar</b> no topo.']],
  d:['Quando sai uma versão nova, o site avisa com <b>Atualizar agora</b>, e depois mostra em <b>🆕 Novidades no site</b> o que mudou.','Use o Backup (em Outros) para levar seus catálogos em andamento para outro computador.','No celular, as telas mais usadas (geradores de GC, catálogo, texto dos lotes e tutorial) se ajustam à tela. Arraste a barra de abas para o lado para ver todas. Os editores de vídeo e fotos funcionam melhor no computador.']}]},
{g:'GCs',it:[
 {id:'gclote',ic:'🏷️',t:'GC de lote (Corte e Tropa)',ab:'#gc-corte',
  o:'Gera a tarja (GC) de cada lote com quantidade, sexo, categoria, raça e peso (Corte) ou pelagem e idade (Tropa). Sai em PNG transparente para colocar no vídeo.',
  s:['GC Corte · MB','GC Tropa · MB','GCs Corte · APAE','GCs Tropa · APAE'],
  n:'O exemplo é o GC Corte da MB. O Tropa e os da APAE funcionam igual, só mudam as colunas e as cores.',
  p:[['gc_abrir','Abra o gerador','Na aba <b>MB</b> (ou <b>APAE</b>), clique em <b>Abrir gerador</b> no cartão GC Corte ou GC Tropa.'],
     ['gc_planilha','Importe a planilha','Clique em <b>Importar planilha</b> e escolha o arquivo do leilão. Não tem a planilha? <b>Baixar planilha</b> baixa o modelo certo para preencher.'],
     ['gc_tabela','Confira ou digite na tabela','Cada linha é um GC. Dá para digitar direto, colar do Excel (Ctrl+V), <b>+ Linha</b> para adicionar e <b>Limpar tudo</b> para recomeçar. Clique numa linha para ver o GC dela.'],
     ['gc_previa','Veja a prévia','O GC aparece do lado direito, como vai ficar no vídeo. Use ◀ ▶ para passar pelos lotes.'],
     ['gc_modelo','Escolha o modelo e a faixa','<b>Modelo 1</b> é o padrão; <b>Modelo 2</b> coloca também a etiqueta de localização (coluna “Localização”). Em <b>Faixa superior</b> você muda o texto de cima (telefones de cadastro e lances).'],
     ['gc_vert','Horizontal ou vertical','Em <b>Formato</b>, escolha <b>Horizontal 16:9</b> (o GC normal, para o vídeo do leilão) ou <b>Vertical 9:16</b> (Stories e Reels). O horizontal não muda. No vertical, os logos ficam maiores, um em cada canto do alto da tela, e embaixo entra uma faixa encostada na borda de baixo, de um lado ao outro, nas mesmas cores do GC horizontal (com degradê, filete e selo dourado do lote), com a aba do <b>LOTE</b>, o título (quantidade, sexo e categoria, ou o animal) e todas as informações preenchidas em colunas e várias linhas (dados da cria e da prenhez em grupos separados, localização no Modelo 2 e o “Cadastros e Lances”). A faixa ocupa no máximo um terço da tela, para o animal ou o lote aparecer no fundo; se tiver muita informação, as letras diminuem um pouco. Na <b>matriz com cria e/ou prenhez</b>, o vertical vira uma junção de GCs: um para o <b>registro</b>, um para a <b>cria</b> e um para a <b>prenhez</b> (escolha qual ver em <b>Parte</b>). O ZIP baixa todos separados e o Puxar GC do editor de vídeo já traz os três de uma vez para montar. Os downloads (um ou o ZIP) e o Puxar GC do editor de vídeo saem no formato escolhido, com “_VERTICAL” no nome.'],
     ['gc_conf','Confira o que falta','Embaixo da prévia, a <b>Conferência</b> avisa os lotes com campo vazio (peso, raça…) e lotes ou registros repetidos. Clique no aviso para ir direto na célula. É só um aviso: o download continua liberado.'],
     ['gc_baixar','Baixe os GCs','<b>Baixar este GC (PNG)</b> baixa só o que está na tela. <b>Baixar todos (ZIP)</b> baixa todos de uma vez numa pasta compactada (se a conferência tiver avisos, o site lembra quantos são).']],
  d:['A conferência existe em todos os geradores de GC (lote, P.O, matriz e APAE). Campos marcados como opcionais não entram no aviso.','O formato vertical 9:16 também existe em todos os geradores de GC.']},
 {id:'gcpo',ic:'🐂',t:'GC por animal (P.O)',ab:'#gc-po',
  o:'Um GC por animal P.O, com registro, nascimento, peso, CE, iABCZ, DECA, pai e avô materno, com o logo da marca.',
  s:['Leilão P.O · MB','GCs P.O · Capão de Angico','GCs P.O · Nelore Sesmarias','GCs P.O · Nelore Aurora','GCs P.O · APAE'],
  n:'O passo a passo é igual em todas as marcas; muda só o visual (cores e logos). As fazendas ficam nas abas de cima.',
  p:[['faz_capao','Abra a aba da marca','Clique na aba da fazenda (ou MB / APAE) e depois em <b>Abrir gerador</b> no cartão P.O.'],
     ['po_tabela','Importe ou digite os animais','<b>Importar planilha</b> preenche tudo. Cada linha é um animal: lote, animal, registro, nascimento, peso, CE, iABCZ, DECA, pai e avô materno.'],
     ['po_previa','Confira e baixe','A prévia mostra o GC do animal escolhido. A <b>Conferência</b> embaixo avisa campos vazios e registros repetidos (sem travar o download). Baixe um por um em <b>PNG</b> ou todos em <b>ZIP</b>, igual ao GC de lote.']]},
 {id:'gcmatriz',ic:'🐄',t:'GC de Matriz (Prenha, Cria, Prenha e Cria)',ab:'#gc-pc',
  o:'GC de matriz com caixas extras: “Dados da prenhez” (status, previsão de parto e pai) e/ou “Dados da cria” (registro, sexo, iABCZ, DECA, nascimento e pai).',
  s:['Matriz Prenha','Matriz com Cria','Matriz Prenha e Cria','MB · Capão · Sesmarias · Aurora · APAE'],
  n:'Os três tipos usam a mesma planilha e o mesmo passo a passo. Escolha o cartão conforme a matriz: só prenha, só com cria, ou as duas caixas lado a lado.',
  p:[['mz_cards','Escolha o tipo de matriz','<b>Matriz Prenha</b> mostra a caixa da prenhez, <b>Matriz Cria</b> a caixa da cria e <b>Matriz Prenha e Cria</b> as duas.'],
     ['mz_previa','Importe, confira e baixe','Importe a planilha, clique na linha para ver o GC com as caixas e baixe em PNG ou ZIP.']]},
 {id:'gcgeral',ic:'✏️',t:'GC Geral (texto livre)',ab:'#gc-geral',
  o:'Você escreve o texto inteiro de cada GC numa linha só, no mesmo visual do GC de Corte. Bom para lotes diferentes, avisos e chamadas.',
  s:['GC Geral · MB','GCs Geral · APAE'],
  p:[['geral','Escreva e baixe','Cada linha da tabela vira um GC com o texto que você digitou. Confira na prévia e baixe em PNG ou ZIP.']]}]},
{g:'Catálogos',it:[
 {id:'catalogo',ic:'📘',t:'Montar o catálogo em PDF',ab:'#catalogo',
  o:'Lê a planilha do leilão, monta as páginas (Corte, Tropa, Touro, Matriz…), tira as fotos dos vídeos, coloca os links do YouTube e gera o PDF pronto.',
  s:['Catálogo MB (Corte)','Catálogo Capão de Angico','Catálogo Nelore Sesmarias','Catálogo Nelore Aurora'],
  n:'O exemplo é o Catálogo MB. Os das fazendas seguem as mesmas abas e passos, com as cores e o logo de cada fazenda. Cada catálogo guarda o seu próprio trabalho.',
  p:[['cat_cards','Abra o catálogo','Em <b>Catálogos</b>, clique em <b>Abrir catálogo</b> no da marca do leilão.'],
     ['cat_drop','Aba Planilha: coloque a planilha','Arraste a planilha para a área pontilhada (ou clique nela). Precisa do modelo? <b>Baixar planilha modelo</b>. A coluna <b>OBSERVAÇÃO</b> (opcional, ao lado da LOCALIZAÇÃO) não aparece no catálogo: ela vai só no Texto dos lotes, junto da localização.'],
     ['cat_modelo','Escolha o modelo dos lotes','Em <b>Modelo geral do catálogo</b> você trava todos os lotes num modelo só. Ou deixe “Escolher individualmente” e escolha o modelo de cada lote no seletor ao lado dele (Corte, Tropa, Touro, Matriz, Matriz + Cria, Matriz Prenha, Matriz Prenha + Cria).'],
     ['cat_layout','Aba Layout: arte do leilão e capa','Envie a <b>arte do leilão</b> (16:9, a mesma da divulgação): ela vai no topo das páginas. Opcional: <b>capa</b> (1ª página), <b>contracapa</b> (última) e um fundo A4 próprio. No <b>Catálogo Nelore Sesmarias</b> (modelo azul com o lote no círculo) tem também <b>Logo da fazenda</b> (vai no canto de cima das páginas) e <b>Logo da assessoria</b> (vai no rodapé, com o título ASSESSORIA). As duas são opcionais: sem logo o espaço fica vazio. Elas ficam salvas no navegador e saem com Remover.'],
     ['cat_fotos','Aba Fotos: arraste os vídeos','Arraste os vídeos dos lotes. O lote é reconhecido pelo número no nome do arquivo (“LOTE 01.mp4”). Com <b>Escolher sozinho a foto mais nítida</b> marcado, a foto já entra no lote.'],
     ['cat_fotos2','Troque a foto se quiser','O site mostra vários frames de cada vídeo. Clique no frame que você preferir e ele vira a foto do lote.'],
     ['cat_links','Aba Links: cole os links do YouTube','Cole a lista de links (um por linha) ou a página da playlist copiada (Ctrl+A, Ctrl+V) e clique em <b>Distribuir pelos lotes</b>. Também dá para colar lote por lote embaixo.'],
     ['cat_modelos','Aba Modelos: confira cada página','Clique num lote à esquerda para ver a página. Ajuste localização e zoom da foto, troque a foto e clique num campo para mover ou ajustar.'],
     ['cat_conf','Aba Gerar: veja o que falta','A <b>Conferência dos lotes</b> mostra o que cada lote ainda precisa (modelo, foto, vídeo, dados). Clique num × para ir direto onde resolve. Se a <b>mesma foto</b> estiver em dois lotes, o site avisa quais são, aqui e na aba Fotos. Se for de propósito, clique em <b>É assim mesmo</b> nas Pendências e o aviso some. Um vídeo só para vários lotes (“BAT 01 02 03.mp4”) não gera aviso.'],
     ['cat_yt','Capas do YouTube (opcional)','Na aba Gerar, marque <b>Gerar também a capa (miniatura) do YouTube de cada lote</b>. Cada capa (1280×720) usa a foto do lote, o número, a categoria e o logo. Dá para pôr um texto em cima (ex.: 577° LEILÃO VIRTUAL), ver lote por lote com ◀ ▶ e baixar uma ou todas num .zip. Vem desligado.'],
     ['cat_gerar','Gere o PDF','Confira tamanho da página, resolução e qualidade, dê um nome e clique em <b>Gerar PDF</b>. Também dá para baixar as páginas em PNG ou um PDF por página.']],
  d:['O PDF sai na ordem: capa, lotes na ordem da planilha e contracapa.','Touro e Matriz viram uma página por animal.']},
 {id:'projeto',ic:'💾',t:'Salvar e continuar um catálogo',ab:'#catalogo',
  o:'O catálogo é salvo sozinho no navegador enquanto você trabalha. Para levar para outro computador ou guardar uma cópia, use o projeto .json.',
  s:['Todos os catálogos'],
  p:[['cat_proj','Baixar ou abrir o projeto','<b>Baixar projeto (.json)</b> salva lotes, modelos, links, localizações, textos e ajustes. <b>Abrir projeto</b> continua de onde parou.'],
     ['cat_comp','Carregue a planilha nova e compare','Com o catálogo aberto, carregue a planilha nova. O site mostra os <b>lotes novos</b>, os <b>lotes com dados alterados</b> (com o que mudou, ex.: PESO 300 → 320) e os <b>lotes que não estão mais na planilha</b>. Marque <b>Atualizar os dados desses lotes</b> (fotos e links continuam) e, se quiser, <b>Tirar esses lotes do catálogo</b>. Depois clique em <b>Juntar com o catálogo</b>.']],
  d:['<b>Substituir todos os lotes</b> troca o catálogo inteiro pela planilha nova; <b>Juntar com o catálogo</b> mantém fotos, links e ajustes.']}]},
{g:'Ferramentas',it:[
 {id:'gcvideo',ic:'🎬',t:'Colocar GC no vídeo',ab:'#editor',
  o:'Coloca o GC do lote por cima do vídeo, do início ao fim, e salva o vídeo pronto em MP4.',
  s:['GCs de todos os geradores','PNG do computador'],
  p:[['ed_drop','Arraste os vídeos','Pode colocar vários de uma vez. Se o nome tiver o lote (“LOTE 01.mp4”), o GC certo já é escolhido sozinho.'],
     ['ed_gc','Escolha o GC','Em <b>Gerador</b> escolha de onde vem o GC (os que você preencheu nos geradores) e em <b>GC do lote</b> qual usar. Ou use um PNG do computador.'],
     ['ed_pos','Ajuste a posição','Arraste o GC na prévia para mover; o quadradinho do canto muda o tamanho. Há botões para centralizar e encostar embaixo/em cima, e controle de opacidade.'],
     ['ed_salvar','Salve o vídeo','Dê o nome, escolha tamanho e qualidade e clique em <b>Salvar vídeo com GC</b>. <b>Salvar todos</b> exporta todos os vídeos da lista. Dá para escolher uma pasta para salvar direto.']]},
 {id:'veditor',ic:'🎞️',t:'Editor de vídeo',ab:'#veditor',
  o:'Editor completo em camadas: junte vídeos, corte, divida, coloque GC, textos, música, transições, efeitos e exporte em MP4 para Reels, Feed, WhatsApp, YouTube…',
  s:['Vídeos e imagens do computador'],
  p:[['ve_add','Importe as mídias','Clique em <b>+ Importar mídia</b>, arraste vídeos e imagens para a janela ou cole com <b>Ctrl+V</b> uma foto, um print ou um vídeo copiado (por exemplo, a foto do WhatsApp Web ou o quadro copiado com Shift+F). Se algum arquivo não abrir, os outros entram normalmente e o aviso no alto da tela mostra o nome de todos os que ficaram de fora.'],
     ['ve_tl','Monte na linha do tempo','Arraste da biblioteca para a linha do tempo. Cada faixa é uma camada (a de cima fica na frente). Arraste para mover, puxe as pontas para cortar. Ctrl/Shift+clique ou arraste um laço para selecionar vários.'],
     ['ve_prop','Ajuste o item selecionado','As abas da direita mudam o item: <b>Item</b>, <b>Texto</b>, <b>Posição</b>, <b>Animação</b>, <b>Áudio</b>, <b>Fade</b>, <b>Filtros</b>, <b>Efeitos</b> (zoom animado, estabilizar vídeo tremido), <b>Ajustar cores</b>, <b>Velocidade</b> e <b>Transição</b>. Clique de novo na aba para recolher o painel. Na tela, arraste o item para mover; os <b>cantos</b> aumentam ou diminuem e as <b>alças do meio das bordas</b> <b>recortam</b> a imagem ou o vídeo (para desfazer, “✂ Tirar o recorte” em Posição).'],
     ['ve_mais','GC, texto e música','<b>Puxar GC</b> traz os GCs dos geradores (em vídeo vertical 9:16 o GC já vem no formato vertical; dá para trocar em “Formato” na janela; o GC entra 🔒 travado no lugar, preenchendo a tela, e para mover é só desmarcar “Travar posição” em Posição), <b>Texto</b> cria um título com estilos e fontes e <b>Música</b> coloca a trilha (abaixa sozinha quando alguém fala).'],
     ['ve_play','Assista e dê zoom','▶ toca a prévia. Os botões − 100% + (ou Ctrl+roda do mouse) dão zoom na tela. Arraste o divisor para aumentar a linha do tempo.'],
     ['ve_cart','Abertura e encerramento (opcional)','<b>🎬 Abertura e encerramento</b> põe uma tela com o logo (MB, Capão, Sesmarias, Aurora ou APAE) no começo e/ou no fim do vídeo, com fade. Vem tudo desmarcado: marque o que quer, escolha o fundo, um texto se quiser (ex.: nome do leilão) e a duração, e clique em <b>Aplicar</b>. Ctrl+Z desfaz; <b>Tirar do vídeo</b> remove.'],
     ['ve_exp','Exporte','Clique em <b>Exportar</b>, escolha o destino (Formato do projeto, Reels/Stories, Feed, WhatsApp, Status, YouTube) e a qualidade. Pode voltar com a seta que a exportação continua em segundo plano; no fim aparecem os botões para baixar e compartilhar. Enquanto exporta, mostra o <b>tempo restante</b>. Em <b>Marca d’água</b> escolha o logo (MB, Capão, Sesmarias, Aurora, APAE ou uma imagem sua), o canto, o tamanho e a opacidade: ele aparece na prévia e no vídeo exportado.']],
  d:['<b>⌨ Atalhos</b>: aperte <b>?</b> (ou clique no ⌨) para ver todas as teclas de atalho do editor; Esc fecha.','<b>🌬 Tirar barulho de fundo</b>: clique num vídeo, abra a aba <b>Áudio</b> e escolha <b>Leve</b>, <b>Médio</b> ou <b>Forte</b>. O vento, o motor e o chiado abaixam, e a voz e o som do animal ficam. Espere aparecer “Som limpo pronto” e aperte ▶ para ouvir; troque para <b>Não</b> para comparar com o original. Comece pelo Médio e, se a voz ficar abafada, use o Leve. <b>Usar em todos os vídeos</b> liga na linha do tempo inteira. Vale na prévia e no vídeo exportado, e o arquivo original não muda. No <b>GC por lote</b> a mesma opção vale para todos os lotes. Conversa de outras pessoas e música que tocava no local não saem.','<b>🔊 Volume igual entre os vídeos</b>: clique num vídeo, abra a aba <b>Áudio</b> e marque a opção. O som de todos os vídeos fica na mesma altura (o baixo sobe e o alto desce), na prévia e no vídeo exportado. Desmarque para voltar ao som original. A música de fundo não muda e o controle de Volume de cada vídeo continua valendo. A mesma opção aparece no <b>GC por lote</b>, para todos os lotes saírem com o som igual.','<b>🚩 Marcadores</b>: enquanto assiste, aperte <b>M</b> (ou o botão 🚩) e fica uma marca azul naquele ponto da linha do tempo, sem pausar nem cortar. Depois vá de marca em marca com <b>,</b> e <b>.</b> (ou os botões ⇤ ⇥, ou clicando na marca) e corte com <b>S</b>. A marca acompanha o vídeo quando você corta ou muda de lugar. Para tirar, aperte M em cima dela ou clique com o botão direito. As marcas não aparecem no vídeo exportado.','<b>✂ Exportar só um trecho</b>: aperte <b>M</b> no começo e no fim do pedaço que você quer e clique em <b>Exportar</b>. Em <b>O que exportar</b>, escolha <b>Só um trecho</b> e confira os pontos em <b>De</b> e <b>Até</b> (cada marca aparece com o número e o tempo). Sem marcas, dá para usar o ponto do cursor. O projeto não é cortado, e o arquivo sai com o tempo do trecho no nome.','<b>🎞 Vários formatos de uma vez</b>: na tela <b>Exportar</b>, marque <b>Vários formatos de uma vez</b> e clique nos que quiser (ex.: YouTube e Reels). Ao lado aparece como fica cada um. Se o formato for diferente do projeto, escolha entre mostrar tudo com bordas pretas ou encher a tela cortando as bordas. Os vídeos são gravados um depois do outro; no fim, <b>Baixar os vídeos</b> baixa todos, cada um com o formato no nome. Funciona junto com “Só um trecho”.','<b>⚠ Vídeo escuro ou tremido</b>: o editor confere os vídeos sozinho e, na tela <b>Exportar</b>, avisa qual está escuro ou tremido. <b>Ver</b> leva até o ponto; para clarear, use a aba <b>Ajustar cores</b>; para tirar a tremida, clique em <b>🎥 Estabilizar</b> ali mesmo. É só um aviso: dá para clicar em <b>Exportar assim mesmo</b>. Para não avisar, desmarque “Avisar se tiver vídeo escuro ou tremido”. No <b>GC por lote</b> o aviso aparece ao lado de cada vídeo da lista.','<b>🎥 Estabilizar vídeo tremido</b>: clique no vídeo, abra a aba <b>Efeitos</b> e clique em <b>Estabilizar vídeo tremido</b>. O editor vê quanto a câmera tremeu e segura a imagem, na prévia e no vídeo exportado. Para as bordas não aparecerem, a imagem aproxima um pouco (o painel mostra quanto). Escolha a força: <b>Leve</b> aproxima menos, <b>Forte</b> segura mais. O GC e os textos por cima não se mexem. Para vários vídeos de uma vez, selecione todos (Ctrl + clique) e use <b>Estabilizar os vídeos tremidos</b>. Clicar de novo enquanto trabalha cancela.','<b>🎬 GC por lote</b>: preencha um gerador de GC no site, escolha os vídeos dos lotes (com o número no nome, ex.: LOTE 05.mp4) e clique em <b>Exportar</b>. Cada vídeo ganha o GC do seu lote e é baixado ao terminar, um depois do outro. Dá para trocar o GC de cada vídeo na lista.','Os avisos do editor (ex.: arquivo que não abriu, quadro congelado, marcador) aparecem num balão embaixo da tela e somem sozinhos; os vermelhos são erros.','<b>⏸ Congelar quadro</b> (tecla <b>C</b>), ao lado do 📷: coloque o cursor num vídeo da trilha principal e clique. O vídeo é dividido ali e entra uma imagem parada daquele quadro por 3 s (bom para mostrar o animal parado com o GC). Para mudar o tempo, puxe a ponta do trecho congelado. Ctrl+Z desfaz.','<b>🎯 Zoom de destaque</b> (tecla <b>Z</b>), ao lado do ⏸: coloque o cursor no ponto do vídeo e clique. Aparece um <b>quadro azul</b> na tela: arraste até a parte que quer destacar (ex.: o focinho ou a marca do animal) e puxe os cantos. Clique em <b>▶ Ver o zoom</b> para conferir: a imagem aproxima, fica ali e volta ao normal, sem mexer no GC nem nos textos por cima. No painel dá para mudar quanto aproxima, a duração (vem com 3 s) e o tempo para aproximar. Na linha do tempo, a barra 🎯 em cima do vídeo muda a hora (arraste) e a duração (puxe as pontas); clique nela para ajustar de novo ou aperte Delete para tirar. Pode pôr vários no mesmo vídeo.','<b>📱 Deitado → em pé</b> (em cima da tela): passa o vídeo deitado para em pé (Reels, Stories), com o quadro acompanhando o animal sozinho. Funciona com todos os vídeos da trilha principal de uma vez. Na primeira vez precisa de internet e demora um pouco mais; o vídeo não sai do seu computador. Se em algum ponto o quadro não ficar bom, <b>pare ali e arraste o vídeo na tela</b>: ele passa a seguir o animal que você mostrou. Na aba <b>Posição</b> dá para tirar as correções, procurar de novo ou parar de seguir. Se já tinha GC no vídeo, puxe de novo para ele vir em pé. Para exportar deitado <b>e</b> em pé do mesmo projeto, use “Encher a tela seguindo o animal” na tela <b>Exportar</b>.','<b>⛶ Tela cheia</b> (tecla <b>T</b>), ao lado do zoom da prévia: mostra o vídeo montado na tela toda para assistir antes de exportar. Espaço toca e pausa, ← → andam e Esc sai.','<b>📋</b> (<b>Shift+F</b>), ao lado do 📷, copia a foto do quadro onde está o cursor (com GC e texto): é só colar com Ctrl+V direto no WhatsApp, sem baixar.','<b>📷</b> (tecla <b>F</b>), ao lado da tesoura, baixa a foto do quadro onde está o cursor, com GC, texto e filtros, no tamanho do vídeo.','<b>Salvar projeto</b> guarda tudo num arquivo .mbvideo para continuar depois.','O editor salva sozinho enquanto você edita. Se a aba fechar ou o computador desligar, ao abrir de novo aparece <b>Recuperar</b> com o vídeo que estava em edição.','Se tentar fechar a aba com trabalho não exportado, o navegador pergunta antes.','Atalhos: espaço toca/pausa, Ctrl+Z desfaz, Delete apaga, Ctrl+D duplica, Ctrl+A seleciona tudo.']},
 {id:'feditor',ic:'🖼️',t:'Editor de fotos',ab:'#feditor',
  o:'Ajusta cores, aplica filtros, corta e endireita, muda o tamanho, borra uma parte, coloca texto, marca d’água e moldura, e faz colagens com várias fotos.',
  s:['Fotos JPG, PNG e WEBP'],
  p:[['fe_abrir','Abra as fotos','<b>+ Abrir fotos</b>, arraste para a janela ou cole uma imagem copiada com Ctrl+V.'],
     ['fe_lista','Escolha a foto','As fotos ficam na lista da esquerda; clique numa para editar. <b>Usar estes ajustes em todas</b> copia a edição para as outras.'],
     ['fe_abas','Use as ferramentas da direita','<b>Ajustes</b> (cor pelo branco, luz, cor, nitidez, com número exato em cada um), <b>Filtros</b>, <b>Cortar e girar</b> (formatos prontos, inclinar o corte, mexer no quadrado ou na imagem, 📐 Endireitar sozinho), <b>Tamanho</b>, <b>Borrar</b> (esconde uma placa ou um rosto), <b>Texto</b>, <b>Marca d’água</b> (arraste na foto) e <b>Moldura</b>.'],
     ['fe_modo','Editar foto ou Colagem','Troque entre editar uma foto e montar uma colagem.'],
     ['fe_colagem','Monte a colagem','Escolha um dos 13 modelos, clique num quadro para escolher a foto, use a roda do mouse para dar zoom só naquele quadro e arraste para posicionar.'],
     ['fe_ren','Renomeie as fotos de uma vez','<b>✎ Renomear fotos</b> abre a lista de fotos. Escreva o modelo (ex.: <b>LOTE {n}</b>), escolha o número inicial e clique em <b>Aplicar a todas</b>: viram LOTE 01, LOTE 02… Dá para corrigir cada nome e escolher se vai “ - EDITADA” no fim. <b>Salvar nomes</b> e pronto.'],
     ['fe_baixar','Baixe','Escolha o formato (JPG, PNG, WEBP) e clique em <b>Baixar</b> (Ctrl+S). <b>Baixar todas (.zip)</b> (Ctrl+Shift+S) baixa todas as fotos editadas de uma vez, com os nomes que você deu. Para mandar no WhatsApp ou por e-mail, em <b>Tamanho</b> escolha o <b>Tamanho máximo do arquivo</b> (ex.: até 1 MB): o editor deixa cada foto leve o suficiente para caber. <b>📋 Copiar</b> (Ctrl+C) copia a foto editada (ou a colagem): é só colar com Ctrl+V direto no WhatsApp, sem baixar.']],
  d:['<b>⌨ Atalhos</b>: aperte <b>?</b> (ou clique no ⌨) para ver todas as teclas de atalho do editor; Esc fecha.','Foto do iPhone em <b>HEIC</b> não abre no navegador. No iPhone, em Ajustes › Câmera › Formatos, escolha <b>Mais compatível</b> (as fotos passam a sair em JPG), ou mande a foto pelo WhatsApp e use a que chegar. Os editores avisam quando isso acontece.','Foto deitada? Clique no <b>⟳</b> embaixo da foto ou aperte <b>R</b> para girar 90° (Shift+R gira para o outro lado), sem precisar abrir a aba Cortar e girar.','<b>📐 Endireitar sozinho</b>, em Cortar e girar: acha as linhas da foto (horizonte, cerca, mesa, parede) e deixa a foto reta, sem cantos vazios. Depois você ainda pode arrastar a foto, dar zoom e girar em <b>Inclinar o corte</b>. Se sobrar canto vazio, clique em <b>⛶ Tirar cantos vazios</b>. Em foto sem linhas retas (só grama, por exemplo), ele avisa e você ajusta à mão.','<b>◎ Cor pelo branco</b>, em Ajustes: tira o tom amarelado ou azulado da foto. Clique em <b>Clicar no branco</b> e depois, na foto, em algo que deveria ser branco ou cinza, como o pelo de um animal branco, uma parede, uma camisa ou um papel. Se não ficou bom, clique em outro ponto; <b>✓ Pronto</b> (ou Esc) termina e <b>↺ Tirar</b> volta à cor original. Não use um branco estourado (claro demais), porque ele já perdeu a cor. Se as fotos foram tiradas no mesmo lugar e com a mesma luz, <b>Usar estes ajustes em todas</b> leva a correção para as outras.','<b>💧 Borrar uma parte</b>: na aba <b>Borrar</b>, arraste na foto em cima do que quer esconder, como a placa de um carro ou o rosto de uma pessoa. Escolha <b>Desfocar</b> ou <b>Quadradinhos</b>, retângulo ou oval, e ajuste a <b>Força</b>. Dá para mover, mudar o tamanho, inclinar e borrar quantas partes quiser. A parte borrada acompanha a foto se você cortar, girar ou espelhar. Antes de enviar, confira se não dá mais para ler; se der, aumente a Força. <b>Usar estes ajustes em todas</b> não leva as partes borradas, porque em cada foto elas ficam num lugar diferente.','<b>Antes</b> mostra a foto sem edição enquanto segura; Ctrl+Z desfaz.','Setas ← → (ou Page Up / Page Down) passam para a foto anterior ou a próxima.','O editor salva sozinho. Se a aba fechar, ao abrir de novo aparece <b>Recuperar</b> com as fotos que estavam em edição.','Se tentar fechar a aba com fotos não baixadas, o navegador pergunta antes.']},
 {id:'textos',ic:'📝',t:'Texto dos lotes (YouTube e WhatsApp)',ab:'#textos',
  o:'Monta o texto de cada lote pronto para o título do YouTube, a descrição do vídeo e o WhatsApp, com o nome do leilão em cima e a localização 📍 embaixo. Ele lê todas as colunas da planilha por conta própria: não depende do modelo escolhido no catálogo.',
  s:['Catálogo interativo aberto','Projeto do catálogo (.json)','Planilha do leilão','Geradores de GC preenchidos'],
  n:'Lotes com quantidade viram “LOTE 21 - 32 FÊMEAS - NOVILHA - CRUZADA - 409KG”. Lotes com registro viram “LOTE 09 - 2 TOUROS - ANIMAL 01: … - ANIMAL 02: …” (com CE é touro, sem CE é matriz, com os dados da cria e da prenhez). Colunas que o site não conhece entram como “NOME DA COLUNA: valor”.',
  p:[['tx','Escolha de onde vêm os lotes','Em <b>Outros</b>, abra <b>Texto dos lotes</b>. Se o catálogo interativo estiver aberto, ele já vem escolhido. Também dá para usar <b>Abrir projeto do catálogo</b> (.json), <b>Importar planilha</b> ou um gerador de GC preenchido.'],
     ['tx','Marque o que entra no texto','A tabela <b>Informações no texto</b> mostra todas as colunas da planilha com um exemplo. As preenchidas já vêm marcadas e as vazias desmarcadas. Desmarque o que não quer no texto (ex.: <b>Número do lote</b>, <b>Observação</b>); o texto muda na hora. <b>Marcar todas</b> e <b>Desmarcar todas</b> ajudam.'],
     ['tx','Nome do leilão e localização','Digite o nome do leilão (ex.: 577° Leilão Virtual - MB Leilões); ele fica salvo. A <b>📍 localização</b> vai no fim, junto da coluna <b>OBSERVAÇÃO</b> (ex.: 📍50KM de Cuiabá sentido Jaciara). A observação não aparece no catálogo, só no texto.'],
     ['tx','Copie ou baixe','Cada lote tem seu texto com o botão <b>Copiar</b>. Dá para corrigir o texto direto na caixa antes de copiar. <b>Copiar todos</b> copia tudo de uma vez e <b>Baixar .txt</b> salva num arquivo.']],
  d:['Lote sem localização sai sem a linha 📍.','Em <b>Lotes com registro</b> dá para trocar a palavra (TOURO, MATRIZ, NOVILHA…) quando o automático não servir.']},
 {id:'fotolote',ic:'📸',t:'Foto do lote (WhatsApp e Instagram)',ab:'#fotolote',
  o:'Junta a foto de cada lote com uma faixa de informações (lote, quantidade, raça, peso, localização…), nas cores da marca, pronta para postar.',
  s:['Catálogo aberto','Planilha do leilão','Geradores de GC preenchidos','Fotos JPG, PNG e WEBP'],
  n:'Lote com quantidade sai com uma foto. Lote com registro (touro, matriz) sai com uma foto por animal.',
  p:[['fl','Escolha de onde vêm os lotes','Em <b>Outros</b>, abra <b>Foto do lote</b>. Com o catálogo aberto, os lotes e as fotos dele já aparecem. Ou clique em <b>Importar planilha</b>, ou escolha um gerador de GC preenchido.'],
     ['fl','Coloque as fotos','Clique em <b>Colocar as fotos</b> (ou arraste todas para a página). Com o número do lote no nome (<b>LOTE 05.jpg</b> ou <b>LOTE 05 ANIMAL 02.jpg</b>) cada uma entra sozinha no lote certo. As que não têm lote no nome ficam numa faixa amarela: escolha o lote na lista e clique na foto.'],
     ['fl','Ajuste a foto','Arraste para posicionar e use o <b>Zoom</b>. <b>Preencher</b> ocupa todo o espaço; <b>Foto inteira</b> mostra a foto sem cortar, com o fundo desfocado. Em <b>Formato</b> escolha <b>Feed 4:5</b>, <b>Quadrada</b> ou <b>Stories</b>.'],
     ['fl','Escolha as informações','Desmarque o que não quer na faixa. Dá para pôr um texto no alto (nome e data do leilão), ligar ou desligar o logo da MB e os telefones de Cadastros e Lances, e trocar as <b>Cores da faixa</b>.'],
     ['fl','Baixe ou copie','<b>Baixar esta foto</b> salva uma, <b>Copiar</b> deixa pronta para colar no WhatsApp (Ctrl+V) e <b>Baixar todas (ZIP)</b> salva todos os lotes que têm foto. No celular aparece também <b>Enviar</b>.']],
  d:['As fotos ficam só enquanto a página estiver aberta. Para outro leilão, clique em <b>Tirar todas as fotos</b>.','Matriz com cria e prenhez tem muita informação: prefira Feed ou Stories, ou desmarque alguns campos.']},
 {id:'frames',ic:'🎞',t:'Extrator de frames',ab:'#frames',
  o:'Tira várias fotos (frames) de cada vídeo para você escolher e baixar só as melhores.',
  s:['Vídeos MP4, MOV, WEBM'],
  p:[['fx_drop','Arraste os vídeos','Escolha quantos <b>frames por vídeo</b> quer e arraste os vídeos.'],
     ['fx_grade','Escolha e baixe','Clique em <b>Ampliar</b> para ver grande ou em <b>Baixar</b> para salvar o frame. Selecione vários e baixe juntos.']]},
 {id:'companheiros',ic:'🐮',t:'Companheiros',ab:'#companheiros',
  o:'Um bichinho em pixel art que passeia pela parte de baixo do site, segue o mouse, pode ser pego e arremessado.',
  s:['Bovinos','Equinos','Granja','Pets','Pantanal'],
  p:[['cp_dex','Escolha a Dex','Cada Dex tem um tipo de bicho e um visual próprio.'],
     ['cp_lista','Veja os bichinhos','Clique na lista (ou use as setas do teclado) para ver o bichinho, a ficha e os atributos.'],
     ['cp_escolher','Escolha o companheiro','Clique no botão (ou Enter). #000 <b>Nenhum</b> tira o bichinho da tela.']],
  d:['Clique no bichinho para fazer carinho; arraste para pegar e solte com o mouse em movimento para arremessar.']},
 {id:'backup',ic:'🗄️',t:'Backup do site',ab:'#outros',
  o:'Salva num arquivo tudo o que o site guarda neste navegador: catálogos em andamento (com fotos, artes e links), tema e preferências.',
  s:['Trocar de computador','Antes de limpar o navegador'],
  p:[['bk','Baixar e restaurar','<b>Baixar backup</b> gera o arquivo .mbbackup. No outro computador, <b>Restaurar backup</b> e escolha o arquivo; a página recarrega com tudo de volta.']]},
 {id:'atalhos',ic:'⌨️',t:'Atalhos e dicas',ab:'',
  o:'Atalhos que funcionam no site.',s:['Geral'],p:[],
  tb:[['Ctrl + K','Abre a busca rápida em qualquer página, também dentro dos editores'],['Ctrl + V','Cola linhas do Excel nos geradores e imagens no editor de fotos'],['Espaço','Toca/pausa no editor de vídeo'],['T','Prévia em tela cheia no editor de vídeo (Esc sai)'],['F','Baixa a foto do quadro no editor de vídeo'],['Shift + F','Copia a foto do quadro para colar no WhatsApp (editor de vídeo)'],['C','Congela o quadro do cursor por 3 s no editor de vídeo'],['Z','Zoom de destaque: aproxima uma parte da tela por alguns segundos no editor de vídeo'],['M','Marca o ponto na linha do tempo do editor de vídeo, mesmo tocando'],[', e .','Vai para a marca anterior / próxima no editor de vídeo'],['Ctrl + Z / Ctrl + Y','Desfaz / refaz nos editores'],['Ctrl + S','Baixa a foto (editor de fotos)'],['Ctrl + C','Copia a foto editada para colar no WhatsApp (editor de fotos)'],['Ctrl + Shift + S','Baixa todas as fotos num .zip (editor de fotos)'],['← / →','Foto anterior / próxima no editor de fotos'],['Delete','Apaga o item selecionado no editor de vídeo e a parte borrada ou o texto selecionado no editor de fotos'],['Ctrl + D','Duplica o item no editor de vídeo'],['Ctrl + A','Seleciona tudo na linha do tempo'],['Ctrl + roda do mouse','Zoom na prévia do editor de vídeo'],['Setas do teclado','Movem o GC (Colocar GC no vídeo) e navegam na Dex dos companheiros'],['Esc','Fecha janelas e limpa a seleção']]}]}];
const css=document.createElement('style');css.textContent=`
#tutorial .tutwrap{max-width:1240px;margin:0 auto;padding:22px 18px 120px;display:grid;grid-template-columns:280px 1fr;gap:22px;align-items:start}
#tutorial .tside{position:sticky;top:12px;background:var(--card,#fff);border:1px solid #e6dccb;border-radius:14px;padding:12px;max-height:calc(100vh - 40px);overflow:auto}
#tutorial .tbusca{width:100%;box-sizing:border-box;border:1px solid #e0d3bd;border-radius:10px;padding:9px 12px;font:inherit;margin-bottom:8px;background:#fffdf8}
#tutorial .tg{font:700 11px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#a08867;margin:12px 6px 6px}
#tutorial .ti{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:none;padding:8px 10px;border-radius:9px;cursor:pointer;font:600 14px 'PopM',system-ui,sans-serif;color:#4a3524}
#tutorial .ti:hover{background:#f6ecd8}#tutorial .ti.on{background:#d9b25f;color:#2a1c12}
#tutorial .ti span{font-size:18px;width:24px;text-align:center}
#tutorial .tmain{min-width:0}
#tutorial .tcard{background:var(--card,#fff);border:1px solid #e6dccb;border-radius:16px;padding:22px 24px;margin-bottom:18px}
#tutorial h2{margin:0 0 6px;font:800 26px 'PopB',sans-serif;color:#6b4320;display:flex;align-items:center;gap:10px}
#tutorial .tdesc{font-size:15px;line-height:1.55;margin:0 0 12px;color:#4a3524}
#tutorial .tserve{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px}
#tutorial .tserve b{font:700 12px system-ui,sans-serif;color:#8a6a45;margin-right:4px}
#tutorial .tserve span{background:#f3e3bf;color:#5a3d1c;border:1px solid #e2c98f;border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:600}
#tutorial .tnota{background:#fff6e0;border-left:4px solid #d9b25f;border-radius:8px;padding:9px 12px;font-size:13.5px;color:#5a3d1c;margin:8px 0 4px}
#tutorial .tabrir{display:inline-flex;align-items:center;gap:6px;background:#d9b25f;color:#2a1c12;border-radius:10px;padding:9px 16px;font:700 14px 'PopB',sans-serif;text-decoration:none;margin-top:8px}
#tutorial .tabrir:hover{filter:brightness(1.07)}
#tutorial .player{background:#1b1410;border-radius:16px;overflow:hidden;margin-bottom:18px;box-shadow:0 10px 30px #0003}
#tutorial .ptela{position:relative;aspect-ratio:960/570;background:#000}
#tutorial .ptela img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .45s}
#tutorial .ptela img.on{opacity:1}
#tutorial .pleg{display:flex;gap:14px;align-items:flex-start;padding:14px 18px;color:#f3e6d2;min-height:66px}
#tutorial .pleg .pn{flex:0 0 auto;width:34px;height:34px;border-radius:50%;background:#ff6a1f;color:#fff;font:800 16px system-ui;display:flex;align-items:center;justify-content:center;border:2px solid #fff}
#tutorial .pleg h4{margin:0 0 3px;font:700 16px 'PopB',sans-serif;color:#ffd98a}
#tutorial .pleg p{margin:0;font-size:14px;line-height:1.5}
#tutorial .pleg b{color:#fff}
#tutorial .pctl{display:flex;align-items:center;gap:10px;padding:0 18px 14px}
#tutorial .pctl button{background:#3a2a1e;color:#f3e6d2;border:0;border-radius:8px;padding:7px 12px;cursor:pointer;font:700 14px system-ui}
#tutorial .pctl button:hover{background:#4d3828}
#tutorial .pctl .pp{background:#d9b25f;color:#2a1c12;min-width:118px}
#tutorial .pbar{flex:1;display:flex;gap:4px}
#tutorial .pbar i{flex:1;height:6px;border-radius:3px;background:#4d3828;cursor:pointer;overflow:hidden;position:relative}
#tutorial .pbar i.f{background:#d9b25f}
#tutorial .pbar i u{position:absolute;inset:0;width:0;background:#d9b25f;text-decoration:none}
#tutorial .passos{display:grid;gap:14px}
#tutorial .passo{display:grid;grid-template-columns:300px 1fr;gap:16px;background:var(--card,#fff);border:1px solid #e6dccb;border-radius:14px;padding:12px;cursor:pointer;transition:box-shadow .15s}
#tutorial .passo:hover{box-shadow:0 6px 18px #0002}
#tutorial .passo.on{border-color:#ff6a1f;box-shadow:0 0 0 2px #ff6a1f55}
#tutorial .passo img{width:100%;border-radius:9px;display:block;border:1px solid #0001}
#tutorial .passo h4{margin:4px 0 6px;font:700 16px 'PopB',sans-serif;color:#6b4320;display:flex;gap:8px;align-items:center}
#tutorial .passo h4 em{font-style:normal;width:26px;height:26px;border-radius:50%;background:#ff6a1f;color:#fff;font:800 13px system-ui;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto}
#tutorial .passo p{margin:0;font-size:14px;line-height:1.55;color:#4a3524}
#tutorial .tdicas{margin:0;padding-left:20px;font-size:14px;line-height:1.6;color:#4a3524}
#tutorial table.tatal{border-collapse:collapse;width:100%;font-size:14px}
#tutorial table.tatal td{padding:9px 10px;border-bottom:1px solid #eee3d1}
#tutorial table.tatal td:first-child{white-space:nowrap;width:1%}
#tutorial kbd{background:#f3e3bf;border:1px solid #d9b25f;border-bottom-width:3px;border-radius:6px;padding:2px 8px;font:700 12px ui-monospace,monospace;color:#4a3524}
[data-theme=dark] #tutorial .tside,[data-theme=dark] #tutorial .tcard,[data-theme=dark] #tutorial .passo{background:#2a2420;border-color:#4a3d2c}
[data-theme=dark] #tutorial .ti,[data-theme=dark] #tutorial .tdesc,[data-theme=dark] #tutorial .passo p,[data-theme=dark] #tutorial .tdicas,[data-theme=dark] #tutorial table.tatal{color:#eadcc8}
[data-theme=dark] #tutorial h2,[data-theme=dark] #tutorial .passo h4{color:#e9c27a}
[data-theme=dark] #tutorial .ti:hover{background:#3a312a}[data-theme=dark] #tutorial .ti.on{background:#d9b25f;color:#2a1c12}
[data-theme=dark] #tutorial .tbusca{background:#1f1a16;border-color:#4a3d2c;color:#eee}
[data-theme=dark] #tutorial .tnota{background:#3a2f20;color:#f0dcb8}
[data-theme=dark] #tutorial table.tatal td{border-color:#4a3d2c}
@media(max-width:860px){#tutorial .tutwrap{grid-template-columns:1fr;padding:12px 10px 110px;gap:12px}#tutorial .tside{position:static;max-height:42vh}#tutorial .passo{grid-template-columns:1fr}#tutorial .tcard{padding:16px}#tutorial h2{font-size:21px}}`;document.head.appendChild(css);
let IMG=null;const img=n=>{if(!IMG){try{IMG=JSON.parse($('tutImgs').textContent);}catch(e){IMG={};}}return IMG[n]||'';};
const raiz=$('tutWrap');if(!raiz)return;
raiz.innerHTML='<aside class="tside"><input class="tbusca" placeholder="🔍 Buscar no tutorial…"><div class="tlist"></div></aside><div class="tmain"></div>';
const lista=raiz.querySelector('.tlist'),main=raiz.querySelector('.tmain'),busca=raiz.querySelector('.tbusca');
const todos=TUT.flatMap(g=>g.it);let atual=null,timer=null,idx=0,tocando=false;
function monta(f){f=(f||'').toLowerCase();lista.innerHTML='';TUT.forEach(g=>{const its=g.it.filter(t=>!f||(t.t+' '+t.o+' '+t.s.join(' ')+' '+t.p.map(p=>p[1]+' '+p[2]).join(' ')).toLowerCase().includes(f));if(!its.length)return;
  lista.insertAdjacentHTML('beforeend','<div class="tg">'+g.g+'</div>');its.forEach(t=>{const b=document.createElement('button');b.type='button';b.className='ti'+(atual===t.id?' on':'');b.innerHTML='<span>'+t.ic+'</span>'+t.t;b.onclick=()=>abre(t.id,true);lista.appendChild(b);});});}
busca.oninput=()=>monta(busca.value);
function para(){clearInterval(timer);timer=null;tocando=false;const b=main.querySelector('.pp');if(b)b.textContent='▶ Assistir';}
function mostra(i){const t=todos.find(x=>x.id===atual);if(!t||!t.p.length)return;idx=(i+t.p.length)%t.p.length;const p=t.p[idx];
  main.querySelectorAll('.ptela img').forEach((im,k)=>im.classList.toggle('on',k===idx));
  main.querySelector('.pleg').innerHTML='<span class="pn">'+(idx+1)+'</span><div><h4>'+p[1]+'</h4><p>'+p[2]+'</p></div>';
  main.querySelectorAll('.pbar i').forEach((b,k)=>{b.className=k<idx?'f':'';const u=b.querySelector('u');u.style.transition='none';u.style.width='0';});
  main.querySelectorAll('.passo').forEach((b,k)=>b.classList.toggle('on',k===idx));
  if(tocando){const u=main.querySelectorAll('.pbar i u')[idx];requestAnimationFrame(()=>{u.style.transition='width 5.5s linear';u.style.width='100%';});}}
function toca(){if(tocando){para();return;}const t=todos.find(x=>x.id===atual);tocando=true;main.querySelector('.pp').textContent='❚❚ Pausar';
  if(idx>=t.p.length-1)idx=-1;mostra(idx+1);timer=setInterval(()=>{if(idx>=t.p.length-1){para();return;}mostra(idx+1);},5500);}
function abre(id,rolar){para();atual=id;const t=todos.find(x=>x.id===id);monta(busca.value);idx=0;
  let h='<div class="tcard"><h2>'+t.ic+' '+t.t+'</h2><p class="tdesc">'+t.o+'</p><div class="tserve"><b>SERVE PARA:</b>'+t.s.map(s=>'<span>'+s+'</span>').join('')+'</div>'+(t.n?'<div class="tnota">ℹ️ '+t.n+'</div>':'')+(t.ab?'<a class="tabrir" href="'+t.ab+'">Abrir agora →</a>':'')+'</div>';
  if(t.p.length){h+='<div class="player"><div class="ptela">'+t.p.map((p,k)=>'<img alt="Passo '+(k+1)+'" src="'+img(p[0])+'">').join('')+'</div><div class="pleg"></div><div class="pctl"><button type="button" class="pv">◀</button><button type="button" class="pp">▶ Assistir</button><button type="button" class="px">▶</button><div class="pbar">'+t.p.map(()=>'<i><u></u></i>').join('')+'</div></div></div>';
    h+='<div class="tcard" style="padding-bottom:12px"><div class="tg" style="margin:0 0 12px">Passo a passo</div><div class="passos">'+t.p.map((p,k)=>'<div class="passo"><img loading="lazy" alt="" src="'+img(p[0])+'"><div><h4><em>'+(k+1)+'</em>'+p[1]+'</h4><p>'+p[2]+'</p></div></div>').join('')+'</div></div>';}
  if(t.tb)h+='<div class="tcard"><table class="tatal">'+t.tb.map(([k,v])=>'<tr><td>'+k.split(' / ').map(x=>x.split(' + ').map(y=>'<kbd>'+y+'</kbd>').join(' + ')).join(' / ')+'</td><td>'+v+'</td></tr>').join('')+'</table></div>';
  if(t.d)h+='<div class="tcard"><div class="tg" style="margin:0 0 8px">Dicas</div><ul class="tdicas">'+t.d.map(d=>'<li>'+d+'</li>').join('')+'</ul></div>';
  main.innerHTML=h;
  if(t.p.length){main.querySelector('.pv').onclick=()=>{para();mostra(idx-1);};main.querySelector('.px').onclick=()=>{para();mostra(idx+1);};main.querySelector('.pp').onclick=toca;
    main.querySelectorAll('.pbar i').forEach((b,k)=>b.onclick=()=>{para();mostra(k);});
    main.querySelectorAll('.passo').forEach((b,k)=>b.onclick=()=>{para();mostra(k);main.querySelector('.player').scrollIntoView({behavior:'smooth',block:'start'});});mostra(0);}
  if(rolar){if(innerWidth<860)main.scrollIntoView({behavior:'smooth',block:'start'});else window.scrollTo({top:0,behavior:'smooth'});}}
monta('');abre('inicio');
window.mbTut={itens:todos,abre:id=>{busca.value='';abre(id);}}; // usado pela busca rápida
new MutationObserver(()=>{if(!$('tutorial').classList.contains('on'))para();}).observe($('tutorial'),{attributes:true,attributeFilter:['class']});
})();


/* ===== Busca rápida (Ctrl+K): acha qualquer gerador, catálogo, ferramenta ou assunto do tutorial =====
   A lista sai sozinha dos cartões das abas e do tutorial: ferramenta nova com cartão já aparece aqui. */
(()=>{
const $=id=>document.getElementById(id),bt=$('btnBusca');if(!bt)return;
const css=document.createElement('style');css.textContent=`
.busca{width:min(620px,calc(100vw - 24px));max-width:none;margin:9vh auto auto;padding:0;border:2px solid var(--gold);border-radius:14px;background:var(--panel);color:var(--txt);box-shadow:0 18px 50px rgba(0,0,0,.4);overflow:hidden}
.busca::backdrop{background:rgba(20,12,6,.55)}
.busca .bqt{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line)}
.busca input{flex:1;min-width:0;width:auto;border:0;outline:0;background:transparent;color:var(--txt);font:inherit;font-size:17px;padding:8px 6px}
.busca .bqx{border:1px solid var(--line);background:var(--sub);color:var(--txt);border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer}
.busca .bql{max-height:min(56vh,460px);overflow:auto;padding:6px}
.busca .bqg{font-size:12px;font-weight:700;color:var(--mut);padding:10px 10px 4px}
.busca .bqi{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:9px;cursor:pointer}
.busca .bqi>div{flex:1;min-width:0}.busca .bqi b,.busca .bqi small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.busca .bqi b{font-size:15px}.busca .bqi small{font-size:12.5px;color:var(--mut)}
.busca .bqi>span{flex:0 0 auto;font-size:12px;font-weight:700;background:var(--sub);color:var(--txt);border-radius:999px;padding:3px 10px}
.busca .bqi[aria-selected=true]{background:var(--on);box-shadow:inset 0 0 0 1.5px var(--gold)}
.busca .bqv{padding:22px 14px;text-align:center;color:var(--mut)}
@media(max-width:600px){.busca{margin-top:10px}.busca .bqi>span{padding:3px 8px;font-size:11px}}`;document.head.appendChild(css);
// sem acento, sem ponto (P.O = PO) e tudo minúsculo
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f.]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const FORA=new Set('de do da dos das o a os as e em no na para pra com um uma'.split(' '));
const raiz=w=>w.length>3?w.replace(/([rz])es$/,'$1').replace(/s$/,''):w; // matrizes = matriz, fotos = foto
const palavras=q=>{const w=norm(q).split(' ').filter(Boolean),u=w.filter(x=>!FORA.has(x));return(u.length?u:w).map(raiz);};
const puro=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent;};
let ITENS=null;
function lista(){
  if(ITENS)return ITENS;
  const tut=(window.mbTut||{itens:[]}).itens,texto=t=>[t.o,...t.s,...t.p.map(p=>p[1]+' '+p[2]),...(t.d||[])].map(puro).join(' ');
  const L=[],novo=(t,d,marca,extra,ir,como)=>L.push({t,d,marca,ir,como,nt:' '+norm(t),nm:' '+norm(marca),nd:' '+norm(d),nx:' '+norm(extra)});
  const vistos=new Set();
  document.querySelectorAll('section .cards a.card[href^="#"]').forEach(c=>{
    const h=c.getAttribute('href'),aba=$('tabbtn-'+c.closest('section').id);if(vistos.has(h))return;vistos.add(h);
    novo(c.querySelector('h3').textContent,c.querySelector('p').textContent,aba?aba.textContent:'',(/^#gc-/.test(h)?'gerador ':'')+tut.filter(t=>t.ab===h).map(texto).join(' '),()=>vai(h));});
  // o que está no tutorial e não tem cartão próprio
  tut.filter(t=>/^#/.test(t.ab)&&!['#home','#outros'].includes(t.ab)&&!vistos.has(t.ab)).forEach(t=>{vistos.add(t.ab);novo(t.t,puro(t.o),'Outros',texto(t),()=>vai(t.ab));});
  const bk=document.querySelector('#outros .bkp');
  if(bk)novo('Backup do site','Baixar ou restaurar o que o site guarda neste navegador.','Outros','salvar computador',()=>{vai('#outros');bk.scrollIntoView({block:'center'});});
  tut.forEach(t=>novo(t.t,puro(t.o),'Tutorial',texto(t)+' '+(t.tb||[]).map(x=>x.join(' ')).join(' '),()=>{vai('#tutorial');window.mbTut.abre(t.id);},true));
  return ITENS=L;
}
function vai(h){
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); // fecha foto ampliada que esteja por cima
  if(location.hash===h)dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=h;
}
// toda palavra digitada precisa aparecer; vale mais no nome, depois na marca, na descrição e no texto do tutorial
function pontos(x,ws){let s=0;for(const w of ws){const n=x.nt.includes(' '+w)?10:x.nm.includes(' '+w)?8:x.nt.includes(w)?5:x.nd.includes(' '+w)?3:x.nx.includes(' '+w)?1:0;if(!n)return 0;s+=n;}return s;}

const dlg=document.createElement('dialog');dlg.className='busca';dlg.setAttribute('aria-label','Busca rápida');
dlg.innerHTML='<div class="bqt"><span aria-hidden="true">🔍</span><input type="text" role="combobox" aria-expanded="true" aria-controls="bqLista" aria-autocomplete="list" aria-label="O que você procura?" placeholder="Buscar gerador, catálogo ou ferramenta…" autocomplete="off" spellcheck="false" enterkeyhint="go"><button type="button" class="bqx">Fechar</button></div><div class="bql" id="bqLista" role="listbox" aria-label="Resultados"></div>';
document.body.appendChild(dlg);
const inp=dlg.querySelector('input'),box=dlg.querySelector('.bql');let res=[],sel=0;
function marca(i,rola){sel=i;box.querySelectorAll('.bqi').forEach((e,k)=>{const on=k===i;e.setAttribute('aria-selected',on);if(on){inp.setAttribute('aria-activedescendant',e.id);if(rola)e.scrollIntoView({block:'nearest'});}});}
function mostra(){
  const ws=palavras(inp.value),L=lista();
  const acha=como=>L.filter(x=>!!x.como===como).map((x,i)=>({x,i,p:pontos(x,ws)})).filter(r=>r.p).sort((a,b)=>b.p-a.p||a.i-b.i).map(r=>r.x);
  const tools=ws.length?acha(false):L.filter(x=>!x.como),como=ws.length?acha(true).slice(0,4):[];
  res=[...tools,...como];box.innerHTML='';inp.removeAttribute('aria-activedescendant');
  if(!res.length){const v=document.createElement('div');v.className='bqv';v.textContent='Nada encontrado. Tente outra palavra, como “corte”, “matriz” ou “vídeo”.';box.appendChild(v);return;}
  let g=null;res.forEach((x,i)=>{
    const t=x.como?'Como fazer':ws.length?'Abrir':x.marca;
    if(t!==g){g=t;const h=document.createElement('div');h.className='bqg';h.setAttribute('role','presentation');h.textContent=t;box.appendChild(h);}
    const e=document.createElement('div'),d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small'),m=document.createElement('span');
    e.className='bqi';e.id='bq'+i;e.setAttribute('role','option');b.textContent=x.t;s.textContent=x.d;m.textContent=x.marca;d.append(b,s);e.append(d,m);
    e.onmousemove=()=>{if(sel!==i)marca(i);};e.onclick=()=>abre(i);box.appendChild(e);});
  box.scrollTop=0;marca(0);
}
function abre(i){const x=res[i];if(!x)return;dlg.close();x.ir();}
function busca(){if(dlg.open){dlg.close();return;}inp.value='';dlg.showModal();mostra();inp.focus();}
inp.oninput=mostra;bt.onclick=busca;dlg.querySelector('.bqx').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg)dlg.close();};
dlg.addEventListener('keydown',e=>{
  e.stopPropagation();if(e.isComposing)return;
  const n=res.length;
  if(e.key==='ArrowDown'&&n){e.preventDefault();marca((sel+1)%n,true);}
  else if(e.key==='ArrowUp'&&n){e.preventDefault();marca((sel+n-1)%n,true);}
  else if(e.key==='Enter'&&e.target===inp){e.preventDefault();abre(sel);}});
const atalho=e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopPropagation();if(!e.repeat)busca();}};
addEventListener('keydown',atalho,true);
['feFrame','veFrame'].forEach(id=>{const f=$(id);if(f)f.addEventListener('load',()=>{try{f.contentWindow.addEventListener('keydown',atalho,true);}catch(e){}});}); // o atalho também vale dentro dos editores
})();


/* ===== Novidades: aviso de versão nova e resumo do que mudou =====
   Ao publicar uma mudança, troque o ?v= no index.html (e window.MBV) e acrescente
   a entrada no topo da lista abaixo, com o mesmo v. */
(()=>{
const NOVIDADES=[
 {v:'20261231a',d:'31/12',it:[
   'Editor de fotos: botão ⟳ embaixo da foto e tecla R giram a foto 90° em qualquer aba (Shift+R gira para o outro lado).']},
 {v:'20261230a',d:'30/12',it:[
   'Editores de vídeo e de fotos: aperte ? (ou clique no ⌨) para ver a lista de todas as teclas de atalho.']},
 {v:'20261229a',d:'29/12',it:[
   'Editor de vídeo: Ctrl+V cola direto uma foto, um print ou um vídeo copiado, sem precisar salvar o arquivo antes. Se você copiou um item da linha do tempo (Ctrl+C), o Ctrl+V continua colando o item.']},
 {v:'20261228a',d:'28/12',it:[
   'Editor de vídeo: ao importar vários arquivos de uma vez, o aviso agora mostra todos os que não abriram (antes só aparecia o último).',
   'Editor de vídeo: avisos longos ficam mais tempo na tela.']},
 {v:'20261227a',d:'27/12',it:[
   'Editor de fotos: abrir um arquivo que não é foto (ou foto HEIC do iPhone) não trava mais o editor.',
   'Editores de fotos e vídeo: foto HEIC do iPhone agora mostra como resolver (formato Mais compatível no iPhone ou mandar pelo WhatsApp).']},
 {v:'20261226a',d:'26/12',it:[
   'Editor de vídeo: botão ⛶ (tecla T) mostra a prévia em tela cheia para assistir ao vídeo montado antes de exportar. Esc sai.']},
 {v:'20261225f',d:'25/12',it:[
   'Editor de vídeo: 🎥 Estabilizar vídeo tremido, na aba Efeitos. Tira a tremida da mão, com força Leve, Média ou Forte. O botão também aparece no aviso de vídeo tremido da tela Exportar.']},
 {v:'20261225e',d:'25/12',it:[
   'Editor de vídeo: na aba Áudio, “Tirar barulho de fundo” abaixa o vento, o motor e o chiado e deixa a voz e o som do animal. Tem Leve, Médio e Forte (também no GC por lote).']},
 {v:'20261225d',d:'25/12',it:[
   'Catálogos: o site avisa quando a mesma foto está em dois lotes, nas abas Fotos e Gerar. Se for de propósito, clique em “É assim mesmo”.']},
 {v:'20261225c',d:'25/12',it:[
   '🔍 Busca rápida: clique em Buscar no alto do site (ou aperte Ctrl+K) e escreva o nome do gerador, catálogo ou ferramenta. Enter abre na hora.']},
 {v:'20261225b',d:'25/12',it:[
   'Editor de fotos: ◎ Clicar no branco (em Ajustes) tira o tom amarelado ou azulado. É só clicar em algo que deveria ser branco na foto.']},
 {v:'20261225a',d:'25/12',it:[
   'Editor de vídeo: botão 📋 (Shift+F) ao lado do 📷 copia a foto do quadro, com GC e texto, para colar direto no WhatsApp.']},
 {v:'20261224d',d:'24/12',it:[
   'Editor de vídeo: 📱 Deitado → em pé. Passa o vídeo deitado para em pé (Reels, Stories) com o quadro acompanhando o animal sozinho. Se sair do lugar, é só arrastar o vídeo na tela.']},
 {v:'20261224c',d:'24/12',it:[
   'Editor de vídeo: na tela Exportar, dá para exportar só um trecho, entre dois marcadores (tecla M) ou a partir do cursor.',
   'Editor de vídeo: exporte vários formatos de uma vez, como YouTube e Reels, vendo antes como fica cada um.']},
 {v:'20261224b',d:'24/12',it:[
   'Editor de fotos: nova aba Borrar. Arraste em cima da placa de um carro ou do rosto de uma pessoa para esconder, desfocando ou com quadradinhos.']},
 {v:'20261224a',d:'24/12',it:[
   'Editor de fotos: botão 📋 Copiar (Ctrl+C). Copia a foto editada ou a colagem para colar direto no WhatsApp com Ctrl+V, sem precisar baixar.']},
 {v:'20261223c',d:'23/12',it:[
   'Novo em Outros: 📸 Foto do lote. Junta a foto de cada lote com a faixa de informações, pronta para WhatsApp e Instagram (feed, quadrada ou Stories). Baixe uma por uma ou todas de uma vez.']},
 {v:'20261223b',d:'23/12',it:[
   'Editor de vídeo: 🎯 Zoom de destaque (tecla Z). Aproxima uma parte da tela por alguns segundos e volta ao normal, sem mexer no GC. Você escolhe a parte arrastando o quadro azul.']},
 {v:'20261223a',d:'23/12',it:[
   'Editor de vídeo: os avisos agora aparecem num balão embaixo da tela enquanto você edita (antes só apareciam na tela de exportação).']},
 {v:'20261222c',d:'22/12',it:[
   'Editor de vídeo: na aba Áudio, “Volume igual entre os vídeos” deixa todos os vídeos com o som na mesma altura. Liga e desliga quando quiser (também no GC por lote).',
   'Editor de vídeo: 🚩 marcadores. Aperte M enquanto assiste para marcar o ponto e depois use , e . para ir de marca em marca e cortar no lugar certo.',
   'Editor de vídeo: antes de exportar, avisa se tiver vídeo escuro ou tremido. É só aviso, dá para exportar assim mesmo.']},
 {v:'20261222b',d:'22/12',it:[
   'Editor de fotos: 📐 Endireitar sozinho (em Cortar e girar) deixa reta a foto torta. Depois ainda dá para arrastar, dar zoom e girar livremente.']},
 {v:'20261222a',d:'22/12',it:[
   'Editor de vídeo: ⏸ Congelar quadro (tecla C). Divide o vídeo no cursor e coloca uma imagem parada daquele quadro por 3 s.']},
 {v:'20261221d',d:'21/12',it:[
   'Catálogo Nelore Sesmarias com modelo novo (azul, lote no círculo) para Touro, Matriz Prenha, Matriz + Cria e Matriz Prenha + Cria.',
   'Na aba Layout do catálogo da Sesmarias: espaço opcional para a logo da fazenda (canto de cima) e da assessoria (rodapé, com o título ASSESSORIA).']},
 {v:'20261221c',d:'21/12',it:[
   'Editor de vídeo: 🎬 GC por lote. Escolha os vídeos dos lotes e o editor coloca o GC certo em cada um e exporta todos em fila, um vídeo por lote.']},
 {v:'20261221b',d:'21/12',it:[
   'Editor de vídeo: botão 📷 (ou tecla F) baixa a foto do quadro onde está o cursor, com GC e texto, no tamanho do vídeo.',
   'Editor de fotos: em Tamanho, escolha o tamanho máximo do arquivo (ex.: até 1 MB para WhatsApp).',
   'O site agora avisa quando sai uma versão nova e mostra aqui o que mudou.']},
];
const $=id=>document.getElementById(id),V=window.MBV||'';
const css=document.createElement('style');css.textContent=`
.novid{position:fixed;right:18px;bottom:18px;z-index:9998;width:min(380px,calc(100% - 36px));background:var(--panel);color:var(--txt);border:2px solid var(--gold);border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.3);padding:14px 16px;font-size:14px}
.novid h4{margin:0 0 6px;font-size:15px}.novid ul{margin:0 0 10px;padding-left:18px;max-height:40vh;overflow:auto}.novid li{margin:4px 0}.novid small{color:var(--mut)}
.novid .bt{display:flex;gap:8px;justify-content:flex-end}.novid button{border:1px solid var(--line);background:var(--sub);color:var(--txt);border-radius:8px;padding:6px 12px;cursor:pointer;font:inherit}
.novid button.go{background:var(--brown);border-color:var(--brown);color:#fff;font-weight:700}`;document.head.appendChild(css);
function caixa(html,botoes){const old=document.querySelector('.novid');if(old)old.remove();const b=document.createElement('div');b.className='novid';b.innerHTML=html+'<div class="bt"></div>';
  botoes.forEach(([t,go,fn])=>{const x=document.createElement('button');x.textContent=t;if(go)x.className='go';x.onclick=()=>{b.remove();fn&&fn();};b.querySelector('.bt').appendChild(x);});document.body.appendChild(b);return b;}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 1) mostra o que mudou desde a última versão que esta pessoa viu
let visto=null;try{visto=localStorage.getItem('mb_novidades');}catch(e){}
const novas=visto?NOVIDADES.filter(n=>n.v>visto):NOVIDADES.slice(0,1);
const marca=()=>{try{localStorage.setItem('mb_novidades',(NOVIDADES[0]||{}).v||V);}catch(e){}};
if(novas.length)setTimeout(()=>caixa(`<h4>🆕 Novidades no site</h4>${novas.map(n=>`<small>${esc(n.d)}</small><ul>${n.it.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`).join('')}`,
  [['Ver o tutorial',false,()=>{marca();if(window.abrirAba)abrirAba('tutorial');}],['Entendi',true,marca]]),1500);
// 2) enquanto o site está aberto, confere se saiu versão nova
let avisou=false;
async function confere(){if(avisou||!V||document.hidden)return;
  try{const t=await (await fetch('index.html?_='+Date.now(),{cache:'no-store'})).text();const m=t.match(/window\.MBV='([^']+)'/);
    if(m&&m[1]!==V){avisou=true;caixa('<h4>🔄 Saiu uma versão nova do site</h4><p style="margin:0 0 10px">Atualize a página para usar. O que estiver nos editores de foto e vídeo pode ser recuperado depois.</p>',[['Depois',false],['Atualizar agora',true,()=>location.reload()]]);}}
  catch(e){}}
setInterval(confere,10*60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)confere();});
window.mbConfereVersao=confere;
})();
