const SUPABASE_URL =
    'https://sonsttwpgcuortznddfe.supabase.co';

const SUPABASE_KEY =
    'sb_publishable_KcqWsutav1s6PSyodYGB6w_wGu6azoy';

async function consultarSupabase(funcao) {

    const resposta = await fetch(
        `${SUPABASE_URL}/rest/v1/rpc/${funcao}`,
        {
            method: 'POST',
            headers: {
                'apikey': SUPABASE_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({})
        }
    );

    if (!resposta.ok) {
        throw new Error(
            `Erro HTTP: ${resposta.status}`
        );
    }

    return await resposta.json();
}

// ==========================================
// 4. FORMATACAO DE DATAS
// ==========================================

function formatarData(data) {

    if (!data) return 'A definir';

    return new Intl.DateTimeFormat(
        'pt-BR',
        {
            timeZone: 'America/Belem',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }
    ).format(new Date(data));
}

// ==========================================
// 5. ELEMENTOS DA PAGINA
// ==========================================

const modal = document.querySelector('#modal');
const form = document.querySelector('#form');

const listasDefesas = new Map();

function bloquearBotao(botao, texto) {

    botao.disabled = true;
    botao.textContent = texto;
    botao.style.opacity = '0.6';
    botao.style.cursor = 'not-allowed';
    botao.onclick = null;
}

let consultaDefesasEmAndamento = false;

function criarDefesa(d) {
    const card = document.createElement('article');
    card.className = 'defesa-card';
    card.style.cssText = 'border:1px solid #dce5eb;border-radius:10px;padding:14px;margin:10px 0;overflow-wrap:anywhere';

    function texto(tag, valor, classe) {
        const el = document.createElement(tag);
        el.textContent = valor;
        if (classe) el.className = classe;
        card.append(el);
        return el;
    }

    texto('div', d.curso || 'Curso a definir', 'tipo');
    texto('h3', d.tema || 'Título a definir');
    texto('p', `Acadêmico(s): ${d.alunos || 'A definir'}`);
    const inicio = String(d.hora_inicio || '').slice(0, 5);
    const fim = String(d.hora_fim || '').slice(0, 5);
    texto('p', `Horário: ${inicio}${fim ? ' às ' + fim : ''}`);
    texto('p', `Local: ${d.local || 'A definir'}`);
    texto('p', 'Banca examinadora:');
    texto('p', `Orientador / Avaliador: ${d.orientador_avaliador || 'A definir'}`);
    texto('p', `Avaliador 2: ${d.avaliador_2 || 'A definir'}`);
    texto('p', `Avaliador 3: ${d.avaliador_3 || 'A definir'}`);
    texto('p', `${d.vagas_disponiveis} de ${d.total_vagas} vagas disponíveis`);
    const status = texto('p', '');
    const botao = texto('button', 'Inscrições em breve', 'cta');
    botao.type = 'button';
    botao.style.marginTop = '10px';
    const abertura = d.inicio_inscricoes ? new Date(d.inicio_inscricoes) : null;

    if (abertura && Date.now() < abertura.getTime()) {
        status.textContent = 'Inscrições a partir de ' + formatarData(d.inicio_inscricoes) + '.';
        bloquearBotao(botao, 'Inscrições em breve');
    } else if (Number(d.vagas_disponiveis) <= 0) {
        status.textContent = 'Todas as vagas foram preenchidas.';
        bloquearBotao(botao, 'Vagas esgotadas');
    } else if (d.inscricoes_abertas !== true || !d.id) {
        status.textContent = 'Inscrições indisponíveis no momento.';
        bloquearBotao(botao, 'Inscrições fechadas');
    } else if (!INSCRICOES_LIBERADAS) {
        status.textContent = 'Sistema de inscrições em implantação.';
        bloquearBotao(botao, 'Inscrições em breve');
    } else {
        status.textContent = 'Inscrições abertas!';
        botao.textContent = 'Inscrever-se como ouvinte';
        botao.onclick = () => abrirInscricao({
            id: d.id,
            nome: `Defesa de TCC — ${d.alunos}: ${d.tema}`,
            tipo: 'defesa'
        });
    }
    return card;
}

async function atualizarDefesas() {
    if (consultaDefesasEmAndamento) return;
    consultaDefesasEmAndamento = true;
    try {
        const dados = await consultarSupabase('consultar_defesas');
        if (!Array.isArray(dados)) throw new Error('Resposta inválida da API.');
        listasDefesas.forEach((lista, data) => {
            const defesas = dados.filter(d => d.data === data).sort((a,b) => String(a.hora_inicio || "").localeCompare(String(b.hora_inicio || "")));
            lista.replaceChildren();
            if (!defesas.length) {
                lista.textContent = 'A programação detalhada das defesas será divulgada em breve.';
            } else {
                defesas.forEach(d => lista.append(criarDefesa(d)));
            }
        });
        console.log('Consulta das defesas realizada com sucesso.', dados.length);
    } catch (erro) {
        console.error('Erro na consulta das defesas:', erro);
        listasDefesas.forEach(lista => {
            lista.textContent = 'Não foi possível consultar as defesas. Tente novamente mais tarde.';
        });
    } finally {
        consultaDefesasEmAndamento = false;
    }
}

// ==========================================
// 8. AUTENTICACAO E REGISTRO DE INSCRICOES
// ==========================================

const clienteSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false
        }
    }
);

// Inscricoes oficiais: abertura controlada pelo Supabase
const INSCRICOES_LIBERADAS = false;

let atividadeSelecionada = null;
let dadosParticipante = null;
let operacaoEmAndamento = false;

const campo = id => document.getElementById(id);

function mostrarMensagem(mensagem, erro = false) {

    campo('resultado').textContent = mensagem;

    campo('resultado').style.color =
        erro ? '#b91c1c' : '#166534';
}

function mostrarEtapa(etapa) {

    ['dados', 'otp', 'sucesso'].forEach(nome => {

        campo(`etapa-${nome}`).hidden =
            nome !== etapa;
    });
}

function abrirInscricao(atividade) {

    if (!INSCRICOES_LIBERADAS) return;

    atividadeSelecionada = atividade;
    dadosParticipante = null;

    form.reset();

    campo('atividade').textContent =
        atividade.nome;

    mostrarMensagem('');
    mostrarEtapa('dados');

    modal.showModal();
}

function bloquearFormulario(bloquear) {

    operacaoEmAndamento = bloquear;

    form.querySelectorAll('button').forEach(botao => {
        botao.disabled = bloquear;
    });
}

async function enviarCodigo(email) {

    const { error } =
        await clienteSupabase.auth.signInWithOtp({
            email: email,
            options: {
                shouldCreateUser: true
            }
        });

    if (error) throw error;
}

// ==========================================
// 8.1 ENVIO DO CODIGO OTP
// ==========================================

form.addEventListener('submit', async e => {

    e.preventDefault();

    if (!INSCRICOES_LIBERADAS ||
        operacaoEmAndamento ||
        !atividadeSelecionada) return;

    if (campo('etapa-dados').hidden) return;

    if (!form.reportValidity()) return;

    dadosParticipante = {
        nome: campo('nome').value.trim(),
        email: campo('email').value.trim().toLowerCase(),
        telefone: campo('telefone').value.trim(),
        instituicao: campo('instituicao').value.trim(),
        perfil: campo('perfil').value,
        ciencia: campo('ciencia').checked
    };


    if (dadosParticipante.nome.length < 3 ||
        !dadosParticipante.telefone) {

        mostrarMensagem(
            'Verifique o nome completo e o telefone.',
            true
        );

        return;
    }

    bloquearFormulario(true);

    mostrarMensagem('Enviando código de confirmação...');

    try {

        await enviarCodigo(dadosParticipante.email);

        campo('email-confirmacao').textContent =
            dadosParticipante.email;

        mostrarEtapa('otp');

        mostrarMensagem(
            'Código enviado. Verifique sua caixa de entrada e spam.'
        );

        campo('codigo-otp').focus();

    } catch (erro) {

        mostrarMensagem(
            'Não foi possível enviar o código. ' +
            'Aguarde alguns instantes e tente novamente.',
            true
        );

    } finally {

        bloquearFormulario(false);
    }
});

// ==========================================
// 8.2 VALIDACAO DO OTP E INSCRICAO
// ==========================================

campo('confirmar-inscricao').onclick = async () => {

    if (!INSCRICOES_LIBERADAS ||
        operacaoEmAndamento ||
        !dadosParticipante ||
        !atividadeSelecionada) return;

    const codigo = campo('codigo-otp').value.trim();

    if (!/^\d+$/.test(codigo)) {

        mostrarMensagem(
            'Informe o código recebido por e-mail.',
            true
        );

        return;
    }

    bloquearFormulario(true);

    mostrarMensagem('Validando código...');

    try {

        const { data: autenticacao, error: erroAuth } =
            await clienteSupabase.auth.verifyOtp({
                email: dadosParticipante.email,
                token: codigo,
                type: 'email'
            });

        if (erroAuth || !autenticacao.session) {

            throw new Error(
                'Código inválido ou expirado. Solicite um novo código.'
            );
        }

        mostrarMensagem('Registrando inscrição...');

        const { data, error } =
            await clienteSupabase.rpc(
                'registrar_inscricao',
                {
                    p_nome_completo: dadosParticipante.nome,
                    p_telefone: dadosParticipante.telefone,
                    p_instituicao: dadosParticipante.instituicao,
                    p_perfil: dadosParticipante.perfil,
                    p_ciencia_privacidade: dadosParticipante.ciencia,

                    p_atividades:
                        atividadeSelecionada.tipo === 'minicurso'
                        ? [atividadeSelecionada.id]
                        : [],

                    p_defesas:
                        atividadeSelecionada.tipo === 'defesa'
                        ? [atividadeSelecionada.id]
                        : []
                }
            );

        if (error) throw error;

        if (!data || data.sucesso !== true) {

            throw new Error(
                'Não foi possível confirmar a inscrição.'
            );
        }

        campo('etapa-sucesso').querySelector('h3').textContent =
            data.novas_inscricoes > 0
            ? 'Inscrição confirmada!'
            : 'Nenhuma nova inscrição';

        campo('mensagem-sucesso').textContent =
            data.mensagem;

        mostrarEtapa('sucesso');

        mostrarMensagem('');

        await atualizarDefesas();

    } catch (erro) {

        mostrarMensagem(
            erro.message || 'Erro ao registrar inscrição.',
            true
        );

    } finally {

        await clienteSupabase.auth.signOut({
            scope: 'local'
        }).catch(() => {});

        campo('codigo-otp').value = '';

        bloquearFormulario(false);
    }
};

// ==========================================
// 8.3 REENVIO DO CODIGO
// ==========================================

campo('reenviar-otp').onclick = async () => {

    if (!INSCRICOES_LIBERADAS ||
        operacaoEmAndamento ||
        !dadosParticipante) return;

    bloquearFormulario(true);

    try {

        await enviarCodigo(dadosParticipante.email);

        campo('codigo-otp').value = '';

        mostrarMensagem(
            'Um novo código foi enviado para seu e-mail.'
        );

    } catch (erro) {

        mostrarMensagem(
            'Aguarde alguns instantes antes de solicitar outro código.',
            true
        );

    } finally {

        bloquearFormulario(false);
    }
};

// ==========================================
// 8.4 NAVEGACAO DO FORMULARIO
// ==========================================

campo('voltar-dados').onclick = () => {

    if (operacaoEmAndamento) return;

    dadosParticipante = null;

    campo('codigo-otp').value = '';

    mostrarEtapa('dados');
    mostrarMensagem('');
};

campo('fechar').onclick = () => {

    if (!operacaoEmAndamento) modal.close();
};

campo('concluir-inscricao').onclick = () => {

    modal.close();
};

modal.addEventListener('cancel', e => {

    if (operacaoEmAndamento) e.preventDefault();
});

modal.addEventListener('close', () => {

    form.reset();

    atividadeSelecionada = null;
    dadosParticipante = null;

    mostrarEtapa('dados');
    mostrarMensagem('');
});


// Inicialização da página exclusiva de defesas
const diaSelecionado = new URLSearchParams(location.search).get('dia') === '16' ? '16' : '15';
const secao = document.createElement('section');
secao.className = 'dia' + (diaSelecionado === '16' ? ' azul' : '');
const cabecalho = document.createElement('div');
cabecalho.className = 'data';
const data = document.createElement('strong');
data.textContent = diaSelecionado + '/12';
const semana = document.createElement('span');
semana.textContent = diaSelecionado === '16' ? 'Quarta-feira' : 'Terça-feira';
cabecalho.append(data, semana);
const lista = document.createElement('div');
lista.className = 'lista-defesas';
lista.style.padding = '12px';
lista.textContent = 'Consultando defesas...';
secao.append(cabecalho, lista);
document.getElementById('programacao').replaceChildren(secao);
listasDefesas.set('2026-12-' + diaSelecionado, lista);
document.querySelectorAll('nav a').forEach(link => {
    if (link.getAttribute('href') === '?dia=' + diaSelecionado) link.setAttribute('aria-current', 'page');
});
atualizarDefesas();
setInterval(atualizarDefesas, 60000);
