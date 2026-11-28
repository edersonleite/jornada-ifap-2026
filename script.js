
// JORNADA IFAP 2026
// Etapa 13B.08.08E - Listagem dinamica das defesas

const SUPABASE_URL =
    'https://sonsttwpgcuortznddfe.supabase.co';

const SUPABASE_KEY =
    'sb_publishable_KcqWsutav1s6PSyodYGB6w_wGu6azoy';

// ==========================================
// 1. ICONES
// ==========================================

const icons = {
    artigo: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',

    tcc: '<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/>',

    scratch: '<path d="M4 4h6v3a2 2 0 1 0 4 0V4h6v6h-3a2 2 0 1 0 0 4h3v6h-6v-3a2 2 0 1 0-4 0v3H4z"/>',

    robot: '<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3M2 11v5M22 11v5M9 16h6"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/>'
};

// ==========================================
// 2. PROGRAMACAO OFICIAL
// ==========================================

const tcc = {
    icon: 'tcc',
    tipo: 'SESSÃO ACADÊMICA',
    nome: 'Defesas de TCCs',
    desc: 'Sessão pública de apresentação e defesa dos Trabalhos de Conclusão de Curso.',
    defesa: true
};

const dias = [
    {
        data: '15/12',
        semana: 'Terça-feira',
        items: [
            {
                icon: 'artigo',
                tipo: 'SESSÃO CIENTÍFICA',
                nome: 'Apresentação de Artigos Científicos',
                desc: 'Socialização de pesquisas e produções científicas na área de Informática na Educação.'
            },
            tcc,
            {
                icon: 'scratch',
                tipo: 'MINICURSO',
                nome: 'Scratch Educacional',
                codigo: 'SCRATCH-15',
                desc: 'Programação visual, pensamento computacional e desenvolvimento de recursos educacionais.',
                curso: true
            }
        ]
    },
    {
        data: '16/12',
        semana: 'Quarta-feira',
        items: [
            tcc,
            {
                icon: 'robot',
                tipo: 'MINICURSO',
                nome: 'Robótica Educacional',
                codigo: 'ROBOTICA-16',
                desc: 'Experimentação, criatividade, resolução de problemas e aplicação da robótica em práticas pedagógicas.',
                curso: true
            }
        ]
    }
];

// ==========================================
// 3. COMUNICACAO COM O SUPABASE
// ==========================================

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

const minicursos = new Map();
const listasDefesas = new Map();

// ==========================================
// 6. GERACAO DA PROGRAMACAO
// ==========================================

function gerarProgramacao() {

    const programacao =
        document.querySelector('#programacao');

    programacao.innerHTML = '';

    dias.forEach((dia, i) => {

        const section =
            document.createElement('section');

        section.className =
            'dia' + (i ? ' azul' : '');

        section.innerHTML = `
            <div class="data">
                <strong>${dia.data}</strong>
                <span>${dia.semana}</span>
            </div>
        `;

        dia.items.forEach(a => {

            const row =
                document.createElement('article');

            row.className = 'atividade';

            row.innerHTML = `
                <div class="icone">
                    <svg viewBox="0 0 24 24"
                         aria-hidden="true">
                        ${icons[a.icon]}
                    </svg>
                </div>

                <div>
                    <div class="tipo">${a.tipo}</div>
                    <h3>${a.nome}</h3>
                    <p>${a.desc}</p>

                    ${a.curso ? `
                        <div class="meta">
                            <span>◷ 8h às 12h</span>
                            <span>4 horas</span>
                            <span>Público geral</span>
                            <span class="vagas">
                                Consultando vagas...
                            </span>
                        </div>

                        <p class="status-inscricao"
                           style="margin-top:8px;">
                            Consultando inscrições...
                        </p>
                    ` : ''}

                    ${a.defesa ? `
                        <p style="margin-top:8px;">
                            Inscrições a partir de
                            10/12/2026.
                        </p>
                    ` : ''}
                </div>
            `;

            if (a.defesa) {
                const lista = document.createElement('div');
                lista.className = 'lista-defesas';
                lista.style.gridColumn = '1 / -1';
                lista.textContent = 'Consultando defesas...';
                row.append(lista);
                listasDefesas.set(`2026-12-${dia.data.slice(0, 2)}`, lista);
            }

            if (a.curso) {

                const botao =
                    document.createElement('button');

                botao.className = 'cta';
                botao.disabled = true;
                botao.style.opacity = '0.6';
                botao.style.cursor = 'not-allowed';

                botao.textContent = a.curso
                    ? 'Consultando...'
                    : 'Inscrições em breve';

                row.append(botao);

                if (a.curso) {

                    minicursos.set(a.codigo, {
                        vagas: row.querySelector('.vagas'),
                        status: row.querySelector(
                            '.status-inscricao'
                        ),
                        botao: botao
                    });
                }
            }

            section.append(row);
        });

        programacao.append(section);
    });
}


// ==========================================
// 7. CONSULTA REAL DOS MINICURSOS
// ==========================================

let consultaEmAndamento = false;

function bloquearBotao(botao, texto) {

    botao.disabled = true;
    botao.textContent = texto;
    botao.style.opacity = '0.6';
    botao.style.cursor = 'not-allowed';
    botao.onclick = null;
}

async function atualizarMinicursos() {

    if (consultaEmAndamento) return;

    consultaEmAndamento = true;

    try {

        const dados = await consultarSupabase(
            'consultar_vagas_minicursos'
        );

        if (!Array.isArray(dados)) {
            throw new Error('Resposta inválida da API.');
        }

        minicursos.forEach(elementos => {

            elementos.vagas.textContent =
                'Vagas indisponíveis';

            elementos.status.textContent =
                'Informações não encontradas.';

            bloquearBotao(
                elementos.botao,
                'Indisponível'
            );
        });

        dados.forEach(curso => {

            const elementos =
                minicursos.get(curso.codigo);

            if (!elementos) return;

            elementos.vagas.textContent =
                `${curso.vagas_disponiveis} de ` +
                `${curso.total_vagas} vagas disponíveis`;

            const abertura = curso.inicio_inscricoes
                ? new Date(curso.inicio_inscricoes)
                : null;

            if (MODO_TESTE && curso.id && Number(curso.vagas_disponiveis) > 0) {
                elementos.status.textContent = 'Modo de teste — inscrição restrita.';
                elementos.botao.disabled = false;
                elementos.botao.textContent = 'Testar inscrição';
                elementos.botao.style.opacity = '1';
                elementos.botao.style.cursor = 'pointer';
                elementos.botao.onclick = () => abrirInscricao({id: curso.id, nome: curso.nome, codigo: curso.codigo, tipo: 'minicurso'});
            } else if (
                abertura &&
                Date.now() < abertura.getTime()
            ) {

                elementos.status.textContent =
                    'Inscrições não iniciadas. Abertura em ' +
                    formatarData(curso.inicio_inscricoes) +
                    '.';

                bloquearBotao(
                    elementos.botao,
                    'Inscrições em breve'
                );

            } else if (
                curso.vagas_disponiveis <= 0
            ) {

                elementos.status.textContent =
                    'Todas as vagas foram preenchidas.';

                bloquearBotao(
                    elementos.botao,
                    'Vagas esgotadas'
                );

            } else if (
                curso.inscricoes_abertas !== true
            ) {

                elementos.status.textContent =
                    'Inscrições indisponíveis no momento.';

                bloquearBotao(
                    elementos.botao,
                    'Inscrições fechadas'
                );

            } else if (!INSCRICOES_LIBERADAS) {

                elementos.status.textContent =
                    'Sistema de inscrições em implantação.';

                bloquearBotao(
                    elementos.botao,
                    'Inscrições em breve'
                );

            } else if (!curso.id) {

                elementos.status.textContent =
                    'Atividade indisponível no momento.';

                bloquearBotao(
                    elementos.botao,
                    'Indisponível'
                );

            } else {

                elementos.status.textContent =
                    'Inscrições abertas!';

                elementos.botao.disabled = false;

                elementos.botao.textContent =
                    'Realizar inscrição';

                elementos.botao.style.opacity = '1';

                elementos.botao.style.cursor = 'pointer';

                elementos.botao.onclick = () => {

                    abrirInscricao({
                        id: curso.id,
                        nome: curso.nome,
                        codigo: curso.codigo,
                        tipo: 'minicurso'
                    });
                };
            }
        });

        console.log(
            'Consulta dos minicursos realizada com sucesso.',
            dados
        );

    } catch (erro) {

        console.error(
            'Erro na consulta ao Supabase:',
            erro
        );

        minicursos.forEach(elementos => {

            elementos.vagas.textContent =
                'Vagas indisponíveis';

            elementos.status.textContent =
                'Não foi possível consultar as informações.';

            bloquearBotao(
                elementos.botao,
                'Tente novamente mais tarde'
            );
        });

    } finally {

        consultaEmAndamento = false;
    }
}


// ==========================================
// 7.1 CONSULTA REAL DAS DEFESAS
// ==========================================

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

    if (MODO_TESTE && d.id && Number(d.vagas_disponiveis) > 0) {
        status.textContent = 'Modo de teste — inscrição restrita.';
        botao.textContent = 'Testar inscrição como ouvinte';
        botao.onclick = () => abrirInscricao({id: d.id, nome: `Defesa de TCC — ${d.alunos}: ${d.tema}`, tipo: 'defesa'});
    } else if (abertura && Date.now() < abertura.getTime()) {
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
            const defesas = dados.filter(d => d.data === data);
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

// Bloqueio temporario para implantacao
const MODO_TESTE = new URLSearchParams(window.location.search).get('teste') === '1';
const INSCRICOES_LIBERADAS = MODO_TESTE;
const EMAILS_TESTE = new Set([
    'ederson.mcp33@gmail.com',
    'ederson.mcp2@gmail.com'
]);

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
        (MODO_TESTE ? 'TESTE — ' : '') + atividade.nome;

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

    if (MODO_TESTE && !EMAILS_TESTE.has(dadosParticipante.email)) {
        mostrarMensagem('E-mail não autorizado para este teste.', true);
        return;
    }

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

        await Promise.all([atualizarMinicursos(), atualizarDefesas()]);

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

// ==========================================
// 9. INICIALIZACAO
// ==========================================

gerarProgramacao();

atualizarMinicursos();

// Atualizacao automatica a cada 60 segundos

atualizarDefesas();
setInterval(atualizarMinicursos, 60000);
setInterval(atualizarDefesas, 60000);
