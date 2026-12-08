// Importações usando a versão Modular (v10+) do Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, deleteDoc, getDoc, collection, query, where, getDocs, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Credenciais do seu projeto no Firebase Console
const firebaseConfig = {
    apiKey: "AIzaSyBT5gQK-pwZmWgjLSSLadkaXLn5vu1LBXA",
    authDomain: "proclube-a6e26.firebaseapp.com",
    databaseURL: "https://proclube-a6e26-default-rtdb.firebaseio.com",
    projectId: "proclube-a6e26",
    storageBucket: "proclube-a6e26.firebasestorage.app",
    messagingSenderId: "1002154625366",
    appId: "1:1002154625366:web:7bc9209b9452e46a896ef7",
    measurementId: "G-XP8VY6HPNY",
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Verifica se o usuário está logado
onAuthStateChanged(auth, async (user) => {
    if (user) {
        console.log("Usuário logado:", user.uid);
        await carregarDadosSocio(user.uid, user.email);
        await carregarReservasSocio(user.uid, user.email);
    } else {
        window.location.href = "index.html";
    }
});

// Função para carregar as reservas do sócio (por UID e por E-mail)
async function carregarReservasSocio(uid, email) {
    const container = document.getElementById("lista-minhas-reservas");
    if (!container) return;

    try {
        const reservasMap = new Map();

        const qUid = query(collection(db, "reservas"), where("socioUid", "==", uid));
        const snapUid = await getDocs(qUid);
        snapUid.forEach((docSnap) => {
            reservasMap.set(docSnap.id, docSnap.data());
        });

        if (email) {
            const qEmail = query(collection(db, "reservas"), where("socioEmail", "==", email));
            const snapEmail = await getDocs(qEmail);
            snapEmail.forEach((docSnap) => {
                if (!reservasMap.has(docSnap.id)) {
                    reservasMap.set(docSnap.id, docSnap.data());
                }
            });
        }

        container.innerHTML = ""; 

        let reservasRenderizadas = 0;
        
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        reservasMap.forEach((r, idReserva) => {
            // Lógica para ocultar após 3 dias do evento caso finalizada ou rejeitada
            const dataReserva = new Date(r.data + 'T00:00:00');
            const diferencaTempo = hoje.getTime() - dataReserva.getTime();
            const diferencaDias = Math.floor(diferencaTempo / (1000 * 3600 * 24));

            if (diferencaDias > 3 && (r.status === "Confirmada" || r.status === "Aprovada" || r.status === "Rejeitada")) {
                return;
            }

            reservasRenderizadas++;

            // Define cor e rótulo do status
            let statusColor = "orange";
            let statusTexto = r.status || "Pendente";

            if (r.status === "Confirmada" || r.status === "Aprovada") {
                statusColor = "green";
                statusTexto = "Reserva Confirmada";
            } else if (r.status === "Rejeitada") {
                statusColor = "red";
                statusTexto = "Rejeitada";
            } else if (r.status === "Aguardando Pagamento") {
                statusColor = "#2563eb";
                statusTexto = "Aprovada - Aguardando Pagamento";
            } else if (r.status === "Pagamento em Análise") {
                statusColor = "#d97706";
                statusTexto = "Pagamento em Análise pelo Admin";
            }

            // Bloco de Pagamento / Imagem Fixa do QR Code PIX
            let blocoPagamento = "";
            if (r.status === "Aguardando Pagamento") {
                const chavePix = "42999982732";
                const pixQrUrl = "./img/qr-code-pagamento.jpeg";

                blocoPagamento = `
                    <div style="margin-top: 15px; padding: 15px; background-color: #f8fafc; border: 1px dashed #2563eb; border-radius: 8px; text-align: center;">
                        <h4 style="margin: 0 0 8px 0; color: #1e293b;">
                            <i class="fa-solid fa-qrcode"></i> Pagamento via PIX
                        </h4>
                        <p style="font-size: 0.85rem; color: #475569; margin-bottom: 10px;">
                            Escaneie o QR Code abaixo para efetuar o pagamento da reserva.<br>
                            Chave Pix: <strong>${chavePix}</strong>
                        </p>
                        <img src="${pixQrUrl}" alt="QR Code PIX" style="width: 180px; height: 180px; object-fit: contain; border: 2px solid #e2e8f0; border-radius: 8px; padding: 5px; background: #fff;">
                        <br>
                        <button onclick="notificarPagamento('${idReserva}')" style="margin-top: 12px; background-color: #16a34a; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: bold;">
                            <i class="fa-solid fa-check-circle"></i> Já realizei o pagamento
                        </button>
                    </div>
                `;
            } else if (r.status === "Pagamento em Análise") {
                blocoPagamento = `
                    <div style="margin-top: 10px; padding: 10px; background-color: #fef3c7; border: 1px solid #f59e0b; border-radius: 6px; font-size: 0.85rem; color: #92400e;">
                        <i class="fa-solid fa-clock"></i> Seu pagamento foi sinalizado! Aguarde a confirmação e validação pela administração do clube.
                    </div>
                `;
            }

            // Botão de excluir aviso caso tenha sido rejeitada
            let botaoExcluir = "";
            if (r.status === "Rejeitada") {
                botaoExcluir = `
                    <button onclick="excluirMinhaReserva('${idReserva}')" style="margin-top: 10px; background-color: #ef4444; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">
                        <i class="fa-solid fa-trash"></i> Limpar Aviso
                    </button>
                `;
            }

            const valorExibicao = r.valor !== undefined && r.valor !== null
                ? `R$ ${Number(r.valor).toFixed(2).replace('.', ',')}`
                : "R$ 0,00";

            const div = document.createElement("div");
            div.className = "reservation-card";
            div.style.padding = "15px";
            div.style.border = "1px solid #ddd";
            div.style.borderRadius = "8px";
            div.style.marginBottom = "15px";

            div.innerHTML = `
                <div class="reservation-info">
                    <h3 style="margin-top:0;">${r.espaco}</h3>
                    <p><strong>Data:</strong> ${r.data ? r.data.split('-').reverse().join('/') : "-"}</p>
                    <p><strong>Horário:</strong> ${r.horaInicio} às ${r.horaFim}</p>
                    <p><strong>Valor a ser pago:</strong> <span style="font-weight: bold; color: #ffffff;">${valorExibicao}</span></p>
                    <p><strong>Status:</strong> <span style="color: ${statusColor}; font-weight:bold;">${statusTexto}</span></p>
                    ${blocoPagamento}
                    ${botaoExcluir}
                </div>
            `;
            container.appendChild(div);
        });

        if (reservasRenderizadas === 0) {
            container.innerHTML = "<p>Você não possui reservas recentes no momento.</p>";
        }

    } catch (error) {
        console.error("Erro ao buscar reservas:", error);
        container.innerHTML = "<p>Erro ao carregar suas reservas.</p>";
    }
}

// ==================================================
// FUNÇÃO PARA O SÓCIO NOTIFICAR O PAGAMENTO DA RESERVA
// ==================================================
window.notificarPagamento = async (idReserva) => {
    if (confirm("Confirma que o pagamento via PIX foi realizado com sucesso?")) {
        try {
            await updateDoc(doc(db, "reservas", idReserva), {
                status: "Pagamento em Análise"
            });
            alert("Aviso de pagamento enviado! O administrador irá validar a transação.");
            
            const user = auth.currentUser;
            if (user) await carregarReservasSocio(user.uid, user.email);
        } catch (erro) {
            console.error("Erro ao notificar pagamento:", erro);
            alert("Erro ao notificar pagamento. Tente novamente.");
        }
    }
};

// ==================================================
// FUNÇÃO PARA O SÓCIO EXCLUIR RESERVA REJEITADA
// ==================================================
window.excluirMinhaReserva = async (id) => {
    if (confirm("Tem certeza que deseja remover esta reserva rejeitada do seu histórico?")) {
        try {
            await deleteDoc(doc(db, "reservas", id));
            const user = auth.currentUser;
            if (user) await carregarReservasSocio(user.uid, user.email);
        } catch (erro) {
            console.error("Erro ao excluir reserva:", erro);
            alert("Erro ao excluir reserva.");
        }
    }
};

// Busca os dados da coleção 'socios' no Firestore usando o UID (ou e-mail) do usuário
async function carregarDadosSocio(uid, email) {
    try {
        let dados = null;
        const docRef = doc(db, "socios", uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            dados = docSnap.data();
        } else if (email) {
            const q = query(collection(db, "socios"), where("email", "==", email.toLowerCase().trim()));
            const snap = await getDocs(q);
            if (!snap.empty) {
                dados = snap.docs[0].data();
            }
        }

        if (dados) {
            document.getElementById("user-name").innerText = dados.nome || "Nome não informado";
            document.getElementById("user-id-number").innerText = `#${dados.matricula || '0000'}`;
            document.getElementById("user-cpf").innerText = "CPF: " + (dados.cpf || "---");
            document.getElementById("user-email").innerText = "Email: " + email;
            document.getElementById("user-telefone").innerText = "Telefone: " + (dados.telefone || "---");
            document.getElementById("user-endereco").innerText = "Endereço: " + (dados.endereco || "---");
            document.getElementById("user-dependentes").innerText = "Dependentes: " + (dados.dependentes || "---");

            if (dados.fotoUrl && dados.fotoUrl.trim() !== "") {
                document.getElementById("user-avatar").src = dados.fotoUrl;
            }

            const statusElem = document.getElementById("user-status");
            if (statusElem) {
                const status = dados.status || "Em dia";
                statusElem.innerText = `Situação: ${status}`;

                if (status === "Em dia") {
                    statusElem.className = "status-badge badge-em-dia";
                } else {
                    statusElem.className = "status-badge badge-atrasado";
                }
            }
        }
    } catch (error) {
        console.error("Erro ao buscar dados do perfil:", error);
    }
}

// Função de Logout
const btnLogout = document.querySelector(".btn-logout");
if (btnLogout) {
    btnLogout.addEventListener("click", () => {
        signOut(auth).then(() => {
            window.location.href = "index.html";
        });
    });
}