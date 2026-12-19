const search = document.querySelector("form");
const cityInput = document.querySelector("#city");
const locationElement = document.querySelector(".place");
const dateElement = document.querySelector(".date");
const temp = document.querySelector(".maintemp"); //aaj ka temp
const currenticon = document.querySelector(".currentimg");
const metricstemp = document.querySelector(".tempfeel"); //feels like wala temp
const metricshumid = document.querySelector(".humid");
const metricsmm = document.querySelector(".mm");
const metricswind = document.querySelector(".windspeed");
const dailyforecast = document.querySelectorAll(".C1R4 > div"); //daily ka hi-lo iske andar
const hourlyselector = document.querySelector(".menu");
const hourlyCards = document.querySelectorAll(".hourlycard"); //hourly ka temp iske andar
let weatherData = null;
const button = document.querySelectorAll(".menu-item");
const units = {
  temperature: "C",
  wind: "km/h",
  precipitation: "mm",
};
//lets write the screen changing logic
const screen = document.querySelector(".screen");
const emptyState = document.querySelector(".status-empty");
const errorState = document.querySelector(".status-error");
const errorMsg = document.querySelector(".error-msg");
const retryBtn = document.querySelector(".retry-btn");
const homeBtn = document.querySelector(".home-btn");
let lastcity = "Berlin";

function setScreen(state, message = "Smth went wrong lah") {
  //state can be "ready","empty","error" (the possible values of data set)
  screen.dataset.state = state;
  if (state === "error") {
    errorMsg.textContent = message;
  }
}

async function loadWeather(city) {
  lastcity = city;
  try {
    const locationData = await getCoords(city);
    console.log("Geocoding success:", locationData);
    const weatherData_pack = getData(
      locationData.latitude,
      locationData.longitude,
      locationData.timezone,
    );
    weatherData = await weatherData_pack;

    locationElement.textContent = `${locationData.name}, ${locationData.country}`;

    const desc_current = getEmoji(weatherData.current.weather_code);
    //the thing returns date in a gay manner. we need to use the built in date commands.
    const dateObj = new Date(weatherData.current.time);
    dateElement.textContent = dateObj.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    chooseEmoji(desc_current, currenticon);
    //all the temps together to check
    if (units.temperature === "C") {
      temp.textContent = `${weatherData.current.temperature_2m}°C`;
      metricstemp.textContent = `${weatherData.current.apparent_temperature}°`;
    }

    if (units.temperature === "F") {
      temp.textContent = `${Math.round(weatherData.current.temperature_2m * 1.8 + 32)}°F`;
      metricstemp.textContent = `${Math.round(weatherData.current.apparent_temperature * 1.8 + 32)}°`;
    }

    metricshumid.textContent = `${weatherData.current.relative_humidity_2m}%`;
metricsmm.textContent =
  units.precipitation === "mm"
    ? `${weatherData.current.precipitation} mm`
    : `${(weatherData.current.precipitation / 25.4).toFixed(2)} in`;
metricswind.textContent =
  units.wind === "km/h"
    ? `${weatherData.current.wind_speed_10m} km/h`
    : `${Math.round(weatherData.current.wind_speed_10m * 0.621)} mph`;

    cityInput.value = "";

    //now those daily wale cards
    dailyforecast.forEach((dayCard, index) => {
      const highEl = dayCard.querySelector(".high");
      const lowEl = dayCard.querySelector(".low");
      const iconEl = dayCard.querySelector(".fimg img");
      const dayNameEl = dayCard.querySelector(".text");
      if (units.temperature === "C") {
        highEl.textContent = `${Math.round(weatherData.daily.temperature_2m_max[index])}°`;
        lowEl.textContent = `${Math.round(weatherData.daily.temperature_2m_min[index])}°`;
      }
      if (units.temperature === "F") {
        highEl.textContent = `${Math.round(weatherData.daily.temperature_2m_max[index] * 1.8 + 32)}°`;
        lowEl.textContent = `${Math.round(weatherData.daily.temperature_2m_min[index] * 1.8 + 32)}°`;
      }
      const desc_daily = getEmoji(weatherData.daily.weather_code[index]);
      chooseEmoji(desc_daily, iconEl);
     
      
    });
 hourlyselector.value = new Date(weatherData.current.time).getDay();
 updateHourly(Number(hourlyselector.value));
    setScreen("ready");
  } catch (error) {
    console.error("Geocoding failed:", error.message);
    if (error.type === "empty") {
      setScreen("empty");
    } else {
      setScreen("error", error.message);
    }
  }
}

loadWeather("berlin");

search.addEventListener("submit", async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  console.log("User searched for:", city);
  if (city === "") {
    alert("Please enter a city!");
    return;
  }
  loadWeather(city);
});

retryBtn.addEventListener("click", () => {
  loadWeather(lastcity);
});

homeBtn.addEventListener("click", () => {
  setScreen("ready");
  cityInput.value = "";
});

const search_button = document.querySelector(".searchbutton");
search_button.addEventListener("mouseover", () => {
  search_button.style.backgroundColor = "hsl(248, 70%, 36%)";
});
search_button.addEventListener("mouseleave", () => {
  search_button.style.backgroundColor = "hsl(233, 67%, 56%)";
});
//now for hourly

hourlyselector.addEventListener("change", (event) => {
  event.preventDefault();
  const selected_day = Number(event.target.value);
  updateHourly(selected_day);
});

function updateHourly(selectedDay) {
  if (!weatherData) return;

  const today = new Date(weatherData.current.time).getDay();
  const currentHour = new Date(weatherData.current.time).getHours();
  const maxStart = weatherData.hourly.time.length - hourlyCards.length;
  let dayIndex = (selectedDay + 7 - today) % 7;
  const startIndex =
    dayIndex === 0
      ? currentHour
      : Math.min(dayIndex * 24 + currentHour, maxStart);

  hourlyCards.forEach((stuff, index) => {
    const tmp_hourly = stuff.querySelector(".temperature");
    const icon_hourly = stuff.querySelector(".weather-icon");
    const time_hourly = stuff.querySelector(".time");
    const hourDate = new Date(weatherData.hourly.time[index + startIndex]);
    time_hourly.textContent = hourDate.toLocaleTimeString("en-US", {
      hour: "numeric",
    });
    //get temp acc to the hour (0 is 00:00. your target hour is index+currenthour)
    if (units.temperature === "C") {
      tmp_hourly.textContent = `${weatherData.hourly.temperature_2m[index + startIndex]}°`;
    }
    //apparently this temp is in C. i want to show this only if units temperature===C.
    if (units.temperature === "F") {
      tmp_hourly.textContent = `${Math.round(weatherData.hourly.temperature_2m[index + startIndex] * 1.8 + 32)}°`;
    }
    //emoji done below
    const desc_hourly = getEmoji(
      weatherData.hourly.weather_code[index + startIndex],
    );
    chooseEmoji(desc_hourly, icon_hourly);
  });
}

async function getCoords(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP Error! status: ${response.status}`);
  }
  // Parse the JSON body into a real JavaScript object
  const data = await response.json();
  if (!data.results || data.results.length === 0) {
   const err = new Error("Location not found.");
   err.type = "empty";
   throw err;
  }

  const location = data.results[0];

  return {
    name: location.name,
    country: location.country,
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
  };
}

async function getData(latitude, longitude, timezone = "auto") {
  const params = [
    `latitude=${latitude}`,
    `longitude=${longitude}`,
    `current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code,apparent_temperature`,
    `daily=temperature_2m_max,temperature_2m_min,weather_code`,
    `hourly=temperature_2m,weather_code`,
    `timezone=${encodeURIComponent(timezone)}`,
  ].join("&");
  //https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&daily=temperature_2m_max,temperature_2m_min&hourly=temperature_2m&current=precipitation,temperature_2m,relative_humidity_2m,wind_speed_10m

  const url = `https://api.open-meteo.com/v1/forecast?${params}`;

  const resp = await fetch(url);

  if (!resp.ok) {
    throw new Error(`API Error ${resp.status}`);
  }
  const actualweatherdata = await resp.json(); //actualweatherdata is an obj having like 3 objs inside it, current, hourly, daily typa
  return actualweatherdata;
}

function getEmoji(wc) {
  if (wc === 0) return "sunny";
  if (wc === 1 || wc === 2 || wc === 3) return "overcast";
  if (wc === 45 || wc === 48) return "fog";
  if (wc >= 51 && wc <= 67) return "drizzle";
  if ((wc >= 71 && wc <= 77) || wc === 85 || wc === 86) return "snow";
  if (wc >= 80 && wc <= 82) return "rain";
  if (wc === 95 || wc === 96 || wc === 99) return "storm";
}

function chooseEmoji(desc, nod) {
  if (desc === "sunny") {
    nod.setAttribute("src", "assets/images/icon-sunny.webp");
  } else if (desc === "overcast") {
    nod.setAttribute("src", "assets/images/icon-overcast.webp");
  } else if (desc === "fog") {
    nod.setAttribute("src", "assets/images/icon-fog.webp");
  } else if (desc === "drizzle") {
    nod.setAttribute("src", "assets/images/icon-drizzle.webp");
  } else if (desc === "snow") {
    nod.setAttribute("src", "assets/images/icon-snow.webp");
  } else if (desc === "rain") {
    nod.setAttribute("src", "assets/images/icon-rain.webp");
  } else if (desc === "storm") {
    nod.setAttribute("src", "assets/images/icon-storm.webp");
  }
}

const unitsDropdown = document.querySelector(".units-dropdown");
const unitsTrigger = unitsDropdown.querySelector(".units-trigger");
const unitsAction = unitsDropdown.querySelector(".menu-action"); //THIS IS SPECIAL FOR IMPERIAL/METRIC
const unitGroups = unitsDropdown.querySelectorAll(".menu-group");

const unitOptions = [
  { key: "temperature", values: ["C", "F"] },
  { key: "wind", values: ["km/h", "mph"] },
  { key: "precipitation", values: ["mm", "in"] },
];

// //ye to foreach ke andar ata tha na bhay
// const key = unitOptions[groupIndex].key; //object ke prperty ko access karrahe
// const values = unitOptions[groupIndex].values;
// units[key] = values[optionIndex];

//now lets make events for each guy-- i cant understand THE professional AI solution so do the obv
const ALLtemperatures = document.querySelectorAll(".tval");

function updatetemp(current_unit) {
  if (current_unit === "C") {
    ALLtemperatures.forEach((element) => {
      element.textContent = `${Math.round((parseInt(element.textContent) - 32) / 1.8)}°`;
    });  temp.append(" C");
  }
  if (current_unit === "F") {
    ALLtemperatures.forEach((element) => {
      element.textContent = `${Math.round(parseInt(element.textContent) * 1.8 + 32)}°`;
     
    }); temp.append(" F");
  }
}

unitGroups[0].addEventListener("click", (event) => {
  const clicked = event.target.closest(".menu-item");
  if (!clicked) {
    return;
  }
  const clickedID = clicked.dataset.unit;
  if (clickedID === units.temperature) {
    return;
  } else {
    //toggle it.
    units.temperature = clickedID;
    //now to update the UI
    const oldButton = unitGroups[0].querySelector(".is-selected");
    const oldCheck = oldButton.querySelector(".check-icon");
    oldCheck.remove();
    //ab oldcheck wale se, vo is-selected wali class nikal ni padegi.
    oldButton.classList.remove("is-selected");
    clicked.classList.add("is-selected");
    const tick = document.createElement("img");
    tick.src = "assets/images/icon-checkmark.svg";
    tick.classList.add("check-icon");
    clicked.appendChild(tick);
    updatetemp(clickedID);
  }
});

function updatespeed(current_unit) {
  if (!weatherData) return;
  if (current_unit === "km/h") {
    metricswind.textContent = `${Math.round(parseInt(metricswind.textContent) * 1.609)} km/h`;
  }
  if (current_unit === "mph") {
    metricswind.textContent = `${Math.round(parseInt(metricswind.textContent) * 0.621)} mph`;
  }
}
unitGroups[1].addEventListener("click", (event) => {
  const clicked = event.target.closest(".menu-item");
  if (!clicked) {
    return;
  }
  const clickedID = clicked.dataset.unit;
  if (clickedID === units.wind) {
    return;
  } else {
    //toggle it.
    units.wind = clickedID;
    //now to update the UI
    const oldButton = unitGroups[1].querySelector(".is-selected");
    const oldCheck = oldButton.querySelector(".check-icon");
    oldCheck.remove();
    //ab oldcheck wale se, vo is-selected wali class nikal ni padegi.
    oldButton.classList.remove("is-selected");
    clicked.classList.add("is-selected");
    const tick = document.createElement("img");
    tick.src = "assets/images/icon-checkmark.svg";
    tick.classList.add("check-icon");

    clicked.appendChild(tick);
    updatespeed(clickedID);
  }
});

function updateppt(current_unit) {
  if (!weatherData) return;
  const value = parseFloat(metricsmm.textContent);
  if (current_unit === "mm") {
    metricsmm.textContent = `${(value * 25.4).toFixed(1)} mm`;
  }
  if (current_unit === "in") {
    metricsmm.textContent = `${(value / 25.4).toFixed(2)} in`;
  }
}
unitGroups[2].addEventListener("click", (event) => {
  const clicked = event.target.closest(".menu-item");
  if (!clicked) {
    return;
  }
  const clickedID = clicked.dataset.unit;
  if (clickedID === units.precipitation) {
    return;
  } else {
    //toggle it.
    units.precipitation = clickedID;
    //now to update the UI
    const oldButton = unitGroups[2].querySelector(".is-selected");
    const oldCheck = oldButton.querySelector(".check-icon");
    oldCheck.remove();
    //ab oldcheck wale se, vo is-selected wali class nikal ni padegi.
    oldButton.classList.remove("is-selected");
    clicked.classList.add("is-selected");
    const tick = document.createElement("img");
    tick.src = "assets/images/icon-checkmark.svg";
    tick.classList.add("check-icon");

    clicked.appendChild(tick);
    updateppt(clickedID);
  }
});
