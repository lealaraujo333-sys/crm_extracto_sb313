let extractedData = [];

document.getElementById('extractBtn').addEventListener('click', extractData);
document.getElementById('extractOldBtn').addEventListener('click', extractOldContracts);
document.getElementById('copyBtn').addEventListener('click', copyToClipboard);

async function extractOldContracts() {
  const extractBtn = document.getElementById('extractOldBtn');
  const content = document.getElementById('content');
  
  extractBtn.disabled = true;
  
  content.innerHTML = `
    <div class="loading">
      <div class="spinner"></div>
      <p>Extraindo contratos antigos...</p>
    </div>
  `;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractOldContractsData
    });

    if (results && results[0] && results[0].result) {
      extractedData = results[0].result;
      
      if (extractedData.length > 0) {
        displayData(extractedData);
        const validCount = extractedData.filter(r => r.valido).length;
        document.getElementById('copyBtn').disabled = validCount === 0;
        document.getElementById('stats').style.display = 'flex';
        document.getElementById('count').textContent = `${validCount} válidos de ${extractedData.length} total`;
      } else {
        content.innerHTML = `
          <div class="empty-state">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            <p><strong>Nenhum contrato antigo encontrado</strong></p>
            <p style="margin-top: 8px; font-size: 12px;">Verifique se você está na página correta</p>
          </div>
        `;
      }
    }
  } catch (error) {
    content.innerHTML = `
      <div class="empty-state">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
        <p><strong>Erro ao extrair dados</strong></p>
        <p style="margin-top: 8px; font-size: 12px;">${error.message}</p>
      </div>
    `;
  } finally {
    extractBtn.disabled = false;
  }
}

function extractOldContractsData() {
  const data = [];
  
  // Função para limpar formatação de telefone
  const cleanPhone = (phone) => {
    return phone.replace(/[\(\)\-\s]/g, '');
  };
  
  // Função para validar telefone (10 ou 11 dígitos)
  const isValidPhone = (phone) => {
    return phone.length === 10 || phone.length === 11;
  };
  
  // Função para formatar nome (APENAS primeiro nome, primeira letra em maiúscula)
  const formatName = (fullName) => {
    if (!fullName) return '';
    
    // Remove sufixos como "- S.O.", "- S.A.", "- " no final
    let cleanedName = fullName.replace(/\s*-\s*[A-Z\.]*\s*$/, '').trim();
    
    const firstName = cleanedName.split(/\s+/)[0];
    
    return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
  };
  
  // Busca todas as linhas da tabela de contratos antigos
  const rows = document.querySelectorAll('.grid-row');
  
  rows.forEach(row => {
    const cells = Array.from(row.querySelectorAll('.grid-cell'));
    
    let nome = '';
    let todosTelefones = [];
    
    cells.forEach((cell, index) => {
      const dataName = cell.getAttribute('data-name');
      const text = cell.textContent.trim();
      
      // Pega especificamente o nome do PACIENTE
      if (dataName === 'Paciente') {
        nome = formatName(text);
      }
      
      // Procura por telefones em QUALQUER célula que contenha números no formato de telefone
      // Ignora emails (que têm @)
      if (!text.includes('@') && text.match(/\(?\d{2}\)?[\s\-]?\d{4,5}[\s\-]?\d{4}/)) {
        // Divide por vírgula, quebra de linha ou ponto-e-vírgula
        const numeros = text.split(/[,;\n\r]+/);
        numeros.forEach(num => {
          const numeroLimpo = num.trim();
          // Verifica se realmente parece um telefone completo (não cortado)
          if (numeroLimpo.match(/\(?\d{2}\)?[\s\-]?\d{4,5}[\s\-]?\d{4}$/)) {
            const telefone = cleanPhone(numeroLimpo);
            // Só adiciona se tiver 10 ou 11 dígitos (telefone válido)
            if (telefone.length >= 10 && telefone.length <= 11) {
              todosTelefones.push(telefone);
            }
          }
        });
      }
    });
    
    // Adiciona APENAS o ÚLTIMO telefone (mais recente) para este paciente
    if (nome && todosTelefones.length > 0) {
      const telefone = todosTelefones[todosTelefones.length - 1];
      const telefoneComCodigo = '55' + telefone;
      const valido = isValidPhone(telefone);
      
      data.push({
        nome: nome,
        celular: telefoneComCodigo,
        observacoes: '',
        valido: valido
      });
    }
  });
  
  // Remove duplicatas (mesmo nome com mesmo número)
  const unique = [];
  const seen = new Set();
  
  data.forEach(item => {
    const key = `${item.nome}-${item.celular}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  });
  
  return unique;
}

async function extractData() {
  const extractBtn = document.getElementById('extractBtn');
  const content = document.getElementById('content');
  
  extractBtn.disabled = true;
  
  content.innerHTML = `
    <div class="loading">
      <div class="spinner"></div>
      <p>Extraindo dados...</p>
    </div>
  `;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractTableData
    });

    if (results && results[0] && results[0].result) {
      extractedData = results[0].result;
      
      if (extractedData.length > 0) {
        displayData(extractedData);
        const validCount = extractedData.filter(r => r.valido).length;
        document.getElementById('copyBtn').disabled = validCount === 0;
        document.getElementById('stats').style.display = 'flex';
        document.getElementById('count').textContent = `${validCount} válidos de ${extractedData.length} total`;
      } else {
        content.innerHTML = `
          <div class="empty-state">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            <p><strong>Nenhuma tabela encontrada</strong></p>
            <p style="margin-top: 8px; font-size: 12px;">Verifique se você está na página correta do CRM</p>
          </div>
        `;
      }
    }
  } catch (error) {
    content.innerHTML = `
      <div class="empty-state">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
        <p><strong>Erro ao extrair dados</strong></p>
        <p style="margin-top: 8px; font-size: 12px;">${error.message}</p>
      </div>
    `;
  } finally {
    extractBtn.disabled = false;
  }
}

function extractTableData() {
  const data = [];
  const rows = document.querySelectorAll('.grid-row');
  
  // Função para limpar formatação de telefone
  const cleanPhone = (phone) => {
    return phone.replace(/[\(\)\-\s]/g, '');
  };
  
  // Função para validar telefone (10 ou 11 dígitos)
  const isValidPhone = (phone) => {
    return phone.length === 10 || phone.length === 11;
  };
  
  // Função para formatar nome (APENAS primeiro nome, primeira letra em maiúscula)
  const formatName = (fullName) => {
    if (!fullName) return '';
    
    const firstName = fullName.trim().split(/\s+/)[0];
    
    return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
  };
  
  // Função para limpar e formatar observações
  const cleanObservations = (text) => {
    if (!text || text.trim() === '') return '';
    
    // Remove linhas padrão do sistema
    let cleaned = text
      // Remove linhas de alteração de data de retorno
      .replace(/Alterado a data de retorno de .+?\[\]/gi, '')
      .replace(/Alterado a data de retorno .+/gi, '')
      .replace(/data de retorno de .+ para .+/gi, '')
      .replace(/data de retorno\s*:?\s*\d{2}\/\d{2}\/\d{4}/gi, '')
      // Remove textos genéricos
      .replace(/ler mais/gi, '')
      .replace(/ver mais/gi, '')
      .replace(/mostrar mais/gi, '')
      // Limpa espaços extras e quebras de linha múltiplas
      .replace(/\n\s*\n/g, '\n')
      .replace(/\s+/g, ' ')
      .trim();
    
    if (cleaned.length < 3) return '';
    
    return cleaned;
  };
  
  rows.forEach(row => {
    const cells = row.querySelectorAll('.grid-cell');
    const record = {
      nome: '',
      celular: '',
      observacoes: '',
      valido: false
    };
    
    cells.forEach(cell => {
      const dataName = cell.getAttribute('data-name');
      const text = cell.textContent.trim();
      
      if (dataName === 'Pessoa.Nome') {
        record.nome = formatName(text);
      } else if (dataName === 'Pessoa.TelefoneCelular') {
        const telefone = cleanPhone(text);
        record.celular = '55' + telefone;
        record.valido = isValidPhone(telefone);
      }
      
      // Busca por observações
      if (dataName && (
        dataName.toLowerCase().includes('observ') || 
        dataName.toLowerCase().includes('obs') ||
        dataName.toLowerCase().includes('historico') ||
        dataName.toLowerCase().includes('nota')
      )) {
        const obsText = cleanObservations(text);
        if (obsText) {
          record.observacoes = obsText;
        }
      }
      // Busca em células com muito texto
      else if (!dataName && text.length > 20 && !text.includes('@')) {
        const obsText = cleanObservations(text);
        if (obsText && !record.observacoes) {
          record.observacoes = obsText;
        }
      }
    });
    
    if (record.nome || record.celular) {
      data.push(record);
    }
  });
  
  return data;
}

function displayData(data) {
  const content = document.getElementById('content');
  
  const html = data.map(record => {
    const initial = record.nome.charAt(0).toUpperCase();
    const cardClass = record.valido ? 'patient-card' : 'patient-card invalid';
    
    return `
      <div class="${cardClass}">
        <div class="patient-header">
          <div class="patient-avatar">${initial}</div>
          <div class="patient-info-header">
            <div class="patient-name">${record.nome || 'Sem nome'}</div>
            ${!record.valido ? '<span class="invalid-badge">❌ Inválido</span>' : ''}
          </div>
        </div>
        <div class="patient-details">
          <div class="info-row">
            <span class="info-icon">📱</span>
            <span class="info-value phone">${record.celular}</span>
          </div>
          ${record.observacoes ? `
            <div class="observations-section">
              <div class="obs-header">
                <span class="info-icon">📝</span>
                <span class="obs-title">Observações</span>
              </div>
              <div class="obs-content">${record.observacoes}</div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
  
  content.innerHTML = html;
}

function copyToClipboard() {
  if (extractedData.length === 0) return;
  
  // Filtra apenas contatos válidos
  const validContacts = extractedData.filter(record => record.valido);
  
  if (validContacts.length === 0) {
    alert('Nenhum contato válido para copiar!');
    return;
  }
  
  let text = '';
  
  validContacts.forEach((record) => {
    text += `${record.nome} - ${record.celular}`;
    
    if (record.observacoes) {
      text += `\nObs: ${record.observacoes}`;
    }
    
    text += '\n\n';
  });
  
  navigator.clipboard.writeText(text).then(() => {
    showToast(`${validContacts.length} contatos copiados!`);
  }).catch(err => {
    console.error('Erro ao copiar:', err);
  });
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message || 'Copiado para a área de transferência!';
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2000);
}