document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const tooltip = document.getElementById('custom-tooltip');
    const contentWrapper = document.getElementById('car-content-wrapper');
    // Corrigido para esperar 'model' que é enviado pela página inicial
    const carName = params.get('model'); 

    const carTitlePlaceholder = document.getElementById('car-title-placeholder');
    const versionSelector = document.querySelector('.version-selector');
    const mainCarImage = document.getElementById('main-car-image');
    const thumbnailContainer = document.getElementById('thumbnail-container');
    const carDescriptionPlaceholder = document.getElementById('car-description-placeholder');
    const keyPointPlaceholder = document.getElementById('key-point-placeholder');
    
    // Placeholders para a ficha técnica que não estavam sendo usados corretamente
    const specsGrid = document.getElementById('specs-grid');
    const colorSwatchesContainer = document.getElementById('color-swatches');

    // Seção para o botão dinâmico
    const aiSimilarSection = document.getElementById('ai-similar-section');
    const findSimilarBtn = document.getElementById('find-similar-btn');

    if (!carName) {
        carTitlePlaceholder.textContent = 'Carro não encontrado';
        contentWrapper.classList.add('visible'); // Mostra a mensagem de erro
        return;
    }

    fetch('data.json')
        .then(response => response.json())
        .then(data => {
            contentWrapper.classList.add('visible'); // Aciona a animação de entrada
            const carData = data.find(car => car.nome.toLowerCase() === carName.toLowerCase());

            if (!carData) {
                carTitlePlaceholder.textContent = 'Carro não encontrado';
                return;
            }

            carTitlePlaceholder.textContent = carData.nome;
            document.title = `${carData.nome} - BMW ENJOYER`; // Atualiza o título da página

            // Popula os botões de versão
            carData.versoes.forEach((version, index) => {
                const btn = document.createElement('button');
                btn.className = 'version-btn';
                btn.textContent = `${version.geracao} (${version.ano})`;
                btn.dataset.index = index;
                if (index === 0) {
                    btn.classList.add('active');
                }
                versionSelector.appendChild(btn);
            });

            // Função para atualizar os detalhes do carro com base na versão selecionada
            const updateCarDetails = (versionIndex) => {
                const version = carData.versoes[versionIndex];

                // Atualiza a galeria
                mainCarImage.src = version.imagens[0];
                mainCarImage.alt = `${carData.nome} ${version.geracao}`;
                thumbnailContainer.innerHTML = '';
                version.imagens.forEach((imgSrc, imgIndex) => {
                    const thumb = document.createElement('img');
                    thumb.src = imgSrc;
                    thumb.alt = `Miniatura ${imgIndex + 1} do ${carData.nome}`;
                    thumb.loading = 'lazy';
                    thumb.className = 'thumbnail-image';
                    if (imgIndex === 0) {
                        thumb.classList.add('active');
                    }
                    thumb.addEventListener('click', () => {
                        mainCarImage.src = imgSrc;
                        document.querySelectorAll('.thumbnail-image').forEach(t => t.classList.remove('active'));
                        thumb.classList.add('active');
                    });
                    thumbnailContainer.appendChild(thumb);
                });

                // Atualiza informações
                carDescriptionPlaceholder.textContent = version.descricao;
                keyPointPlaceholder.textContent = version.pontoChave;

                // Atualiza a ficha técnica
                const specs = {
                    'Ano': version.ano,
                    'Preço': version.preco,
                    'Potência': version.potencia,
                    'Motor': version.cilindrada,
                    'Torque': version.torque,
                    '0-100km/h': version.aceleracao,
                    'Status': version.statusProducao,
                    'Vendido no Brasil': version.vendidoBrasil ? 'Sim' : 'Não'
                };

                specsGrid.innerHTML = Object.entries(specs).map(([key, value]) => `
                    <div class="spec-item">
                        <strong>${key}</strong>
                        <span>${value}</span>
                    </div>
                `).join('');

                // Atualiza as amostras de cores
                colorSwatchesContainer.innerHTML = ''; // Limpa as cores anteriores
                if (version.cores && version.cores.length > 0) {
                    version.cores.forEach(cor => {
                        const swatch = document.createElement('div');
                        swatch.className = 'color-swatch';
                        swatch.style.backgroundColor = cor.hex;
                        swatch.style.setProperty('--color-shadow', cor.hex); // Define a cor do brilho no hover
                        
                        // Lógica do tooltip customizado
                        swatch.addEventListener('mouseover', () => {
                            tooltip.textContent = cor.nome_pt || cor.nome; // Usa o nome em PT, ou o original como fallback
                            tooltip.classList.add('visible');
                        });
                        swatch.addEventListener('mousemove', (e) => {
                            tooltip.style.left = `${e.clientX + 15}px`;
                            tooltip.style.top = `${e.clientY + 15}px`;
                        });
                        swatch.addEventListener('mouseout', () => {
                            tooltip.classList.remove('visible');
                        });

                        colorSwatchesContainer.appendChild(swatch);
                    });
                    colorSwatchesContainer.parentElement.style.display = 'block';
                } else {
                    colorSwatchesContainer.parentElement.style.display = 'none'; // Esconde se não houver cores
                }

                // Lógica para o botão dinâmico
                const isUsed = version.preco.toLowerCase().includes('usado') || version.statusProducao.toLowerCase() === 'descontinuado';
                const hasOfficialLink = version.linkOficial && version.linkOficial !== '#';
                const aiSimilarText = aiSimilarSection.querySelector('p');

                if (hasOfficialLink && !isUsed) {
                    aiSimilarText.textContent = 'Gostou deste modelo? Visite o site oficial para configurá-lo e saber mais.';
                    findSimilarBtn.textContent = `Ver no site da BMW`;
                    findSimilarBtn.href = version.linkOficial;
                    findSimilarBtn.target = '_blank'; // Abre em nova aba
                } else {
                    aiSimilarText.textContent = 'Este modelo é um clássico ou usado. Que tal encontrar um à venda?';
                    findSimilarBtn.textContent = `Buscar ${carData.nome} ${version.ano} na Webmotors`;

                    // Lógica para construir a URL estruturada da Webmotors
                    const nomeSplit = carData.nome.split(' ');
                    const marca = nomeSplit[0]; // "BMW"
                    // Pega o modelo principal, ex: "M3" de "BMW M3 Sedan" ou "X5" de "BMW X5"
                    const modelo = nomeSplit.length > 2 && /series|coupé|sedan|competition/i.test(nomeSplit[2]) 
                                   ? nomeSplit[1] 
                                   : nomeSplit.slice(1).join(' ');

                    const marcaLower = marca.toLowerCase();
                    const modeloLower = modelo.toLowerCase().replace(/\s+/g, '-');

                    // Constrói a URL otimizada com marca, modelo e ano.
                    const webmotorsUrl = `https://www.webmotors.com.br/carros/estoque/${marcaLower}/${modeloLower}?marca1=${marca}&modelo1=${modelo}&anode=${version.ano}&ate=${version.ano}`;
                    findSimilarBtn.href = webmotorsUrl;
                    findSimilarBtn.target = '_blank'; // Abre em nova aba
                }
            };

            // Carregamento inicial
            updateCarDetails(0);

            // Adiciona eventos de clique aos botões de versão
            versionSelector.addEventListener('click', (e) => {
                if (e.target.classList.contains('version-btn')) {
                    document.querySelectorAll('.version-btn').forEach(btn => btn.classList.remove('active'));
                    e.target.classList.add('active');
                    const versionIndex = e.target.dataset.index;
                    updateCarDetails(versionIndex);
                }
            });
        })
        .catch(error => {
            console.error('Erro ao carregar os dados dos carros:', error);
            carTitlePlaceholder.textContent = 'Erro ao carregar dados';
        });
});

// --- LÓGICA DO TEMA CLARO/ESCURO (Adicionada para consistência) ---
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
    setTema(isLightTheme);
});

// Verifica o tema salvo no carregamento da página
const temaSalvo = localStorage.getItem('theme');
if (temaSalvo === 'light') {
    setTema(false);
} else {
    setTema(true); // Padrão é escuro
}

// --- LÓGICA DO BOTÃO VOLTAR AO TOPO (Adicionada para consistência) ---
const backToTopBtn = document.getElementById('back-to-top-btn');

function handleScroll() {
    document.querySelector('header').classList.toggle('scrolled', window.scrollY > 50);
    if (window.scrollY > 300) {
        backToTopBtn.classList.add('visible');
    } else {
        backToTopBtn.classList.remove('visible');
    }
}

backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});
window.addEventListener('scroll', handleScroll);

// O restante do código para tema, FAQ e botão de voltar ao topo pode ser adicionado aqui se necessário,
// mas como eles já existem no script.js principal, não precisam ser duplicados.