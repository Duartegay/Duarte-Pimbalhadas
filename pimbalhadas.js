const phrases = [
  "Hoje não vou, estou em modo tremoço.",
  "O after é onde houver luz acesa.",
  "Vim só ver e saí no cartaz.",
  "Pimba não é género, é estado civil.",
  "A tua avó já comprou e nem pediu desconto.",
  "Se há bifana, há esperança.",
  "Não é caos, é cultura portuguesa em alta rotação.",
  "Tenho outfit de arraial e atitude de headline.",
  "O coreto chamou e eu atendi.",
  "Fui buscar uma água e voltei com merch."
];

const stickers = [
  "Ó CHEFE",
  "PIMBA PREMIUM",
  "AFTER ONDE?",
  "TUGA CORE",
  "BIGODE APROVA",
  "BIFANA MODE",
  "NÃO É CAOS",
  "FUI AO BAILE"
];

const wheelResults = [
  "5% desconto imaginário e autoestima real.",
  "Ganhaste uma fartura emocional.",
  "O after escolheu-te.",
  "O tio aprovou o outfit.",
  "Nada. A roleta também tem dias.",
  "PIMBA! Mete no cesto."
];

const quizResults = {
  cafe: "Diagnóstico: Tio do Café. Recomenda-se caneca, opinião forte e pausa dramática.",
  arraial: "Diagnóstico: Rei do Arraial. T-shirt grande, braço no ar e refrão decorado.",
  after: "Diagnóstico: After Profissional. Hoodie obrigatório e localização sempre misteriosa."
};

const phraseOutput = document.querySelector("[data-phrase-output]");
const copyStatus = document.querySelector("[data-copy-status]");
const wheel = document.querySelector("[data-wheel]");
const wheelResult = document.querySelector("[data-wheel-result]");
const stickerGrid = document.querySelector("[data-sticker-grid]");
const posterCanvas = document.querySelector("[data-poster-canvas]");
let wheelRotation = 0;

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function generatePhrase() {
  const nextPhrase = randomItem(phrases.filter((phrase) => phrase !== phraseOutput.textContent.replaceAll('"', "")));
  phraseOutput.textContent = `"${nextPhrase}"`;
  copyStatus.textContent = "Isto dava legenda de story.";
}

async function copyText(text, statusTarget) {
  try {
    await navigator.clipboard.writeText(text);
    statusTarget.textContent = "Copiado. Agora é só mandar para o grupo.";
  } catch {
    statusTarget.textContent = "Seleciona e copia à moda antiga.";
  }
}

function spinWheel() {
  const selected = Math.floor(Math.random() * wheelResults.length);
  wheelRotation += 1080 + selected * 60 + Math.floor(Math.random() * 35);
  wheel.style.transform = `rotate(${wheelRotation}deg)`;
  wheelResult.textContent = "A roleta está a decidir com autoridade...";
  setTimeout(() => {
    wheelResult.textContent = wheelResults[selected];
  }, 1850);
}

function renderStickers() {
  stickerGrid.innerHTML = stickers.map((sticker, index) => `
    <button type="button" class="sticker" style="--tilt:${index % 2 ? 2 : -2}deg" data-sticker="${sticker}">
      ${sticker}
    </button>
  `).join("");
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  words.forEach((word, index) => {
    const test = `${line}${word} `;
    if (ctx.measureText(test).width > maxWidth && index > 0) {
      ctx.fillText(line, x, y);
      line = `${word} `;
      y += lineHeight;
    } else {
      line = test;
    }
  });
  ctx.fillText(line, x, y);
}

function renderPoster() {
  const ctx = posterCanvas.getContext("2d");
  const title = document.querySelector("[data-poster-title]").value.trim() || "Baile Pimbalhadas";
  const place = document.querySelector("[data-poster-place]").value.trim() || "Coreto Municipal";
  const mood = document.querySelector("[data-poster-mood]").value;

  ctx.clearRect(0, 0, posterCanvas.width, posterCanvas.height);
  const gradient = ctx.createLinearGradient(0, 0, 900, 1200);
  gradient.addColorStop(0, "#ffd52e");
  gradient.addColorStop(.42, "#f47b20");
  gradient.addColorStop(1, "#cf2f24");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 900, 1200);

  ctx.fillStyle = "rgba(33,20,9,.12)";
  for (let i = -900; i < 1200; i += 34) {
    ctx.fillRect(i, 0, 12, 1400);
  }

  ctx.strokeStyle = "#211409";
  ctx.lineWidth = 22;
  ctx.strokeRect(34, 34, 832, 1132);

  ctx.save();
  ctx.translate(78, 120);
  ctx.rotate(-0.05);
  ctx.fillStyle = "#247c48";
  ctx.strokeStyle = "#211409";
  ctx.lineWidth = 10;
  ctx.fillRect(0, 0, 300, 80);
  ctx.strokeRect(0, 0, 300, 80);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px Archivo Black, Impact";
  ctx.fillText(mood, 26, 54);
  ctx.restore();

  ctx.fillStyle = "#211409";
  ctx.font = "900 108px Archivo Black, Impact";
  wrapCanvasText(ctx, title.toUpperCase(), 78, 420, 730, 112);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 58px Archivo Black, Impact";
  ctx.fillText(place.toUpperCase(), 78, 950);

  ctx.fillStyle = "#211409";
  ctx.font = "900 34px Archivo Black, Impact";
  ctx.fillText("DUARTE PIMBALHADAS", 78, 1040);
  ctx.fillText("AGENDA OFICIAL DO ARRAIAL", 78, 1092);
}

function downloadPoster() {
  const link = document.createElement("a");
  link.download = "cartaz-duarte-pimbalhadas.png";
  link.href = posterCanvas.toDataURL("image/png");
  link.click();
}

function answerQuiz(type) {
  document.querySelector("[data-quiz-result]").textContent = quizResults[type];
}

function updateCountdown() {
  const now = new Date();
  const target = new Date(now);
  target.setDate(now.getDate() + ((5 - now.getDay() + 7) % 7 || 7));
  target.setHours(21, 0, 0, 0);
  const diff = Math.max(0, target - now);
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  const slots = document.querySelectorAll("[data-countdown] span");
  slots[0].textContent = String(hours).padStart(2, "0");
  slots[1].textContent = String(minutes).padStart(2, "0");
  slots[2].textContent = String(seconds).padStart(2, "0");
}

function partyMode() {
  const flash = document.createElement("div");
  flash.className = "party-mode-flash";
  flash.innerHTML = "<span>Modo Festa</span>";
  document.body.append(flash);

  for (let i = 0; i < 34; i += 1) {
    const piece = document.createElement("i");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.animationDelay = `${Math.random() * .55}s`;
    piece.style.transform = `rotate(${Math.random() * 180}deg)`;
    document.body.append(piece);
    setTimeout(() => piece.remove(), 2400);
  }

  setTimeout(() => flash.remove(), 1900);
}

document.querySelector("[data-generate-phrase]").addEventListener("click", generatePhrase);
document.querySelector("[data-copy-phrase]").addEventListener("click", () => {
  copyText(phraseOutput.textContent.replaceAll('"', ""), copyStatus);
});
document.querySelector("[data-spin-wheel]").addEventListener("click", spinWheel);
document.querySelector("[data-render-poster]").addEventListener("click", renderPoster);
document.querySelector("[data-download-poster]").addEventListener("click", downloadPoster);
document.querySelector("[data-party-mode]").addEventListener("click", partyMode);
document.querySelector("[data-quiz-options]").addEventListener("click", (event) => {
  const button = event.target.closest("[data-quiz]");
  if (button) answerQuiz(button.dataset.quiz);
});

stickerGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-sticker]");
  if (!button) return;
  copyText(button.dataset.sticker, document.querySelector(".stickers-panel .lab-note"));
});

document.querySelectorAll("[data-poster-title], [data-poster-place], [data-poster-mood]").forEach((input) => {
  input.addEventListener("input", renderPoster);
});

renderStickers();
renderPoster();
updateCountdown();
setInterval(updateCountdown, 1000);
