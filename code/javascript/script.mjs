import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// =========================================================================
// 1. INICIALIZAÇÃO DO FIREBASE
// =========================================================================
const firebaseConfig = {
    apiKey: "AIzaSyBT5gQK-pwZmWgjLSSLadkaXLn5vu1LBXA",
    authDomain: "proclube-a6e26.firebaseapp.com",
    projectId: "proclube-a6e26",
    storageBucket: "proclube-a6e26.firebasestorage.app",
    messagingSenderId: "1002154625366",
    appId: "1:1002154625366:web:7bc9209b9452e46a896ef7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const firestore = getFirestore(app);

// =========================================================================
// 2. ESCUTADOR DO FORMULÁRIO DE LOGIN
// =========================================================================
const formLogin = document.getElementById("loginForm");

if (formLogin) {
    formLogin.addEventListener("submit", async (event) => {
        event.preventDefault(); // Impede a página de recarregar

        const emailInput = document.getElementById("usuario").value;
        const senhaInput = document.getElementById("senha").value;

        await realizarLogin(emailInput, senhaInput);
    });
}

// =========================================================================
// 3. ESCUTADOR DO BOTÃO "ESQUECEU A SENHA?"
// =========================================================================
const linkEsqueciSenha = document.getElementById("linkEsqueciSenha");

if (linkEsqueciSenha) {
    linkEsqueciSenha.addEventListener("click", async (event) => {
        event.preventDefault();

        // Tenta pegar o e-mail digitado no campo do login
        let email = document.getElementById("usuario").value.trim();

        // Se o campo estiver vazio, solicita via janela de diálogo (prompt)
        if (!email) {
            email = prompt("Por favor, digite seu e-mail para redefinição de senha:");
        }

        if (!email) return; // Se o usuário cancelar ou não informar nada

        try {
            await sendPasswordResetEmail(auth, email);
            alert(`E-mail de redefinição enviado com sucesso para: ${email}\nVerifique sua caixa de entrada e pasta de spam.`);
        } catch (error) {
            console.error("Erro ao redefinir senha:", error);
            if (error.code === "auth/user-not-found") {
                alert("Não foi encontrada nenhuma conta com este e-mail.");
            } else if (error.code === "auth/invalid-email") {
                alert("Por favor, informe um endereço de e-mail válido.");
            } else {
                alert("Erro ao enviar e-mail de redefinição: " + error.message);
            }
        }
    });
}

// =========================================================================
// 4. FUNÇÃO PRINCIPAL DE LOGIN
// =========================================================================
async function realizarLogin(email, senha) {
    const emailTratado = email.toLowerCase().trim();

    // A. Validação de Administrador
    if (emailTratado === "admin@clube.com" && senha === "1234") {
        try {
            await signInWithEmailAndPassword(auth, email, senha);
        } catch (e) {
            console.log("Acessando painel de administrador...");
        }
        window.location.href = "menu_adm.html";
        return;
    }

    try {
        // B. Autentica o usuário comum/sócio no Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, email, senha);
        const user = userCredential.user;

        let socioData = null;

        // C. Tenta buscar primeiro pelo UID do usuário no Firestore
        const docRef = doc(firestore, "socios", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            socioData = docSnap.data();
        } else {
            const q = query(collection(firestore, "socios"), where("email", "==", emailTratado));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                socioData = querySnapshot.docs[0].data();
            }
        }

        // D. Validação de conta de Sócio
        if (socioData) {
            if (socioData.ativo === false || socioData.ativo === "false") {
                await signOut(auth);
                alert("Esta conta foi desativada pela administração.");
                return;
            }

            window.location.href = "menu_socio.html";
            return;
        }

        window.location.href = "menu_adm.html";

    } catch (error) {
        console.error("Erro detalhado no login:", error.code, error.message);

        if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
            alert("E-mail ou senha incorretos.");
        } else {
            alert("Erro ao realizar login. Verifique o console do navegador (F12) para detalhes.");
        }
    }
}