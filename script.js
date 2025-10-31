const API_NINJAS_KEY = "7ZGuWVRWB6a7mdHeAoEwZQ==iUNmxknArVFy2ntL";
const searchInput = document.querySelectorAll("input");
const mainSection = document.querySelector(".main_section");
const startSection = document.querySelector(".start_section");
const API_KEY = "TLKTXFS294QB6AU6PJTWSV5MB";
const BASE_URL =
  "https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/";
let airQ;
let days;
window.addEventListener("load", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      onLocationSuccess,
      onLocationError
    );
  } else {
    alert("Geolocation is not supported by your browser.");
  }
});
function onLocationSuccess(pos) {
  const lat = pos.coords.latitude;
  const lon = pos.coords.longitude;
  getWeather(lat, lon);
}
function onLocationError() {
  alert("Can't access location, user denied permission");
}
async function getCoords(city) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      city
    )}`
  );
  const data = await response.json();

  if (data.length > 0) {
    return getWeather(data[0].lat, data[0].lon);
  } else {
    throw new Error("Location not found");
  }
}
searchInput.forEach((input) => {
  input.addEventListener("keydown", (k) => {
    if (k.key === "Enter") {
      const location = input.value.trim();
      if (location) getCoords(location);
    }
  });
});
async function getWeather(lat, lon) {
  try {
    const res = await fetch(
      `${BASE_URL}${lat},${lon}?unitGroup=metric&key=${API_KEY}&contentType=json`
    );

    let airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=pm10,pm2_5,carbon_monoxide,ozone,nitrogen_dioxide,sulphur_dioxide,us_aqi`;
    const airRes = await fetch(airUrl);
    if (!res.ok || !airRes.ok) throw new Error("City not found!");
    const airData = await airRes.json();
    const data = await res.json();
    console.log(airData);
    if (data && airData) {
      startSection.style.display = "none";
      mainSection.style.display = "flex";
    }
    const aqiValues = airData.hourly.us_aqi;
    if (aqiValues && aqiValues.length > 0) {
      airQ = aqiValues[aqiValues.length - 1];
    } else {
      airQ = 0;
    }
    handleAll(data);
  } catch (err) {
    alert(err.message);
  }
}
formatTime = function (time = null, data = null) {
  const [hour, minute] = time?.split(":") || [];
  const hourNum = Number(hour);
  const hour12 = hourNum % 12 || 12;
  const ampm = hourNum < 12 ? "AM" : "PM";
  const formattedTime = `${hour12}:${minute} ${ampm}`;
  let todata;
  if (data) {
    todata = new Date(data);
  } else {
    todata = new Date();
  }

  const dayName = todata.toLocaleDateString("en-US", { weekday: "long" });
  return { formattedTime, dayName };
};
handleLeftCard = function (data, time = true) {
  const timeformat = formatTime(
    time ? data.datetime : null,
    time ? "" : data.datetime
  );
  console.log(data.datetime, timeformat.dayName);
  document.querySelector(".day").textContent = timeformat.dayName;
  document.querySelector(".time").textContent = time
    ? timeformat.formattedTime
    : "";
  document.querySelector(
    ".temp"
  ).innerHTML = `${data.temp}<span class="degree">°C</span>`;
  document.querySelector(".cloud_P").textContent = data.conditions;
  document.querySelector(".rain_p").textContent = `Rain: ${data.precipprob} % `;
  document.querySelector(".weatherIcon").src = `icons/${data.icon}.svg`;
};
handWeekDayCard = function (days) {
  const week = document.querySelector(".right_card_week");
  let markUP = "";
  let todata = new Date();
  let todataName = todata.toLocaleDateString("en-US", { weekday: "long" });
  console.log(days);
  days.forEach((day) => {
    let todataday = new Date(day.datetime);
    const dayName = todataday.toLocaleDateString("en-US", { weekday: "long" });

    markUP += `<div class="right_card_days" data-dayid='${day.datetime}'>
              <p class="right_card_day">${
                dayName === todataName ? "Today" : dayName
              }</p>
              <img src='icons/${day.icon}.svg' alt="${
      day.icon
    }" class="day_weather_icon" />
              <p class="day_temp">${
                day.temp
              }<span class="day_degree">°C</span></p>
            </div>`;
  });
  week.innerHTML = markUP;
};
function updateUV(uvIndex) {
  const uvValue = document.querySelector(".uv-value");
  const uvStatus = document.querySelector(".uv-status");
  const uvGauge = document.querySelector(".uv-gauge");

  uvValue.textContent = uvIndex;
  let status = "";
  let color = "";

  if (uvIndex <= 2) {
    status = "Low";
    color = "#4caf50";
  } else if (uvIndex <= 5) {
    status = "Moderate";
    color = "#ffeb3b";
  } else if (uvIndex <= 7) {
    status = "High";
    color = "#ff9800";
  } else if (uvIndex <= 10) {
    status = "Very High";
    color = "#f44336";
  } else {
    status = "Extreme";
    color = "#6a1b9a";
  }

  uvStatus.textContent = status;
  const degree = (uvIndex / 11) * 360;
  uvGauge.style.background = `conic-gradient(
    ${color} ${degree}deg,
    #e0e0e0 ${degree}deg
  )`;
}
function setCompassDirection(angle) {
  angle = angle % 360;
  document.getElementById("compass").style.transform = `rotate(${angle}deg)`;
}
function updateLevel(text, value, ball, isPercent = true, statusEl = null) {
  const container = document.querySelector(".bar-container");
  const barHeight = container.clientHeight;
  const ballHeight = ball.offsetHeight;

  const normalized = isPercent
    ? Math.min(value, 100)
    : Math.min((value / 500) * 100, 100);

  const maxY = barHeight - ballHeight;
  const posY = (normalized / 100) * maxY;
  ball.style.bottom = `${posY}px`;

  text.textContent = `${value}${isPercent ? "%" : ""}`;

  let status;
  if (isPercent) {
    status = getHumidityStatus(value);
  } else {
    status = getAirQualityStatus(value);
  }

  if (statusEl) {
    statusEl.textContent = status.label;
  }
  ball.style.background = status.color;
}
function getHumidityStatus(humidity) {
  if (humidity < 30) return { label: "Dry", color: "#2196F3" };
  else if (humidity < 60) return { label: "Comfortable", color: "#4CAF50" };
  else if (humidity < 80) return { label: "Humid", color: "#FFC107" };
  else return { label: "Very Humid", color: "#F44336" };
}
function getAirQualityStatus(aqi) {
  if (aqi <= 50) return { label: "Good", color: "#4CAF50" };
  else if (aqi <= 100) return { label: "Moderate", color: "#FFEB3B" };
  else if (aqi <= 150)
    return { label: "Unhealthy (Sensitive)", color: "#FF9800" };
  else if (aqi <= 200) return { label: "Unhealthy", color: "#F44336" };
  else if (aqi <= 300) return { label: "Very Unhealthy", color: "#9C27B0" };
  else return { label: "Hazardous", color: "#7E0023" };
}
function getVisibilityStatus(visibilityKm) {
  const levels = [
    { max: 1, status: "Very Poor" },
    { max: 5, status: "Poor" },
    { max: 10, status: "Moderate" },
    { max: 20, status: "Good" },
    { max: Infinity, status: "Excellent" },
  ];

  return levels.find((level) => visibilityKm <= level.max).status;
}
function handleHi(data) {
  // UV
  console.log(data.uvindex);
  updateUV(data.uvindex);
  // wind
  const windvalue = document.querySelector(".wind_value ");
  windvalue.innerHTML = `${data.windspeed}<span class="unit">km/h</span>`;
  setCompassDirection(data.winddir);
  //sun
  const sunup = document.querySelector(".up");
  const sundown = document.querySelector(".down");
  const timeformatup = formatTime(data.sunrise);
  const timeformatdown = formatTime(data.sunset);
  sunup.textContent = timeformatup.formattedTime;
  sundown.textContent = timeformatdown.formattedTime;

  //  hum
  const humlevel = document.querySelector(".hum_level");
  const humidityball = document.querySelector(".humidity_ball");
  const humiditystatu = document.querySelector(".humidity_statu");
  updateLevel(humlevel, data.humidity, humidityball, true, humiditystatu);

  // vis
  document.querySelector(".visibility_disc").textContent = getVisibilityStatus(
    data.visibility
  );
  const visibilityvalue = document.querySelector(".visibility_value ");
  visibilityvalue.innerHTML = `${data.visibility}<span class="unit">km</span>`;
  // air
  const airqualityball = document.querySelector(".air_quality_ball");
  const airlevel = document.querySelector(".air_level");
  const windstatu = document.querySelector(".wind_statu");
  updateLevel(airlevel, airQ, airqualityball, false, windstatu);
}
function handleAll(data) {
  console.log(data);
  handleLeftCard(data.currentConditions);
  days = data.days.slice(0, 7);
  handWeekDayCard(days);
  handleHi(data.currentConditions);
  if (data) {
    const todata = new Date();
    document.querySelectorAll(".right_card_days").forEach((card, i) => {
      card.addEventListener("click", function (e) {
        days.forEach((day, j) => {
          if (day.datetime === card.dataset.dayid) {
            handleLeftCard(i === 0 ? data.currentConditions : day, i === 0);
            handleHi(day);
          }
        });
      });
    });
  }
}
