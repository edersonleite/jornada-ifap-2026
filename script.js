
// JORNADA IFAP 2026
// Etapa 13B.08.02 - Integracao com Supabase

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

            if (a.curso || a.defesa) {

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

            elementos.botao.textContent =
                'Indisponível';
        });

        dados.forEach(curso => {

            const elementos =
                minicursos.get(curso.codigo);

            if (!elementos) return;

            elementos.vagas.textContent =
                `${curso.vagas_disponiveis} de ` +
                `${curso.total_vagas} vagas disponíveis`;

            elementos.botao.disabled = true;

            const abertura = curso.inicio_inscricoes
                ? new Date(curso.inicio_inscricoes)
                : null;

            if (
                abertura &&
                Date.now() < abertura.getTime()
            ) {

                elementos.status.textContent =
                    'Inscrições não iniciadas. Abertura em ' +
                    formatarData(curso.inicio_inscricoes) +
                    '.';

                elementos.botao.textContent =
                    'Inscrições em breve';

            } else if (
                curso.vagas_disponiveis <= 0
            ) {

                elementos.status.textContent =
                    'Todas as vagas foram preenchidas.';

                elementos.botao.textContent =
                    'Vagas esgotadas';

            } else if (
                curso.inscricoes_abertas !== true
            ) {

                elementos.status.textContent =
                    'Inscrições indisponíveis no momento.';

                elementos.botao.textContent =
                    'Inscrições fechadas';

            } else {

                elementos.status.textContent =
                    'Período de inscrições iniciado.';

                elementos.botao.textContent =
                    'Inscrição em implantação';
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

            elementos.botao.disabled = true;

            elementos.botao.textContent =
                'Tente novamente mais tarde';
        });

    } finally {

        consultaEmAndamento = false;
    }
}

// ==========================================
// 8. PROTECAO DO FORMULARIO DEMONSTRATIVO
// ==========================================

document.querySelector('#fechar').onclick =
    () => modal.close();

form.addEventListener('submit', e => {

    e.preventDefault();

    document.querySelector('#resultado').textContent =
        'O sistema de inscrições está em implantação.';
});

// ==========================================
// 9. INICIALIZACAO
// ==========================================

gerarProgramacao();

atualizarMinicursos();

// Atualizacao automatica a cada 60 segundos

setInterval(atualizarMinicursos, 60000);
