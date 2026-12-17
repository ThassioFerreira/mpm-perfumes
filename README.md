# MPN Perfumes — Nova Vitrine Digital

Vitrine digital de perfumaria boutique desenvolvida para a **MPN Perfumes (Marcelo Pereira Nunes Perfumes)** em HTML5, CSS3 e JavaScript puro modular, pronta para publicação direta na Vercel sem etapa de build.

## O que foi melhorado em relação ao site anterior
- **Identidade visual Híbrido Luxo:** Cabeçalho, hero editorial, seção de ateliê e rodapé em preto obsidian com detalhes em dourado champagne, combinados à vitrine clara em marfim que valoriza os frascos em pedestais fotográficos limpos.
- **Catálogo completo e unificado:** Todos os **73 perfumes** (masculinos, femininos e unissex), **9 difusores de ambiente** (removendo repetições antigas) e **4 sabonetes líquidos** em um único ponto de dados (`data/catalog.js`).
- **Descoberta rápida:** Busca instantânea por nome, marca ou nota olfativa, abas de categoria com contadores, chips de família olfativa e ordenação.
- **Conversão para WhatsApp:** Ficha detalhada em modal (com sugestões relacionadas e link compartilhável) e **Minha Lista de Consulta** lateral que envia todos os itens selecionados já formatados para o WhatsApp `(21) 96425-9508`.
- **Responsividade real:** Menu lateral mobile com accordion funcional e layout fluido para celular, tablet e desktop.

## Como rodar localmente
Como os dados ficam em `data/catalog.js` (`window.MPN_CATALOG`), você pode abrir `index.html` diretamente ou subir um servidor estático simples:

```bash
python -m http.server 8080
```

Depois acesse `http://localhost:8080`.

## Como publicar na Vercel
1. Faça push desta pasta para o repositório Git do projeto (ou importe diretamente na Vercel).
2. Deixe **Framework Preset** como `Other` (estático) e **Build Command** vazio.
3. O deploy servirá `index.html` e os diretórios `assets/`, `css/`, `data/` e `js/` diretamente.

## Como editar produtos, WhatsApp ou adicionar preços no futuro
Todas as informações comerciais ficam centralizadas em `data/catalog.js`:
- **Alterar WhatsApp ou textos institucionais:** edite o objeto `config` no topo de `data/catalog.js`.
- **Adicionar ou editar um perfume/difusor/sabonete:** basta adicionar ou editar um objeto dentro do array `products` em `data/catalog.js` e colocar a imagem correspondente em `assets/perfumes/`.
- **Caso decida exibir preços:**
  - Para **um produto específico**, adicione `"price": "R$ 100,00",` dentro do item em `data/catalog.js` (não esqueça da vírgula no final da linha!).
  - Para definir um **preço padrão por categoria inteira** sem editar os 73 perfumes um por um, preencha `config.defaultPrices` no topo de `data/catalog.js` (`"perfume"`, `"difusor"`, `"sabonete"`). O valor de um item específico sempre sobrescreve o padrão da categoria.
