/* Configuração do Gerador de Artes ILUMI. É o único arquivo a mexer na instalação. */
window.CONFIG = {
  // Onde está o index.html do Banco de Produtos. No GitHub Pages, o banco e o gerador ficam lado a lado.
  // Em outro domínio, use o endereço completo; o servidor do banco precisa liberar CORS.
  BANCO_URL: '../banco-de-produtos/index.html',

  // Tamanho pedido ao Google Drive para a foto da arte e para as miniaturas da busca.
  FOTO_PX: 1600,
  MINI_PX: 240,

  HISTORICO_MAX: 30,
};
