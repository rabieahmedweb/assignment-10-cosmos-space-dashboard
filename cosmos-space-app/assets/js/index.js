const NASA_API_KEY = "qdcHPNDFW6fzrrKwNchCkTm9Mbdg6bwcrdMWPgp6";

const APOD_URL = `https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}`;
const LAUNCHES_URL = "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";
const PLANETS_URL = "https://solar-system-opendata-proxy.vercel.app/api/planets";

const $ = (id) => document.getElementById(id);

async function getData(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

// ===== Show the sections =====
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    document.querySelectorAll(".app-section").forEach((section) => {
      section.classList.toggle("hidden", section.dataset.section !== link.dataset.section);
    });
    document.querySelectorAll(".nav-link").forEach((item) => {
      item.classList.toggle("bg-blue-500/10", item === link);
      item.classList.toggle("text-blue-400", item === link);
      item.classList.toggle("text-slate-300", item !== link);
    });
    $("sidebar").classList.remove("sidebar-open");
  });
});
$("sidebar-toggle").addEventListener("click", () => $("sidebar").classList.toggle("sidebar-open"));

// ===== 1) Today in Space =====
async function getApod(date) {
  $("apod-loading").classList.remove("hidden");
  $("apod-image").classList.add("hidden");
  $("apod-image-container").querySelector("iframe")?.remove();

  try {
    displayApod(await getData(date ? `${APOD_URL}&date=${date}` : APOD_URL));
  } catch (error) {
    console.error(error);
    $("apod-title").textContent = "Could not load the picture, please try again";
    $("apod-explanation").textContent = "";
    $("apod-copyright").textContent = "";
    $("apod-image").src = "./assets/images/placeholder.webp";
    $("apod-image").classList.remove("hidden");
  }
  $("apod-loading").classList.add("hidden");
}

function displayApod(apod) {
  $("apod-date").textContent = `Astronomy Picture of the Day - ${apod.date}`;
  $("apod-title").textContent = apod.title;
  $("apod-date-detail").lastChild.textContent = apod.date;
  $("apod-explanation").textContent = apod.explanation;
  $("apod-copyright").textContent = `© ${apod.copyright || "NASA"}`;
  $("apod-date-info").textContent = apod.date;
  $("apod-media-type").textContent = apod.media_type;
  $("apod-date-input").value = apod.date;
  $("apod-date-input").nextElementSibling.textContent = apod.date;

  if (apod.media_type === "image") {
    $("apod-image").src = apod.url;
    $("apod-image").classList.remove("hidden");
    $("apod-image-container").querySelector("button").onclick = () => window.open(apod.hdurl || apod.url);
  } else if (apod.url) {
    const video = document.createElement("iframe");
    video.className = "relative w-full h-full";
    video.src = apod.url;
    $("apod-image-container").append(video);
  }
}

$("apod-date-input").addEventListener("change", (event) => {
  event.target.nextElementSibling.textContent = event.target.value;
});
$("load-date-btn").addEventListener("click", () => getApod($("apod-date-input").value));
$("today-apod-btn").addEventListener("click", () => getApod());

// ===== 2) Launches =====
async function getLaunches() {
  try {
    const data = await getData(LAUNCHES_URL);
    const launches = data.results;
    const next = launches.find((launch) => new Date(launch.net) > new Date()) || launches[0];

    $("launches-count").textContent = `${launches.length} Launches`;
    $("launches-count-mobile").textContent = launches.length;
    displayFeaturedLaunch(next);
    $("launches-grid").innerHTML = launches
      .filter((launch) => launch !== next)
      .map(launchCard)
      .join("");
  } catch (error) {
    console.error(error);
    $("featured-launch").innerHTML = "Could not load the launches, please try again";
    $("launches-grid").innerHTML = "";
  }
}

function launchDetails(launch) {
  const date = new Date(launch.net);
  // Some launches only have a month or a year, not an exact day.
  const noDay = /month|quarter|half|year/i.test(launch.net_precision?.name);
  return {
    name: launch.name,
    status: launch.status.abbrev,
    provider: launch.launch_service_provider.name,
    rocket: launch.rocket.configuration.name,
    location: launch.pad.location.name,
    country: launch.pad.country?.name || "Unknown",
    description: launch.mission?.description || "No description available",
    image: launch.image?.image_url || "./assets/images/launch-placeholder.png",
    date: noDay ? "TBD" : date.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" }),
    time: noDay ? "TBD" : `${date.toLocaleTimeString("en-US", { timeStyle: "short", timeZone: "UTC" })} UTC`,
    days: noDay ? "TBD" : Math.max(0, Math.floor((date - new Date()) / 86400000)),
  };
}

function displayFeaturedLaunch(launch) {
  const info = launchDetails(launch);
  const box = $("featured-launch");
  const [, status] = box.querySelectorAll("span");
  const [provider, rocket] = box.querySelectorAll(".xl\\:flex-row span");
  const values = box.querySelectorAll(".grid.xl\\:grid-cols-2 p.font-semibold");

  status.textContent = info.status;
  box.querySelector("h3").textContent = info.name;
  provider.textContent = info.provider;
  rocket.textContent = info.rocket;
  box.querySelector("p.text-2xl").textContent = info.days;
  values[0].textContent = info.date;
  values[1].textContent = info.time;
  values[2].textContent = info.location;
  values[3].textContent = info.country;
  box.querySelector("p.leading-relaxed").textContent = info.description;

  const image = document.createElement("img");
  image.className = "absolute inset-0 w-full h-full object-cover";
  image.src = info.image;
  image.alt = info.name;
  box.querySelector(".text-9xl").parentElement.replaceChildren(image);
}

function launchCard(launch) {
  const info = launchDetails(launch);
  const color = { Go: "bg-green-500/90", TBC: "bg-yellow-500/90" }[info.status] || "bg-blue-500/90";
  return `
    <div class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group cursor-pointer">
      <div class="relative h-48 bg-slate-900/50 flex items-center justify-center">
        <img class="w-full h-full object-cover" src="${info.image}" alt="" />
        <div class="absolute top-3 right-3">
          <span class="px-3 py-1 ${color} text-white backdrop-blur-sm rounded-full text-xs font-semibold">${info.status}</span>
        </div>
      </div>
      <div class="p-5">
        <div class="mb-3">
          <h4 class="font-bold text-lg mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors">${info.name}</h4>
          <p class="text-sm text-slate-400 flex items-center gap-2"><i class="fas fa-building text-xs"></i>${info.provider}</p>
        </div>
        <div class="space-y-2 mb-4">
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-calendar text-slate-500 w-4"></i><span class="text-slate-300">${info.date}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-clock text-slate-500 w-4"></i><span class="text-slate-300">${info.time}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-rocket text-slate-500 w-4"></i><span class="text-slate-300">${info.rocket}</span></div>
          <div class="flex items-center gap-2 text-sm"><i class="fas fa-map-marker-alt text-slate-500 w-4"></i><span class="text-slate-300 line-clamp-1">${info.location}</span></div>
        </div>
        <div class="flex items-center gap-2 pt-4 border-t border-slate-700">
          <button class="flex-1 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors text-sm font-semibold">Details</button>
          <button class="px-3 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors"><i class="far fa-heart"></i></button>
        </div>
      </div>
    </div>`;
}

// ===== 3) Planets =====
const millionKm = (km) => `${(km / 1000000).toFixed(1)}M km`;

async function getPlanets() {
  try {
    const data = await getData(PLANETS_URL);
    const planets = data.bodies.sort((a, b) => a.semimajorAxis - b.semimajorAxis);
    const findPlanet = (id) => planets.find((planet) => planet.englishName.toLowerCase() === id);

    document.querySelectorAll(".planet-card").forEach((card) => {
      card.addEventListener("click", () => displayPlanet(findPlanet(card.dataset.planetId)));
    });
    displayPlanet(findPlanet("earth"));
    displayComparison(planets);
  } catch (error) {
    console.error(error);
    $("planet-detail-description").textContent = "Could not load the planets, please try again";
  }
}

function displayPlanet(planet) {
  $("planet-detail-image").src = `./assets/images/${planet.englishName.toLowerCase()}.png`;
  $("planet-detail-image").alt = planet.englishName;
  $("planet-detail-name").textContent = planet.englishName;
  $("planet-detail-description").textContent = planet.description;
  $("planet-distance").textContent = millionKm(planet.semimajorAxis);
  $("planet-radius").textContent = `${Math.round(planet.meanRadius).toLocaleString("en-US")} km`;
  $("planet-mass").innerHTML = `${planet.mass.massValue.toFixed(2)} × 10<sup>${planet.mass.massExponent}</sup> kg`;
  $("planet-density").textContent = `${planet.density.toFixed(2)} g/cm³`;
  $("planet-orbital-period").textContent = `${planet.sideralOrbit.toFixed(2)} days`;
  $("planet-rotation").textContent = `${Math.abs(planet.sideralRotation).toFixed(1)} hours`;
  $("planet-moons").textContent = planet.moons?.length || 0;
  $("planet-gravity").textContent = `${planet.gravity.toFixed(1)} m/s²`;
  $("planet-discoverer").textContent = planet.discoveredBy || "Known since antiquity";
  $("planet-discovery-date").textContent = planet.discoveryDate || "Ancient";
  $("planet-body-type").textContent = planet.bodyType;
  $("planet-volume").innerHTML = `${planet.vol.volValue.toFixed(2)} × 10<sup>${planet.vol.volExponent}</sup> km³`;
  $("planet-perihelion").textContent = millionKm(planet.perihelion);
  $("planet-aphelion").textContent = millionKm(planet.aphelion);
  $("planet-eccentricity").textContent = planet.eccentricity;
  $("planet-inclination").textContent = `${planet.inclination}°`;
  $("planet-axial-tilt").textContent = `${planet.axialTilt.toFixed(2)}°`;
  // The API sends 0 when the temperature is not available.
  $("planet-temp").textContent = planet.avgTemp ? `${Math.round(planet.avgTemp - 273.15)}°C` : "N/A";
  $("planet-escape").textContent = `${(planet.escape / 1000).toFixed(1)} km/s`;

  const facts = [
    `Type: ${planet.type}`,
    `Number of moons: ${planet.moons?.length || 0}`,
    `One year = ${Math.round(planet.sideralOrbit).toLocaleString("en-US")} Earth days`,
    `Gravity: ${planet.gravity.toFixed(1)} m/s²`,
  ];
  $("planet-facts").querySelectorAll("li > span").forEach((item, i) => (item.textContent = facts[i]));
}

function displayComparison(planets) {
  const earth = planets.find((planet) => planet.englishName === "Earth");
  const mass = (planet) => planet.mass.massValue * 10 ** planet.mass.massExponent;

  planets.forEach((planet, i) => {
    const cells = $("planet-comparison-tbody").rows[i].cells;
    cells[1].textContent = (planet.semimajorAxis / earth.semimajorAxis).toFixed(2);
    cells[2].textContent = Math.round(planet.meanRadius * 2).toLocaleString("en-US");
    cells[3].textContent = (mass(planet) / mass(earth)).toFixed(3);
    cells[4].textContent = `${planet.sideralOrbit.toFixed(1)} days`;
    cells[5].textContent = planet.moons?.length || 0;
    cells[6].querySelector("span").textContent = planet.type;
  });
}

getApod();
getLaunches();
getPlanets();
