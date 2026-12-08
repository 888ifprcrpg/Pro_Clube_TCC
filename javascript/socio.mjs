// ======================================================
// socio.mjs
// ======================================================

import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";

// FIRESTORE
import {
    getFirestore,
    query,
    where,
    getDocs,
    collection,
    addDoc,
    serverTimestamp,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// AUTHENTICATION
import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";


// ======================================================
// CONFIGURAÇÃO FIREBASE
// ======================================================

const firebaseConfig = {
    apiKey: "AIzaSyBT5gQK-pwZmWgjLSSLadkaXLn5vu1LBXA",
    authDomain: "proclube-a6e26.firebaseapp.com",
    databaseURL: "https://proclube-a6e26-default-rtdb.firebaseio.com",
    projectId: "proclube-a6e26",
    storageBucket: "proclube-a6e26.firebasestorage.app",
    messagingSenderId: "1002154625366",
    appId: "1:1002154625366:web:7bc9209b9452e46a896ef7"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);


// ======================================================
// VARIÁVEIS GLOBAIS
// ======================================================

let usuarioAutenticado = null;

let espacoSelecionado = null;

let fotosEspacoAtual = [];
let indiceFotoAtual = 0;

let cancelarEscutaReservasCalendario = null;

let mesCalendarioAtual = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
);

let diasComAltaOcupacao = new Set();

let dataCalendarioSelecionada = "";


// ======================================================
// MONITORAR SESSÃO DO SÓCIO LOGADO
// ======================================================

onAuthStateChanged(auth, (user) => {
    if (user) {
        usuarioAutenticado = user;
    } else {
        usuarioAutenticado = null;
        window.location.href = "index.html";
    }
});


// ======================================================
// CARROSSEL DE FOTOS DO ESPAÇO
// ======================================================

function atualizarCarrosselFotos() {
    const imgEl = document.getElementById("reserva-espaco-img");
    const btnAnt = document.getElementById("btn-foto-anterior");
    const btnProx = document.getElementById("btn-foto-proxima");
    const contadorEl = document.getElementById("carrossel-contador");
    const indicadoresEl = document.getElementById("carrossel-indicadores");

    if (!imgEl || fotosEspacoAtual.length === 0) return;

    imgEl.src = fotosEspacoAtual[indiceFotoAtual];

    const total = fotosEspacoAtual.length;
    const temMultiplasFotos = total > 1;

    if (btnAnt) btnAnt.classList.toggle("hidden", !temMultiplasFotos);
    if (btnProx) btnProx.classList.toggle("hidden", !temMultiplasFotos);
    if (contadorEl) {
        contadorEl.classList.toggle("hidden", !temMultiplasFotos);
        contadorEl.innerText = `${indiceFotoAtual + 1}/${total}`;
    }

    if (indicadoresEl) {
        indicadoresEl.classList.toggle("hidden", !temMultiplasFotos);
        indicadoresEl.innerHTML = "";

        if (temMultiplasFotos) {
            fotosEspacoAtual.forEach((_, idx) => {
                const dot = document.createElement("button");
                dot.type = "button";
                dot.className = `carrossel-dot ${idx === indiceFotoAtual ? "ativo" : ""}`;
                dot.setAttribute("aria-label", `Ver foto ${idx + 1}`);
                dot.addEventListener("click", () => {
                    indiceFotoAtual = idx;
                    atualizarCarrosselFotos();
                });
                indicadoresEl.appendChild(dot);
            });
        }
    }
}

function fotoAnteriorCarrossel() {
    if (fotosEspacoAtual.length <= 1) return;
    indiceFotoAtual = (indiceFotoAtual - 1 + fotosEspacoAtual.length) % fotosEspacoAtual.length;
    atualizarCarrosselFotos();
}

function proximaFotoCarrossel() {
    if (fotosEspacoAtual.length <= 1) return;
    indiceFotoAtual = (indiceFotoAtual + 1) % fotosEspacoAtual.length;
    atualizarCarrosselFotos();
}

const btnFotoAnterior = document.getElementById("btn-foto-anterior");
if (btnFotoAnterior) {
    btnFotoAnterior.addEventListener("click", fotoAnteriorCarrossel);
}

const btnFotoProxima = document.getElementById("btn-foto-proxima");
if (btnFotoProxima) {
    btnFotoProxima.addEventListener("click", proximaFotoCarrossel);
}


// ======================================================
// CARREGAR ESPAÇOS (FIRESTORE)
// ======================================================

const listaEspacos = document.getElementById("lista-espacos");

if (listaEspacos) {

    onSnapshot(collection(db, "espacos"), (snapshot) => {

        listaEspacos.innerHTML = "";

        if (snapshot.empty) {

            listaEspacos.innerHTML = `
                <p style="color: white; text-align: center; width: 100%; padding: 20px;">
                    Nenhum espaço disponível.
                </p>
            `;

            return;
        }

        snapshot.forEach((docSnap) => {

            const espaco = docSnap.data();
            const idEspaco = docSnap.id;

            if (espaco.ativo === false) return;

            const card = document.createElement("div");

            card.className = "card";

            // Foto de capa aparece sempre primeiro no card do menu
            const imagem =
                (espaco.fotoUrl && espaco.fotoUrl.trim() !== "")
                    ? espaco.fotoUrl
                    : escolherImagem(espaco.nome);

            card.innerHTML = `
                <img
                    src="${imagem}"
                    alt="${escapeHTML(espaco.nome || "Espaço")}"
                    class="card-img"
                >

                <div class="card-content">

                    <h3 class="card-title">
                        ${escapeHTML(espaco.nome || "Espaço")}
                    </h3>

                    <p class="card-info">

                        <strong>Capacidade:</strong>
                        ${escapeHTML(espaco.capacidade || "-")} pessoas<br>

                        ${escapeHTML(espaco.descricao || "Sem descrição.")}<br>

                        <strong>Horário:</strong>
                        ${escapeHTML(espaco.horarioInicio || "--:--")}
                        às
                        ${escapeHTML(espaco.horarioFim || "--:--")}

                    </p>

                    <button class="card-btn" type="button">
                        Solicitar Reserva
                    </button>

                </div>
            `;

            const botao = card.querySelector(".card-btn");

            botao.addEventListener("click", () => {
                abrirReserva(espaco, idEspaco);
            });

            listaEspacos.appendChild(card);

        });

    });

}


// ======================================================
// CARREGAR EVENTOS (FIRESTORE)
// ======================================================

const listaEventos = document.getElementById("lista-eventos");

if (listaEventos) {

    onSnapshot(collection(db, "eventos"), (snapshot) => {

        listaEventos.innerHTML = "";

        if (!snapshot.empty) {

            snapshot.forEach((docSnap) => {

                const evento = docSnap.data();

                const card = document.createElement("div");

                card.className = "card";

                const imagem =
                    (evento.imagemUrl && evento.imagemUrl !== "")
                        ? evento.imagemUrl
                        : escolherImagemEvento(evento.nome, evento.categoria);

                let dataFormatada = evento.data || "A definir";

                if (dataFormatada.includes("-")) {
                    dataFormatada = dataFormatada.split("-").reverse().join("/");
                }

                let valorExibicao = evento.valor
                    ? `R$ ${evento.valor}`
                    : "Gratuito";

                if (evento.valor === "0" || evento.valor === 0) {
                    valorExibicao = "Gratuito";
                }

                card.innerHTML = `

                    <img
                        src="${imagem}"
                        alt="${escapeHTML(evento.nome || "Evento")}"
                        class="card-img"
                    >

                    <div class="card-content">

                        <span class="badge">
                            ${escapeHTML(evento.categoria || "Evento")}
                        </span>

                        <h3 class="card-title">
                            ${escapeHTML(evento.nome || "Evento")}
                        </h3>

                        <p class="card-info">

                            <strong>Data:</strong>
                            ${escapeHTML(dataFormatada)}<br>

                            <strong>Valor:</strong>
                            ${escapeHTML(valorExibicao)}

                        </p>

                        <button class="card-btn btn-consultar" style="margin-top: 10px;">
                            <i class="fa-solid fa-circle-info"></i>
                            Saiba Mais
                        </button>

                    </div>

                `;

                const btnConsultar = card.querySelector(".btn-consultar");

                btnConsultar.addEventListener("click", () => {

                    abrirModalEvento({

                        ...evento,

                        imagem: imagem,

                        dataFormatada: dataFormatada,

                        valorExibicao: valorExibicao

                    });

                });

                listaEventos.appendChild(card);

            });

        } else {

            listaEventos.innerHTML = `
                <p style="color: white; text-align: center; width: 100%; padding: 20px;">
                    Nenhum evento agendado no momento.
                </p>
            `;

        }

    });

}


// ======================================================
// MODAL DE EVENTOS
// ======================================================

function abrirModalEvento(evento) {

    document.getElementById("modal-img").src = evento.imagem;

    document.getElementById("modal-titulo").innerText =
        evento.nome || "Evento Sem Título";

    document.getElementById("modal-categoria").innerText =
        evento.categoria || "Geral";

    document.getElementById("modal-data").innerText =
        evento.dataFormatada || "A definir";

    document.getElementById("modal-faixa").innerText =
        evento.faixaEtaria || "Livre";

    document.getElementById("modal-valor").innerText =
        evento.valorExibicao || "Gratuito";

    document.getElementById("modal-descricao").innerText =
        evento.descricao || "Nenhuma descrição detalhada fornecida.";

    document.getElementById("modal-evento").classList.remove("hidden");

}


function fecharModalEvento() {

    document.getElementById("modal-evento").classList.add("hidden");

}

window.fecharModalEvento = fecharModalEvento;


// ======================================================
// ESCOLHER IMAGENS DOS EVENTOS
// ======================================================

function escolherImagemEvento(nome, categoria) {

    const textoBusca = (
        String(nome) + " " + String(categoria)
    ).toLowerCase();

    if (
        textoBusca.includes("futebol") ||
        textoBusca.includes("campeonato") ||
        textoBusca.includes("esporte")
    ) {
        return "./img/futebol1.jpg";
    }

    if (
        textoBusca.includes("festa") ||
        textoBusca.includes("junina") ||
        textoBusca.includes("baile") ||
        textoBusca.includes("social")
    ) {
        return "./img/festa_junnina.jpg";
    }

    if (
        textoBusca.includes("infantil") ||
        textoBusca.includes("criança") ||
        textoBusca.includes("ferias")
    ) {
        return "./img/colonia_ferias.jfif";
    }

    return "./img/background_menu_socio.png";

}


// ======================================================
// ESCOLHER IMAGENS DOS ESPAÇOS
// ======================================================

function escolherImagem(nome) {

    const nomeNormalizado = String(nome || "").toLowerCase();

    if (nomeNormalizado.includes("churrasqueira")) {
        return "./img/churrasqueira1.jpg";
    }

    if (
        nomeNormalizado.includes("tênis") ||
        nomeNormalizado.includes("tenis") ||
        nomeNormalizado.includes("quadra")
    ) {
        return "./img/tenis1.jpg";
    }

    if (nomeNormalizado.includes("nobre")) {
        return "./img/salao nobre.png";
    }

    if (
        nomeNormalizado.includes("salão") ||
        nomeNormalizado.includes("salao")
    ) {
        return "./img/salao simples.jpeg";
    }

    return "./img/background_menu_socio.png";

}


// ======================================================
// PROTEÇÃO DE TEXTO HTML
// ======================================================

function escapeHTML(valor) {

    return String(valor)

        .replace(/&/g, "&amp;")

        .replace(/</g, "&lt;")

        .replace(/>/g, "&gt;")

        .replace(/"/g, "&quot;")

        .replace(/'/g, "&#039;");

}


// ======================================================
// CALENDÁRIO DE DISPONIBILIDADE
// ======================================================

function formatarDataCalendario(ano, mes, dia) {

    return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

}

function renderizarCalendario() {

    const calendario = document.getElementById("reserva-calendario");

    if (!calendario) return;

    const ano = mesCalendarioAtual.getFullYear();

    const mes = mesCalendarioAtual.getMonth();

    const primeiroDiaSemana =
        (new Date(ano, mes, 1).getDay() + 6) % 7;

    const quantidadeDias =
        new Date(ano, mes + 1, 0).getDate();

    const quantidadeCelulas =
        Math.ceil((primeiroDiaSemana + quantidadeDias) / 7) * 7;

    const hoje = new Date();

    const hojeFormatado = formatarDataCalendario(
        hoje.getFullYear(),
        hoje.getMonth(),
        hoje.getDate()
    );

    const campoData = document.getElementById("data");

    const dataSelecionada = campoData
        ? campoData.value
        : dataCalendarioSelecionada;

    const nomeMes = new Intl.DateTimeFormat("pt-BR", {
        month: "long",
        year: "numeric"
    }).format(mesCalendarioAtual);

    const diasSemana = [
        "Seg",
        "Ter",
        "Qua",
        "Qui",
        "Sex",
        "Sáb",
        "Dom"
    ];

    const cabecalhoDias = diasSemana.map((dia) => {

        return `
            <div class="reserva-calendario-dia-semana">
                ${dia}
            </div>
        `;

    }).join("");

    let celulas = "";

    for (let indice = 0; indice < quantidadeCelulas; indice++) {

        const dia = indice - primeiroDiaSemana + 1;

        if (dia < 1 || dia > quantidadeDias) {

            celulas += `
                <div class="reserva-calendario-vazio"></div>
            `;

            continue;
        }

        const data = formatarDataCalendario(ano, mes, dia);

        const reservado = diasComAltaOcupacao.has(data);

        const classes = ["reserva-calendario-dia"];

        if (data === hojeFormatado) {
            classes.push("hoje");
        }

        if (reservado) {
            classes.push("reservado");
        }

        if (data === dataSelecionada) {
            classes.push("selecionado");
        }

        celulas += `

            <button

                type="button"

                class="${classes.join(" ")}"

                data-calendario-data="${data}"

                title="${reservado
                    ? "Reservado por 11:59h ou mais"
                    : "Selecionar esta data"}"

                aria-pressed="${data === dataSelecionada}"

            >
                ${dia}
            </button>

        `;

    }

    calendario.innerHTML = `

        <div class="reserva-calendario-topo">

            <h3 class="reserva-calendario-mes">
                ${nomeMes}
            </h3>

            <div class="reserva-calendario-navegacao">

                <button
                    type="button"
                    class="reserva-calendario-anterior"
                    aria-label="Mês anterior"
                >
                    ‹
                </button>

                <button
                    type="button"
                    class="reserva-calendario-proximo"
                    aria-label="Próximo mês"
                >
                    ›
                </button>

            </div>

        </div>


        <div class="reserva-calendario-grade">

            ${cabecalhoDias}

            ${celulas}

        </div>


        <div class="reserva-calendario-legenda">

            <span class="reserva-calendario-legenda-cor"></span>

            <span>
                11:59h ou mais já reservadas
            </span>

        </div>


        <p class="reserva-calendario-ajuda">

            Selecione um dia para preencher automaticamente
            o campo de data.

            Os dias escuros continuam selecionáveis, pois
            ainda podem existir horários disponíveis.

        </p>

    `;

    calendario.querySelector(".reserva-calendario-anterior")
        .addEventListener("click", () => {

            mesCalendarioAtual = new Date(
                ano,
                mes - 1,
                1
            );

            renderizarCalendario();

        });

    calendario.querySelector(".reserva-calendario-proximo")
        .addEventListener("click", () => {

            mesCalendarioAtual = new Date(
                ano,
                mes + 1,
                1
            );

            renderizarCalendario();

        });

    calendario.querySelectorAll("[data-calendario-data]")
        .forEach((botao) => {

            botao.addEventListener("click", () => {

                selecionarDataCalendario(
                    botao.dataset.calendarioData
                );

            });

        });

}

function selecionarDataCalendario(data) {

    const campoData = document.getElementById("data");

    if (!campoData) return;

    campoData.value = data;

    dataCalendarioSelecionada = data;

    campoData.dispatchEvent(
        new Event("input", { bubbles: true })
    );

    campoData.dispatchEvent(
        new Event("change", { bubbles: true })
    );

    renderizarCalendario();

}

function converterHoraEmMinutos(hora) {

    if (
        typeof hora !== "string" ||
        !/^([01]?\d|2[0-3]):[0-5]\d$/.test(hora)
    ) {
        return null;
    }

    const [horas, minutos] = hora.split(":").map(Number);

    return (horas * 60) + minutos;

}

function calcularMinutosOcupados(intervalos) {

    if (!intervalos.length) return 0;

    intervalos.sort((a, b) => a.inicio - b.inicio);

    let inicioAtual = intervalos[0].inicio;

    let fimAtual = intervalos[0].fim;

    let total = 0;

    for (
        let indice = 1;
        indice < intervalos.length;
        indice++
    ) {

        const intervalo = intervalos[indice];

        if (intervalo.inicio <= fimAtual) {

            fimAtual = Math.max(
                fimAtual,
                intervalo.fim
            );

        } else {

            total += fimAtual - inicioAtual;

            inicioAtual = intervalo.inicio;

            fimAtual = intervalo.fim;

        }

    }

    total += fimAtual - inicioAtual;

    return total;

}

function acompanharReservasDoEspaco(idLocal) {

    if (typeof cancelarEscutaReservasCalendario === "function") {

        cancelarEscutaReservasCalendario();

        cancelarEscutaReservasCalendario = null;

    }

    const consultaReservas = query(

        collection(db, "reservas"),

        where("espacoId", "==", idLocal)

    );

    cancelarEscutaReservasCalendario = onSnapshot(

        consultaReservas,

        (snapshot) => {

            const intervalosPorData = new Map();

            snapshot.forEach((docSnap) => {

                const reserva = docSnap.data();

                if (reserva.status === "Rejeitada") return;

                const inicio = converterHoraEmMinutos(
                    reserva.horaInicio
                );

                const fim = converterHoraEmMinutos(
                    reserva.horaFim
                );

                if (
                    !reserva.data ||
                    inicio === null ||
                    fim === null ||
                    fim <= inicio
                ) {
                    return;
                }

                if (!intervalosPorData.has(reserva.data)) {

                    intervalosPorData.set(
                        reserva.data,
                        []
                    );

                }

                intervalosPorData.get(reserva.data).push({

                    inicio: inicio,

                    fim: fim

                });

            });

            const novasDatasOcupadas = new Set();

            intervalosPorData.forEach((intervalos, data) => {

                const minutosOcupados =
                    calcularMinutosOcupados(intervalos);

                if (minutosOcupados >= (11 * 60) + 59) {

                    novasDatasOcupadas.add(data);

                }

            });

            diasComAltaOcupacao = novasDatasOcupadas;

            renderizarCalendario();

        },

        (erro) => {

            console.error(
                "Erro ao carregar disponibilidade do espaço:",
                erro
            );

        }

    );

}


// ======================================================
// ABRIR TELA DE RESERVA
// ======================================================

function abrirReserva(espaco, idLocal) {

    const nomeLocal = espaco.nome || "Espaço";

    const valorLocal = espaco.valor || 0;

    const capacidadeLocal = espaco.capacidade || "-";

    const descricaoLocal =
        espaco.descricao || "Sem descrição cadastrada.";

    const horaInicioLocal =
        espaco.horarioInicio || "--:--";

    const horaFimLocal =
        espaco.horarioFim || "--:--";

    // Monta lista de fotos: Capa sempre primeiro + fotos extras cadastradas
    const fotoCapa =
        (espaco.fotoUrl && espaco.fotoUrl.trim() !== "")
            ? espaco.fotoUrl
            : escolherImagem(nomeLocal);

    const fotosExtras = Array.isArray(espaco.fotosExtras)
        ? espaco.fotosExtras.filter((f) => typeof f === "string" && f.trim() !== "")
        : [];

    fotosEspacoAtual = [fotoCapa, ...fotosExtras];
    indiceFotoAtual = 0;

    espacoSelecionado = {

        id: idLocal,

        nome: nomeLocal,

        valor: valorLocal

    };


    // ==================================================
    // BLOCO 1 - CARROSSEL DE FOTOS E INFORMAÇÕES
    // ==================================================

    atualizarCarrosselFotos();

    document.getElementById("reserva-espaco-titulo").innerText =
        nomeLocal;

    document.getElementById("reserva-espaco-capacidade").innerText =
        capacidadeLocal;

    document.getElementById("reserva-espaco-horario").innerText =
        `${horaInicioLocal} às ${horaFimLocal}`;

    document.getElementById("reserva-espaco-descricao").innerText =
        descricaoLocal;


    // ==================================================
    // BLOCO 2 - FORMULÁRIO
    // ==================================================

    document.getElementById("espaco-valor-display").innerText =
        `R$ ${Number(valorLocal).toFixed(2).replace(".", ",")}`;

    const campoData = document.getElementById("data");

    campoData.value = "";

    dataCalendarioSelecionada = "";


    // ==================================================
    // BLOCO 3 - CALENDÁRIO
    // ==================================================

    const agora = new Date();

    mesCalendarioAtual = new Date(
        agora.getFullYear(),
        agora.getMonth(),
        1
    );

    diasComAltaOcupacao = new Set();

    renderizarCalendario();

    acompanharReservasDoEspaco(idLocal);


    // ==================================================
    // EXIBIR TELA DE AGENDAMENTO
    // ==================================================

    document.getElementById("tela-principal")
        .classList.add("hidden");

    document.getElementById("tela-agendamento")
        .classList.remove("hidden");

}


// ======================================================
// VOLTAR PARA TELA PRINCIPAL
// ======================================================

function voltarParaPrincipal() {

    document.getElementById("tela-agendamento")
        .classList.add("hidden");

    document.getElementById("tela-principal")
        .classList.remove("hidden");


    if (typeof cancelarEscutaReservasCalendario === "function") {

        cancelarEscutaReservasCalendario();

        cancelarEscutaReservasCalendario = null;

    }

}


// ======================================================
// CONFIRMAR RESERVA
// ======================================================

async function confirmarReserva(event) {

    event.preventDefault();

    const btnSubmit = event.target.querySelector(
        'button[type="submit"]'
    );

    btnSubmit.disabled = true;

    btnSubmit.innerText = "Registrando...";


    const dataReserva =
        document.getElementById("data").value;

    const horaInicio =
        document.getElementById("hora-inicio").value;

    const horaFim =
        document.getElementById("hora-fim").value;


    try {

        if (typeof auth.authStateReady === "function") {
            await auth.authStateReady();
        }

        const usuarioLogado = auth.currentUser || usuarioAutenticado;

        if (!usuarioLogado || !usuarioLogado.uid) {
            alert("Sua sessão expirou. Faça login novamente para solicitar uma reserva.");
            window.location.href = "index.html";
            return;
        }

        if (!espacoSelecionado) {

            throw new Error(
                "Nenhum espaço foi selecionado."
            );

        }

        if (!dataReserva) {

            throw new Error(
                "Selecione uma data para a reserva."
            );

        }

        if (!horaInicio || !horaFim) {

            throw new Error(
                "Preencha os horários de início e término."
            );

        }

        if (horaFim <= horaInicio) {

            throw new Error(
                "O horário de término deve ser maior que o horário de início."
            );

        }


        // ==================================================
        // VERIFICAR CONFLITOS
        // ==================================================

        const reservasRef = collection(db, "reservas");

        const q = query(

            reservasRef,

            where(
                "espacoId",
                "==",
                espacoSelecionado.id
            ),

            where(
                "data",
                "==",
                dataReserva
            )

        );


        const reservasExistentes = await getDocs(q);

        let conflito = false;


        reservasExistentes.forEach((docSnap) => {

            const reserva = docSnap.data();

            if (reserva.status !== "Rejeitada") {

                if (
                    horaInicio < reserva.horaFim &&
                    horaFim > reserva.horaInicio
                ) {

                    conflito = true;

                }

            }

        });


        if (conflito) {

            throw new Error(
                "Este espaço já possui uma reserva ou solicitação pendente para este horário."
            );

        }


        // ==================================================
        // REGISTRAR RESERVA NO FIRESTORE
        // ==================================================

        await addDoc(

            collection(db, "reservas"),

            {

                espacoId: espacoSelecionado.id,

                espaco: espacoSelecionado.nome,

                valor: espacoSelecionado.valor || 0,

                data: dataReserva,

                horaInicio: horaInicio,

                horaFim: horaFim,

                socioUid: usuarioLogado.uid,

                socioEmail: usuarioLogado.email || "",

                status: "Pendente",

                criadoEm: serverTimestamp()

            }

        );


        alert(
            "Reserva registrada no sistema com sucesso!"
        );


        event.target.reset();

        voltarParaPrincipal();


    } catch (erro) {

        console.error(
            "Erro ao salvar reserva:",
            erro
        );

        alert(
            "Falha ao salvar a reserva: " + erro.message
        );


    } finally {

        btnSubmit.disabled = false;

        btnSubmit.innerText = "Solicitar Reserva";

    }

}


// ======================================================
// CONECTAR BOTÕES E FORMULÁRIO
// ======================================================

const formularioReserva = document.getElementById("form-reserva");

if (formularioReserva) {

    formularioReserva.addEventListener(
        "submit",
        confirmarReserva
    );

}


const botaoVoltar = document.getElementById("btn-voltar-principal");

if (botaoVoltar) {

    botaoVoltar.addEventListener(
        "click",
        voltarParaPrincipal
    );

}


// ======================================================
// DISPONIBILIZAR FUNÇÕES GLOBALMENTE
// ======================================================

window.abrirReserva = abrirReserva;

window.voltarParaPrincipal = voltarParaPrincipal;

window.confirmarReserva = confirmarReserva;