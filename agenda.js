const partyEvents = [
  {
    id: "baile-bigode",
    title: "Baile do Bigode",
    date: "2026-05-24",
    time: "21:30",
    location: "Coreto Municipal, Barcelos",
    mapQuery: "Coreto Municipal Barcelos Portugal",
    mood: "brutal",
    moodLabel: "brutal",
    emoji: "BAILE",
    interested: 248,
    description: "Concerto pimba, luzes de feira, rifas suspeitas e refroes para cantar com a mao no peito. O cartaz nao pede licenca."
  },
  {
    id: "arraial-tremoco",
    title: "Arraial do Tremoco",
    date: "2026-05-25",
    time: "20:00",
    location: "Jardim da Estrela, Lisboa",
    mapQuery: "Jardim da Estrela Lisboa Portugal",
    mood: "caos",
    moodLabel: "caos",
    emoji: "DJ",
    interested: 389,
    description: "Sardinha, altifalante a chiar, gente bonita e um DJ que mistura vira com funk sem pedir desculpa."
  },
  {
    id: "sao-joao-remix",
    title: "Sao Joao Remix",
    date: "2026-06-23",
    time: "22:00",
    location: "Ribeira do Porto",
    mapQuery: "Ribeira Porto Portugal",
    mood: "brutal",
    moodLabel: "brutal",
    emoji: "SJP",
    interested: 1204,
    description: "Martelinhos no ar, alho porro diplomatico e a ponte a ver tudo. A noite mais viral do norte."
  },
  {
    id: "after-sardinha",
    title: "After da Sardinha",
    date: "2026-06-13",
    time: "23:45",
    location: "Alfama, Lisboa",
    mapQuery: "Alfama Lisboa Portugal",
    mood: "policia",
    moodLabel: "policia",
    emoji: "AFTER",
    interested: 733,
    description: "Fado ao longe, bailarico ao perto e uma fila de pao com chourico que parece meet and greet."
  },
  {
    id: "bifana-sound-system",
    title: "Bifana Sound System",
    date: "2026-07-05",
    time: "19:30",
    location: "Praca do Giraldo, Evora",
    mapQuery: "Praca do Giraldo Evora Portugal",
    mood: "caos",
    moodLabel: "caos",
    emoji: "BIF",
    interested: 521,
    description: "Graves fortes, bifanas serias e coreografias que comecam em brincadeira e acabam no TikTok."
  },
  {
    id: "festa-morta-viva",
    title: "Festa Morta-Viva",
    date: "2026-05-30",
    time: "18:00",
    location: "Parque da Cidade, Coimbra",
    mapQuery: "Parque da Cidade Coimbra Portugal",
    mood: "morto",
    moodLabel: "morto",
    emoji: "LOW",
    interested: 87,
    description: "Comeca tranquila, acaba com o tio Fernando a pedir Tony Carreira. Baixa pressao, alto potencial."
  }
];

const defaultChat = {
  "baile-bigode": [
    { name: "Rita", message: "ja comecou ou ainda estao no teste do micro?" },
    { name: "Nando", message: "quem for que leve moedas para as farturas" },
    { name: "PimbaFan", message: "o palco esta absurdo ahah" }
  ],
  "arraial-tremoco": [
    { name: "Marta", message: "quem vai? estou a juntar grupo" },
    { name: "Ze", message: "esta cheio mas passa-se bem" },
    { name: "Ines", message: "mandem fotos do cartaz!" }
  ],
  "sao-joao-remix": [
    { name: "Diogo", message: "ribeira ja esta impossivel" },
    { name: "Bia", message: "after onde?" },
    { name: "Lopes", message: "tragam martelinho extra" }
  ],
  "after-sardinha": [
    { name: "Cris", message: "policia passou mas esta tudo fino" },
    { name: "To", message: "a fila das bifanas e patrimonio" }
  ],
  "bifana-sound-system": [
    { name: "Lara", message: "isto e rave ou tasca? sim." },
    { name: "Migas", message: "som brutal na praca" }
  ],
  "festa-morta-viva": [
    { name: "Joana", message: "esta morto mas fofo" },
    { name: "Rui", message: "quando entra o pimba isto acorda" }
  ]
};

const CHAT_KEY_PREFIX = "duarte-agenda-chat-";
const GOING_KEY_PREFIX = "duarte-agenda-going-";
const INTEREST_KEY = "duarte-agenda-interest";
const calendarTitle = document.querySelector("[data-calendar-title]");
const calendarGrid = document.querySelector("[data-calendar-grid]");
const partyList = document.querySelector("[data-party-list]");
const totalInterested = document.querySelector("[data-total-interested]");
const modal = document.querySelector("[data-event-modal]");
let currentDate = new Date();
let activeEvent = partyEvents[0];
let activeMood = "all";
let interestState = loadJson(INTEREST_KEY, {});

function loadJson(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function toDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function formatMonth(date) {
  return new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric" }).format(date);
}

function formatEventDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long", year: "numeric" }).format(new Date(year, month - 1, day));
}

function eventsForDate(dateKey) {
  return partyEvents.filter((event) => event.date === dateKey);
}

function eventInterest(event) {
  return event.interested + (Number(interestState[event.id]) || 0);
}

function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);
  const todayKey = toDateKey(new Date());

  calendarTitle.textContent = formatMonth(currentDate);

  calendarGrid.innerHTML = Array.from({ length: 42 }, (_, index) => {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + index);
    const dateKey = toDateKey(day);
    const dayEvents = eventsForDate(dateKey);
    const classes = [
      "calendar-day",
      day.getMonth() !== month ? "is-outside" : "",
      dateKey === todayKey ? "is-today" : "",
      dayEvents.length ? "has-events" : ""
    ].filter(Boolean).join(" ");

    const eventChips = dayEvents.map((event) => `
      <span class="calendar-event-chip">${escapeHtml(event.emoji)} ${escapeHtml(event.title)}</span>
    `).join("");

    return `
      <button type="button" class="${classes}" data-date="${dateKey}" ${dayEvents[0] ? `data-event-id="${dayEvents[0].id}"` : ""}>
        <span class="calendar-number">${day.getDate()}</span>
        <span class="calendar-events">${eventChips}</span>
      </button>
    `;
  }).join("");

  calendarGrid.querySelectorAll("[data-event-id]").forEach((button) => {
    button.addEventListener("click", () => openEvent(button.dataset.eventId));
  });
}

function renderPartyList() {
  const filteredEvents = partyEvents
    .filter((event) => activeMood === "all" || event.mood === activeMood)
    .sort((a, b) => eventInterest(b) - eventInterest(a));

  partyList.innerHTML = filteredEvents.map((event) => `
    <button type="button" class="party-card" data-event-id="${event.id}">
      <div class="party-card-meta">
        <span>${escapeHtml(event.moodLabel)}</span>
        <span>${formatEventDate(event.date)}</span>
        <span>${eventInterest(event)} vao</span>
      </div>
      <h3>${escapeHtml(event.emoji)} ${escapeHtml(event.title)}</h3>
      <p>${escapeHtml(event.location)} · ${event.time}</p>
    </button>
  `).join("");

  partyList.querySelectorAll("[data-event-id]").forEach((button) => {
    button.addEventListener("click", () => openEvent(button.dataset.eventId));
  });
}

function updateTotalInterested() {
  const total = partyEvents.reduce((sum, event) => sum + eventInterest(event), 0);
  totalInterested.textContent = total.toLocaleString("pt-PT");
}

function loadChat(eventId) {
  const saved = loadJson(`${CHAT_KEY_PREFIX}${eventId}`, null);
  return Array.isArray(saved) ? saved : (defaultChat[eventId] || []);
}

function saveChat(eventId, messages) {
  saveJson(`${CHAT_KEY_PREFIX}${eventId}`, messages.slice(-60));
}

function renderChat(event) {
  const chatBox = modal.querySelector("[data-chat-messages]");
  const messages = loadChat(event.id);
  chatBox.innerHTML = messages.map((message) => `
    <div class="chat-message">
      <strong>${escapeHtml(message.name || "Anonimo")}</strong>
      <p>${escapeHtml(message.message)}</p>
    </div>
  `).join("");
  chatBox.scrollTop = chatBox.scrollHeight;
}

function userIsGoing(eventId) {
  return localStorage.getItem(`${GOING_KEY_PREFIX}${eventId}`) === "yes";
}

function openEvent(eventId) {
  const event = partyEvents.find((item) => item.id === eventId);
  if (!event) return;

  activeEvent = event;
  const poster = modal.querySelector("[data-event-poster]");
  poster.className = `event-poster mood-${event.mood}`;
  modal.querySelector("[data-event-title]").textContent = event.title;
  modal.querySelector("[data-event-location]").textContent = event.location;
  modal.querySelector("[data-event-mood]").textContent = event.moodLabel;
  modal.querySelector("[data-event-date]").textContent = formatEventDate(event.date);
  modal.querySelector("[data-event-time]").textContent = event.time;
  modal.querySelector("[data-event-count]").textContent = `${eventInterest(event)} vao`;
  modal.querySelector("[data-event-description]").textContent = event.description;
  modal.querySelector("[data-chat-title]").textContent = event.title;

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.mapQuery)}`;
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(event.mapQuery)}&output=embed`;
  modal.querySelector("[data-maps-link]").href = mapsUrl;
  modal.querySelector("[data-map-frame]").src = embedUrl;

  const goingButton = modal.querySelector("[data-going-button]");
  goingButton.classList.toggle("is-going", userIsGoing(event.id));
  goingButton.textContent = userIsGoing(event.id) ? "Vou armado em fino" : "Quem vai";

  renderChat(event);
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("cart-open");
}

function closeEvent() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("cart-open");
  modal.querySelector("[data-map-frame]").src = "";
}

document.querySelector("[data-prev-month]").addEventListener("click", () => {
  currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  renderCalendar();
});

document.querySelector("[data-next-month]").addEventListener("click", () => {
  currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
  renderCalendar();
});

document.querySelector("[data-today]").addEventListener("click", () => {
  currentDate = new Date();
  renderCalendar();
});

document.querySelectorAll("[data-close-modal]").forEach((button) => {
  button.addEventListener("click", closeEvent);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal.classList.contains("is-open")) closeEvent();
});

document.querySelector("[data-going-button]").addEventListener("click", () => {
  const key = `${GOING_KEY_PREFIX}${activeEvent.id}`;
  const going = !userIsGoing(activeEvent.id);
  localStorage.setItem(key, going ? "yes" : "no");
  interestState[activeEvent.id] = Math.max(0, (Number(interestState[activeEvent.id]) || 0) + (going ? 1 : -1));
  saveJson(INTEREST_KEY, interestState);
  updateTotalInterested();
  renderPartyList();
  openEvent(activeEvent.id);
});

document.querySelector("[data-chat-form]").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = form.elements.name.value.trim() || "Anonimo";
  const message = form.elements.message.value.trim();
  if (!message) return;

  const messages = loadChat(activeEvent.id);
  messages.push({ name, message });
  saveChat(activeEvent.id, messages);
  form.elements.message.value = "";
  renderChat(activeEvent);
});

document.querySelector("[data-photo-input]").addEventListener("change", (event) => {
  const preview = document.querySelector("[data-photo-preview]");
  const files = Array.from(event.target.files).slice(0, 3);
  if (!files.length) return;

  preview.innerHTML = "";
  files.forEach((file) => {
    const image = document.createElement("img");
    image.alt = file.name;
    image.src = URL.createObjectURL(file);
    preview.appendChild(image);
  });
});

document.querySelector("[data-mood-filter]").addEventListener("click", (event) => {
  const button = event.target.closest("[data-mood]");
  if (!button) return;
  activeMood = button.dataset.mood;
  document.querySelectorAll("[data-mood-filter] button").forEach((item) => item.classList.toggle("active", item === button));
  renderPartyList();
});

renderCalendar();
renderPartyList();
updateTotalInterested();
