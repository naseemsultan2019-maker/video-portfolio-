// Category order and the colour each one uses on the timeline, filters, and cards.
// A category in videos.json that is not listed here still works and gets a neutral colour.
const CATEGORIES = [
  { name: "Product Reels & Ads", color: "#5b8def" },
  { name: "Brand & Culture Films", color: "#a77bf3" },
  { name: "Training & Explainers", color: "#43b98a" },
  { name: "Trailers & Cinematic", color: "#e3a03a" },
  { name: "AI Twins & Talking Avatars", color: "#3cc3c9" },
  { name: "Claymation & Stylized", color: "#ef8a4f" },
  { name: "Occasion Films", color: "#e16d8a" },
];
const NEUTRAL = "#9a9ca0";
const FPS = 24;
const PX_PER_SECOND = 30;

const filters = document.querySelector("#filters");
const grid = document.querySelector("#grid");
const status = document.querySelector("#work-status");
const player = document.querySelector("#player");
const playerFrame = document.querySelector("#player-frame");
const playerTitle = document.querySelector("#player-title");
const playerRole = document.querySelector("#player-role");
const playerDesc = document.querySelector("#player-desc");
const playerTools = document.querySelector("#player-tools");
const playerOpen = document.querySelector("#player-open");
const playerClose = document.querySelector("#player-close");
const showreelButton = document.querySelector("#play-showreel");
const timeline = document.querySelector("#timeline");
const tlScroll = document.querySelector("#tl-scroll");
const tlTrack = document.querySelector("#tl-track");
const tlRuler = document.querySelector("#tl-ruler");
const tlTime = document.querySelector("#tl-time");
const tlClip = document.querySelector("#tl-clip");

let videos = [];
let activeCategory = "All";
const dragState = { active: false, moved: false, startX: 0, startScroll: 0 };

playerClose.addEventListener("click", () => closePlayer());
player.addEventListener("click", (event) => {
  if (event.target === player) closePlayer();
});
player.addEventListener("close", () => {
  playerFrame.replaceChildren();
});

try {
  const response = await fetch(new URL("videos.json", import.meta.url));
  if (!response.ok) throw new Error(`videos.json returned ${response.status}`);
  const data = await response.json();
  if (!data || !Array.isArray(data.videos)) throw new Error("videos.json needs a videos array");
  videos = data.videos.filter((video) => video && typeof video.title === "string" && video.placeholder !== true);
  applyContact(data.contact);
  setupShowreel();
  renderTimeline();
  renderFilters();
  renderGrid();
} catch (error) {
  console.error(error);
  timeline.hidden = true;
  showLoadError();
}

function showLoadError() {
  const note = document.createElement("p");
  note.className = "empty";
  note.textContent = "The work list did not load. Serve this folder with a local web server so videos.json can be fetched.";
  grid.replaceChildren(note);
}

function roleColor(category) {
  const found = CATEGORIES.find((item) => item.name === category);
  return found ? found.color : NEUTRAL;
}

function isVertical(video) {
  return video.orientation === "vertical";
}

function ratio(video) {
  return isVertical(video) ? 9 / 16 : 16 / 9;
}

/* Contact */

function applyContact(contact) {
  if (!contact) return;
  const email = document.querySelector("#contact-email");
  if (email && contact.email) {
    email.textContent = contact.email;
    email.href = `mailto:${contact.email}`;
  }
  const phone = document.querySelector("#contact-phone");
  if (phone && contact.phone) {
    phone.textContent = contact.phone;
    phone.href = `tel:${String(contact.phone).replace(/\s+/g, "")}`;
  }
  const xLink = document.querySelector("#contact-x");
  if (xLink && safeUrl(contact.x)) {
    xLink.href = safeUrl(contact.x);
    xLink.textContent = contact.xHandle ? `X: ${contact.xHandle}` : "X";
  }
  setOptionalLink("#contact-upwork", contact.upwork, "Upwork");
  setOptionalLink("#contact-linkedin", contact.linkedin, "LinkedIn");
}

function setOptionalLink(selector, url, label) {
  const node = document.querySelector(selector);
  if (!node) return;
  const item = node.closest("li");
  const href = safeUrl(url);
  if (!href) {
    node.hidden = true;
    if (item) item.hidden = true;
    node.removeAttribute("href");
    return;
  }
  node.hidden = false;
  if (item) item.hidden = false;
  node.href = href;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  node.textContent = label;
}

/* Showreel */

function setupShowreel() {
  const video = videos.find((item) => item.showreel);
  if (!video) return;
  showreelButton.hidden = false;
  showreelButton.addEventListener("click", () => openPlayer(video));
}

/* Hero timeline */

function renderTimeline() {
  if (!videos.length) {
    timeline.hidden = true;
    return;
  }
  tlTrack.replaceChildren();
  videos.forEach((video, index) => {
    const item = document.createElement("li");
    item.className = "clip";
    item.style.setProperty("--role", roleColor(video.category));
    item.style.setProperty("--ratio", String(ratio(video)));

    const button = document.createElement("button");
    button.type = "button";
    button.className = "clip-button";
    button.setAttribute("aria-label", `Play ${video.title}`);
    button.addEventListener("click", (event) => {
      if (dragState.moved) {
        event.preventDefault();
        return;
      }
      openPlayer(video);
    });

    const name = document.createElement("span");
    name.className = "clip-name";
    name.textContent = video.title;
    const frame = document.createElement("span");
    frame.className = "clip-frame";
    fillPoster(frame, video, { eager: index < 8, compact: true });
    button.append(name, frame);
    item.append(button);
    tlTrack.append(item);
  });

  layoutTimeline();
  window.addEventListener("resize", debounce(layoutTimeline, 120));
  tlScroll.addEventListener("scroll", () => requestAnimationFrame(updatePlayhead), { passive: true });
  enableDragScrub();
}

function headOffset() {
  return parseFloat(getComputedStyle(timeline).getPropertyValue("--head")) || 0;
}

function layoutTimeline() {
  const width = tlScroll.clientWidth;
  // Park the playhead on the page's left content edge so the timeline lines up with the text above it.
  const anchor = document.querySelector(".hero .wrap");
  const edge = anchor ? anchor.getBoundingClientRect().left - tlScroll.getBoundingClientRect().left : 16;
  const head = Math.round(Math.max(16, edge));
  timeline.style.setProperty("--head", `${head}px`);
  timeline.style.setProperty("--tail", `${width - head}px`);
  renderRuler();
  updatePlayhead();
}

function renderRuler() {
  tlRuler.replaceChildren();
  const total = tlTrack.scrollWidth;
  tlRuler.style.width = `${total}px`;
  const head = headOffset();
  const stepSeconds = 4;
  for (let seconds = 0; head + seconds * PX_PER_SECOND < total; seconds += stepSeconds) {
    const mark = document.createElement("span");
    mark.className = "tl-mark";
    mark.style.left = `${head + seconds * PX_PER_SECOND}px`;
    mark.textContent = timecode(seconds * FPS);
    tlRuler.append(mark);
  }
}

function updatePlayhead() {
  const frames = Math.max(0, Math.round((tlScroll.scrollLeft / PX_PER_SECOND) * FPS));
  tlTime.textContent = timecode(frames);
  const head = tlScroll.getBoundingClientRect().left + headOffset();
  let current = "";
  for (const clip of tlTrack.children) {
    const box = clip.getBoundingClientRect();
    if (box.left <= head + 2 && box.right >= head - 2) {
      current = clip.querySelector(".clip-name").textContent;
      break;
    }
  }
  tlClip.textContent = current;
}

function enableDragScrub() {
  tlScroll.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    dragState.active = true;
    dragState.moved = false;
    dragState.startX = event.clientX;
    dragState.startScroll = tlScroll.scrollLeft;
  });
  window.addEventListener("pointermove", (event) => {
    if (!dragState.active) return;
    const delta = event.clientX - dragState.startX;
    if (!dragState.moved && Math.abs(delta) > 4) {
      dragState.moved = true;
      timeline.classList.add("is-dragging");
    }
    if (dragState.moved) tlScroll.scrollLeft = dragState.startScroll - delta;
  });
  window.addEventListener("pointerup", () => {
    if (!dragState.active) return;
    dragState.active = false;
    timeline.classList.remove("is-dragging");
    setTimeout(() => { dragState.moved = false; }, 0);
  });
}

function timecode(totalFrames) {
  const frames = totalFrames % FPS;
  const totalSeconds = Math.floor(totalFrames / FPS);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  return [hours, minutes, seconds, frames].map((n) => String(n).padStart(2, "0")).join(":");
}

/* Filters and grid */

function categoryList() {
  const present = CATEGORIES.map((item) => item.name).filter((name) => videos.some((video) => video.category === name));
  const extras = [];
  for (const video of videos) {
    const category = video.category;
    if (category && !present.includes(category) && !extras.includes(category)) extras.push(category);
  }
  return ["All", ...present, ...extras];
}

function renderFilters() {
  filters.replaceChildren();
  for (const category of categoryList()) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter";
    if (category !== "All") {
      const swatch = document.createElement("span");
      swatch.className = "swatch";
      swatch.style.setProperty("--role", roleColor(category));
      swatch.setAttribute("aria-hidden", "true");
      button.append(swatch);
    }
    button.append(document.createTextNode(category === "All" ? "All work" : category));
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = String(category === "All"
      ? videos.length
      : videos.filter((video) => video.category === category).length);
    button.append(count);
    button.setAttribute("aria-pressed", category === activeCategory ? "true" : "false");
    button.addEventListener("click", () => {
      activeCategory = category;
      for (const other of filters.querySelectorAll("button")) {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      }
      renderGrid();
    });
    filters.append(button);
  }
}

function renderGrid() {
  const visible = videos.filter((video) => activeCategory === "All" || video.category === activeCategory);
  const noun = visible.length === 1 ? "piece" : "pieces";
  const label = activeCategory === "All" ? "all work" : activeCategory;
  status.textContent = `Showing ${visible.length} ${noun} in ${label}`;
  grid.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Nothing in this category yet. Add a video in videos.json.";
    grid.append(empty);
    return;
  }
  for (const video of visible) grid.append(createCard(video));
}

function createCard(video) {
  const card = document.createElement("article");
  card.className = `card ${isVertical(video) ? "is-vertical" : "is-horizontal"}`;
  card.style.setProperty("--role", roleColor(video.category));
  card.style.setProperty("--ratio", String(ratio(video)));

  const button = document.createElement("button");
  button.type = "button";
  button.className = "card-media";
  button.setAttribute("aria-label", `Play ${video.title}`);
  button.addEventListener("click", () => openPlayer(video));
  fillPoster(button, video);
  const play = document.createElement("span");
  play.className = "play";
  play.setAttribute("aria-hidden", "true");
  play.append(playIcon());
  button.append(play);

  const body = document.createElement("div");
  body.className = "card-body";
  const title = document.createElement("h3");
  title.textContent = video.title;
  const role = document.createElement("p");
  role.className = "role-tag";
  role.textContent = video.category || "Work";
  const description = document.createElement("p");
  description.className = "description";
  description.textContent = video.description || "";
  body.append(title, role, description);

  card.append(button, body);
  return card;
}

/* Posters */

function fillPoster(container, video, options = {}) {
  const src = posterSrc(video);
  if (src) {
    const image = document.createElement("img");
    image.alt = "";
    image.src = src;
    image.decoding = "async";
    if (!options.eager) image.loading = "lazy";
    image.addEventListener("error", () => {
      image.remove();
      container.prepend(titleCard(video, options));
    });
    container.append(image);
  } else {
    container.append(titleCard(video, options));
  }
}

// A designed cover for pieces that do not have a still yet.
function titleCard(video, options = {}) {
  const slate = document.createElement("span");
  slate.className = "slate";
  const format = document.createElement("span");
  format.className = "slate-format";
  format.textContent = isVertical(video) ? "9:16" : "16:9";
  slate.append(format);
  if (!options.compact) {
    const title = document.createElement("span");
    title.className = "slate-title";
    title.textContent = video.title;
    slate.append(title);
  }
  return slate;
}

function posterSrc(video) {
  const thumb = String(video.thumbnail || "").trim();
  if (!thumb) return "";
  if (/^(https?:)?\/\//i.test(thumb)) return safeUrl(thumb);
  if (/^[a-z0-9_./-]+$/i.test(thumb) && !thumb.includes("..")) return thumb;
  return "";
}

function playIcon() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("width", "16");
  icon.setAttribute("height", "16");
  icon.setAttribute("viewBox", "0 0 20 20");
  icon.setAttribute("fill", "currentColor");
  const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  polygon.setAttribute("points", "6,4 16,10 6,16");
  icon.append(polygon);
  return icon;
}

/* Player */

function openPlayer(video) {
  const film = filmPath(video.url);
  const src = film || embedSrc(video.url);
  const pageUrl = film || safeUrl(video.url);
  if (!src) {
    if (pageUrl) window.open(pageUrl, "_blank", "noopener");
    return;
  }
  const vertical = isVertical(video);
  player.classList.toggle("is-vertical", vertical);
  playerFrame.className = `player-frame ${vertical ? "is-vertical" : "is-horizontal"}`;
  const media = film ? filmPlayer(video, film) : embedPlayer(video, src);
  playerFrame.replaceChildren(media);

  playerTitle.textContent = video.title;
  playerRole.textContent = video.category || "Work";
  playerRole.style.setProperty("--role", roleColor(video.category));
  playerDesc.textContent = video.description || "";
  playerTools.replaceChildren();
  if (Array.isArray(video.tools)) {
    for (const tool of video.tools) {
      const item = document.createElement("li");
      item.textContent = String(tool);
      playerTools.append(item);
    }
  }
  playerTools.hidden = !playerTools.children.length;
  playerOpen.href = pageUrl || src;
  if (!player.open) player.showModal();
  if (film) media.play().catch(() => {}); // If the browser blocks it, the controls are there to press play.
}

function embedPlayer(video, src) {
  const iframe = document.createElement("iframe");
  iframe.src = src;
  iframe.title = video.title;
  iframe.allow = "autoplay; fullscreen; picture-in-picture";
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  return iframe;
}

function filmPlayer(video, film) {
  const media = document.createElement("video");
  media.src = film;
  media.poster = posterSrc(video);
  media.controls = true;
  media.playsInline = true;
  media.setAttribute("aria-label", video.title);
  return media;
}

function closePlayer() {
  if (player.open) player.close();
  playerFrame.replaceChildren();
}

// An MP4 kept in this repository, such as videos/lucky-13.mp4.
function filmPath(url) {
  const path = String(url || "").trim();
  return /^[a-z0-9_-][a-z0-9_./-]*\.mp4$/i.test(path) && !path.includes("..") ? path : "";
}

function embedSrc(url) {
  const safe = safeUrl(url);
  if (!safe) return "";
  let match = safe.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (match) return `https://drive.google.com/file/d/${match[1]}/preview`;
  match = safe.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([^&#]+)/i);
  if (match) return `https://drive.google.com/file/d/${decodeURIComponent(match[1])}/preview`;
  match = safe.match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/i);
  if (match) return `https://www.youtube.com/embed/${match[1]}?rel=0`;
  match = safe.match(/player\.vimeo\.com\/video\/(\d+)/i) || safe.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (match) return `https://player.vimeo.com/video/${match[1]}`;
  return "";
}

function safeUrl(url) {
  if (!url || typeof url !== "string") return "";
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
  } catch {
    return "";
  }
  return "";
}

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
