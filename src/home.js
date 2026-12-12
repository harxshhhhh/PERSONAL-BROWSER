const clock = document.getElementById("clock");
const date = document.getElementById("date");
const greeting = document.getElementById("greeting");

function updateClock() {
    const now = new Date();

    clock.textContent = now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });

    date.textContent = now.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    const hour = now.getHours();

    if (hour < 12) {
        greeting.textContent = "Good morning.";
    } else if (hour < 17) {
        greeting.textContent = "Good afternoon.";
    } else {
        greeting.textContent = "Good evening.";
    }
}

updateClock();
setInterval(updateClock, 1000);

const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");

searchForm.addEventListener("submit", event => {
    event.preventDefault();

    const query = searchInput.value.trim();

    if (!query) return;

    let destination;

    try {
        const parsed = new URL(query);

        if (["http:", "https:"].includes(parsed.protocol)) {
            destination = parsed.href;
        } else {
            throw new Error("Search instead");
        }
    } catch {
        if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i.test(query)) {
            destination = "https://" + query;
        } else {
            destination = "https://www.google.com/search?q=" +
                encodeURIComponent(query);
        }
    }

    window.location.href = destination;
});

const themes = document.querySelectorAll(".theme");

const savedTheme = localStorage.getItem("harsh-theme") || "purple";
document.body.dataset.theme = savedTheme;

themes.forEach(button => {
    button.addEventListener("click", () => {
        const theme = button.dataset.theme;

        document.body.dataset.theme = theme;
        localStorage.setItem("harsh-theme", theme);
    });
});
