// script.js - Lógica Final para o Painel Hortifruti

// [CONFIG] ID Padrão para testes
const DEFAULT_VIDEO_ID = "1763501352257x910439018930896900";
const API_URL_BASE = "https://bluemdia.bubbleapps.io/version-test/api/1.1/wf/get_video_data";

// [CONFIG] Tempos
const TEMPO_SLOT_TOTAL = 15000; // Tempo de exibição por produto (ms)
const TEMPO_TRANSICAO = 800;    // Tempo das animações CSS (ms)

// Pega o video_id da URL ou usa o padrão
const queryParams = new URLSearchParams(window.location.search);
let video_id = queryParams.get('video_id');
if (!video_id) video_id = DEFAULT_VIDEO_ID;

const API_URL_FINAL = `${API_URL_BASE}?video_id=${video_id}`;
const CACHE_KEY = `hortifruti_data_${video_id}`;

// Variáveis Globais
let configCliente = {};
let configTemplate = {};
let produtos = [];

// Elementos do DOM
const logoImg = document.getElementById('logo-img');
const logoContainer = document.getElementById('logo-container');
const produtoImg = document.getElementById('produto-img');
const produtoImgGhost = document.getElementById('produto-img-ghost');
const produtoContainer = document.getElementById('produto-container');
const descricaoTexto = document.getElementById('descricao-texto');
const descricaoContainer = document.getElementById('descricao-container');
const precoTexto = document.getElementById('preco-texto');
const precoContainer = document.getElementById('preco-container');
const seloImg = document.getElementById('selo-img');
const seloContainer = document.getElementById('selo-container');
const footerContainer = document.getElementById('footer-container');
const qrcodeContainer = document.getElementById('qrcode-container');
const qrcodeImg = document.getElementById('qrcode-img');
const qrTexto = document.getElementById('qr-texto');

// Lista de elementos animados na rotação
const elementosRotativos = [
    produtoContainer, seloContainer, descricaoContainer, precoContainer, qrcodeContainer
];

// --- Funções Utilitárias ---
function formatURL(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return 'https:' + url;
}

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function preloadSingleImage(url) {
    return new Promise((resolve) => {
        if (!url) { resolve(); return; }
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = formatURL(url);
    });
}

// Pré-carrega imagens do próximo slide para evitar piscar
async function preloadImagesForSlide(item) {
    const promises = [];
    if (item.imagem_produto_text) promises.push(preloadSingleImage(item.imagem_produto_text));
    if (item.selo_produto_text) promises.push(preloadSingleImage(item.selo_produto_text));
    if (item.t_qr_produto_text) promises.push(preloadSingleImage(item.t_qr_produto_text));
    await Promise.all(promises);
}

// --- Aplicação de Cores e Configurações ---
function applyConfig(configC, configT) {
    const r = document.documentElement;
    
    // Mapeamento de variáveis CSS
    r.style.setProperty('--cor-fundo-principal', configT.cor_01_text);
    r.style.setProperty('--cor-bg-preco', configT.cor_01_text);
    r.style.setProperty('--cor-texto-placa', configT.cor_texto_01_text);
    r.style.setProperty('--cor-texto-preco', configT.cor_texto_02_text);
    r.style.setProperty('--cor-texto-footer', configT.cor_texto_02_text);
    r.style.setProperty('--cor-faixas', configT.cor_03_text);
    r.style.setProperty('--cor-destaque-luz-borda', configT.cor_02_text);

    // Define o Logo
    if (configC.logo_mercado_url_text) {
        logoImg.src = formatURL(configC.logo_mercado_url_text);
    }
    
    // Elementos estáticos entram
    logoContainer.classList.add('slideInDown');
    footerContainer.classList.add('fadeIn');
}

// --- Atualiza o Conteúdo da Tela ---
function updateContent(item) {
    // Imagem do Produto
    const imgUrl = formatURL(item.imagem_produto_text);
    produtoImg.src = imgUrl;
    if(produtoImgGhost) produtoImgGhost.src = imgUrl;

    // Textos
    descricaoTexto.textContent = item.nome_text;
    precoTexto.textContent = item.valor_text;
    
    // QR Code
    if(item.t_qr_produto_text) qrcodeImg.src = formatURL(item.t_qr_produto_text);
    if(qrTexto) qrTexto.textContent = item.texto_qr_text || "Confira as ofertas";

    // Selo
    if(item.selo_produto_text){
        seloImg.src = formatURL(item.selo_produto_text);
        seloContainer.style.display = 'flex';
    } else {
        seloContainer.style.display = 'flex'; // Mantém layout mesmo sem selo (opcional)
    }
}

// --- Animações ---
async function playEntrance() {
    // Limpa classes anteriores
    elementosRotativos.forEach(el => el.className = 'elemento-animado');
    
    // Sequência de Entrada
    seloContainer.classList.add('slideInDown');
    produtoContainer.classList.add('slideInUp');
    
    setTimeout(() => { descricaoContainer.classList.add('slideInLeft'); }, 200);
    setTimeout(() => { precoContainer.classList.add('popIn'); }, 400);
    
    qrcodeContainer.classList.add('slideInUp');
    
    await sleep(TEMPO_TRANSICAO);
}

async function playExit() {
    elementosRotativos.forEach(el => el.className = 'elemento-animado');
    
    // Todos saem para baixo
    produtoContainer.classList.add('slideOutDown');
    descricaoContainer.classList.add('slideOutDown');
    precoContainer.classList.add('slideOutDown');
    seloContainer.classList.add('slideOutDown'); 
    qrcodeContainer.classList.add('slideOutDown');
    
    await sleep(500);
}

// --- Loop Principal ---
async function startRotation(items) {
    if(!items || items.length === 0) return;
    
    // Calcula tempo por produto
    let tempoPorItem = Math.max(5000, TEMPO_SLOT_TOTAL / items.length); 
    
    for (let i = 0; i < items.length; i++) {
        await preloadImagesForSlide(items[i]);
        updateContent(items[i]);
        await playEntrance();
        
        // Aguarda exibição
        await sleep(tempoPorItem - TEMPO_TRANSICAO - 500);
        
        // Se não for o último, sai. (Ou loop infinito sempre sai)
        if (i < items.length) await playExit();
    }
    
    // Reinicia o loop
    startRotation(items);
}

// --- Inicialização ---
async function init() {
    let data = null;
    try {
        // Tenta pegar do cache local primeiro para performance
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
            data = JSON.parse(cached);
            runApp(data);
            // Atualiza cache em background
            fetchData().then(newData => {
                if(newData) localStorage.setItem(CACHE_KEY, JSON.stringify(newData));
            });
        } else {
            // Busca da API
            data = await fetchData();
            if(data) {
                localStorage.setItem(CACHE_KEY, JSON.stringify(data));
                runApp(data);
            }
        }
    } catch (e) { console.error("Erro ao iniciar:", e); }
}

async function fetchData() {
    try {
        const res = await fetch(API_URL_FINAL);
        if(!res.ok) throw new Error("Erro API");
        return await res.json();
    } catch (e) { return null; }
}

function runApp(data) {
    if (!data || !data.response) return;
    configCliente = data.response.configCliente;
    configTemplate = data.response.configTemplate;
    produtos = data.response.produtos;

    if(produtos) {
        // Filtra nulos
        const validos = produtos.filter(p => p !== null);
        applyConfig(configCliente, configTemplate);
        startRotation(validos);
    }
}

// Inicia quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', init);