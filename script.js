// script.js - Painel Hortifruti Horizontal (CORRIGIDO PARA BUBBLE)

// [CONFIG] ID Padrão para testes (Substitua pelo seu ID real se quiser)
const DEFAULT_VIDEO_ID = "1764628151406x909721458907021300";
// URL da API corrigida para o seu domínio
const API_URL_BASE = "https://bluemidia.digital/version-test/api/1.1/wf/get_video_data";

// [CONFIG] Tempos
const TEMPO_SLOT_TOTAL = 15000; // Tempo total do slot (ms)
const TEMPO_TRANSICAO = 800;    // Tempo das animações CSS (ms)

// Pega o video_id da URL ou usa o padrão
const queryParams = new URLSearchParams(window.location.search);
let video_id = queryParams.get('video_id');
if (!video_id) video_id = DEFAULT_VIDEO_ID;

const API_URL_FINAL = `${API_URL_BASE}?video_id=${video_id}`;
const CACHE_KEY = `hortifruti_horiz_${video_id}`;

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
    url = url.trim();
    if (url.startsWith('http') || url.startsWith('//')) return url.startsWith('//') ? 'https:' + url : url;
    return 'https://' + url;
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

// Pré-carrega imagens do próximo slide (nomes corrigidos)
async function preloadImagesForSlide(item) {
    const promises = [];
    // Tenta 'Imagem_produto' ou 'imagem_produto'
    const imgProd = item.Imagem_produto || item.imagem_produto;
    if (imgProd) promises.push(preloadSingleImage(imgProd));
    
    // Tenta 'Selo_Produto' ou 'selo_produto'
    const imgSelo = item.Selo_Produto || item.selo_produto; // Assumindo nome do campo no bubble
    if (imgSelo) promises.push(preloadSingleImage(imgSelo));
    
    // Tenta 'QR_produto' ou 'qr_produto'
    const imgQR = item.QR_produto || item.qr_produto; // Assumindo nome do campo
    if (imgQR) promises.push(preloadSingleImage(imgQR));
    
    await Promise.all(promises);
}

// --- Aplicação de Cores e Configurações ---
function applyConfig(configC, configT) {
    const r = document.documentElement;
    
    // Mapeamento de variáveis CSS (Nomes corrigidos)
    if(configT.cor_01) {
        r.style.setProperty('--cor-fundo-principal', configT.cor_01);
        r.style.setProperty('--cor-bg-preco', configT.cor_01);
    }
    
    // Texto desc (cor_texto_01)
    const corTxt1 = configT.cor_texto_01 || configT.cor_texto_1;
    if(corTxt1) r.style.setProperty('--cor-texto-placa', corTxt1);
    
    // Texto preço e footer (cor_texto_02)
    const corTxt2 = configT.cor_texto_02 || configT.cor_texto_2;
    if(corTxt2) {
        r.style.setProperty('--cor-texto-preco', corTxt2);
        r.style.setProperty('--cor-texto-footer', corTxt2);
    }
    
    // Faixas (cor_03)
    if(configT.cor_03) r.style.setProperty('--cor-faixas', configT.cor_03);
    
    // Destaque (cor_02)
    if(configT.cor_02) r.style.setProperty('--cor-destaque-luz-borda', configT.cor_02);

    // Define o Logo (LOGO_MERCADO_URL)
    if (configC.LOGO_MERCADO_URL) {
        logoImg.src = formatURL(configC.LOGO_MERCADO_URL);
    }
    
    // Elementos estáticos entram
    logoContainer.classList.add('slideInDown');
    footerContainer.classList.add('fadeIn');
}

// --- Atualiza o Conteúdo da Tela ---
function updateContent(item) {
    // Imagem do Produto (Correção de nome)
    const imgUrl = formatURL(item.Imagem_produto || item.imagem_produto);
    produtoImg.src = imgUrl;
    if(produtoImgGhost) produtoImgGhost.src = imgUrl;

    // Textos (Correção de nome)
    descricaoTexto.textContent = item.nome; // Era item.nome_text
    precoTexto.textContent = item.valor;   // Era item.valor_text
    
    // QR Code (Assumindo que no seu banco é t_qr_produto ou similar, ajuste se necessário)
    // Se no seu banco o campo é 'QR_produto' (como no diagrama), use:
    const qrUrl = item.QR_produto || item.qr_produto || item.t_qr_produto_text; 
    if(qrUrl) qrcodeImg.src = formatURL(qrUrl);
    
    // Texto QR (Assumindo Texto_QR)
    const txtQR = item.Texto_QR || item.texto_qr || item.texto_qr_text;
    if(qrTexto) qrTexto.textContent = txtQR || "Confira as ofertas";

    // Selo (Assumindo Selo_Produto)
    const seloUrl = item.Selo_Produto || item.selo_produto || item.selo_produto_text;
    if(seloUrl){
        seloImg.src = formatURL(seloUrl);
        seloContainer.style.display = 'flex';
    } else {
        seloContainer.style.display = 'flex'; 
    }
}

// --- Animações (Mantém igual) ---
async function playEntrance() {
    elementosRotativos.forEach(el => el.className = 'elemento-animado');
    seloContainer.classList.add('slideInDown');
    produtoContainer.classList.add('slideInUp');
    setTimeout(() => { descricaoContainer.classList.add('slideInLeft'); }, 200);
    setTimeout(() => { precoContainer.classList.add('popIn'); }, 400);
    qrcodeContainer.classList.add('slideInUp');
    await sleep(TEMPO_TRANSICAO);
}

async function playExit() {
    elementosRotativos.forEach(el => el.className = 'elemento-animado');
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
    
    let tempoPorItem = Math.max(5000, TEMPO_SLOT_TOTAL / items.length); 
    
    for (let i = 0; i < items.length; i++) {
        await preloadImagesForSlide(items[i]);
        updateContent(items[i]);
        await playEntrance();
        await sleep(tempoPorItem - TEMPO_TRANSICAO - 500);
        if (i < items.length) await playExit();
    }
    startRotation(items);
}

// --- Inicialização ---
async function init() {
    let data = null;
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
            data = JSON.parse(cached);
            runApp(data);
            fetchData().then(newData => {
                if(newData) localStorage.setItem(CACHE_KEY, JSON.stringify(newData));
            });
        } else {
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
        console.log("Buscando:", API_URL_FINAL);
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
        // Filtra nulos e verifica nome
        const validos = produtos.filter(p => p && p.nome);
        applyConfig(configCliente, configTemplate);
        startRotation(validos);
    }
}

document.addEventListener('DOMContentLoaded', init);
