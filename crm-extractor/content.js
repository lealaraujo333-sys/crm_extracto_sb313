// Content script para monitoramento adicional da página
// Este arquivo é injetado automaticamente em todas as páginas

(function() {
  'use strict';
  
  // Função auxiliar para limpar texto de observações
  function cleanObservations(element) {
    if (!element) return '';
    
    const clone = element.cloneNode(true);
    
    // Remove elementos "ler mais" / "ver mais"
    const readMoreElements = clone.querySelectorAll('[class*="read-more"], [class*="ver-mais"], [class*="ler-mais"]');
    readMoreElements.forEach(el => el.remove());
    
    // Remove links e botões
    const links = clone.querySelectorAll('a, button');
    links.forEach(el => el.remove());
    
    return clone.textContent.trim();
  }
  
  // Função para detectar mudanças na página (SPA)
  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      console.log('CRM Data Extractor: Página alterada, pronto para nova extração');
    }
  }).observe(document, { subtree: true, childList: true });
  
  // Adiciona método global para extração mais robusta
  window.crmExtractorUtils = {
    cleanText: function(text) {
      return text
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, ' ')
        .trim();
    },
    
    findCellByDataName: function(row, dataName) {
      const cell = row.querySelector(`.grid-cell[data-name="${dataName}"]`);
      return cell ? this.cleanText(cell.textContent) : '';
    },
    
    extractObservations: function(row) {
      // Tenta múltiplas estratégias para encontrar observações
      const selectors = [
        '.grid-cell[data-name*="observ"]',
        '.grid-cell[data-name*="Observ"]',
        '.grid-cell[data-name*="historico"]',
        '.grid-cell[data-name*="Historico"]',
        '.grid-cell .historico',
        '.grid-cell .observacoes'
      ];
      
      for (const selector of selectors) {
        const cell = row.querySelector(selector);
        if (cell) {
          return cleanObservations(cell);
        }
      }
      
      return '';
    }
  };
  
  console.log('CRM Data Extractor: Content script carregado e pronto');
})();