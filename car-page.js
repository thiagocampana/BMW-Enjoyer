document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const carName = params.get('car');

    const carTitlePlaceholder = document.getElementById('car-title-placeholder');
    const versionSelector = document.querySelector('.version-selector');
    const mainCarImage = document.getElementById('main-car-image');
    const thumbnailContainer = document.getElementById('thumbnail-container');
    const carDescriptionPlaceholder = document.getElementById('car-description-placeholder');
    const keyPointPlaceholder = document.getElementById('key-point-placeholder');
    
    // Placeholders for specs
    const specPotencia = document.getElementById('spec-potencia');
    const specCilindrada = document.getElementById('spec-cilindrada');
    const specTorque = document.getElementById('spec-torque');
    const specAceleracao = document.getElementById('spec-aceleracao');
    const specStatus = document.getElementById('spec-status');
    const specPreco = document.getElementById('spec-preco');

    // Section for the official link
    const officialSiteSection = document.getElementById('official-site-section');
    const officialSiteText = document.getElementById('official-site-text');
    const officialSiteLink = document.getElementById('official-site-link');

    if (!carName) {
        carTitlePlaceholder.textContent = 'Carro não encontrado';
        return;
    }

    fetch('data.json')
        .then(response => response.json())
        .then(data => {
            const carData = data.find(car => car.nome === carName);

            if (!carData) {
                carTitlePlaceholder.textContent = 'Carro não encontrado';
                return;
            }

            carTitlePlaceholder.textContent = carData.nome;
            document.title = `${carData.nome} - BMW ENJOYER`; // Update page title

            // Populate version buttons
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

            // Function to update car details based on selected version
            const updateCarDetails = (versionIndex) => {
                const version = carData.versoes[versionIndex];

                // Update gallery
                mainCarImage.src = version.imagens[0];
                mainCarImage.alt = `${carData.nome} ${version.geracao}`;
                thumbnailContainer.innerHTML = '';
                version.imagens.forEach((imgSrc, imgIndex) => {
                    const thumb = document.createElement('img');
                    thumb.src = imgSrc;
                    thumb.alt = `Thumbnail ${imgIndex + 1}`;
                    thumb.loading = 'lazy'; // Adiciona o lazy loading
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

                // Update info
                carDescriptionPlaceholder.textContent = version.descricao;
                keyPointPlaceholder.textContent = version.pontoChave;

                // Update specs
                specPotencia.textContent = version.potencia;
                specCilindrada.textContent = version.cilindrada;
                specTorque.textContent = version.torque;
                specAceleracao.textContent = version.aceleracao;
                specStatus.textContent = version.statusProducao;
                specPreco.textContent = version.preco;

                // *** LOGIC FOR THE DYNAMIC BUTTON ***
                const isUsed = version.preco.toLowerCase().includes('usado') || version.statusProducao.toLowerCase() === 'descontinuado';
                const hasOfficialLink = version.linkOficial && version.linkOficial !== '#';

                if (hasOfficialLink && !isUsed) {
                    // New car with official link
                    officialSiteSection.style.display = 'block';
                    officialSiteText.textContent = 'Gostou deste modelo? Visite o site oficial para configurá-lo e saber mais.';
                    officialSiteLink.textContent = `Ver no site da BMW`;
                    officialSiteLink.href = version.linkOficial;
                } else {
                    // Used car or no official link, redirect to Webmotors
                    officialSiteSection.style.display = 'block';
                    officialSiteText.textContent = 'Este modelo é um clássico ou usado. Que tal encontrar um à venda?';
                    officialSiteLink.textContent = `Buscar ${carData.nome} ${version.ano} na Webmotors`;
                    const webmotorsQuery = encodeURIComponent(`${carData.nome} ${version.ano}`);
                    officialSiteLink.href = `https://www.webmotors.com.br/carros/estoque?termo=${webmotorsQuery}`;
                }
            };

            // Initial load
            updateCarDetails(0);

            // Add event listeners to version buttons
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