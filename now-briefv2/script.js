const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
});

const BRIEF_STORAGE_KEY = "now-brief-texte-v1";

function loadBriefText() {
  try {
    return localStorage.getItem(BRIEF_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function saveBriefText(value) {
  try {
    localStorage.setItem(BRIEF_STORAGE_KEY, value);
  } catch {
    // ignore stockage indisponible
  }
}

function getSeasonFromMonth(monthIndex) {
  if (monthIndex === 11 || monthIndex <= 1) return "winter";
  if (monthIndex >= 2 && monthIndex <= 4) return "spring";
  if (monthIndex >= 5 && monthIndex <= 7) return "summer";
  return "autumn";
}

function categorizeWeatherCode(code) {
  if (code == null) return "unknown";
  if ([0, 1].includes(code)) return "clear";
  if ([2, 3].includes(code)) return "clouds";
  if (code >= 45 && code <= 48) return "fog";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code >= 71 && code <= 77) return "snow";
  if (code >= 95) return "storm";
  return "unknown";
}

function updateDynamicBackground(weatherCode) {
  const now = new Date();
  const hour = now.getHours();
  const monthIndex = now.getMonth();
  const season = getSeasonFromMonth(monthIndex);
  const weatherCategory = categorizeWeatherCode(weatherCode);

  let url = "";

  const isNight = hour < 6 || hour >= 21;
  const isMorning = hour >= 6 && hour < 11;
  const isEvening = hour >= 17 && hour < 21;

  if (weatherCategory === "snow") {
    url =
      "https://images.unsplash.com/photo-1516466723877-e4ec1d736c8a?auto=format&fit=crop&w=1600&q=80";
  } else if (weatherCategory === "rain" || weatherCategory === "storm") {
    url =
      "https://images.unsplash.com/photo-1504386106331-3e4e71712b38?auto=format&fit=crop&w=1600&q=80";
  } else if (weatherCategory === "fog") {
    url =
      "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1600&q=80";
  } else if (isNight) {
    url =
      "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1600&q=80";
  } else if (season === "summer" && (weatherCategory === "clear" || weatherCategory === "clouds")) {
    url =
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80";
  } else if (season === "autumn") {
    url =
      "https://images.unsplash.com/photo-1501973801540-537f08ccae7b?auto=format&fit=crop&w=1600&q=80";
  } else if (season === "spring") {
    url =
      "https://images.unsplash.com/photo-1529257439022-786a5feddf46?auto=format&fit=crop&w=1600&q=80";
  } else {
    url =
      "https://images.unsplash.com/photo-1500534314211-0a24cd03f2c0?auto=format&fit=crop&w=1600&q=80";
  }

  document.documentElement.style.setProperty("--dynamic-bg", `url("${url}")`);
}

function updateClock() {
  const now = new Date();
  const timeStr = timeFormatter.format(now);
  const dateStr = dateFormatter.format(now);

  const headerTime = document.getElementById("header-time");
  const headerDate = document.getElementById("header-date");
  const nowTime = document.getElementById("now-time");
  const nowDate = document.getElementById("now-date");
  const nowWeekday = document.getElementById("now-weekday");
  const briefDateTag = document.getElementById("brief-date-tag");

  const [weekday, day, month, year] = dateStr.split(" ");

  if (headerTime) headerTime.textContent = timeStr;
  if (headerDate) headerDate.textContent = `${day} ${month} ${year}`;
  if (nowTime) nowTime.textContent = timeStr;
  if (nowDate) nowDate.textContent = `${day} ${month} ${year}`;
  if (nowWeekday) nowWeekday.textContent = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  if (briefDateTag) briefDateTag.textContent = `Brief du ${day} ${month} ${year}`;
}

function mapWeatherCodeToDescription(code) {
  const mapping = {
    0: "Ciel dégagé",
    1: "Principalement dégagé",
    2: "Partiellement nuageux",
    3: "Couvert",
    45: "Brouillard",
    48: "Brouillard givrant",
    51: "Bruine légère",
    53: "Bruine modérée",
    55: "Bruine dense",
    61: "Pluie faible",
    63: "Pluie modérée",
    65: "Pluie forte",
    71: "Chute de neige légère",
    73: "Chute de neige modérée",
    75: "Chute de neige forte",
    95: "Orages",
    96: "Orages avec grêle légère",
    99: "Orages avec forte grêle",
  };
  return mapping[code] ?? "Conditions diverses";
}

async function fetchWeather() {
  const statusEl = document.getElementById("weather-status");
  const tempEl = document.getElementById("weather-temp-value");
  const descEl = document.getElementById("weather-desc");
  const windEl = document.getElementById("weather-wind");
  const locationEl = document.getElementById("weather-location");

  if (!navigator.geolocation) {
    if (statusEl) statusEl.textContent = "La géolocalisation n’est pas disponible dans ce navigateur.";
    return;
  }

  if (statusEl) statusEl.textContent = "Récupération de votre position…";

  const getPosition = () =>
    new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 5 * 60 * 1000,
      });
    });

  let position;
  try {
    position = await getPosition();
  } catch {
    if (statusEl) statusEl.textContent = "Position refusée ou indisponible. Utilisation d’un exemple de ville.";
    if (tempEl) tempEl.textContent = "21";
    if (descEl) descEl.textContent = "Ciel dégagé (exemple)";
    if (windEl) windEl.textContent = "10 km/h";
    if (locationEl) locationEl.textContent = "Exemple (Paris)";
    return;
  }

  const { latitude, longitude } = position.coords;

  if (statusEl) statusEl.textContent = "Récupération de la météo via Open‑Meteo…";

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", latitude.toString());
  url.searchParams.set("longitude", longitude.toString());
  url.searchParams.set("current_weather", "true");

  try {
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error("Réponse réseau non valide");
    const data = await res.json();
    const current = data.current_weather;

    if (!current) throw new Error("Données météo manquantes");

    if (tempEl) tempEl.textContent = Math.round(current.temperature).toString();
    if (descEl) descEl.textContent = mapWeatherCodeToDescription(current.weathercode);
    if (windEl) windEl.textContent = `${Math.round(current.windspeed)} km/h`;
    if (locationEl) locationEl.textContent = "Basé sur vos coordonnées approximatives";
    if (statusEl) statusEl.textContent = "Météo mise à jour.";

    updateDynamicBackground(current.weathercode);
  } catch (err) {
    console.error(err);
    if (statusEl) statusEl.textContent = "Impossible de récupérer la météo. Exemple affiché.";
    if (tempEl) tempEl.textContent = "19";
    if (descEl) descEl.textContent = "Partiellement nuageux (exemple)";
    if (windEl) windEl.textContent = "8 km/h";
    if (locationEl) locationEl.textContent = "Exemple (Lyon)";

    updateDynamicBackground(2);
  }
}

const AGENDA_STORAGE_KEY = "now-brief-agenda-v1";

function loadAgenda() {
  try {
    const raw = localStorage.getItem(AGENDA_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveAgenda(items) {
  try {
    localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // stockage indisponible (mode privé, etc.) → on ignore
  }
}

function renderAgenda() {
  const listEl = document.getElementById("agenda-list");
  if (!listEl) return;

  const items = loadAgenda();
  listEl.innerHTML = "";

  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "panel-status";
    li.textContent = "Aucun événement pour le moment. Ajoutez vos points clés de la journée.";
    listEl.appendChild(li);
    return;
  }

  items
    .slice()
    .sort((a, b) => {
      const monthA = parseInt(a.month ?? "99", 10);
      const monthB = parseInt(b.month ?? "99", 10);
      if (monthA !== monthB) return monthA - monthB;
      const dayA = parseInt(a.day ?? "99", 10);
      const dayB = parseInt(b.day ?? "99", 10);
      if (dayA !== dayB) return dayA - dayB;
      return (a.time || "").localeCompare(b.time || "");
    })
    .forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "agenda-item";

      const timeSpan = document.createElement("span");
      timeSpan.className = "agenda-time";
      const day = item.day ? String(item.day).padStart(2, "0") : null;
      const month = item.month ? String(item.month).padStart(2, "0") : null;
      const datePart = day && month ? `${day}/${month}` : "";
      const timePart = item.time || "";
      timeSpan.textContent = datePart || timePart ? `${datePart} ${timePart}`.trim() : "—";

      const textSpan = document.createElement("span");
      textSpan.className = "agenda-text";
      textSpan.textContent = item.text || "";

      const removeBtn = document.createElement("button");
      removeBtn.className = "agenda-remove-btn";
      removeBtn.type = "button";
      removeBtn.textContent = "Supprimer";
      removeBtn.addEventListener("click", () => {
        const updated = loadAgenda();
        updated.splice(index, 1);
        saveAgenda(updated);
        renderAgenda();
      });

      li.appendChild(timeSpan);
      li.appendChild(textSpan);
      li.appendChild(removeBtn);
      listEl.appendChild(li);
    });
}

function setupAgendaForm() {
  const form = document.getElementById("agenda-form");
  if (!form) return;

  const daySelect = document.getElementById("agenda-day");
  const monthSelect = document.getElementById("agenda-month");
  const timeInput = document.getElementById("agenda-time");
  const textInput = document.getElementById("agenda-text");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const day = daySelect.value.trim();
    const month = monthSelect.value.trim();
    const time = timeInput.value.trim();
    const text = textInput.value.trim();

    if (!text) return;
    if (!day || !month) return;

    const items = loadAgenda();
    items.push({ day, month, time, text });
    saveAgenda(items);
    renderAgenda();

    daySelect.value = "";
    monthSelect.value = "";
    textInput.value = "";
  });
}

function getDemoMarkets() {
  return [
    { name: "CAC 40", last: 7650.32, change: 0.42 },
    { name: "Euro Stoxx 50", last: 4920.18, change: -0.18 },
    { name: "S&P 500", last: 5178.91, change: 0.25 },
    { name: "Nasdaq 100", last: 18342.77, change: 0.73 },
    { name: "EUR / USD", last: 1.0872, change: -0.12 },
    { name: "BTC / USD", last: 68250, change: 1.34 },
  ];
}

function renderMarkets() {
  const body = document.getElementById("markets-body");
  const status = document.getElementById("markets-status");
  const lastUpdate = document.getElementById("markets-last-update");

  if (!body) return;

  const markets = getDemoMarkets();
  body.innerHTML = "";

  markets.forEach((m) => {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    nameTd.className = "market-name";
    nameTd.textContent = m.name;

    const lastTd = document.createElement("td");
    lastTd.className = "market-last";
    lastTd.textContent = typeof m.last === "number" ? m.last.toLocaleString("fr-FR") : m.last;

    const changeTd = document.createElement("td");
    changeTd.className = "market-change";
    const sign = m.change > 0 ? "+" : "";
    changeTd.textContent = `${sign}${m.change.toFixed(2)} %`;
    if (m.change > 0) changeTd.classList.add("positive");
    else if (m.change < 0) changeTd.classList.add("negative");

    tr.appendChild(nameTd);
    tr.appendChild(lastTd);
    tr.appendChild(changeTd);
    body.appendChild(tr);
  });

  if (status) status.textContent = "Données illustratives mises à jour côté client.";
  if (lastUpdate) {
    const now = new Date();
    lastUpdate.textContent = `Dernière mise à jour : ${timeFormatter.format(now)}`;
  }
}

function getDemoNews() {
  const now = new Date();
  const time = timeFormatter.format(now);
  return [
    {
      title: "Stratégie digitale : lancement d’une nouvelle campagne internationale",
      source: "Interne / Communication",
      time,
      summary:
        "Une campagne multi‑canale est lancée cette semaine pour renforcer la visibilité de nos innovations IA sur les marchés clés.",
    },
    {
      title: "Technologie : avancées majeures dans les assistants IA vocaux",
      source: "Veille Tech",
      time,
      summary:
        "Les assistants de nouvelle génération combinent synthèse vocale réaliste et compréhension contextuelle pour offrir des briefings ultra‑personnalisés.",
    },
    {
      title: "Business : croissance soutenue sur le segment premium",
      source: "Business / Marché",
      time,
      summary:
        "Le segment haut de gamme continue de surperformer avec une progression portée par l’écosystème services + hardware.",
    },
  ];
}

function renderNews() {
  const listEl = document.getElementById("news-list");
  const statusEl = document.getElementById("news-status");
  const lastUpdateEl = document.getElementById("news-last-update");
  if (!listEl) return;

  const newsItems = getDemoNews();
  listEl.innerHTML = "";

  if (newsItems.length === 0) {
    if (statusEl) statusEl.textContent = "Aucune actualité disponible pour le moment.";
    return;
  }

  newsItems.forEach((item) => {
    const wrapper = document.createElement("article");
    wrapper.className = "news-item";

    const titleEl = document.createElement("div");
    titleEl.className = "news-title";
    titleEl.textContent = item.title;

    const metaEl = document.createElement("div");
    metaEl.className = "news-meta";
    metaEl.textContent = `${item.source} · ${item.time}`;

    const summaryEl = document.createElement("div");
    summaryEl.className = "news-summary";
    summaryEl.textContent = item.summary;

    wrapper.appendChild(titleEl);
    wrapper.appendChild(metaEl);
    wrapper.appendChild(summaryEl);

    listEl.appendChild(wrapper);
  });

  if (statusEl) statusEl.textContent = "Actualités de démo chargées côté client.";
  if (lastUpdateEl) {
    const now = new Date();
    lastUpdateEl.textContent = `Dernière mise à jour : ${timeFormatter.format(now)}`;
  }
}

function speakBrief() {
  if (!("speechSynthesis" in window)) {
    alert("La synthèse vocale n’est pas supportée par ce navigateur.");
    return;
  }

  const synth = window.speechSynthesis;
  if (synth.speaking) {
    synth.cancel();
  }

  const textArea = document.getElementById("brief-text");
  const agendaItems = loadAgenda();

  const headerTime = document.getElementById("header-time")?.textContent || "";
  const headerDate = document.getElementById("header-date")?.textContent || "";

  const nowTime = document.getElementById("now-time")?.textContent || "";
  const nowDate = document.getElementById("now-date")?.textContent || "";
  const nowWeekday = document.getElementById("now-weekday")?.textContent || "";

  const weatherTemp = document.getElementById("weather-temp-value")?.textContent || "";
  const weatherDesc = document.getElementById("weather-desc")?.textContent || "";
  const weatherWind = document.getElementById("weather-wind")?.textContent || "";
  const weatherLocation = document.getElementById("weather-location")?.textContent || "";

  const marketsBody = document.getElementById("markets-body");
  const marketLines = [];
  if (marketsBody) {
    marketsBody.querySelectorAll("tr").forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length >= 3) {
        const name = cells[0].textContent?.trim() || "";
        const last = cells[1].textContent?.trim() || "";
        const change = cells[2].textContent?.trim() || "";
        marketLines.push(`${name}, ${last}, variation ${change}`);
      }
    });
  }

  const newsNodes = document.querySelectorAll("#news-list .news-item");
  const newsLines = [];
  newsNodes.forEach((node) => {
    const title = node.querySelector(".news-title")?.textContent?.trim() || "";
    const source = node.querySelector(".news-meta")?.textContent?.trim() || "";
    if (title) {
      newsLines.push(`${title} — ${source}`);
    }
  });

  let textParts = [];

  textParts.push(
    "Bonjour, ici votre assistant. Préparation du Now Brief personnalisé."
  );

  if (headerDate || headerTime) {
    textParts.push(`Nous sommes le ${headerDate}, il est ${headerTime}.`);
  } else if (nowDate || nowTime) {
    textParts.push(`Nous sommes le ${nowDate}, il est ${nowTime}.`);
  }

  if (textArea && textArea.value.trim()) {
    textParts.push("Section brief du jour :");
    textParts.push(textArea.value.trim());
  }

  if (nowWeekday || nowDate || nowTime) {
    textParts.push("Rappel du contexte temporel :");
    textParts.push(
      `Jour : ${nowWeekday || "—"}, date : ${nowDate || "—"}, heure : ${nowTime || "—"}.`
    );
  }

  if (weatherTemp || weatherDesc || weatherWind || weatherLocation) {
    textParts.push("Point météo :");
    textParts.push(
      `Température actuelle : ${weatherTemp || "--"} degrés. Conditions : ${
        weatherDesc || "—"
      }. Vent : ${weatherWind || "—"}. Localisation : ${weatherLocation || "—"}.`
    );
  }

  if (agendaItems.length > 0) {
    textParts.push("Agenda du jour :");
    for (const item of agendaItems) {
      const day = item.day ? String(item.day).padStart(2, "0") : null;
      const month = item.month ? String(item.month).padStart(2, "0") : null;
      let prefix = "";
      if (day && month && item.time) {
        prefix = `Le ${day} / ${month} à ${item.time} : `;
      } else if (day && month) {
        prefix = `Le ${day} / ${month} : `;
      } else if (item.time) {
        prefix = `${item.time} : `;
      }
      textParts.push(`${prefix}${item.text}`);
    }
  } else {
    textParts.push("Aucun événement n’est enregistré dans l’agenda pour le moment.");
  }

  if (marketLines.length > 0) {
    textParts.push("Synthèse rapide des marchés financiers :");
    marketLines.forEach((line) => textParts.push(line));
  }

  if (newsLines.length > 0) {
    textParts.push("Actualités avancées sélectionnées pour vous :");
    newsLines.forEach((line) => textParts.push(line));
  }

  if (textParts.length === 0) {
    textParts.push("Aucun contenu dans le brief pour le moment.");
  }

  const finalText = textParts.join("\n\n");

  const utterance = new SpeechSynthesisUtterance(finalText);
  utterance.lang = "fr-FR";
  utterance.rate = 1;
  utterance.pitch = 1;
  utterance.volume = 1;

  const availableVoices = synth.getVoices();
  const frenchVoices = availableVoices.filter((v) => /fr/i.test(v.lang));

  if (frenchVoices.length > 0) {
    let selectedVoice = frenchVoices.find((v) =>
      /(Google|Microsoft|Neural|Natural)/i.test(v.name || "")
    );
    if (!selectedVoice) {
      selectedVoice = frenchVoices[0];
    }
    utterance.voice = selectedVoice;
  }

  synth.speak(utterance);
}

function setupReadBriefButton() {
  const btn = document.getElementById("read-brief-btn");
  if (!btn) return;
  btn.addEventListener("click", speakBrief);
}

function setupStopBriefButton() {
  const btn = document.getElementById("stop-brief-btn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
  });
}

function setupBriefPersistence() {
  const textArea = document.getElementById("brief-text");
  if (!textArea) return;

  const stored = loadBriefText();
  if (stored && stored.trim()) {
    textArea.value = stored;
  } else if (!textArea.value.trim()) {
    textArea.value = "Choses à faire ce jour :\n- ";
  }

  textArea.addEventListener("input", () => {
    saveBriefText(textArea.value);
  });
}

function setupWeatherRefresh() {
  const btn = document.getElementById("refresh-weather-btn");
  if (!btn) return;
  btn.addEventListener("click", fetchWeather);
}

function initNowBrief() {
  updateClock();
  setInterval(updateClock, 1000 * 30);

  updateDynamicBackground(null);

  fetchWeather();
  setupWeatherRefresh();

  renderAgenda();
  setupAgendaForm();

  renderMarkets();

  renderNews();

  setupReadBriefButton();
  setupStopBriefButton();
  setupBriefPersistence();
}

document.addEventListener("DOMContentLoaded", initNowBrief);

