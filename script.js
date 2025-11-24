import { gerarCardHTML } from './utils.js';

let dados = []; // Armazenará todos os dados dos carros

// --- ELEMENTOS DO DOM ---
const cardGrid = document.querySelector('.card-grid');
const resultsTitle = document.querySelector('#results h2');
const resultsSubtitle = document.querySelector('#results .section-subtitle');
const searchInput = document.getElementById('search-input');
const iaButton = document.getElementById('botao-ia');
const voiceSearchBtn = document.getElementById('voice-search-btn');
const loader = document.getElementById('loader');
const filterContainer = document.getElementById('filter-container');
const suggestionsContainer = document.getElementById('custom-suggestions-container');

// --- FUNÇÕES AUXILIARES ---

// Função para exibir os cards na tela
function exibirCards(carros) {
    cardGrid.innerHTML = ''; // Limpa o grid antes de adicionar novos cards
    if (carros.length === 0) {
        cardGrid.innerHTML = '<p class="no-results">Nenhum modelo encontrado.</p>';
        return;
    }
    cardGrid.innerHTML = carros.map(gerarCardHTML).join('');
    reativarAnimacaoCards();
}

function handleCardClick(event) {
    const card = event.target.closest('.card');
    if (card) {
        const nomeCarro = card.dataset.nome;
        // Redireciona para a página de detalhes do carro
        window.location.href = `car.html?model=${encodeURIComponent(nomeCarro)}`;
    }
}

function rolarParaResultados() {
    const resultsSection = document.getElementById('results');
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// --- LÓGICA DA BUSCA INTELIGENTE LOCAL ---

function pedirRecomendacao() {
    const userDescription = searchInput.value;
    if (!userDescription) {
        alert("Por favor, descreva o carro que você procura.");
        return;
    }

    // --- LÓGICA DE BUSCA HÍBRIDA ---

    // 1. Busca por Correspondência Exata
    const termoBuscaExato = userDescription.trim().toLowerCase();
    const matchExato = dados.find(carro => carro.nome.toLowerCase() === termoBuscaExato);

    if (matchExato) {
        resultsTitle.textContent = `Resultado para "${userDescription}"`;
        resultsSubtitle.textContent = `Encontramos o modelo exato que você procurava.`;
        exibirCards([matchExato]); // Exibe apenas o carro encontrado
        rolarParaResultados();
        return; // Encerra a função aqui, pois já encontramos o resultado ideal.
    }

    // 2. Busca por Prefixo (ex: "BMW X" deve retornar todos os modelos X)
    const matchesPrefixo = dados.filter(carro => carro.nome.toLowerCase().startsWith(termoBuscaExato));

    if (matchesPrefixo.length > 1) { // Só aciona se encontrar mais de um, para não conflitar com a busca exata
        resultsTitle.textContent = `Modelos que começam com "${userDescription}"`;
        resultsSubtitle.textContent = `Encontramos ${matchesPrefixo.length} modelos para você.`;
        // Ordena os resultados por prefixo de forma natural
        matchesPrefixo.sort((a, b) => a.nome.localeCompare(b.nome, undefined, { numeric: true }));
        exibirCards(matchesPrefixo); // Exibe todos os carros encontrados
        rolarParaResultados();
        return;
    }

    // 3. Se nenhuma das anteriores funcionar, prossegue com a busca por pontuação (relevância)
    const keywords = userDescription.toLowerCase().split(' ').filter(k => k.length > 2);
    if (keywords.length === 0) {
        exibirCards(dados.slice(0, 5)); // Mostra os 5 primeiros se a busca for vaga
        return;
    }

    const carrosPontuados = dados.map(carro => {
        let score = 0;
        const textoCarro = `
            ${carro.nome.toLowerCase()} 
            ${carro.versoes.map(v => `
                ${v.categoria.toLowerCase()} 
                ${v.perfilUso ? v.perfilUso.join(' ').toLowerCase() : ''} 
                ${v.descricao.toLowerCase()} 
                ${v.pontoChave.toLowerCase()}
            `).join(' ')}
        `;

        keywords.forEach(keyword => {
            if (carro.nome.toLowerCase().includes(keyword)) {
                score += 5; // Pontuação alta para correspondência no nome
            }
            carro.versoes.forEach(v => {
                if (v.categoria.toLowerCase().includes(keyword)) {
                    score += 3;
                }
                if (v.perfilUso && v.perfilUso.join(' ').toLowerCase().includes(keyword)) {
                    score += 2;
                }
                if (v.descricao.toLowerCase().includes(keyword) || v.pontoChave.toLowerCase().includes(keyword)) {
                    score += 1;
                }
            });
        });

        // Bônus se todas as palavras-chave estiverem presentes
        const todasAsPalavrasChavePresentes = keywords.every(kw => textoCarro.includes(kw));
        if (todasAsPalavrasChavePresentes) {
            score += 10;
        }

        return { carro, score };
    }).filter(item => item.score > 0); // Filtra carros que não tiveram nenhuma correspondência

    // Ordena os carros pela pontuação, do maior para o menor
    carrosPontuados.sort((a, b) => b.score - a.score);

    // Pega os 5 melhores resultados
    let melhoresCarros = carrosPontuados.slice(0, 5).map(item => item.carro);

    if (melhoresCarros.length > 0) {
        resultsTitle.textContent = `Melhores resultados para "${userDescription}"`;
        resultsSubtitle.textContent = `Encontramos os modelos mais relevantes para você.`;
        exibirCards(melhoresCarros);
        rolarParaResultados();
    } else {
        resultsTitle.textContent = `Nenhum resultado para "${userDescription}"`;
        resultsSubtitle.textContent = `Tente usar outras palavras-chave ou explorar nosso estoque completo.`;
        exibirCards([]);
        rolarParaResultados();
    }
}

// --- LÓGICA DAS SUGESTÕES DE BUSCA CUSTOMIZADAS ---
let todasAsSugestoes = [];

// Lista curada de palavras-chave que fazem sentido como sugestão de busca.
const palavrasChaveDeBusca = [
    "Luxo", "Performance", "Família", "Elétrico", "Híbrido", "SUV", "Sedã", "Coupé", "Conversível",
    "Roadster", "Tecnologia", "Segurança", "Conforto", "Viagem", "Urbano", "Esportivo", "Clássico",
    "Anos 90", "Anos 80", "Pista", "Adrenalina", "Exclusividade", "Design", "Potência", "Torque"
];

function prepararSugestoes() {
    if (!dados.length) return;
    const sugestoesSet = new Set();

    // 1. Adiciona sugestões estáticas de "como perguntar"
    ["Um carro rápido para track days", "SUV seguro para a família", "Um clássico dos anos 90", "O carro mais potente", "Um elétrico com boa autonomia", "Um conversível para o fim de semana"].forEach(s => sugestoesSet.add(s));

    // 2. Adiciona a lista curada de palavras-chave
    palavrasChaveDeBusca.forEach(s => sugestoesSet.add(s));

    // 3. Adiciona os nomes de todos os carros
    dados.forEach(carro => {
        sugestoesSet.add(carro.nome);
    });

    todasAsSugestoes = [...sugestoesSet];
    todasAsSugestoes.sort(); // Opcional: ordena as sugestões em ordem alfabética
}

function mostrarSugestoes() {
    const valorInput = searchInput.value.toLowerCase();
    if (!valorInput) {
        suggestionsContainer.style.display = 'none';
        return;
    }

    const sugestoesFiltradas = todasAsSugestoes.filter(s => s.toLowerCase().includes(valorInput));

    if (sugestoesFiltradas.length > 0) {
        suggestionsContainer.innerHTML = sugestoesFiltradas.map(s => `<div class="suggestion-item">${s}</div>`).join('');
        suggestionsContainer.style.display = 'block';
    } else {
        suggestionsContainer.style.display = 'none';
    }
}

function selecionarSugestao(item) {
    if (item) {
        searchInput.value = item.textContent;
        suggestionsContainer.style.display = 'none';
        pedirRecomendacao(); // Busca automaticamente ao selecionar
    }
}

function navegarSugestoes(event) {
    const items = suggestionsContainer.querySelectorAll('.suggestion-item');
    if (items.length === 0) return;

    let activeIndex = -1;
    const activeItem = suggestionsContainer.querySelector('.suggestion-item.active');
    if (activeItem) {
        activeIndex = Array.from(items).indexOf(activeItem);
    }

    if (event.key === 'ArrowDown') {
        activeIndex = (activeIndex + 1) % items.length;
    } else if (event.key === 'ArrowUp') {
        activeIndex = (activeIndex - 1 + items.length) % items.length;
    } else if (event.key === 'Enter') {
        event.preventDefault();
        if (activeItem) {
            selecionarSugestao(activeItem);
        } else {
            pedirRecomendacao(); // Se não houver item selecionado, apenas busca
        }
        return;
    } else if (event.key === 'Escape') {
        suggestionsContainer.style.display = 'none';
        return;
    }

    items.forEach(item => item.classList.remove('active'));
    if (items[activeIndex]) {
        items[activeIndex].classList.add('active');
        // Garante que o item ativo esteja visível na rolagem
        items[activeIndex].scrollIntoView({ block: 'nearest' });
    }
}

// --- LÓGICA DA BUSCA POR VOZ ---

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Verifica se o contexto é seguro (HTTPS ou localhost), necessário para a Speech API
if (!window.isSecureContext) {
    voiceSearchBtn.disabled = true;
    voiceSearchBtn.title = "A busca por voz requer um ambiente seguro (HTTPS ou localhost).";
    voiceSearchBtn.style.cursor = 'not-allowed';
}

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR'; // Define o idioma para português do Brasil
    recognition.interimResults = false; // Não queremos resultados parciais

    voiceSearchBtn.addEventListener('click', () => {
        recognition.start();
    });

    recognition.addEventListener('start', () => {
        voiceSearchBtn.classList.add('is-listening');
        searchInput.placeholder = 'Ouvindo...';
    });

    recognition.addEventListener('end', () => {
        voiceSearchBtn.classList.remove('is-listening');
        searchInput.placeholder = 'Ex: um SUV seguro para a família...';
    });

    recognition.addEventListener('result', (event) => {
        const transcript = event.results[0][0].transcript;
        searchInput.value = transcript;
        // Opcional: iniciar a busca automaticamente após a fala
        setTimeout(() => {
            pedirRecomendacao();
        }, 500);
    });

    recognition.addEventListener('error', (event) => {
        let errorMessage = 'Ocorreu um erro no reconhecimento de voz.';
        // O erro 'no-speech' é o mais comum e acontece quando nenhum som é detectado.
        if (event.error === 'no-speech') {
            errorMessage = 'Não detectamos sua voz. Tente falar um pouco mais alto ou mais perto do microfone.';
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            errorMessage = 'A permissão para usar o microfone foi negada. Verifique as configurações do seu navegador.';
        } else {
            console.error('Erro no reconhecimento de voz:', event.error);
        }
        
        alert(errorMessage);
    });
} else {
    voiceSearchBtn.style.display = 'none'; // Esconde o botão se a API não for suportada
}

// --- ANIMAÇÕES E INICIALIZAÇÃO ---

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.1 });

function reativarAnimacaoCards() {
    const novosCards = document.querySelectorAll('.card:not(.visible)');
    novosCards.forEach(card => observer.observe(card));

    // Adiciona observador para os steps da seção "Como funciona"
    const steps = document.querySelectorAll('.step');
    steps.forEach(step => observer.observe(step));
}

// Função para exibir os 3 carros iniciais como destaques
function exibirEstoqueCompleto() {
    resultsTitle.textContent = 'Estoque BMW';
    resultsSubtitle.textContent = 'Explore nosso inventário completo de modelos icônicos.';
    // Passa a lista de dados original. A função gerarCardHTML já sabe como lidar com as versões.
    exibirCards(dados);
}

// Carrega os dados do JSON e exibe os destaques
export async function inicializar() {
    try {
        const resposta = await fetch("data.json");
        dados = await resposta.json();
        // Ordena a lista principal de dados de forma natural (alfanumérica)
        dados.sort((a, b) => a.nome.localeCompare(b.nome, undefined, { numeric: true }));
        exibirEstoqueCompleto(); // Exibe todos os carros inicialmente
        prepararSugestoes(); // Prepara a lista de sugestões para uso
    } catch (error) {
        console.error("Erro ao carregar os dados dos carros:", error);
        resultsSubtitle.textContent = "Não foi possível carregar os modelos. Tente novamente mais tarde.";
    }
}

// --- LÓGICA DE FILTROS ---

function handleFilterClick(filter, clickedButton) {    
    // Atualiza o botão ativo
    const currentActive = filterContainer.querySelector('.active');
    if (currentActive) {
        currentActive.classList.remove('active');
    }
    clickedButton.classList.add('active');
    
    // 1. Adiciona a classe para animar a saída dos cards atuais
    const cardsAtuais = document.querySelectorAll('.card.visible');
    cardsAtuais.forEach(card => {
        card.classList.remove('visible'); // Remove 'visible' para poder animar novamente se necessário
        card.classList.add('card-hiding');
    });

    // 2. Espera a animação de saída terminar para então filtrar e exibir os novos cards
    setTimeout(() => {
        let filteredCars;

        if (filter === 'all') {
            // Se o filtro for 'todos', usamos a função que já prepara a lista completa
            exibirEstoqueCompleto();
            return; // A função exibirEstoqueCompleto já chama exibirCards
        } else {
            filteredCars = dados.filter(carro => {
                if (filter === 'competition') {
                    // Para 'competition', a verificação é no nome principal do carro
                    return carro.nome.toLowerCase().includes('competition');
                } else {
                    // Para outros filtros, a lógica continua na categoria das versões
                    return carro.versoes.some(versao => 
                        versao.categoria.toLowerCase().includes(filter)
                    );
                }
            });
        }
        resultsTitle.textContent = `Modelos Filtrados: ${clickedButton.textContent}`;
        resultsSubtitle.textContent = `Exibindo ${filteredCars.length} modelo(s) correspondente(s).`;
        exibirCards(filteredCars);
    }, 400); // Um pouco menos que a duração da transição para uma sobreposição suave
}

// --- EVENT LISTENERS ---
iaButton.addEventListener('click', pedirRecomendacao);
cardGrid.addEventListener('click', handleCardClick); // Mantém o clique nos cards

searchInput.addEventListener('input', mostrarSugestoes);
searchInput.addEventListener('keydown', navegarSugestoes);

suggestionsContainer.addEventListener('click', (event) => {
    if (event.target.classList.contains('suggestion-item')) {
        selecionarSugestao(event.target);
    }
});

// Esconde as sugestões se o usuário clicar fora
document.addEventListener('click', (event) => {
    if (!searchInput.contains(event.target) && !suggestionsContainer.contains(event.target)) {
        suggestionsContainer.style.display = 'none';
    }
});

filterContainer.addEventListener('click', (event) => {
    if (event.target.matches('.filter-btn')) {
        const filter = event.target.dataset.filter;
        handleFilterClick(filter, event.target);
    }
});

// --- LÓGICA DO FAQ ---
function setupFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');

        question.addEventListener('click', () => {
            const isOpen = item.classList.contains('active');

            // Fecha todos os outros itens para um efeito "accordion"
            faqItems.forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.faq-answer').style.maxHeight = null;
                    otherItem.querySelector('.faq-answer').style.padding = '0 1rem';
                }
            });

            item.classList.toggle('active');
            answer.style.maxHeight = isOpen ? null : answer.scrollHeight + "px";
            answer.style.padding = isOpen ? '0 1rem' : '0 1rem 1.5rem';
        });
    });
}

// --- LÓGICA DO TEMA CLARO/ESCURO ---
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const sunIcon = document.getElementById('theme-icon-sun');
const moonIcon = document.getElementById('theme-icon-moon');

function setTema(isDark) {
    document.body.classList.toggle('light-theme', !isDark);
    sunIcon.style.display = isDark ? 'none' : 'block';
    moonIcon.style.display = isDark ? 'block' : 'none';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

themeToggleBtn.addEventListener('click', () => {
    const isLightTheme = document.body.classList.contains('light-theme');
    setTema(isLightTheme); // Se está claro, passa a ser escuro (isLightTheme é true, então !isLightTheme é false)
});

// Verifica o tema salvo no carregamento da página
const temaSalvo = localStorage.getItem('theme');
if (temaSalvo === 'light') {
    setTema(false);
} else {
    setTema(true); // Padrão é escuro
}

// --- LÓGICA DO BOTÃO VOLTAR AO TOPO ---
const backToTopBtn = document.getElementById('back-to-top-btn');

function handleScroll() {
    // Efeito do header
    document.querySelector('header').classList.toggle('scrolled', window.scrollY > 50);

    // Efeito do botão "Voltar ao Topo"
    if (window.scrollY > 300) {
        backToTopBtn.classList.add('visible');
    } else {
        backToTopBtn.classList.remove('visible');
    }
}

backToTopBtn.addEventListener('click', () => {
    backToTopBtn.classList.add('accelerating');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Remove a classe de animação depois que ela terminar, para que o botão possa reaparecer normalmente
    backToTopBtn.addEventListener('animationend', () => backToTopBtn.classList.remove('accelerating'), { once: true });
});
window.addEventListener('scroll', handleScroll);

// Esconde a linha de preloader após a animação
window.addEventListener('load', () => {
    setTimeout(() => {
        document.body.classList.add('loaded');
    }, 1400); // Duração da animação (1.2s) + atraso (0.2s)
});

// Verifica se há um parâmetro de busca na URL e preenche o input
const params = new URLSearchParams(window.location.search);
const searchTerm = params.get('search');
if (searchTerm) {
    document.getElementById('search-input').value = searchTerm;
}

// Inicializa a aplicação
inicializar();
setupFAQ();
