// ==========================================
// IMPORTAÇÕES FIREBASE
// ==========================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";

import {
    getDatabase
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-database.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    collection,
    onSnapshot,
    deleteDoc,
    updateDoc,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// ==========================================
// CONFIGURAÇÃO FIREBASE
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyBT5gQK-pwZmWgjLSSLadkaXLn5vu1LBXA",
    authDomain: "proclube-a6e26.firebaseapp.com",
    databaseURL: "https://proclube-a6e26-default-rtdb.firebaseio.com",
    projectId: "proclube-a6e26",
    storageBucket: "proclube-a6e26.firebasestorage.app",
    messagingSenderId: "1002154625366",
    appId: "1:1002154625366:web:7bc9209b9452e46a896ef7",
    measurementId: "G-XP8VY6HPNY"
};

// ==========================================
// INICIALIZAÇÃO DO FIREBASE
// ==========================================
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const firestore = getFirestore(app);

// App secundário para criação de sócios (evita deslogar o admin)
const appCriacao = initializeApp(firebaseConfig, "AppCriadorDeSocios");
const authCriacao = getAuth(appCriacao);

// ==========================================
// FUNÇÕES AUXILIARES UTILITÁRIAS
// ==========================================
function converterParaBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
    });
}

// ==========================================
// ALTERNAR ENTRE ABAS
// ==========================================
window.switchTab = function(tabName) {
    const tabs = document.querySelectorAll(".tab-content");
    tabs.forEach(tab => tab.classList.remove("active"));

    const navBtns = document.querySelectorAll(".nav-btn");
    navBtns.forEach(btn => btn.classList.remove("active"));

    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) {
        targetTab.classList.add("active");
    }

    const activeBtn = Array.from(navBtns).find(btn =>
        btn.getAttribute("onclick") && btn.getAttribute("onclick").includes(tabName)
    );

    if (activeBtn) {
        activeBtn.classList.add("active");
    }
};

// ==========================================
// LÓGICA DE SÓCIOS (FIRESTORE + AUTH)
// ==========================================
const formSocio = document.getElementById("form-socio");

function cancelarEdicaoSocio() {
    if (formSocio) formSocio.reset();
    const socioId = document.getElementById("socio-id");
    if (socioId) socioId.value = "";

    const grupoSenha = document.getElementById("grupo-senha-socio");
    if (grupoSenha) grupoSenha.style.display = "block";

    const titulo = document.getElementById("titulo-form-socio");
    if (titulo) titulo.innerText = "Cadastrar Novo Sócio";

    const btnSalvar = document.getElementById("btn-salvar-socio");
    if (btnSalvar) btnSalvar.innerText = "Salvar Sócio";

    const btnCancelar = document.getElementById("btn-cancelar-socio");
    if (btnCancelar) btnCancelar.style.display = "none";
}
window.cancelarEdicaoSocio = cancelarEdicaoSocio;

if (formSocio) {
    formSocio.addEventListener("submit", async (e) => {
        e.preventDefault();

        const idSocio = document.getElementById("socio-id").value;
        const nome = document.getElementById("socio-nome").value.trim();
        const email = document.getElementById("socio-email").value.trim();
        const campoSenha = document.getElementById("socio-senha");
        const senhaDigitada = campoSenha ? campoSenha.value.trim() : "";
        const senhaFinal = senhaDigitada !== "" ? senhaDigitada : "clube123";

        const matricula = document.getElementById("socio-matricula").value.trim();
        const cpf = document.getElementById("socio-cpf").value.trim();
        const telefone = document.getElementById("socio-telefone").value.trim();
        const endereco = document.getElementById("socio-endereco").value.trim();
        const dependentes = document.getElementById("socio-dependentes").value.trim();
        const status = document.getElementById("socio-status").value;
        const campoFoto = document.getElementById("socio-foto");

        const botaoSalvar = document.getElementById("btn-salvar-socio");
        botaoSalvar.innerText = "Salvando...";
        botaoSalvar.disabled = true;

        try {
            let fotoUrl = "";
            if (campoFoto && campoFoto.files.length > 0) {
                fotoUrl = await converterParaBase64(campoFoto.files[0]);
            }

            if (idSocio) {
                const dadosAtualizados = {
                    nome, email, matricula, cpf, telefone, endereco, dependentes, status
                };
                if (fotoUrl !== "") dadosAtualizados.fotoUrl = fotoUrl;

                await updateDoc(doc(firestore, "socios", idSocio), dadosAtualizados);
                alert("Dados do sócio atualizados com sucesso!");
                cancelarEdicaoSocio();
            } else {
                const credencial = await createUserWithEmailAndPassword(authCriacao, email, senhaFinal);
                const uidDoSocio = credencial.user.uid;
                await signOut(authCriacao);

                const dadosSocio = {
                    nome, email, matricula, cpf, telefone, endereco, dependentes, status, fotoUrl,
                    ativo: true,
                    dataCadastro: new Date().toISOString()
                };

                await setDoc(doc(firestore, "socios", uidDoSocio), dadosSocio);
                alert("Sócio cadastrado com sucesso!");
                cancelarEdicaoSocio();
            }
        } catch (erro) {
            console.error("Erro ao salvar sócio:", erro);
            if (erro.code === "auth/email-already-in-use") {
                alert("Este email já está cadastrado no sistema!");
            } else if (erro.code === "auth/weak-password") {
                alert("A senha deve conter no mínimo 6 caracteres!");
            } else {
                alert("Erro ao salvar: " + erro.message);
            }
        } finally {
            botaoSalvar.innerText = idSocio ? "Atualizar Sócio" : "Salvar Sócio";
            botaoSalvar.disabled = false;
        }
    });
}

window.editarSocio = async (id) => {
    try {
        const docRef = doc(firestore, "socios", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const socio = docSnap.data();

            document.getElementById("socio-id").value = id;
            document.getElementById("socio-nome").value = socio.nome || "";
            document.getElementById("socio-email").value = socio.email || "";
            document.getElementById("socio-matricula").value = socio.matricula || "";
            document.getElementById("socio-cpf").value = socio.cpf || "";
            document.getElementById("socio-telefone").value = socio.telefone || "";
            document.getElementById("socio-endereco").value = socio.endereco || "";
            document.getElementById("socio-dependentes").value = socio.dependentes || "";
            document.getElementById("socio-status").value = socio.status || "Em dia";

            const grupoSenha = document.getElementById("grupo-senha-socio");
            if (grupoSenha) grupoSenha.style.display = "none";

            document.getElementById("titulo-form-socio").innerText = "Editar Dados do Sócio";
            document.getElementById("btn-salvar-socio").innerText = "Atualizar Sócio";
            document.getElementById("btn-cancelar-socio").style.display = "inline-block";

            document.getElementById("form-socio").scrollIntoView({ behavior: 'smooth' });
        }
    } catch (erro) {
        console.error("Erro ao carregar sócio para edição:", erro);
        alert("Não foi possível carregar os dados deste sócio.");
    }
};

window.excluirSocio = async (id) => {
    const confirmacao = confirm("Deseja realmente desativar este sócio?");
    if (confirmacao) {
        try {
            await updateDoc(doc(firestore, "socios", id), { ativo: false });
            alert("Sócio desativado com sucesso!");
        } catch (error) {
            console.error("Erro ao desativar sócio:", error);
            alert("Erro ao tentar desativar o sócio.");
        }
    }
};

let mapaSociosCache = {};
const tbodySociosSimplificado = document.getElementById("lista-socios");
const tbodyConsultaSocios = document.getElementById("lista-consulta-socios");

if (tbodySociosSimplificado || tbodyConsultaSocios) {
    onSnapshot(collection(firestore, "socios"), (snapshot) => {
        if (tbodySociosSimplificado) tbodySociosSimplificado.innerHTML = "";
        if (tbodyConsultaSocios) tbodyConsultaSocios.innerHTML = "";
        mapaSociosCache = {};

        if (!snapshot.empty) {
            snapshot.forEach((docSnap) => {
                const socio = docSnap.data();
                const id = docSnap.id;

                if (socio.ativo === false) return;

                mapaSociosCache[id] = socio;

                if (tbodySociosSimplificado) {
                    const trSimple = document.createElement("tr");
                    trSimple.innerHTML = `
                        <td>${socio.matricula || "-"}</td>
                        <td>${socio.nome || ""}</td>
                        <td>${socio.email || ""}</td>
                        <td>
                            <span class="badge ${socio.status === "Em dia" ? "badge-em-dia" : "badge-atrasado"}">
                                ${socio.status || "Não informado"}
                            </span>
                        </td>
                        <td>
                            <div style="display: flex; gap: 5px;">
                                <button class="btn btn-warning" style="background:#f59e0b; color:white; border:none; padding: 5px 10px; border-radius:4px; cursor:pointer;" onclick="editarSocio('${id}')">
                                    Editar
                                </button>
                                <button class="btn btn-danger" onclick="excluirSocio('${id}')">
                                    Desativar
                                </button>
                            </div>
                        </td>
                    `;
                    tbodySociosSimplificado.appendChild(trSimple);
                }

                if (tbodyConsultaSocios) {
                    const trConsulta = document.createElement("tr");
                    trConsulta.className = "row-hover";

                    const foto = (socio.fotoUrl && socio.fotoUrl.trim() !== "")
                        ? socio.fotoUrl
                        : "./img/user-avatar.png";

                    trConsulta.innerHTML = `
                        <td>
                            <img src="${foto}" alt="Foto" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                        </td>
                        <td><strong>${socio.nome || "-"}</strong></td>
                        <td>${socio.cpf || "-"}</td>
                        <td>${socio.telefone || "-"}</td>
                        <td>
                            <button class="btn btn-primary" style="padding: 4px 10px; font-size: 0.8rem;" onclick="abrirModalSocio('${id}')">
                                <i class="fa-solid fa-eye"></i> Ver Ficha
                            </button>
                        </td>
                    `;

                    trConsulta.addEventListener("click", () => abrirModalSocio(id));
                    tbodyConsultaSocios.appendChild(trConsulta);
                }
            });
        }
    });
}

window.abrirModalSocio = (id) => {
    const socio = mapaSociosCache[id];
    if (!socio) return;

    const foto = (socio.fotoUrl && socio.fotoUrl.trim() !== "") 
        ? socio.fotoUrl 
        : "./img/user-avatar.png";

    document.getElementById("modal-socio-foto").src = foto;
    document.getElementById("modal-socio-nome").innerText = socio.nome || "Não Informado";
    document.getElementById("modal-socio-matricula").innerText = socio.matricula || "---";
    document.getElementById("modal-socio-cpf").innerText = socio.cpf || "---";
    document.getElementById("modal-socio-email").innerText = socio.email || "---";
    document.getElementById("modal-socio-telefone").innerText = socio.telefone || "---";
    document.getElementById("modal-socio-endereco").innerText = socio.endereco || "---";
    document.getElementById("modal-socio-dependentes").innerText = socio.dependentes || "Nenhum dependente informado.";

    const statusElem = document.getElementById("modal-socio-status");
    statusElem.innerText = socio.status || "Pendente";
    statusElem.className = `badge ${socio.status === "Em dia" ? "badge-em-dia" : "badge-atrasado"}`;

    document.getElementById("modal-socio-detalhes").classList.remove("hidden");
};

window.fecharModalSocio = () => {
    document.getElementById("modal-socio-detalhes").classList.add("hidden");
};

// ==========================================
// LÓGICA DE ESPAÇOS / LOCAIS (FIRESTORE)
// ==========================================
const formLocal = document.getElementById("form-local");
let fotoCapaAtualLocal = "";
let fotosExtrasAtuaisLocal = ["", "", "", ""];

function comprimirImagemBase64(file, maxWidth = 900, quality = 0.72) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement("canvas");
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL("image/jpeg", quality));
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (error) => reject(error);
    });
}

function atualizarStatusFotosLocal() {
    const statusCapa = document.getElementById("status-local-foto");
    if (statusCapa) {
        statusCapa.innerHTML = fotoCapaAtualLocal
            ? `<span style="color:#4ade80;">✓ Foto de capa salva</span> (selecione outro arquivo para substituir)`
            : "";
    }

    for (let i = 0; i < 4; i++) {
        const statusEl = document.getElementById(`status-local-foto-${i + 2}`);
        if (!statusEl) continue;

        if (fotosExtrasAtuaisLocal[i]) {
            statusEl.innerHTML = `
                <span style="color:#4ade80;">✓ Foto salva</span>
                <button type="button" onclick="removerFotoExtraLocal(${i})" style="margin-left:8px; background:none; border:none; color:#f87171; cursor:pointer; text-decoration:underline; font-size:0.78rem;">
                    Remover
                </button>
            `;
        } else {
            statusEl.innerHTML = "";
        }
    }
}

window.removerFotoExtraLocal = (indice) => {
    fotosExtrasAtuaisLocal[indice] = "";
    const inputEl = document.getElementById(`local-foto-${indice + 2}`);
    if (inputEl) inputEl.value = "";
    atualizarStatusFotosLocal();
};

function cancelarEdicaoLocal() {
    if (formLocal) formLocal.reset();

    const inputId = document.getElementById("local-id");
    if (inputId) inputId.value = "";

    fotoCapaAtualLocal = "";
    fotosExtrasAtuaisLocal = ["", "", "", ""];
    atualizarStatusFotosLocal();

    const titulo = document.getElementById("titulo-form-local");
    if (titulo) titulo.innerText = "Cadastrar Espaço para Locação";

    const btnSalvar = document.getElementById("btn-salvar-local") || (formLocal ? formLocal.querySelector('button[type="submit"]') : null);
    if (btnSalvar) btnSalvar.innerText = "Salvar Espaço";

    const btnCancelar = document.getElementById("btn-cancelar-local");
    if (btnCancelar) btnCancelar.style.display = "none";
}
window.cancelarEdicaoLocal = cancelarEdicaoLocal;

if (formLocal) {
    formLocal.addEventListener("submit", async (e) => {
        e.preventDefault();

        const idLocal = document.getElementById("local-id").value;
        const nome = document.getElementById("local-nome").value.trim();
        const categoria = document.getElementById("local-categoria").value;
        const capacidade = Number(document.getElementById("local-capacidade").value);

        const campoValor = document.getElementById("local-valor");
        const valor = campoValor ? (Number(campoValor.value) || 0) : 0;

        const descricao = document.getElementById("local-descricao").value.trim();
        const horarioInicio = document.getElementById("local-horario-inicio").value;
        const horarioFim = document.getElementById("local-horario-fim").value;
        const ativo = document.getElementById("local-ativo").value === "true";

        const campoFotoCapa = document.getElementById("local-foto");
        const camposFotosExtras = [
            document.getElementById("local-foto-2"),
            document.getElementById("local-foto-3"),
            document.getElementById("local-foto-4"),
            document.getElementById("local-foto-5")
        ];

        const botaoSalvar = document.getElementById("btn-salvar-local") || formLocal.querySelector('button[type="submit"]');

        if (!nome || !categoria || !capacidade || capacidade <= 0 || !descricao || !horarioInicio || !horarioFim) {
            alert("Por favor, preencha todos os campos corretamente.");
            return;
        }

        if (horarioInicio >= horarioFim) {
            alert("O horário de abertura deve ser anterior ao horário de fechamento.");
            return;
        }

        botaoSalvar.innerText = "Salvando...";
        botaoSalvar.disabled = true;

        try {
            let fotoUrl = idLocal ? fotoCapaAtualLocal : "";
            if (campoFotoCapa && campoFotoCapa.files.length > 0) {
                fotoUrl = await comprimirImagemBase64(campoFotoCapa.files[0]);
            }

            const fotosExtras = idLocal ? [...fotosExtrasAtuaisLocal] : ["", "", "", ""];
            for (let i = 0; i < camposFotosExtras.length; i++) {
                const inputExtra = camposFotosExtras[i];
                if (inputExtra && inputExtra.files.length > 0) {
                    fotosExtras[i] = await comprimirImagemBase64(inputExtra.files[0]);
                }
            }

            if (idLocal) {
                const dadosAtualizados = {
                    nome,
                    categoria,
                    capacidade,
                    valor,
                    descricao,
                    horarioInicio,
                    horarioFim,
                    ativo,
                    fotoUrl,
                    fotosExtras
                };

                await updateDoc(doc(firestore, "espacos", idLocal), dadosAtualizados);
                alert("Espaço atualizado com sucesso!");
                cancelarEdicaoLocal();

            } else {
                await addDoc(collection(firestore, "espacos"), {
                    nome,
                    categoria,
                    capacidade,
                    valor,
                    descricao,
                    horarioInicio,
                    horarioFim,
                    ativo,
                    fotoUrl,
                    fotosExtras,
                    dataCadastro: serverTimestamp()
                });

                alert("Espaço cadastrado com sucesso!");
                cancelarEdicaoLocal();
            }

        } catch (erro) {
            console.error("Erro ao salvar espaço:", erro);
            alert("Erro ao salvar espaço: " + erro.message);
        } finally {
            botaoSalvar.innerText = idLocal ? "Atualizar Espaço" : "Salvar Espaço";
            botaoSalvar.disabled = false;
        }
    });
}

window.editarLocal = async (id) => {
    try {
        const docRef = doc(firestore, "espacos", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const espaco = docSnap.data();

            document.getElementById("local-id").value = id;
            document.getElementById("local-nome").value = espaco.nome || "";
            document.getElementById("local-categoria").value = espaco.categoria || "";
            document.getElementById("local-capacidade").value = espaco.capacidade || "";

            const elValor = document.getElementById("local-valor");
            if (elValor) elValor.value = espaco.valor !== undefined ? espaco.valor : "";

            document.getElementById("local-descricao").value = espaco.descricao || "";
            document.getElementById("local-horario-inicio").value = espaco.horarioInicio || "";
            document.getElementById("local-horario-fim").value = espaco.horarioFim || "";
            document.getElementById("local-ativo").value = espaco.ativo !== undefined ? String(espaco.ativo) : "true";

            fotoCapaAtualLocal = espaco.fotoUrl || "";
            const extrasSalvas = Array.isArray(espaco.fotosExtras) ? espaco.fotosExtras : [];
            fotosExtrasAtuaisLocal = [
                extrasSalvas[0] || "",
                extrasSalvas[1] || "",
                extrasSalvas[2] || "",
                extrasSalvas[3] || ""
            ];
            atualizarStatusFotosLocal();

            document.getElementById("titulo-form-local").innerText = "Editar Espaço";

            const btnSalvar = document.getElementById("btn-salvar-local") || (formLocal ? formLocal.querySelector('button[type="submit"]') : null);
            if (btnSalvar) btnSalvar.innerText = "Atualizar Espaço";

            const btnCancelar = document.getElementById("btn-cancelar-local");
            if (btnCancelar) btnCancelar.style.display = "inline-block";

            document.getElementById("form-local").scrollIntoView({ behavior: 'smooth' });
        }
    } catch (erro) {
        console.error("Erro ao carregar espaço para edição:", erro);
        alert("Não foi possível carregar os dados deste espaço.");
    }
};

const tbodyLocais = document.getElementById("lista-locais");

if (tbodyLocais) {
    onSnapshot(collection(firestore, "espacos"), (snapshot) => {
        tbodyLocais.innerHTML = "";

        if (!snapshot.empty) {
            snapshot.forEach((docSnap) => {
                const espaco = docSnap.data();
                const id = docSnap.id;
                const tr = document.createElement("tr");

                const extrasCount = Array.isArray(espaco.fotosExtras)
                    ? espaco.fotosExtras.filter((f) => typeof f === "string" && f.trim() !== "").length
                    : 0;

                const badgeFotos = extrasCount > 0
                    ? `<span style="display:block; font-size:0.7rem; color:#38bdf8; margin-top:2px;">+${extrasCount} foto(s)</span>`
                    : "";

                const imgThumb = (espaco.fotoUrl && espaco.fotoUrl.trim() !== "")
                    ? `<img src="${espaco.fotoUrl}" style="width: 50px; height: 35px; object-fit: cover; border-radius: 4px;">${badgeFotos}`
                    : `<span style="color:#aaa; font-size:0.8rem;">Sem foto</span>${badgeFotos}`;

                const valorFormatado = espaco.valor !== undefined && espaco.valor !== null
                    ? `R$ ${Number(espaco.valor).toFixed(2).replace('.', ',')}`
                    : "R$ 0,00";

                tr.innerHTML = `
                    <td>${imgThumb}</td>
                    <td><strong>${espaco.nome || ""}</strong></td>
                    <td>${espaco.categoria || "-"}</td>
                    <td>${espaco.capacidade || "-"}</td>
                    <td><strong>${valorFormatado}</strong></td>
                    <td>${espaco.horarioInicio || "--:--"} - ${espaco.horarioFim || "--:--"}</td>
                    <td>
                        <span class="badge ${espaco.ativo ? "badge-em-dia" : "badge-atrasado"}">
                            ${espaco.ativo ? "Ativo" : "Inativo"}
                        </span>
                    </td>
                    <td>
                        <div style="display: flex; gap: 5px;">
                            <button class="btn btn-warning" style="background:#f59e0b; color:white; border:none; padding: 5px 10px; border-radius:4px; cursor:pointer;" onclick="editarLocal('${id}')">
                                Editar
                            </button>
                            <button class="btn btn-danger" onclick="excluirLocal('${id}')">
                                Excluir
                            </button>
                        </div>
                    </td>
                `;
                tbodyLocais.appendChild(tr);
            });
        } else {
            tbodyLocais.innerHTML = `<tr><td colspan="8" style="text-align:center;">Nenhum espaço cadastrado.</td></tr>`;
        }
    });
}

window.excluirLocal = async (id) => {
    if (confirm("Tem certeza que deseja excluir este espaço?")) {
        try {
            await deleteDoc(doc(firestore, "espacos", id));
            alert("Espaço excluído com sucesso!");
        } catch (erro) {
            console.error("Erro ao excluir espaço:", erro);
            alert("Erro ao excluir espaço.");
        }
    }
};

// ==========================================
// LÓGICA DE EVENTOS (FIRESTORE)
// ==========================================
const formEvento = document.getElementById("form-evento");

if (formEvento) {
    formEvento.addEventListener("submit", async (e) => {
        e.preventDefault();

        const nomeEvento = document.getElementById("evento-nome").value.trim();
        const dataEvento = document.getElementById("evento-data").value;
        const descricaoEvento = document.getElementById("evento-descricao").value.trim();
        const categoria = document.getElementById("evento-categoria").value;
        const faixaEtaria = document.getElementById("evento-faixa").value;
        const valor = document.getElementById("evento-valor").value || "0";
        const campoImagem = document.getElementById("evento-imagem");

        const botaoSalvar = formEvento.querySelector('button[type="submit"]');
        if (botaoSalvar) {
            botaoSalvar.innerText = "Salvando...";
            botaoSalvar.disabled = true;
        }

        try {
            let imagemUrl = "";
            if (campoImagem && campoImagem.files.length > 0) {
                imagemUrl = await converterParaBase64(campoImagem.files[0]);
            }

            await addDoc(collection(firestore, "eventos"), {
                nome: nomeEvento,
                data: dataEvento,
                descricao: descricaoEvento,
                categoria: categoria,
                faixaEtaria: faixaEtaria,
                valor: valor,
                imagemUrl: imagemUrl,
                dataCadastro: serverTimestamp()
            });

            alert("Evento cadastrado com sucesso!");
            formEvento.reset();

        } catch (erro) {
            console.error("Erro ao cadastrar evento:", erro);
            alert("Erro ao salvar evento: " + erro.message);
        } finally {
            if (botaoSalvar) {
                botaoSalvar.innerText = "Salvar Evento";
                botaoSalvar.disabled = false;
            }
        }
    });
}

const tbodyEventos = document.getElementById("lista-eventos");

if (tbodyEventos) {
    onSnapshot(collection(firestore, "eventos"), (snapshot) => {
        tbodyEventos.innerHTML = "";

        if (!snapshot.empty) {
            snapshot.forEach((docSnap) => {
                const evento = docSnap.data();
                const id = docSnap.id;
                const tr = document.createElement("tr");

                tr.innerHTML = `
                    <td>${evento.nome || ""}</td>
                    <td>${evento.data ? evento.data.split('-').reverse().join('/') : "-"}</td>
                    <td>
                        <button class="btn btn-danger" onclick="excluirEvento('${id}')">
                            Excluir
                        </button>
                    </td>
                `;
                tbodyEventos.appendChild(tr);
            });
        } else {
            tbodyEventos.innerHTML = `<tr><td colspan="3" style="text-align:center;">Nenhum evento cadastrado.</td></tr>`;
        }
    });
}

window.excluirEvento = async (id) => {
    if (confirm("Tem certeza que deseja excluir este evento?")) {
        try {
            await deleteDoc(doc(firestore, "eventos", id));
            alert("Evento excluído com sucesso!");
        } catch (erro) {
            console.error("Erro ao excluir evento:", erro);
            alert("Erro ao excluir evento: " + erro.message);
        }
    }
};

// ==========================================
// LISTA DE RESERVAS (GERENCIAMENTO PELO ADMIN)
// ==========================================
const tbodyReservas = document.getElementById("lista-reservas");

if (tbodyReservas) {
    onSnapshot(collection(firestore, "reservas"), (snapshot) => {
        tbodyReservas.innerHTML = "";

        if (!snapshot.empty) {
            snapshot.forEach((docSnap) => {
                const reserva = docSnap.data();
                const id = docSnap.id;
                const tr = document.createElement("tr");

                let badgeColor = "gray";
                let statusTexto = reserva.status || "Pendente";

                if (reserva.status === "Confirmada" || reserva.status === "Aprovada") {
                    badgeColor = "#10b981";
                    statusTexto = "Confirmada";
                } else if (reserva.status === "Rejeitada") {
                    badgeColor = "#ef4444";
                } else if (reserva.status === "Pendente") {
                    badgeColor = "#f59e0b";
                } else if (reserva.status === "Aguardando Pagamento") {
                    badgeColor = "#3b82f6";
                } else if (reserva.status === "Pagamento em Análise") {
                    badgeColor = "#8b5cf6";
                }

                let acoesHtml = "-";

                if (reserva.status === "Pendente") {
                    acoesHtml = `
                        <div class="actions-cell">
                            <button class="btn btn-primary" style="background:#2563eb; color:white; padding:5px 8px; font-size:0.8rem;" onclick="atualizarStatusReserva('${id}', 'Aguardando Pagamento')">
                                <i class="fa-solid fa-check"></i> Aprovar (Pedir PIX)
                            </button>
                            <button class="btn btn-danger" style="padding:5px 8px; font-size:0.8rem;" onclick="atualizarStatusReserva('${id}', 'Rejeitada')">
                                <i class="fa-solid fa-xmark"></i> Rejeitar
                            </button>
                        </div>
                    `;
                } else if (reserva.status === "Pagamento em Análise") {
                    acoesHtml = `
                        <div class="actions-cell">
                            <button class="btn btn-success" style="background:#16a34a; color:white; padding:5px 8px; font-size:0.8rem;" onclick="atualizarStatusReserva('${id}', 'Confirmada')">
                                <i class="fa-solid fa-receipt"></i> Confirmar Pagamento
                            </button>
                            <button class="btn btn-danger" style="padding:5px 8px; font-size:0.8rem;" onclick="atualizarStatusReserva('${id}', 'Rejeitada')">
                                <i class="fa-solid fa-xmark"></i> Recusar
                            </button>
                        </div>
                    `;
                } else if (reserva.status === "Aguardando Pagamento") {
                    acoesHtml = `<span style="font-size:0.85rem; color:#475569;"><i class="fa-solid fa-qrcode"></i> Aguardando PIX do Sócio</span>`;
                }

                tr.innerHTML = `
                    <td>${reserva.socioEmail || "-"}</td>
                    <td>${reserva.espaco || "-"}</td>
                    <td>${reserva.data ? reserva.data.split('-').reverse().join('/') : "-"}</td>
                    <td>${reserva.horaInicio || "--:--"} às ${reserva.horaFim || "--:--"}</td>
                    <td>
                        <span class="badge" style="background-color: ${badgeColor}; color: white; padding: 4px 8px; border-radius: 4px;">
                            ${statusTexto}
                        </span>
                    </td>
                    <td>${acoesHtml}</td>
                `;
                tbodyReservas.appendChild(tr);
            });
        } else {
            tbodyReservas.innerHTML = `<tr><td colspan="6" style="text-align:center;">Nenhuma reserva solicitada.</td></tr>`;
        }
    });
}

window.atualizarStatusReserva = async (id, novoStatus) => {
    let mensagemConfirmacao = `Deseja alterar o status desta reserva para ${novoStatus}?`;
    if (novoStatus === 'Aguardando Pagamento') {
        mensagemConfirmacao = "Deseja aprovar a reserva e liberar a geração do QR Code de pagamento para o sócio?";
    } else if (novoStatus === 'Confirmada') {
        mensagemConfirmacao = "Confirma que o pagamento PIX foi recebido com sucesso na conta do clube?";
    }

    if (confirm(mensagemConfirmacao)) {
        try {
            await updateDoc(doc(firestore, "reservas", id), {
                status: novoStatus
            });
            alert("Status da reserva atualizado!");
        } catch (erro) {
            console.error("Erro ao atualizar reserva:", erro);
            alert("Erro ao atualizar o status.");
        }
    }
};