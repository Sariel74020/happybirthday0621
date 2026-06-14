document.addEventListener("DOMContentLoaded", () => {
  initLoading();
  initCountdown();
  initMap();
  initTimeline();
  initScrollAnimations();
  initNav();
  initGlobalAudio();
});

// ===== Loading =====
function initLoading() {
  window.addEventListener("load", () => {
    setTimeout(() => {
      document.getElementById("loading-screen").classList.add("hidden");
    }, 1500);
  });
}

// ===== Countdown =====
function initCountdown() {
  function update() {
    const now = new Date();
    const year = now.getFullYear();
    const month = parseInt(SITE_CONFIG.birthday.split("-")[0]) - 1;
    const day = parseInt(SITE_CONFIG.birthday.split("-")[1]);

    let target = new Date(year, month, day);
    if (now > new Date(year, month, day + 1)) {
      target = new Date(year + 1, month, day);
    }

    const diff = target - now;

    if (diff <= 0 && diff > -86400000) {
      document.querySelector(".countdown-label").textContent =
        "happy birthday";
      document.getElementById("cd-days").textContent = "00";
      document.getElementById("cd-hours").textContent = "00";
      document.getElementById("cd-mins").textContent = "00";
      document.getElementById("cd-secs").textContent = "00";
      document.querySelector(".countdown-label").textContent =
        "✨ today is the day ✨";
      return;
    }

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    document.getElementById("cd-days").textContent = String(days).padStart(2, "0");
    document.getElementById("cd-hours").textContent = String(hours).padStart(2, "0");
    document.getElementById("cd-mins").textContent = String(mins).padStart(2, "0");
    document.getElementById("cd-secs").textContent = String(secs).padStart(2, "0");
  }

  update();
  setInterval(update, 1000);
}

// ===== Map =====
let map;

function initMap() {
  map = L.map("map", {
    center: [35.5, 108],
    zoom: 4,
    minZoom: 4,
    maxZoom: 12,
    zoomControl: true,
    attributionControl: false,
  });

  L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png",
    { subdomains: "abcd", maxZoom: 19 }
  ).addTo(map);

  L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png",
    { subdomains: "abcd", maxZoom: 19, opacity: 0.4 }
  ).addTo(map);

  CITIES.forEach((city) => {
    const markerHtml = `
      <div class="city-marker ${city.upcoming ? "upcoming" : ""}">
        <div class="marker-pulse"></div>
        <div class="marker-dot"></div>
        <div class="marker-label">${city.fullName}</div>
      </div>
    `;

    const icon = L.divIcon({
      html: markerHtml,
      className: "",
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    const marker = L.marker([city.lat, city.lng], { icon }).addTo(map);
    marker.on("click", () => openCityModal(city));
  });

  updateMapStats();
}

function updateMapStats() {
  const visited = CITIES.filter((c) => !c.upcoming).length;
  const provinces = new Set(CITIES.filter((c) => !c.upcoming).map((c) => c.province)).size;
  document.getElementById("stat-cities").textContent = visited;
  document.getElementById("stat-provinces").textContent = provinces;
}

// ===== Timeline =====
function initTimeline() {
  const container = document.getElementById("timeline-list");
  CITIES.forEach((city) => {
    const item = document.createElement("div");
    item.className = `timeline-item ${city.upcoming ? "upcoming" : ""}`;
    item.innerHTML = `
      <div class="timeline-dot"></div>
      <div class="timeline-content">
        <span class="timeline-order">${String(city.order).padStart(2, "0")}</span>
        <div class="timeline-city">${city.fullName}</div>
        <div class="timeline-date">${city.date}</div>
        <div class="timeline-poem">${city.poem}</div>
      </div>
    `;
    item.addEventListener("click", () => openCityModal(city));
    container.appendChild(item);
  });
}

// ===== City Modal =====
let currentAudio = null;

function openCityModal(city) {
  const overlay = document.getElementById("city-modal");
  const modal = overlay.querySelector(".modal");

  modal.querySelector(".modal-city-name").textContent = city.fullName;
  modal.querySelector(".modal-city-date").textContent = city.date;
  modal.querySelector(".modal-memory").textContent = city.memory;

  // Poetry with falling text
  const poetryText = modal.querySelector(".poetry-text");
  const poetryAuthor = modal.querySelector(".poetry-author");
  poetryText.innerHTML = "";
  poetryAuthor.textContent = "";

  setTimeout(() => {
    animateFallingText(poetryText, city.poem);
    setTimeout(() => {
      poetryAuthor.textContent = "— " + city.poemAuthor;
      poetryAuthor.style.animation = "fadeIn 0.8s ease forwards";
    }, city.poem.length * 80 + 300);
  }, 400);

  // Photos
  buildPhotoCarousel(modal, city);

  // Audio info
  modal.querySelector(".audio-title").textContent = city.fullName + " · ambient";

  overlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCityModal() {
  const overlay = document.getElementById("city-modal");
  overlay.classList.remove("active");
  document.body.style.overflow = "";

  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
}

function animateFallingText(container, text) {
  container.innerHTML = "";
  const chars = text.split("");
  chars.forEach((char, i) => {
    const span = document.createElement("span");
    span.className = "falling-char";
    span.textContent = char === " " ? " " : char;
    span.style.animationDelay = i * 0.07 + "s";
    container.appendChild(span);
  });
}

// ===== Photo Carousel =====
function buildPhotoCarousel(modal, city) {
  const track = modal.querySelector(".photo-track");
  const navDots = modal.querySelector(".photo-nav");
  track.innerHTML = "";
  navDots.innerHTML = "";

  const photos =
    city.photos && city.photos.length > 0
      ? city.photos
      : [null, null, null];

  photos.forEach((photo, i) => {
    const slide = document.createElement("div");
    slide.className = "photo-slide";
    if (photo) {
      slide.style.backgroundImage = `url('${photo}')`;
    } else {
      slide.innerHTML = `<span class="photo-placeholder">将照片放入 photos/ 文件夹<br>${city.id}-${i + 1}.jpg</span>`;
    }
    track.appendChild(slide);

    const dot = document.createElement("button");
    dot.className = "photo-nav-dot" + (i === 0 ? " active" : "");
    dot.addEventListener("click", () => goToSlide(track, navDots, i));
    navDots.appendChild(dot);
  });

  track.dataset.current = "0";
}

function goToSlide(track, navDots, index) {
  track.style.transform = `translateX(-${index * 100}%)`;
  track.dataset.current = index;
  navDots.querySelectorAll(".photo-nav-dot").forEach((d, i) => {
    d.classList.toggle("active", i === index);
  });
}

function nextSlide() {
  const modal = document.querySelector(".modal");
  const track = modal.querySelector(".photo-track");
  const navDots = modal.querySelector(".photo-nav");
  const total = track.children.length;
  const current = parseInt(track.dataset.current || 0);
  goToSlide(track, navDots, (current + 1) % total);
}

function prevSlide() {
  const modal = document.querySelector(".modal");
  const track = modal.querySelector(".photo-track");
  const navDots = modal.querySelector(".photo-nav");
  const total = track.children.length;
  const current = parseInt(track.dataset.current || 0);
  goToSlide(track, navDots, (current - 1 + total) % total);
}

// ===== Scroll Animations =====
function initScrollAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        }
      });
    },
    { threshold: 0.15 }
  );

  document.querySelectorAll(".fade-in-section, .timeline-item, .birthday-message, .birthday-sub").forEach((el) => {
    observer.observe(el);
  });
}

// ===== Navigation =====
function initNav() {
  const nav = document.querySelector("nav");
  window.addEventListener("scroll", () => {
    nav.classList.toggle("scrolled", window.scrollY > 80);
  });

  // Modal close
  document.getElementById("city-modal").addEventListener("click", (e) => {
    if (e.target.classList.contains("modal-overlay")) closeCityModal();
  });
  document.querySelector(".modal-close").addEventListener("click", closeCityModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCityModal();
  });
}

// ===== Global Audio =====
let globalAudio = null;
let isPlaying = false;

function initGlobalAudio() {
  const btn = document.querySelector(".global-audio-btn");
  const bars = btn.querySelector(".audio-bars");

  btn.addEventListener("click", () => {
    if (!globalAudio) {
      globalAudio = new Audio();
      globalAudio.loop = true;
      globalAudio.volume = 0.3;
      globalAudio.src = "music/default.mp3";
    }

    if (isPlaying) {
      globalAudio.pause();
      bars.classList.remove("playing");
    } else {
      globalAudio.play().catch(() => {});
      bars.classList.add("playing");
    }
    isPlaying = !isPlaying;
  });
}

// ===== Smooth scroll for nav links =====
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const target = document.querySelector(link.getAttribute("href"));
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});
