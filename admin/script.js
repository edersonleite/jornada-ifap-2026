'use strict';
// Jornada IFAP 2026 - painel administrativo
const cliente = window.supabase.createClient(
  'https://sonsttwpgcuortznddfe.supabase.co',
  'sb_publishable_KcqWsutav1s6PSyodYGB6w_wGu6azoy'
);
const $ = id => document.getElementById(id);
const estado = { atividades: [], defesas_tcc: [], participantes: [], inscricoes: [], frequencias: [] };
let autorizado = false, versao = 0;
const tabelas = Object.keys(estado);
function limpar() {
  autorizado = false;
  for (const t of tabelas) estado[t] = [];
  $('painel').hidden = true;
  $('area-login').hidden = false;
  $('usuario-admin').textContent = '';
  for (const el of document.querySelectorAll('[data-dados]')) el.replaceChildren();
  for (const el of document.querySelectorAll('[data-indicador]')) el.textContent = '—';
}
function mensagem(texto) { $('status').textContent = texto; }
async function consultar(tabela) {
  const resultado = [];
  for (let inicio = 0; ; inicio += 500) {
    const {data,error} = await cliente.from(tabela).select('*').order('id').range(inicio,inicio+499);
    if (error) throw error;
    resultado.push(...data);
    if (data.length < 500) return resultado;
  }
}
const confirmadas = () => estado.inscricoes.filter(i => i.situacao === 'confirmada');
const minicursos = () => estado.atividades.filter(a => a.tipo === 'minicurso');
const nomeAtividade = a => a.nome || a.codigo || 'Atividade';
const nomeDefesa = d => d.alunos || d.tema || 'Defesa de TCC';
const nomeInscricao = i => i.atividade_id ? nomeAtividade(estado.atividades.find(a=>a.id===i.atividade_id)||{}) : nomeDefesa(estado.defesas_tcc.find(d=>d.id===i.defesa_id)||{});
function tabela(id, linhas) {
  const destino = $(id); destino.replaceChildren();
  for (const linha of linhas) {
    const tr = document.createElement('tr');
    for (const valor of linha) { const td = document.createElement('td'); td.textContent = valor ?? '—'; tr.append(td); }
    destino.append(tr);
  }
  if (!linhas.length) { const tr=document.createElement('tr'), td=document.createElement('td'); td.colSpan=destino.closest('table').querySelectorAll('thead th').length; td.textContent='Nenhum registro encontrado.'; td.className='empty-state'; tr.append(td); destino.append(tr); }
}
function formatarData(data) {
  if (!data) return '—';
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : data;
}
function renderizar() {
  if (!autorizado) return;
  const inscricoes = confirmadas();
  $('total-participantes').textContent = estado.participantes.length;
  $('total-inscricoes').textContent = inscricoes.length;
  $('total-minicursos').textContent = minicursos().length;
  $('total-defesas').textContent = estado.defesas_tcc.length;
  const cursos = minicursos().map(a=>[nomeAtividade(a),inscricoes.filter(i=>i.atividade_id===a.id).length,a.limite_vagas ?? '—']);
  const defesas = estado.defesas_tcc.map(d=>[nomeDefesa(d),d.tema,formatarData(d.data),inscricoes.filter(i=>i.defesa_id===d.id).length,d.limite_vagas ?? '—']);
  tabela('resumo-minicursos',cursos); tabela('lista-minicursos',cursos);
  tabela('resumo-defesas',defesas); tabela('lista-defesas',defesas);
  const busca = $('busca-participantes').value.trim().toLocaleLowerCase('pt-BR');
  tabela('lista-participantes',estado.participantes.filter(p=>[p.nome_completo,p.email,p.instituicao].some(v=>String(v??'').toLocaleLowerCase('pt-BR').includes(busca))).map(p=>[p.nome_completo,p.email,p.telefone,p.instituicao,p.perfil]));
  const filtro = $('filtro-atividade').value;
  tabela('lista-inscricoes',estado.inscricoes.filter(i=>!filtro || filtro===`a:${i.atividade_id}` || filtro===`d:${i.defesa_id}`).map(i=>[estado.participantes.find(p=>p.id===i.participante_id)?.nome_completo,nomeInscricao(i),i.modalidade,i.situacao]));
  tabela('lista-frequencias',estado.frequencias.map(f=>{const i=estado.inscricoes.find(i=>i.id===f.inscricao_id);return [estado.participantes.find(p=>p.id===i?.participante_id)?.nome_completo,i?nomeInscricao(i):'—',f.presente?'Presente':'Ausente',f.data_registro];}));
}
function preencherFiltro() {
  const el=$('filtro-atividade'), anterior=el.value;
  el.replaceChildren(new Option('Todas as atividades',''));
  for(const a of estado.atividades) el.add(new Option(nomeAtividade(a),`a:${a.id}`));
  for(const d of estado.defesas_tcc) el.add(new Option(nomeDefesa(d),`d:${d.id}`));
  el.value=anterior; if(el.selectedIndex<0) el.selectedIndex=0;
}
async function verificarSessao() {
  const atual=++versao; limpar(); mensagem('Verificando acesso...');
  try {
    const {data,error}=await cliente.auth.getUser();
    if(atual!==versao)return;
    $('sair').hidden=!data?.user;
    $('login').hidden=!!data?.user;
    if(error || !data?.user){ mensagem('Entre com sua conta GitHub autorizada.'); return; }
    const permissao=await cliente.rpc('verificar_administrador');
    if(atual!==versao)return;
    if(permissao.error || permissao.data!==true){mensagem('Acesso administrativo não autorizado.');return;}
    const dados=await Promise.all(tabelas.map(consultar));
    if(atual!==versao)return;
    tabelas.forEach((t,i)=>estado[t]=dados[i]);
    autorizado=true; preencherFiltro(); renderizar();
    $('usuario-admin').textContent=data.user.email||'';
    $('area-login').hidden=true; $('painel').hidden=false;
  } catch(e){if(atual===versao){limpar(); mensagem('Não foi possível carregar o painel. Tente atualizar a página.'); console.error('Falha no painel:',e.message);}}
}
async function sair(){++versao; limpar(); mensagem('Encerrando sessão...'); const {error}=await cliente.auth.signOut(); if(error){mensagem('Não foi possível encerrar a sessão. Tente novamente.');return;} location.replace('./');}
document.addEventListener('DOMContentLoaded',()=>{
  $('login').addEventListener('click',async()=>{const {error}=await cliente.auth.signInWithOAuth({provider:'github',options:{redirectTo:'https://edersonleite.github.io/jornada-ifap-2026/admin/'}});if(error)mensagem('Não foi possível iniciar o login.');});
  $('sair').addEventListener('click',sair); $('sair-painel').addEventListener('click',sair);
  $('atualizar').addEventListener('click',verificarSessao);
  $('busca-participantes').addEventListener('input',renderizar);
  $('filtro-atividade').addEventListener('change',renderizar);
  for(const botao of document.querySelectorAll('[data-menu]')) botao.addEventListener('click',()=>{if(!autorizado)return; for(const b of document.querySelectorAll('[data-menu]')){b.classList.toggle('active',b===botao);b.setAttribute('aria-pressed',String(b===botao));}for(const secao of document.querySelectorAll('[data-secao]'))secao.hidden=secao.dataset.secao!==botao.dataset.menu;});
  cliente.auth.onAuthStateChange((evento)=>{if(evento==='SIGNED_OUT'){++versao;limpar();$('login').hidden=false;$('sair').hidden=true;mensagem('Sessão encerrada.');}});
  verificarSessao();
});
