/* =====================================================================
   ALERTA+ | script.js
   Parte 1 (início do arquivo): login, cadastro e recuperação de senha.
     -> código original do amigo; só mudou o final do "submit" (ver ALTERADO).
   Parte 2 (seção NOVO, no final): navegação entre telas, menu lateral,
     câmera, formulário, mapa, denúncias e aviso de computador.
   ===================================================================== */

const form = document.querySelector("#auth-form");
const nameField = document.querySelector("#name-field");
const passwordField = document.querySelector("#password-field");
const forgotRow = document.querySelector("#forgot-row");
const heading = document.querySelector("#heading");
const eyebrow = document.querySelector("#eyebrow");
const subtitle = document.querySelector("#subtitle");
const submitLabel = document.querySelector("#submit-label");
const switchLine = document.querySelector("#switch-line");
const switchButton = document.querySelector("#switch-button");
const feedback = document.querySelector("#feedback");
const backButton = document.querySelector("#back-button");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const nameInput = document.querySelector("#name");

let mode = "login"; // login | register | reset
const screenHistory = [];

function clearMessages() {
  document.querySelectorAll(".error").forEach(el => el.textContent = "");
  feedback.textContent = "";
  feedback.className = "feedback";
}

function setMode(nextMode) {
  mode = nextMode;
  clearMessages();
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  backButton.hidden = isLogin;
  nameField.hidden = !isRegister;
  passwordField.hidden = mode === "reset";
  forgotRow.hidden = !isLogin;
  switchLine.hidden = mode === "reset";

  if (isLogin) {
    eyebrow.textContent = "BEM-VINDO DE VOLTA";
    heading.textContent = "Acesse sua conta";
    subtitle.textContent = "Entre para ajudar a construir caminhos mais seguros.";
    submitLabel.textContent = "Entrar";
    switchLine.firstChild.textContent = "Ainda não tem uma conta? ";
    switchButton.textContent = "Cadastre-se";
  } else if (isRegister) {
    eyebrow.textContent = "É BOM TER VOCÊ AQUI";
    heading.textContent = "Crie sua conta";
    subtitle.textContent = "Cadastre-se para ajudar a construir caminhos mais seguros.";
    submitLabel.textContent = "Cadastrar";
    switchLine.firstChild.textContent = "Já tem uma conta? ";
    switchButton.textContent = "Entrar";
  } else {
    eyebrow.textContent = "RECUPERAÇÃO DE ACESSO";
    heading.textContent = "Redefina sua senha";
    subtitle.textContent = "Informe seu e-mail para receber as instruções de recuperação.";
    submitLabel.textContent = "Enviar instruções";
  }
}

function navigateTo(nextMode) {
  if (nextMode === mode) return;
  screenHistory.push(mode);
  setMode(nextMode);
}

function goBack() {
  const previousMode = screenHistory.pop() || "login";
  setMode(previousMode);
}

backButton.addEventListener("click", goBack);

switchButton.addEventListener("click", () => {
  if (mode === "login") navigateTo("register");
  else goBack();
});

document.querySelector("#forgot-button").addEventListener("click", () => navigateTo("reset"));

document.querySelector(".toggle-password").addEventListener("click", (event) => {
  const showing = passwordInput.type === "text";
  passwordInput.type = showing ? "password" : "text";
  event.currentTarget.setAttribute("aria-label", showing ? "Mostrar senha" : "Ocultar senha");
  event.currentTarget.title = showing ? "Mostrar senha" : "Ocultar senha";
});

function showError(id, message) {
  document.querySelector(`#${id}-error`).textContent = message;
}

function validEmailOrPhone(value) {
  const trimmed = value.trim();
  // ALTERADO: exige nome@instituição.extensão (ex.: derek@gmail.com, aluno@escola.edu.br)
  const email = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(trimmed);
  const digits = trimmed.replace(/\D/g, "");
  return email || digits.length >= 10;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearMessages();

  const contact = emailInput.value.trim();
  let valid = true;

  if (!contact) {
    showError("email", "Informe seu e-mail ou telefone.");
    valid = false;
  } else if (!validEmailOrPhone(contact)) {
    showError("email", "E-mail inválido. Use o formato nome@gmail.com (ou telefone com DDD).");
    valid = false;
  }

  if (mode === "register" && nameInput.value.trim().length < 3) {
    showError("name", "Digite seu nome (pelo menos 3 caracteres).");
    valid = false;
  }

  if (mode !== "reset" && passwordInput.value.length < 6) {
    showError("password", "A senha deve ter pelo menos 6 caracteres.");
    valid = false;
  }

  if (!valid) return;

  // ALTERADO: antes só mostrava "em breve". Agora segue o fluxo do app (sem back-end:
  // qualquer dado válido entra). A função onAuthSuccess está na seção NOVO, abaixo.
  try {
    onAuthSuccess(mode);
  } catch (err) {   // mostra o erro na tela para facilitar a correção
    feedback.textContent = "Erro ao abrir o app: " + err.message;
    feedback.classList.add("error-message");
  }
});

[emailInput, passwordInput, nameInput].forEach(input => {
  input.addEventListener("input", () => {
    const error = document.querySelector(`#${input.id}-error`);
    if (error) error.textContent = "";
  });
});


/* =====================================================================
   NOVO | A partir daqui: todas as outras telas
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Evita que texto digitado vire HTML (segurança básica ao montar listas)
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Dados (ficam só na memória: sem back-end, recarregar a página reinicia) ---------- */
const user = { name: "Rafael Souza", email: "rafael@email.com", phone: "(11) 99999-0000" }; // usuário de demonstração
let photos = [];            // fotos da denúncia em andamento (dataURL)
let selectedType = null;    // tipo de ocorrência escolhido
let certainty = "Confirmado";
let currentScreen = "auth";
const reports = [];   // começa vazio: só aparecem as denúncias que a própria pessoa enviar (some ao recarregar, sem back-end)

/* ---------- Dados do usuário aparecem em vários lugares (home, menu, perfil) ---------- */
function renderUser() {
  $$("[data-user-name]").forEach((e) => (e.textContent = user.name));
  $$("[data-user-email]").forEach((e) => (e.textContent = user.email));
  $$("[data-user-phone]").forEach((e) => (e.textContent = user.phone));
  $$("[data-user-first]").forEach((e) => (e.textContent = user.name.split(" ")[0]));
  $$("[data-user-initial]").forEach((e) => (e.textContent = user.name.charAt(0).toUpperCase()));
}

/* ---------- Navegação: mostra uma tela e esconde as outras ---------- */
function showScreen(name) {
  const next = $("#screen-" + name);
  if (!next) return console.warn("Tela não encontrada:", name);
  const previous = currentScreen;
  closeMenu(false);
  $$(".screen").forEach((s) => (s.hidden = s !== next));
  currentScreen = name;
  next.scrollTop = 0;
  $$(".screen-scroll", next).forEach((s) => (s.scrollTop = 0));
  if (previous === "camera" && name !== "camera") stopCamera();   // desliga a câmera ao sair
  if (name === "camera") startCamera();                           // liga a câmera ao entrar
  if (name === "alert-form") renderTray();
  if (name === "my-reports") renderReports();
  if (name === "map") initLiveMap();
}
// Qualquer botão com data-go="nome" leva para a tela "screen-nome"
document.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]");
  if (go) showScreen(go.dataset.go);
});

/* ---------- Aviso rápido ---------- */
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}


/* ---------- Contas criadas no cadastro (só na memória, sem back-end) ---------- */
const accounts = {};
// Sem cadastro, o nome vem do e-mail: "derek.scatolin76@gmail.com" -> "Derek Scatolin"
function nameFromContact(contact) {
  if (!contact.includes("@")) return "Usuário";
  const words = contact.split("@")[0].replace(/[0-9]/g, "").split(/[._\-+]+/).filter(Boolean);
  return words.length ? words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ") : "Usuário";
}

/* ---------- Pós-login / pós-cadastro (chamado pelo submit do formulário do amigo) ---------- */
function onAuthSuccess(kind) {
  if (kind === "login") {
    // O nome e o e-mail mostrados no app vêm do que a pessoa digitou (nada de nome fixo de exemplo)
    const contact = emailInput.value.trim();
    const saved = accounts[contact.toLowerCase()];   // se ela se cadastrou antes nesta sessão, usa o nome do cadastro
    if (saved) Object.assign(user, saved);
    else Object.assign(user, { name: nameFromContact(contact), email: contact.includes("@") ? contact : "Não informado", phone: contact.includes("@") ? "Não informado" : contact });
    renderUser();
    passwordInput.value = "";
    showScreen("home");
  } else if (kind === "register") {
    const contact = emailInput.value.trim();
    user.name = nameInput.value.trim();
    user.email = contact.includes("@") ? contact : "Não informado";
    user.phone = contact.includes("@") ? "Não informado" : contact;
    accounts[contact.toLowerCase()] = { ...user };   // lembra o cadastro (só na memória) para um login posterior
    renderUser();
    startPermissions("camera");
  } else {
    feedback.textContent = "Instruções enviadas (demonstração, sem back-end).";
    feedback.classList.add("success");
  }
}

/* ---------- Permissões (passos 2 e 3): pede a permissão de verdade ao navegador ---------- */
const PERMS = {
  camera: { icon: "#i-camera", step: "2 de 3", bar: "66.66%", title: "Registre o que encontrar", allow: "Permitir câmera", next: "location",
    text: "Precisamos acessar sua câmera para que você possa fotografar e informar situações na via." },
  location: { icon: "#i-location", step: "3 de 3", bar: "100%", title: "Encontre ocorrências próximas", allow: "Permitir localização", next: "home",
    text: "Com sua localização, mostramos alertas relevantes ao seu redor e posicionamos sua denúncia no mapa." },
};
let permKind = "camera";
function startPermissions(kind) {
  permKind = kind;
  const p = PERMS[kind];
  $("#perm-icon").setAttribute("href", p.icon);
  $("#perm-step").textContent = p.step;
  $("#perm-bar").style.width = p.bar;
  $("#perm-title").textContent = p.title;
  $("#perm-text").textContent = p.text;
  $("#perm-allow").textContent = p.allow;
  showScreen("permission");
}
const nextPermission = () => (PERMS[permKind].next === "home" ? showScreen("home") : startPermissions("location"));
$("#perm-allow").addEventListener("click", async () => {
  try {   // se o usuário negar (ou não houver câmera/GPS), o app segue normalmente
    if (permKind === "camera" && hasLiveCamera()) (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach((t) => t.stop());
    if (permKind === "location" && navigator.geolocation) await new Promise((ok) => navigator.geolocation.getCurrentPosition(ok, ok, { timeout: 8000 }));
  } catch (err) { /* permissão negada: tudo bem */ }
  nextPermission();
});
$("#perm-skip").addEventListener("click", nextPermission);
$("#perm-back").addEventListener("click", () => (permKind === "camera" ? showScreen("auth") : startPermissions("camera")));

/* ---------- Câmera ao vivo (CORREÇÃO: antes abria a pasta de arquivos) ----------
   Usa navigator.mediaDevices.getUserMedia, que liga a câmera traseira do celular
   e mostra o vídeo na tela. IMPORTANTE: só funciona em endereço https (ou localhost). */
const camVideo = $("#camera-video"), camStill = $("#camera-still"), camCanvas = $("#camera-canvas");
let camStream = null, camToken = 0, pendingShot = null;
const hasLiveCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

function camMessage(text) {            // mostra um aviso por cima da câmera
  $("#camera-message-text").textContent = text;
  $("#camera-message").hidden = !text;
}
async function startCamera() {
  const token = ++camToken;            // evita corrida se o usuário sair antes de a câmera abrir
  pendingShot = null;
  camStill.hidden = true; camVideo.hidden = false; $("#camera-live").hidden = false;
  $("#camera-caption").textContent = "Toque no botão para fotografar";
  camMessage("");
  if (!hasLiveCamera()) {
    camMessage("Este navegador não liberou a câmera ao vivo (ela só funciona em endereço https). Use a câmera do aparelho.");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
    if (token !== camToken || currentScreen !== "camera") return stream.getTracks().forEach((t) => t.stop());
    camStream = stream;
    camVideo.srcObject = stream;
    camVideo.play().catch(() => {});
  } catch (err) {
    if (token !== camToken) return;
    camMessage(err.name === "NotAllowedError" ? "A câmera está bloqueada. Permita o acesso à câmera nas configurações do navegador e tente de novo."
      : err.name === "NotFoundError" ? "Nenhuma câmera foi encontrada neste aparelho."
      : "Não foi possível abrir a câmera. Ela pode estar em uso por outro aplicativo.");
  }
}
function stopCamera() {
  camToken++;
  if (camStream) camStream.getTracks().forEach((t) => t.stop());
  camStream = null;
  camVideo.srcObject = null;
}
function takePhoto() {                 // congela o quadro atual numa imagem (JPEG reduzido para economizar memória)
  if (!camStream || !camVideo.videoWidth) return false;
  const scale = Math.min(1, 1280 / Math.max(camVideo.videoWidth, camVideo.videoHeight));
  camCanvas.width = Math.round(camVideo.videoWidth * scale);
  camCanvas.height = Math.round(camVideo.videoHeight * scale);
  camCanvas.getContext("2d").drawImage(camVideo, 0, 0, camCanvas.width, camCanvas.height);
  pendingShot = camCanvas.toDataURL("image/jpeg", 0.85);
  camStill.src = pendingShot; camStill.hidden = false; camVideo.hidden = true; $("#camera-live").hidden = true;
  $("#camera-caption").textContent = "Imagem capturada. Toque no botão para refazer.";
  stopCamera();
  return true;
}
$("#shutter").addEventListener("click", () => (pendingShot ? startCamera() : takePhoto()));   // 2º toque = refazer
$("#camera-retry").addEventListener("click", startCamera);
$("#camera-back").addEventListener("click", () => showScreen(photos.length ? "alert-form" : "home"));
$("#camera-continue").addEventListener("click", () => {
  if (!pendingShot && !takePhoto()) return toast("Tire a foto antes de continuar.");
  photos.push(pendingShot);
  pendingShot = null;
  showScreen("alert-form");
});
// Plano B: câmera nativa do celular (abre o app de câmera e devolve a foto)
const fallback = $("#photo-fallback");
$("#camera-system").addEventListener("click", () => fallback.click());
fallback.addEventListener("change", () => {
  const file = fallback.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => { photos.push(reader.result); fallback.value = ""; showScreen("alert-form"); };
  reader.readAsDataURL(file);
});
// Botão grande da home: começa uma denúncia nova
$("#home-camera").addEventListener("click", () => {
  photos = [];
  if (!hasLiveCamera()) return fallback.click();   // sem câmera ao vivo: abre a câmera do aparelho direto
  showScreen("camera");
});
document.addEventListener("visibilitychange", () => {   // economiza bateria: desliga a câmera em segundo plano
  if (document.hidden && currentScreen === "camera") stopCamera();
  else if (!document.hidden && currentScreen === "camera" && !pendingShot) startCamera();
});

/* ---------- Formulário "Reportar alerta" ---------- */
function renderTray() {
  $("#tray-photos").innerHTML = photos.map((p) => `<img src="${p}" alt="Foto da ocorrência">`).join("");
  $("#tray-add").hidden = photos.length >= 4;     // máximo de 4 fotos
}
$$("#chips button").forEach((b) => b.addEventListener("click", () => {
  selectedType = b.dataset.type;
  $$("#chips button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  $("#category-error").textContent = "";
}));
$$("[data-certainty]").forEach((b) => b.addEventListener("click", () => {
  certainty = b.dataset.certainty;
  $$("[data-certainty]").forEach((x) => x.classList.toggle("active", x === b));
}));
$("#alert-text").addEventListener("input", (e) => ($("#alert-count").textContent = `${e.target.value.length}/200`));
function resetAlertForm() {
  photos = []; selectedType = null; certainty = "Confirmado";
  $$("#chips button").forEach((x) => x.setAttribute("aria-checked", "false"));
  $$("[data-certainty]").forEach((x, i) => x.classList.toggle("active", i === 0));
  $("#alert-text").value = ""; $("#alert-count").textContent = "0/200"; $("#category-error").textContent = "";
}
$("#alert-cancel").addEventListener("click", () => { resetAlertForm(); showScreen("home"); });
$("#alert-send").addEventListener("click", async () => {
  if (!selectedType) return ($("#category-error").textContent = "Escolha o tipo de ocorrência.");
  const pos = await getPosition();   // posição real do aparelho (null se negada ou indisponível)
  reports.unshift({   // a nova denúncia entra no topo de "Minhas denúncias"
    id: Date.now(), name: selectedType, certainty,
    date: new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }),
    image: photos[0] || "camera-road.jpg",
    lat: pos ? pos.lat : null, lng: pos ? pos.lng : null,
    location: pos ? `Localização atual (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})` : "Localização atual",
    description: $("#alert-text").value.trim() || "Sem descrição.",
  });
  resetAlertForm();
  showScreen("thanks");
});

/* ---------- Minhas denúncias e detalhes ---------- */
function renderReports() {
  const list = $("#reports-list");
  list.hidden = !reports.length;
  $("#reports-empty").hidden = reports.length > 0;
  list.innerHTML = reports.map((r) => `
    <article class="rcard">
      <img src="${r.image}" alt="Foto da denúncia: ${esc(r.name)}">
      <div class="rinfo"><span class="eyebrow">Denúncia</span><h2>${esc(r.name)}</h2>
        ${r.location ? `<p class="rloc">${esc(r.location)}</p>` : ""}<time>${esc(r.date)}</time></div>
      <div class="ractions">${r.location ? `<button class="view" data-view="${r.id}">Ver denúncia</button>` : ""}
        <button class="del" data-del="${r.id}" aria-label="Excluir denúncia ${esc(r.name)}">Excluir</button></div>
    </article>`).join("");
}
$("#reports-list").addEventListener("click", (e) => {
  const view = e.target.closest("[data-view]"), del = e.target.closest("[data-del]");
  if (del) {
    reports.splice(reports.findIndex((r) => r.id === Number(del.dataset.del)), 1);
    renderReports();
  } else if (view) {
    const r = reports.find((x) => x.id === Number(view.dataset.view));
    $("#d-photo").src = r.image; $("#d-photo").alt = "Foto da denúncia: " + r.name;
    $("#d-title").textContent = r.name; $("#d-loc").textContent = r.location;
    $("#d-date").textContent = r.date; $("#d-desc").textContent = r.description || "Sem descrição.";
    showScreen("report-detail");
  }
});

/* ---------- Menu lateral (três traços / avatar) ---------- */
const drawerLayer = $("#drawer-layer");
let menuTrigger = null;
function openMenu(trigger) {
  $$(".dnav").forEach((b) => b.classList.toggle("active", b.dataset.go === currentScreen));   // destaca a aba atual
  drawerLayer.hidden = false;
  menuTrigger = trigger;
  $("#menu-close").focus();
}
function closeMenu(restoreFocus = true) {
  if (drawerLayer.hidden) return;
  drawerLayer.hidden = true;
  if (restoreFocus && menuTrigger) menuTrigger.focus();
}
$$("[data-open-menu]").forEach((b) => b.addEventListener("click", () => openMenu(b)));
$("#menu-close").addEventListener("click", () => closeMenu());
$("#drawer-scrim").addEventListener("click", () => closeMenu());
document.addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());
$("#logout").addEventListener("click", () => { screenHistory.length = 0; setMode("login"); showScreen("auth"); });

/* ---------- Mapa (ilustrativo) ---------- */
let mapTimer;
$$(".marker").forEach((m) => {
  const show = () => {   // toque (ou Enter) no marcador mostra o nome da ocorrência por 3 s
    const info = $("#map-info");
    info.textContent = m.dataset.info; info.hidden = false;
    clearTimeout(mapTimer); mapTimer = setTimeout(() => (info.hidden = true), 3000);
  };
  m.addEventListener("click", show);
  m.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), show()));
});
/* ---------- Mapa REAL (OpenStreetMap + biblioteca Leaflet, gratuito e sem chave) ----------
   O Leaflet é carregado por <script> no index.html. Se ele não carregar (sem internet),
   "L" não existe e o app continua mostrando o mapa desenhado (SVG) acima. */
let liveMap = null, userMarker = null, reportLayer = null;
const TYPE_COLORS = { Alagamento: "#3185dc", Acidente: "#e24a4a", Obras: "#ffdc19", "Interdição": "#ffdc19" };   // cor do pino por tipo
const pin = (color) => L.divIcon({ className: "pin", html: `<span style="background:${color}"></span>`, iconSize: [26, 26], iconAnchor: [13, 13] });

function getPosition() {   // devolve {lat, lng} ou null (nunca dá erro)
  return new Promise((ok) => {
    if (!navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => ok(null), { timeout: 5000, maximumAge: 60000 });
  });
}
function initLiveMap() {
  if (typeof L === "undefined") return;                       // sem Leaflet: fica o mapa desenhado
  if (!liveMap) {
    $("#screen-map").classList.add("live");                   // esconde o mapa desenhado
    liveMap = L.map("live-map", { zoomControl: false }).setView([-23.5505, -46.6333], 15);   // início: São Paulo
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(liveMap);   // a atribuição é exigida pela licença
    reportLayer = L.layerGroup().addTo(liveMap);
    findMe(false);                                            // centraliza em você (se permitido)
  }
  setTimeout(() => liveMap.invalidateSize(), 60);             // recalcula o tamanho agora que a tela está visível
  reportLayer.clearLayers();                                  // desenha as denúncias da pessoa
  reports.filter((r) => r.lat != null).forEach((r) =>
    L.marker([r.lat, r.lng], { icon: pin(TYPE_COLORS[r.name] || "#777873") }).bindPopup(`<b>${esc(r.name)}</b><br>${esc(r.date)}`).addTo(reportLayer));
}
async function findMe(warn) {                                 // ponto amarelo na posição real + centraliza
  const pos = await getPosition();
  if (!pos) return warn && toast("Permita a localização no navegador para ver onde você está.");
  const ll = [pos.lat, pos.lng];
  if (!userMarker) userMarker = L.marker(ll, { icon: L.divIcon({ className: "pin me", html: "<span></span>", iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 1000 }).addTo(liveMap);
  else userMarker.setLatLng(ll);
  liveMap.setView(ll, 16);
}
$("#locate").addEventListener("click", () => {
  if (liveMap) return findMe(true);                           // mapa real: volta para a sua posição
  const pinEl = $("#user-pin");                               // mapa desenhado: só anima
  pinEl.classList.remove("ping"); void pinEl.getBoundingClientRect(); pinEl.classList.add("ping");
  toast("Você está aqui");
});

/* ---------- Aviso para quem abre no computador ----------
   "hover + pointer fine" = aparelho com mouse. Celulares/tablets usam toque
   (pointer coarse), então nunca veem o aviso. */
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const notice = $("#desktop-notice");
  notice.hidden = false;
  $("#notice-close").addEventListener("click", () => (notice.hidden = true));
}

renderUser();
