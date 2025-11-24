// utils.js

// Função para criar o HTML de um card.
export function gerarCardHTML(carro) {
    // Se o carro tem versões, usa os dados da mais recente para o card.
    const displayCar = carro.versoes ? carro.versoes[0] : carro;

    return `
        <article class="card" data-nome="${carro.nome}">
            <img src="${displayCar.imagens[0]}" alt="Imagem do carro ${carro.nome}" loading="lazy">
            <div class="card-content">
                <h3>${carro.nome}</h3>
                <p><strong>Ano:</strong> ${displayCar.ano}</p>
                <p><strong>Potência:</strong> ${displayCar.potencia}</p>
                <p><strong>Preço:</strong> ${displayCar.preco}</p>
            </div>
        </article>
    `;
}