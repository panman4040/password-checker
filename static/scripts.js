// Toggle the eye icon
function togglePassword() {
    const input = document.getElementById("password");
    const btn = document.getElementById("show-password")

    // Eye logic
    if (input.type == "password") {
        input.type = "text"
        btn.classList.add("fa-eye-slash")
        btn.classList.remove("fa-eye")
    }

    else {
        input.type = "password"
        btn.classList.add("fa-eye")
        btn.classList.remove("fa-eye-slash")
    }
}

// Hash password using SHA-1
async function sha1(password) {
    // Encode text to bytes
    const encoder = new TextEncoder();
    const byte_data = encoder.encode(password);

    // Perform hash
    const hash_buffer = await crypto.subtle.digest("SHA-1", byte_data);

    // Convert hash buffer to list of numbers (0-255)
    const hash_array = Array.from(new Uint8Array(hash_buffer));

    // Convert list of numbers to string of hex
    // SHA-1 requires each byte = 2 hex characters, padStart is used
    const hash_hex = hash_array.map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    return hash_hex;
}

// Use Pwned Password API with k-anonymity to check whether password is breached
// Return the number of times breached
// (written with the help from ChatGPT)
async function freq_breached(password) {
    const hash = await sha1(password);

    // Only send the prefix of the hash, the server returns a list of corresponding
    // suffix along with number of times breached
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);

    const url = `https://api.pwnedpasswords.com/range/${prefix}`;
    const response = await fetch(url);
    
    const text = await response.text();
    if (!text) {
        return 0;
    }

    const lines = text.split("\n");

    // Linearly check the list of suffixes sent, if found a match -> breached
    for (const line of lines) {
        const [hash_suffix, count_str] = line.split(":");

        if (hash_suffix == suffix) {
            const count = parseInt(count_str.replace(/\r$/, ""), 10) || 0;
            return count;
        }
    }

    return 0;
}

// Display the index
if (window.location.pathname == "/") {
    // Remove sensitive data
    sessionStorage.removeItem("passwordResult");

    const input = document.getElementById("password");

    const form = document.getElementById("form");
    form.addEventListener("submit", function(e) {
        // Prevent POST
        e.preventDefault();

        (async () => {
            // Disable submit to avoid double-click
            const btn = form.querySelector('[type="submit"]');
            btn.disabled = true;

            const password = input.value;

            // Analyse password locally
            const raw = zxcvbn(password);
            const safe = {
                guesses: raw.guesses,
                crack_times_display: raw.crack_times_display,
                score: raw.score,
                feedback: raw.feedback,
                calc_time: raw.calc_time
            };

            // Check whether password is breached
            const breached_count = await freq_breached(password);
            if (breached_count > 0) {
                safe.feedback.warning = `this password has been breached ${breached_count} times`;
            }

            // Clear sensitive data
            input.value = "";

            // Store result in sessionStorage
            sessionStorage.setItem("passwordResult", JSON.stringify(safe));

            // Redirect to /result
            window.location.href = "/result";
            btn.disabled = false;
        })();
    });
}

// Display the result in "/result"
if (window.location.pathname == "/result") {
    const raw = sessionStorage.getItem("passwordResult");

    if (!raw) {
        // If no result found, go back to index
        window.location.href = "/";
    }

    // Protection from bad storage
    let r;
    try {
        r = JSON.parse(raw);
    } catch {
        window.location.href = "/";
    }

    // Display calculation time
    const calc_time = document.getElementById("calc-time");
    calc_time.textContent = r.calc_time;

    // Display strength
    const strengthLabel = ["very weak", "weak", "fair", "strong", "very strong"];
    const strengthColor = ["red", "orange", "#FFCA2C", "green", "blue"]

    const strength = document.getElementById("strength");
    strength.textContent = strengthLabel[r.score];
    strength.style.color = strengthColor[r.score];

    // Display guesses
    const guesses = document.getElementById("guesses");
    guesses.textContent = r.guesses;

    // Display estimated time to guess
    const guess_time = document.getElementById("guess-time");
    guess_time.textContent = r.crack_times_display.offline_slow_hashing_1e4_per_second;
    guess_time.style.color = strengthColor[r.score];

    // Display warning
    const warning = document.getElementById("warning");
    if (!r.feedback.warning) {
        warning.textContent = "none";
        warning.style.color = "#6c757d";
    }

    else {
        warning.textContent = r.feedback.warning;
        warning.style.color = "red";
    }

    // Display suggestion
    const suggestion = document.getElementById("suggestion");
    if (r.feedback.suggestions.length == 0) {
        suggestion.innerHTML = `
        <p>suggestion: <span style="color:#6c757d;">none</span></p>
        `;
    }

    else {
        let html = "<p>suggestions:</p><ul>";

        for (const s of r.feedback.suggestions) {
            html += `<li style="color:orange;">${s}</li>`;
        }

        html += "</ul>";
        suggestion.innerHTML = html;
    }
}
