// Edite aqui as etapas de cada status. Ao aumentar a quantidade, ajuste também o regex em api/estado.js.
const GRUPOS = {
  d: { nome: 'Decoração', etapas: ['Mobília principal', 'Detalhes e ambientação', 'Revisão final'] },
  s: { nome: 'Sombreamento', etapas: ['Sombras aplicadas', 'Sombreamento revisado'] },
  f: { nome: 'Floor', etapas: ['Piso montado', 'Recorte do piso ajustado'] },
  w: { nome: 'Wired', etapas: ['Sistema planejado', 'Wireds montados', 'Testado no quarto'] }
};
const PAGINAS = { painel: ['d', 's', 'f', 'w'], construcao: ['d', 's', 'f'], programacao: ['w'] };
const $ = s => document.querySelector(s);
let estado = {}, online = false, pagina = '', aberto = 0, salvos = 0;
let login = JSON.parse(localStorage.getItem('olympo-login') || 'null');
const podeEditar = () => !online || !!login;
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Lista original (rooms.js) + quartos criados (q:id) - quartos removidos (x:id)
const quartos = () => QUARTOS.concat(Object.keys(estado).filter(k => k.startsWith('q:') && estado[k]).sort().map(k => [+k.slice(2), ...JSON.parse(estado[k])]))
  .filter(([id]) => estado[`x:${id}`] !== '1')
  .map(([id, setor, nome]) => [id, setor, estado[`n:${id}`] || nome]);
const setores = () => [...new Set(quartos().map(q => q[1]))];
const api = corpo => fetch('/api/estado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...login, ...corpo }) }).catch(() => null);
function sair() { login = null; localStorage.removeItem('olympo-login'); acesso(); }
function acesso() {
  $('#entrar').hidden = !online; $('#entrar').textContent = login ? 'Sair' : 'Entrar';
  $('#novo').hidden = !podeEditar();
  document.querySelectorAll('#ficha [data-c], #arq').forEach(e => e.disabled = !podeEditar());
  document.querySelectorAll('#tirar, #excluir').forEach(e => e.style.display = podeEditar() ? '' : 'none');
}

const pctGrupo = (n, g) => GRUPOS[g].etapas.filter((_, i) => estado[`${n}:${g}${i}`] === '1').length / GRUPOS[g].etapas.length;
// Mesmo cálculo da planilha: média simples entre os status
const pct = (n, gs = PAGINAS[pagina]) => Math.round(100 * gs.reduce((s, g) => s + pctGrupo(n, g), 0) / gs.length);
const media = gs => Math.round(quartos().reduce((s, q) => s + pct(q[0], gs), 0) / (quartos().length || 1));
const cor = v => v >= 95 ? '#2fcf5a' : v > 40 ? '#ffc400' : '#ff3b30';
const barra = (nome, v) => `<div class="medidor"><span>${nome}</span><b>${v}%</b><i style="--v:${v}%;--cor:${cor(v)}"></i></div>`;

function desenhar() {
  const gs = PAGINAS[pagina];
  const todos = quartos(), prontos = todos.filter(q => pct(q[0]) === 100).length;
  const escolhido = $('#setor').value;
  $('#setor').replaceChildren(new Option('Todos os setores', ''), ...setores().map(s => new Option(s)));
  $('#setor').value = setores().includes(escolhido) ? escolhido : '';
  $('#placar').innerHTML = `<div class="total"><b>${media(gs)}%</b><span>${prontos} de ${todos.length} concluídos<br>${todos.length - prontos} faltando</span></div>` +
    gs.map(g => barra(GRUPOS[g].nome, media([g]))).join('');
  const termo = $('#busca').value.toLowerCase(), setor = $('#setor').value, sit = $('#sit').value;
  const lista = todos.filter(([n, s, nome]) => {
    const p = pct(n);
    return nome.toLowerCase().includes(termo) && (!setor || s === setor) &&
      (!sit || { falta: p < 100, zero: p === 0, meio: p > 0 && p < 100, ok: p === 100 }[sit]);
  });
  $('#quadro').innerHTML = [...new Set(lista.map(q => q[1]))].map(s => `<h2>${esc(s)}</h2><div class="grade">` +
    lista.filter(q => q[1] === s).map(([n, , nome]) => {
      const p = pct(n);
      return `<button class="quarto ${p === 100 ? 'ok' : ''}" data-n="${n}"><span class="face"><small>${todos.findIndex(q => q[0] === n) + 1}</small><strong>${esc(nome)}</strong><b>${p}%</b><i style="--v:${p}%;--cor:${cor(p)}"></i></span></button>`;
    }).join('') + '</div>').join('') || '<p>Nenhum quarto com esse filtro.</p>';
}

function ficha(n) {
  aberto = n;
  const [, setor, nome] = quartos().find(q => q[0] === n);
  $('#ficha').innerHTML = `<div class="face"><button class="fechar" aria-label="Fechar">✕</button><h3>${esc(nome)}</h3><p>${esc(setor)}</p><label class="campo">Nome do quarto<input data-c="nome" maxlength="120"></label><div id="total"></div>` +
    PAGINAS[pagina].map(g => `<fieldset><legend>${GRUPOS[g].nome} <b id="p${g}"></b></legend>` +
      GRUPOS[g].etapas.map((e, i) => `<label><input type="checkbox" data-c="${g}${i}" ${estado[`${n}:${g}${i}`] === '1' ? 'checked' : ''}>${e}</label>`).join('') + '</fieldset>').join('') +
    '<label class="campo">Ajustes e observações<textarea data-c="obs" maxlength="500"></textarea></label><label class="campo">Anexar imagem do computador<input type="file" id="arq" accept="image/*"></label><label class="campo">Ou colar o link da imagem<input type="url" data-c="print" maxlength="500"></label><p id="aviso" role="status"></p><img id="previa" alt="Print do quarto (clique para ampliar)" tabindex="0" hidden><button id="tirar" type="button" hidden>Remover imagem anexada</button><a id="ver" target="_blank" rel="noopener">Abrir link</a><button id="excluir" type="button">Remover quarto</button></div>';
  $('[data-c=nome]').value = nome;
  $('[data-c=obs]').value = estado[`${n}:obs`] || '';
  $('[data-c=print]').value = estado[`${n}:print`] || '';
  mostrado = null;
  atualizarFicha();
  acesso();
  $('#ficha').showModal();
}

function atualizarFicha() {
  const atual = quartos().find(q => q[0] === aberto)?.[2] || '';
  $('#ficha h3').textContent = atual;
  if ($('[data-c=nome]') !== document.activeElement) $('[data-c=nome]').value = atual;
  $('#total').innerHTML = barra('Quarto', pct(aberto));
  PAGINAS[pagina].forEach(g => $('#p' + g).textContent = pct(aberto, [g]) + '%');
  const link = estado[`${aberto}:print`] || '';
  $('#ver').hidden = !/^https?:\/\//.test(link);
  if (!$('#ver').hidden) $('#ver').href = link;
  mostrarImagem();
}

let mostrado = null;
async function mostrarImagem() {
  const n = aberto, versao = estado[`${n}:img`] || '', link = estado[`${n}:print`] || '';
  const chave = `${n}|${versao}|${link}`;
  if (chave === mostrado) return;
  mostrado = chave;
  const img = $('#previa');
  img.hidden = true; $('#tirar').hidden = !versao; $('#aviso').textContent = '';
  let src = /^https?:\/\//.test(link) ? link : '';
  if (versao) {
    $('#aviso').textContent = 'Carregando imagem…';
    src = online
      ? await fetch('/api/estado?img=' + n).then(r => r.ok ? r.json() : {}).then(j => j.img || '').catch(() => '')
      : localStorage.getItem('olympo-img-' + n) || '';
    if (chave !== mostrado) return;
    if (!src) { mostrado = null; return void ($('#aviso').textContent = 'Não deu para carregar a imagem.'); }
  }
  if (!src) return;
  img.onload = () => { img.hidden = false; $('#aviso').textContent = ''; };
  img.onerror = () => { $('#aviso').textContent = 'Esse link não abre como imagem. Anexe o arquivo ou use o link direto (.png, .jpg).'; };
  img.src = src;
}

// Reduz a imagem antes de enviar, para caber no banco
async function reduzir(arquivo) {
  const bmp = await createImageBitmap(arquivo);
  for (const [lado, q] of [[1600, .85], [1280, .8], [960, .7], [720, .6]]) {
    const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const dados = c.toDataURL('image/jpeg', q);
    if (dados.length <= 900000) return dados;
  }
  throw new Error('grande');
}

async function enviarImagem(n, dados) {
  const versao = dados ? String(Date.now()) : '';
  const aviso = t => { if (aberto === n) $('#aviso').textContent = t; };
  salvos++;
  if (!online) {
    try { dados ? localStorage.setItem('olympo-img-' + n, dados) : localStorage.removeItem('olympo-img-' + n); }
    catch { return aviso('O navegador está sem espaço. Ligue o banco para guardar mais imagens.'); }
  } else {
    aviso('Salvando…');
    const r = await api({ campo: `${n}:img`, valor: dados });
    salvos++;
    if (!r?.ok) {
      if (r?.status === 401) sair();
      return aviso(r?.status === 401 ? 'Login inválido. Entre de novo.' : 'Não deu para salvar a imagem. Tente de novo.');
    }
  }
  estado[`${n}:img`] = versao;
  if (!online) localStorage.setItem('olympo', JSON.stringify(estado));
  if (aberto === n) { aviso(''); atualizarFicha(); }
}

async function gravar(campo, valor) {
  salvos++;
  if (!online) {
    estado[campo] = valor;
    localStorage.setItem('olympo', JSON.stringify(estado));
    return true;
  }
  const r = await api({ campo, valor });
  salvos++;
  if (r?.ok) { estado[campo] = valor; return true; }
  if (r?.status === 401) sair();
  alert(r?.status === 401 ? 'Login inválido. Entre de novo.' : 'Não deu para salvar. Confira a internet e tente de novo.');
  return false;
}

async function salvar(campo, valor) {
  const antes = estado[campo] || '';
  estado[campo] = valor;
  atualizarFicha(); desenhar();
  if (await gravar(campo, valor)) return;
  estado[campo] = antes;
  if ($('#ficha').open) { $('#ficha').close(); ficha(aberto); }
  desenhar();
}

async function carregar() {
  try {
    const marca = salvos;
    // Quem está logado pula o cache e vê o dado mais novo
    const r = await fetch('/api/estado', { headers: login ? { Authorization: 'Bearer equipe' } : {} });
    if (!r.ok) throw 0;
    const dados = await r.json();
    if (marca !== salvos) return;
    estado = dados; online = true;
    $('#sync').textContent = 'Progressão de construção da ambientação do Olympo';
  } catch {
    if (online) return void ($('#sync').textContent = 'Sem conexão, tentando de novo');
    estado = JSON.parse(localStorage.getItem('olympo') || '{}');
    $('#sync').textContent = 'Progressão de construção da ambientação do Olympo';
  }
  desenhar(); acesso();
  if ($('#ficha').open) {
    if (!quartos().some(q => q[0] === aberto)) return $('#ficha').close();
    document.querySelectorAll('#ficha textarea, #ficha input[type=url]').forEach(c => { if (c !== document.activeElement) c.value = estado[`${aberto}:${c.dataset.c}`] || ''; });
    document.querySelectorAll('#ficha [type=checkbox]').forEach(c => c.checked = estado[`${aberto}:${c.dataset.c}`] === '1');
    atualizarFicha();
  }
}

function trocar() {
  const nova = PAGINAS[location.hash.slice(1)] ? location.hash.slice(1) : 'painel';
  const aplicar = () => {
    pagina = nova; document.body.dataset.pagina = nova;
    document.querySelectorAll('nav a').forEach(a => a.classList.toggle('ativa', a.hash === '#' + nova));
    desenhar(); scrollTo(0, 0);
  };
  if ($('#ficha').open) $('#ficha').close();
  if (pagina && nova !== pagina) tocar('pagina');
  if (!pagina || matchMedia('(prefers-reduced-motion: reduce)').matches) return aplicar();
  const v = $('#virada');
  v.classList.remove('vai'); void v.offsetWidth; v.classList.add('vai');
  setTimeout(aplicar, 380);
}

$('#entrar').addEventListener('click', () => {
  if (login) return sair();
  $('#erro').textContent = ''; $('#acesso').showModal();
});
$('#acesso form').addEventListener('submit', async e => {
  if (e.submitter.value === 'cancelar') return;
  e.preventDefault();
  login = { usuario: $('#usuario').value.trim(), senha: $('#senha').value };
  const r = await api({ acao: 'login' });
  if (!r?.ok) { login = null; return void ($('#erro').textContent = r?.status === 401 ? 'Usuário ou senha incorretos.' : 'Sem conexão. Tente de novo.'); }
  localStorage.setItem('olympo-login', JSON.stringify(login));
  $('#senha').value = ''; $('#acesso').close(); carregar();
});
$('#novo').addEventListener('click', () => {
  $('#lista-setores').replaceChildren(...setores().map(s => new Option(s)));
  $('#novo-setor').value = $('#setor').value; $('#novo-nome').value = '';
  $('#criar').showModal();
});
$('#criar form').addEventListener('submit', async e => {
  if (e.submitter.value === 'cancelar') return;
  e.preventDefault();
  const setor = $('#novo-setor').value.trim(), nome = $('#novo-nome').value.trim();
  if (!setor || !nome) return;
  $('#criar').close();
  if (await gravar(`q:${Date.now()}`, JSON.stringify([setor, nome]))) desenhar();
});
$('#ficha').addEventListener('click', async e => {
  if (e.target.id !== 'excluir' || !confirm('Remover este quarto do quadro?')) return;
  if (await gravar(`x:${aberto}`, '1')) { $('#ficha').close(); desenhar(); }
});
['#busca', '#setor', '#sit'].forEach(s => $(s).addEventListener('input', desenhar));
$('#quadro').addEventListener('click', e => { const b = e.target.closest('.quarto'); if (b) ficha(+b.dataset.n); });
$('#ficha').addEventListener('click', e => { if (e.target.closest('.fechar') || e.target === $('#ficha')) $('#ficha').close(); });
$('#ficha').addEventListener('change', e => {
  if (e.target.id === 'arq' && e.target.files[0]) {
    const n = aberto, campo = e.target;
    reduzir(campo.files[0]).then(d => enviarImagem(n, d), () => $('#aviso').textContent = 'Não consegui usar esse arquivo. Tente um PNG ou JPG.');
    return void (campo.value = '');
  }
  const c = e.target.dataset.c;
  // O nome é salvo como n:id; vazio volta ao nome original
  if (c === 'nome') {
    const campo = e.target;
    return void salvar(`n:${aberto}`, campo.value.trim()).then(() => { campo.value = $('#ficha h3').textContent; });
  }
  if (c) salvar(`${aberto}:${c}`, e.target.type === 'checkbox' ? (e.target.checked ? '1' : '') : e.target.value);
});
$('#ficha').addEventListener('click', e => {
  if (e.target.id === 'tirar' && confirm('Remover a imagem anexada deste quarto?')) enviarImagem(aberto, '');
  if (e.target.id === 'previa') { $('#zoom img').src = e.target.src; $('#zoom').showModal(); }
});
$('#ficha').addEventListener('keydown', e => { if (e.target.id === 'previa' && e.key === 'Enter') e.target.click(); });
$('#zoom').addEventListener('click', () => $('#zoom').close());
addEventListener('hashchange', trocar);
trocar(); carregar();
setInterval(() => { if (online && !document.hidden) carregar(); }, 5000);
document.addEventListener('visibilitychange', () => { if (online && !document.hidden) carregar(); });

// Sons: clique.mp3 nos botões e campos, pagina.mp3 na troca de página
let mudo = localStorage.getItem('olympo-mudo') === '1';
const sons = { clique: new Audio('clique.mp3'), pagina: new Audio('pagina.mp3') };
function tocar(nome) {
  if (mudo) return;
  const som = sons[nome];
  som.currentTime = 0;
  som.play().catch(() => {});
}
// "click" também vale para teclado e toque; na captura, toca antes de a tela mudar
document.addEventListener('click', e => { if (!e.target.closest('nav a') && e.target.closest('a,button,select,input,#previa,#zoom')) tocar('clique'); }, true);
const botaoSom = $('#som');
const rotulo = () => {
  botaoSom.classList.toggle('mudo', mudo);
  botaoSom.title = mudo ? 'Ligar o som' : 'Desligar o som';
  botaoSom.setAttribute('aria-label', botaoSom.title);
};
botaoSom.addEventListener('click', () => { mudo = !mudo; localStorage.setItem('olympo-mudo', mudo ? '1' : ''); rotulo(); tocar('clique'); });
rotulo();
