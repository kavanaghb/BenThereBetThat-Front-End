// ===================================================
// 🧠 Global Error & Debug Handler (Silent-Safe Version)
// ===================================================

let lastErrorShown = "";
window.onerror = function (msg, src, line, col, err) {
  const formatted = [
    "⚠️ JavaScript Error Detected!",
    `🧩 Message: ${msg}`,
    `📄 File: ${src || "(unknown)"}`,
    `📍 Line: ${line}:${col}`,
    err ? `🪲 Stack: ${err.stack || "n/a"}` : ""
  ].join("\n");

  // 🧩 Define known harmless messages to ignore
  const ignoredPatterns = [
    "checkSubscriptionStatus is not defined",
    "ResizeObserver loop limit exceeded",
    "ResizeObserver loop completed",
    "Script error",

    



    // Chrome/Edge phrasing
    "Cannot read properties of null",
   "null (reading",

    // iOS Safari phrasing
    "null is not an object",
    "undefined is not an object",
    "evaluating 'signinForm.addEventListener'",
    "evaluating 'signupForm.addEventListener'",
      // ADD THESE ↓↓↓
  "Cannot read properties of undefined",
  "Cannot read properties of null",
  "reading 'Price'",
  "reading 'Point'",

  // Chrome/Edge phrasing
  "Cannot read properties of null",
  "null (reading",

  // iOS Safari phrasing
  "null is not an object",
  "undefined is not an object",
  ];


  const isIgnored = ignoredPatterns.some(p => msg?.includes(p));
  if (isIgnored) {
    console.warn("⚠️ Ignored non-fatal JS error:", msg);
    return true; // ✅ Suppress browser alert + default error output
  }

  // Avoid repeat alerts for the same error
  if (formatted !== lastErrorShown) {
    console.error(formatted);

    lastErrorShown = formatted;
  }

  // Always log full info for debugging
  console.group("%c🚨 JS ERROR", "color:red;font-weight:bold");
  console.error(formatted);
  console.groupEnd();

  // Return false so console still shows stack traces
  return false;
};

// Initial startup log
console.log(
  `%c✅ script.js loaded & global error handler active — ${new Date().toLocaleTimeString()}`,
  "color:green;font-weight:bold;"
);

console.log(
  "🧪 BTBT SCRIPT VERSION: ACCOUNT-SWITCH-FIX-1"
);


// ===================================================
// 🔐 PREMIUM + FREE PASS ACCESS STATE
// ===================================================

window.hasPremiumAccess = false;

window.freePassUsed = false;
window.freePassSport = null;
window.freePassExpiresAt = null;
window.hasActiveFreePass = false;

// ===================================================
// 📌 Pick Tracker — Core State (NO UI)
// ===================================================

/**
 * Global Pick Tracker state
 * - platform: active platform for slip building
 * - selections: Map<key, pickData>
 */
window.pickTracker = {
  platform: "prizepicks", // default
  selections: new Map()
};

function updatePickTrackerUI() {
  // existing code
}

// ===================================================
// 🧹 Reset Pick Tracker UI After Submit (CORRECTED)
// ===================================================
function resetPickTrackerUI() {
  console.log("🧹 Resetting Pick Tracker UI");

  /* ===============================
     1️⃣ Clear Pick Tracker state
     =============================== */
  if (window.pickTracker?.selections) {
    window.pickTracker.selections.clear();
  }

  /* ===============================
     2️⃣ Clear highlighted TABLE rows
     =============================== */
  document.querySelectorAll("tr").forEach(row => {
    row.classList.remove("picked", "tracker-selected", "selected", "highlighted");
    row.style.backgroundColor = "";
    row.removeAttribute("data-selected");
  });

  /* ===============================
     3️⃣ Reset tap-to-card platform buttons
     =============================== */
  document.querySelectorAll("[data-pick-key] button, button[data-pick-key]").forEach(btn => {
    btn.classList.remove("active", "selected", "picked");
    btn.removeAttribute("data-active");
    btn.removeAttribute("aria-pressed");
  });

  /* ===============================
     4️⃣ Reset card containers (mobile view)
     =============================== */
  document.querySelectorAll("[data-pick-key]").forEach(card => {
    card.classList.remove("selected", "picked", "active");
    card.removeAttribute("data-selected");
  });

  /* ===============================
     5️⃣ Hide Pick Tracker banner
     =============================== */
  const banner = document.getElementById("pick-tracker-banner");
  if (banner) banner.style.display = "none";

  /* ===============================
     6️⃣ Reset counter text
     =============================== */
  const countEl = document.getElementById("tracker-pick-count");
  if (countEl) countEl.textContent = "0";

  console.log("♻️ Pick Tracker UI fully reset");
}


// ===================================================
// 🎮 Sports Odds Dashboard — Full Fixed Script
// ===================================================

/**
 * Determine outcome (over / under) from model best no-vig side
 */
function getOutcomeFromRow(row, platform = null) {
  const activePlatform =
    platform ||
    window.pickTracker?.platform ||
    null;

  const ppVariant =
    String(
      row?.PrizePicksVariant ||
      "standard"
    ).toLowerCase();

  // PrizePicks Goblin/Demon rows represent one specific offered side.
  // Use the actual offered side instead of the generic row-level Vegas side.
  if (
    activePlatform === "prizepicks" &&
    (
      ppVariant === "goblin" ||
      ppVariant === "demon"
    )
  ) {
    const offered =
      String(
        row?.PrizePicksOutcome ||
        row?.Outcome ||
        ""
      ).toLowerCase();

    if (
      offered.includes("under") ||
      offered.includes("less")
    ) {
      return "under";
    }

    if (
      offered.includes("over") ||
      offered.includes("more")
    ) {
      return "over";
    }
  }

  // Standard DFS platforms can legitimately prefer different sides when
  // their posted lines differ. Use the hydrated signal for the ACTIVE
  // platform before falling back to the row-level BestNoVig summary.
  const platformSignalColumn = {
    prizepicks: "PrizePickPoint",
    underdog: "UnderdogPoint",
    dabble: "DabblePoint"
  }[activePlatform];

  const platformSignalSide =
    platformSignalColumn
      ? String(
          row?._platformSignals?.[platformSignalColumn]?.bestSide ||
          ""
        )
          .trim()
          .toLowerCase()
      : "";

  if (
    platformSignalSide === "over" ||
    platformSignalSide === "under"
  ) {
    return platformSignalSide;
  }

  if (row?.BestNoVigSide) {
    return String(
      row.BestNoVigSide
    ).toLowerCase();
  }

  if (row?.Outcome) {
    const outcome =
      String(row.Outcome)
        .toLowerCase();

    if (
      outcome.includes("under") ||
      outcome.includes("less")
    ) {
      return "under";
    }

    if (
      outcome.includes("over") ||
      outcome.includes("more")
    ) {
      return "over";
    }
  }

  return "over";
}

function formatSportLabel(sport) {
  const map = {
    nba: "🏀 NBA",
    nfl: "🏈 NFL",
    mlb: "⚾ MLB",
    nhl: "🏒 NHL",
    ncaab: "🏀 NCAAB",
    ncaaw: "🏀 WNBA",
    ncaaf: "🏈 NCAAF"
  };
  return map[sport] || sport?.toUpperCase() || "Sport";
}

function formatDateLabel(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}
// ⚠️ game_date is a calendar label — DO NOT use Date() or timezone logic

function buildSlipCardTitleFromPicks(picks = []) {
  if (!picks.length) return "Slip";

  const sports = [...new Set(picks.map(p => p.sport).filter(Boolean))];
  const events = [...new Set(picks.map(p => p.event).filter(Boolean))];
  const dates  = [...new Set(picks.map(p => p.game_date).filter(Boolean))];

  const sportLabel =
    sports.length === 1 ? formatSportLabel(sports[0]) : "🏆 Multi-Sport";

  const eventLabel =
    events.length === 1 ? events[0] : `${events.length} Games`;

  // ✅ SAFE date formatting — NO Date()
  const dateLabel =
    dates.length === 1
      ? (() => {
          const [y, m, d] = dates[0].split("-");
          return `${m}/${d}/${y}`;
        })()
      : "Multiple Dates";

  return `${sportLabel} · ${eventLabel} · ${dateLabel}`;
}





/**
 * Generate a stable unique key for a pick
 * (used for both table rows & card views)
 */
function getPickTrackerKey(pick) {
  return [
    pick.event,
    pick.player,
    pick.market,
    pick.outcome,     // ✅ distinguish Over vs Under
    pick.line,        // ✅ distinguish different lines
    pick.platform
  ].join("|");
}

function isPickSelected(pick) {
  const key = getPickTrackerKey(pick);
  return window.pickTracker.selections.has(key);
}



/**
 * Toggle a pick in the tracker
 * This function has NO DOM or API side effects
 */
function togglePickTrackerSelection(pick) {
  const tracker = window.pickTracker;
  if(pick.start<=Date.now()/1000&&!isPickSelected(pick)){
    alert('This game has started. Refresh to check current lines.');return;
  }
  const first=tracker.selections.values().next().value;
  if(first&&first.platform!==pick.platform)return alert('Save or clear your '+first.platform+' slip before adding another platform.');
  const key = getPickTrackerKey(pick);

  if (tracker.selections.has(key)) {
    tracker.selections.delete(key);
    console.log("➖ Pick removed from tracker:", key);
  } else {
    tracker.selections.set(key, pick);
    console.log("➕ Pick added to tracker:", key);
  }

  console.log(`📊 Tracker: ${tracker.selections.size} pick(s) selected`);

  // ✅ FIX #3 — force UI refresh for banner & buttons
updatePickTrackerBarUI();


}


/**
 * Clear all tracker selections
 */
function clearPickTrackerSelections() {
  window.pickTracker.selections.clear();
  console.log("♻️ Pick Tracker cleared");
}

/**
 * Set active Pick Tracker platform
 * (does NOT affect filters or analytics)
 */
function setPickTrackerPlatform(platform) {
  if (!["prizepicks", "underdog", "dabble"].includes(platform)) return;


  window.pickTracker.platform = platform;
  window.btUseBook?.(platform);
  console.log("🎯 Pick Tracker platform set:", platform);

  const prizeBtn = document.getElementById("pickTrackerPrizePicksBtn");
  const dogBtn = document.getElementById("pickTrackerUnderdogBtn");
  const dabbleBtn = document.getElementById("pickTrackerDabbleBtn");


  if (!prizeBtn || !dogBtn) return;

  // 🔴 RESET BOTH (neutral)


  [prizeBtn, dogBtn, dabbleBtn].forEach(btn => {
  if (!btn) return;
  btn.style.background = "#e0e0e0";
  btn.style.color = "#333";
  btn.style.boxShadow = "none";
});


  // 🟢 ACTIVATE SELECTED
  if (platform === "prizepicks") {
  prizeBtn.style.background =
    "linear-gradient(135deg, #28a745, #1e7e34)";
  prizeBtn.style.color = "#fff";
  prizeBtn.style.boxShadow = "0 0 10px rgba(40,167,69,0.6)";

} else if (platform === "underdog") {

  dogBtn.style.background =
    "linear-gradient(135deg, #007bff, #0056b3)";
  dogBtn.style.color = "#fff";
  dogBtn.style.boxShadow = "0 0 10px rgba(0,123,255,0.6)";

} else if (platform === "dabble") {

  dabbleBtn.style.background =
    "linear-gradient(135deg, #ff6600, #cc5200)";
  dabbleBtn.style.color = "#fff";
  dabbleBtn.style.boxShadow = "0 0 10px rgba(255,102,0,0.6)";
}


  updatePickTrackerBarUI();
}


function bindCardPlatformToggles() {
  const container = document.getElementById("cardViewContent");
  if (!container) return;

  container.querySelectorAll(".platform-row").forEach(row => {
    row.addEventListener("click", (e) => {
      e.stopPropagation();

      const platform = row.dataset.platform;
      if (!platform) return;

      setPickTrackerPlatform(platform);
      updateCardPlatformHighlights();
    });
  });
}

function bindCardPlatformToggles() {
  const container = document.getElementById("cardViewContent");
  if (!container) return;

  container.querySelectorAll(".platform-row").forEach(row => {
    row.addEventListener("click", (e) => {
      e.stopPropagation();

      const platform = row.dataset.platform;
      if (!platform) return;

      setPickTrackerPlatform(platform);
      updateCardPlatformHighlights();
    });
  });
}

function updateCardPlatformHighlights() {
  const container = document.getElementById("cardViewContent");
  if (!container) return;

  const active = window.pickTracker.platform;

  container.querySelectorAll(".platform-row").forEach(row => {
    const rowPlatform = row.dataset.platform;
    row.classList.toggle(
      "active-platform",
      rowPlatform === active
    );
  });
}

// ===================================================
// 📦 Pick Tracker — Bottom Bar UI
// ===================================================
function updatePickTrackerBarUI() {
  const bar = document.getElementById("pickTrackerBar");
  const countEl = document.getElementById("trackerPickCount");
  const platformEl = document.getElementById("trackerPlatformLabel");
  const saveBtn = document.getElementById("trackerSaveBtn");

  if (!bar || !countEl || !platformEl) return;

  const picks=[...window.pickTracker.selections.values()];
  const count=picks.length;
  const platform=picks[0]?.platform||window.pickTracker.platform;
  window.btSyncSelections?.();
  document.getElementById('trackerEstimate').textContent=window.btTrackerEstimate?.(picks)||'';

  if (count === 0) {
    bar.classList.add("hidden");
    if (saveBtn) saveBtn.disabled = true;
    return;
  }

  bar.classList.remove("hidden");

  platformEl.textContent =
  platform === "underdog"
    ? "Underdog"
    : platform === "dabble"
    ? "Dabble"
    : "PrizePicks";


  countEl.textContent =
    `${count} pick${count !== 1 ? "s" : ""} selected`;

  if (saveBtn) saveBtn.disabled = false;
}



// ===================================================
// 💾 Pick Tracker — Save Slip
// ===================================================


async function savePickTrackerSlip() {
  const picks = Array.from(window.pickTracker.selections.values());

  if (!picks.length) {
    alert("No picks selected.");
    return;
  }

  if(window.bt203Saving)return;
  window.bt203Saving=true;
  try {
    const m=await bt203Money(picks.length+" picks · "+picks[0].platform,null,picks);
    if(!m)return;
    const { data: { session } } = await supabase.auth.getSession();

    if (!session || !session.access_token) {
      alert("Please sign in to save slips.");
      return;
    }

    const platformNameMap = {
  prizepicks: "PrizePicks",
  underdog: "Underdog",
  dabble: "Dabble"
};

const platform = picks[0].platform;
if(!platform||picks.some(q=>q.platform!==platform))return alert("Check the slip platform before saving.");
const payload = {
  ...m,platform: platform,

  title: `${platformNameMap[platform] || "Slip"} slip (${picks.length} picks)`,

  picks: picks.map((p,i) => ({
    sport: p.sport,
    event: p.event,event_id:p.eventId||p.event_id||null,game_pk:p.game_pk||m.gameIds[i]||null,
    game_date: p.game_date,
    player: p.player,
    market: p.market,
    outcome: p.outcome,
    line: Number(p.line)
  }))
};




    const res = await fetch(`${window.API_BASE}/api/slips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Failed to save slip");
    }

    const data = await res.json();
    console.log("✅ Slip saved:", data);

    // ✅ FULL UI RESET (table rows, cards, buttons, banner)
    try{localStorage.setItem("bt203Refresh",String(Date.now()))}catch{}
    resetPickTrackerUI();

    clearPickTrackerSelections();
    updatePickTrackerBarUI();

    alert("✅ Slip saved to Pick Tracker!");

  } catch (err) {
    console.error("❌ Save slip failed:", err);
    alert("Failed to save slip. See console for details.");
  } finally {window.bt203Saving=false;}
}




// ----------------------------
// Global Constants
// ----------------------------
const API_BASE = window.API_BASE || "https://bentherebetthat-api.onrender.com";
const SUPABASE_URL = "https://pkvkezbakcvrhygowogx.supabase.co";
const SUPABASE_KEY ="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrdmtlemJha2N2cmh5Z293b2d4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA1NjIzMDQsImV4cCI6MjA3NjEzODMwNH0.6C4WQvS8I2slGc7vfftqU7vOkIsryfY7-xwHa7uZj_g";

// ----------------------------
// Element References
// ----------------------------
const signinForm = document.getElementById("signin-form");
const signupForm = document.getElementById("signup-form");
const mainContent = document.getElementById("main-content");
const authContainer = document.getElementById("auth-container");
const signoutBtn = document.getElementById("signout-btn");
const signinBtn = document.getElementById("signin-btn");
const signupBtn = document.getElementById("signup-btn");

// ===================================================
// 🌐 PUBLIC LANDING + AUTH MODAL
// ===================================================
const publicLanding =
  document.getElementById("publicLanding");

const openAuthBtn =
  document.getElementById("openAuthBtn");

const closeAuthBtn =
  document.getElementById("closeAuthBtn");

const tryMlbFreeLandingBtn =
  document.getElementById(
    "tryMlbFreeLandingBtn"
  );

const subscriptionStatus = document.getElementById("subscription-status");
const cancelSubscriptionBtn = document.getElementById("cancel-subscription-btn");
const resumeSubscriptionBtn = document.getElementById("resume-subscription-btn");
const subscribeBtn = document.getElementById("subscribeBtn");
const accessUntil = document.getElementById("access-until");

const resultsDiv = document.getElementById("results");
const progressText = document.getElementById("progressText");
const dateInput = document.getElementById("dateInput");
const loadDataBtn = document.getElementById("loadData");
const stopBtn = document.getElementById("stopBtn");
const refreshBtn = document.getElementById("refreshBtn");
const loadingDiv = document.getElementById("loading");

let sb = null;

if (window.supabase && typeof window.supabase.createClient === "function") {
  supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
  window.supabaseClient = supabase; // optional but useful
  console.log("🔑 Supabase initialized in script.js");
} else {
  console.warn(
    "⚠️ Supabase library not loaded yet — skipping init in script.js"
  );
}



// ============================================================
// 🚦 Temporary Button Lock (before login/subscription check)
// ============================================================
function disableDataButtonsTemporarily() {
  if (loadDataBtn) {
    loadDataBtn.disabled = true;
    loadDataBtn.style.opacity = "0.5";
    loadDataBtn.style.cursor = "not-allowed";
    loadDataBtn.title = "Please sign in and subscribe to enable data loading";
  }
  if (refreshBtn) {
    refreshBtn.disabled = true;
    refreshBtn.style.opacity = "0.5";
    refreshBtn.style.cursor = "not-allowed";
    refreshBtn.title = "Please sign in and subscribe to enable data loading";
  }
}
// ============================================================
// 🕹️ Refresh Button Controller
// ============================================================
function setRefreshEnabled(enabled) {
  if (!refreshBtn) return;
  if (enabled) {
    refreshBtn.disabled = false;
    refreshBtn.style.opacity = "";
    refreshBtn.style.cursor = "";
    refreshBtn.title = "";
  } else {
    refreshBtn.disabled = true;
    refreshBtn.style.opacity = "0.5";
    refreshBtn.style.cursor = "not-allowed";
    refreshBtn.title = "Load data first to enable refresh";
  }
}

function setRefreshEnabled(isEnabled) {
  const refreshBtn = document.getElementById("refreshBtn");
  if (!refreshBtn) return;

  refreshBtn.disabled = !isEnabled;
  refreshBtn.style.opacity = isEnabled ? "1.0" : "0.5";
  refreshBtn.style.cursor = isEnabled ? "pointer" : "not-allowed";
  refreshBtn.title = isEnabled ? "" : "Refresh available after data loads.";
}
// ===================================================
// 🌐 Global Fetch Wrapper (with timeout + spinner + alerts)
// ===================================================
async function safeFetch(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const overlay =
    document.getElementById("subscription-loading-overlay") ||
    document.getElementById("gameLoadingSpinner");

  if (overlay) overlay.classList.remove("hidden");

  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    clearTimeout(timeout);
    if (err.name === "AbortError") {
      alert("⚠️ Request timed out. Please check your connection and try again.");
    } else if (!navigator.onLine) {
      alert("⚠️ You appear to be offline. Please reconnect and try again.");
    } else {
      console.error("🌐 safeFetch error:", err);
      alert("⚠️ Error connecting to server. Please try again in a few seconds.");
    }
    throw err;
  } finally {
    if (overlay) overlay.classList.add("hidden");
  }
}


// ============================================================
// 🚀 Initialize UI Lockdown
// ============================================================
disableDataButtonsTemporarily();
setRefreshEnabled(false); // ⛔ Grey out refresh until first successful load

// ===================================================
// 📦 Pick Tracker — Banner + Platform Button Wiring
// ===================================================
document.addEventListener("DOMContentLoaded", () => {

  const clearBtn = document.getElementById("trackerClearBtn");
  const saveBtn = document.getElementById("trackerSaveBtn");

  const prizeBtn = document.getElementById("pickTrackerPrizePicksBtn");
  const dogBtn = document.getElementById("pickTrackerUnderdogBtn");
  const dabbleBtn = document.getElementById("pickTrackerDabbleBtn");

  // Initialize default platform UI
  updatePickTrackerBarUI();

// --------------------------------------------------
// 🏀 March Madness Model
// Premium OR universal 24-hour trial
// --------------------------------------------------

const openMarchMadnessBtn =
  document.getElementById(
    "openMarchMadnessBtn"
  );


if (openMarchMadnessBtn) {

  openMarchMadnessBtn.addEventListener(
    "click",
    async () => {

      const allowed =
        await canUseTrialFeatures();


      if (!allowed) {

        alert(
          "🏀 The March Madness Model requires Premium or an active 24-hour Full Access Trial."
        );


        return;

      }


      console.log(
        "🏀 Opening March Madness page"
      );


      window.location.href =
        "march-madness.html";

    }
  );

}




  // -----------------------------
  // Clear button
  // -----------------------------
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      clearPickTrackerSelections();
      updatePickTrackerBarUI();
      console.log("🧹 Pick Tracker cleared via banner");
    });
  }


  // -----------------------------
  // Save button
  // -----------------------------
  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      console.log("💾 Save Slip clicked");
      savePickTrackerSlip();
    });
  }


  // -----------------------------
  // Platform buttons
  // -----------------------------
  if (prizeBtn) {
    prizeBtn.addEventListener("click", () => {
      setPickTrackerPlatform("prizepicks");
    });
  }

  if (dogBtn) {
    dogBtn.addEventListener("click", () => {
      setPickTrackerPlatform("underdog");
    });
  }

  if (dabbleBtn) {
    dabbleBtn.addEventListener("click", () => {
      setPickTrackerPlatform("dabble");
    });
  }


  // Initialize default platform UI
  updatePickTrackerBarUI();

});

// ===================================================
// 📈 GAME LINES
// Premium OR universal 24-hour trial
// ===================================================

const openGameLinesBtn =
  document.getElementById(
    "openGameLinesBtn"
  );


if (openGameLinesBtn) {
  openGameLinesBtn.addEventListener("click", async () => {
    if (openGameLinesBtn.disabled) return;
    openGameLinesBtn.disabled = true;
    try {
      const {data:{session}} = await supabase.auth.getSession();
      if (!session?.user) { openAuthModal("signup"); return; }
      if (!window.hasPremiumAccess) await refreshFreePassStatus();
      if (window.hasPremiumAccess || hasActiveSiteTrial()) {
        window.location.href = "game-lines.html";
      } else if (window.freePassSport === "baseball_mlb" && isFreePassActiveForSport("baseball_mlb")) {
        window.location.href = "game-lines.html?trial=mlb";
      } else {
        alert("Game Lines requires Premium or an active trial.");
      }
    } catch {
      alert("Could not check access. Please try again.");
    } finally {
      openGameLinesBtn.disabled = false;
    }
  });
}

// ===================================================
// 🧠 DRAFTKINGS OPTIMIZER
// Premium OR universal 24-hour trial
// ===================================================

const openDkOptimizerBtn =
  document.getElementById(
    "openDkOptimizerBtn"
  );


if (openDkOptimizerBtn) {

  openDkOptimizerBtn.addEventListener(
    "click",
    async () => {

      const allowed =
        await canUseTrialFeatures();


      if (!allowed) {

        alert(
          "The DraftKings Lineup Optimizer " +
          "requires Premium or an active " +
          "24-hour Full Access Trial."
        );

        return;
      }


      window.location.href =
        "dk-optimizer.html";

    }
  );

}





// Market Containers
const hockeyMarkets = document.getElementById("icehockey_nhlMarkets");
const ncaabMarkets = document.getElementById("basketball_ncaabMarkets");
const wnbaMarkets = document.getElementById("basketball_wnbaMarkets"); // ✅ FIXED
const footballMarkets = document.getElementById("footballMarkets");
const nbaMarkets = document.getElementById("nbaMarkets");
const mlbMarkets = document.getElementById("mlbMarkets");

const sportButtons =
  document.querySelectorAll(
    ".sport-buttons button[data-sport]"
  );

// ===================================================
// 🔐 SPORT BUTTON ACCESS UI
// Premium = all sports
// MLB Free Pass = MLB active, other sports visible + locked
// ===================================================
function updateSportAccessUI() {

  const buttons =
    document.querySelectorAll(
      ".sport-buttons button[data-sport]"
    );


  const hasUniversalTrial =
    !window.hasPremiumAccess &&
    hasActiveSiteTrial();


  const hasLegacyMlbTrial =
    !window.hasPremiumAccess &&
    window.hasActiveFreePass &&
    window.freePassSport ===
      "baseball_mlb" &&
    isFreePassActiveForSport(
      "baseball_mlb"
    );


  buttons.forEach(
    btn => {

      const sport =
        btn.dataset.sport;


      // Reset first
      btn.classList.remove(
        "trial-locked-sport"
      );

      btn.removeAttribute(
        "aria-disabled"
      );

      btn.title =
        "";


      // Paid account
      if (
        window.hasPremiumAccess
      ) {
        return;
      }


      // Universal trial:
      // everything unlocked.
      if (
        hasUniversalTrial
      ) {
        return;
      }


      // Existing legacy MLB pass:
      // preserve old behavior until it expires.
      if (
        hasLegacyMlbTrial &&
        sport !==
          "baseball_mlb"
      ) {

        btn.classList.add(
          "trial-locked-sport"
        );

        btn.setAttribute(
          "aria-disabled",
          "true"
        );

        btn.title =
          "This legacy Free Pass includes MLB only.";

      }

    }
  );

}
// 🎮 Game UI Elements
const gameFilterContainer = document.getElementById("gameFilterContainer");
const gameButtonContainer = document.getElementById("gameButtonContainer");
const gameSpinnerOverlay = document.getElementById("gameLoadingSpinner");
const selectAllGamesBtn = document.getElementById("selectAllGames");
const deselectAllGamesBtn = document.getElementById("deselectAllGames");
const gameSearchInput = document.getElementById("gameSearch");




// ============================================================
// 💳 Stripe Checkout + Subscription Management (Frontend)
// ============================================================

// --------------
// 🧩 Forgot Password
// --------------
document.getElementById("forgot-btn")?.addEventListener("click", async () => {
  const email = prompt("Enter your email to reset your password:");
  if (!email) return;

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) throw error;
    alert("✅ Password reset link sent! Check your email.");
  } catch (err) {
    console.error("Password reset error:", err);
    alert("❌ Unable to send password reset email.");
  }
});

// ===================================================
// 💳 Subscribe (Stripe Checkout Session)
// ===================================================
// R44 · Share checkout between the trial banner and My Account.
let bt44Busy=false;
async function bt44Checkout(){
 if(bt44Busy)return;
 bt44Busy=true;
 const controls=[...document.querySelectorAll('#subscribeBtn,#freePassUpgradeBtn,#r41trial .bt44buy')];
 const labels=controls.map(b=>b.textContent);
 controls.forEach(b=>{b.disabled=true;b.textContent='Opening Stripe…'});
 try{
  const {data:{session}}=await supabase.auth.getSession();
  if(!session?.access_token)throw Error('Sign in again to continue.');
  const response=await fetch(window.API_BASE+'/api/create-checkout-session',{
   method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
   // Older R38 servers still require these fields during the rollout. R44 ignores them.
   body:JSON.stringify({user_id:session.user.id,price_id:'price_1SQwKqRQcEP77lM7mAFxdp6T'}),signal:AbortSignal.timeout(30000),cache:'no-store',redirect:'error'
  });
  const data=await response.json();
  if(!response.ok)throw Error(response.status===401?'Sign in again to continue.':typeof data.detail==='string'?data.detail:'Unable to open Stripe. Please try again.');
  if(new URL(data.url).origin!=='https://checkout.stripe.com')throw Error('Unexpected checkout address. Contact support.');
  if((await supabase.auth.getSession()).data.session?.user?.id!==session.user.id)throw Error('Account changed. Sign in again.');
  location.assign(data.url)
 }catch(e){
  alert(e.name==='Error'?e.message:'Could not open checkout. Check your connection and try again.')
 }finally{
  bt44Busy=false;controls.forEach((b,i)=>{b.disabled=false;b.textContent=labels[i]})
 }
}
document.getElementById('subscribeBtn')?.addEventListener('click',bt44Checkout);

// 🛑 Cancel Subscription (End at Period End)
// ===================================================
document.getElementById("cancel-subscription-btn")?.addEventListener("click", async () => {
  const cancelBtn = document.getElementById("cancel-subscription-btn");

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return alert("⚠️ You must be logged in to cancel your subscription.");

    if (!confirm("Are you sure you want to cancel your subscription at the period end?")) return;

    cancelBtn.disabled = true;
    cancelBtn.textContent = "Processing...";
    cancelBtn.style.opacity = "0.6";

    const data = await safeFetch(`${window.API_BASE}/api/cancel-subscription`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id }),
    });

    if (data?.success) {
      alert("✅ Your subscription will end at the current billing period.");
      checkSubscriptionStatus(user.id);
    } else {
      alert("⚠️ Unable to cancel subscription. Please contact support.");
    }
  } catch (err) {
    console.error("❌ Cancel subscription error:", err);
    alert("⚠️ Error connecting to server. Please try again shortly.");
  } finally {
    cancelBtn.disabled = false;
    cancelBtn.textContent = "Cancel Subscription";
    cancelBtn.style.opacity = "1";
  }
});



// ===================================================
// 🔄 Resume Subscription (Reactivate)
// ===================================================
document.getElementById("resume-subscription-btn")?.addEventListener("click", async () => {
  const resumeBtn = document.getElementById("resume-subscription-btn");

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return alert("⚠️ You must be logged in to resume your subscription.");

    resumeBtn.disabled = true;
    resumeBtn.textContent = "Resuming...";
    resumeBtn.style.opacity = "0.6";

    const data = await safeFetch(`${window.API_BASE}/api/resume-subscription`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id }),
    });

    if (data?.success) {
      alert("✅ Your subscription has been resumed successfully!");
      checkSubscriptionStatus(user.id);
    } else {
      alert("⚠️ Unable to resume subscription. Please contact support.");
    }
  } catch (err) {
    console.error("❌ Resume subscription error:", err);
    alert("⚠️ Error connecting to server. Please try again shortly.");
  } finally {
    resumeBtn.disabled = false;
    resumeBtn.textContent = "Resume Subscription";
    resumeBtn.style.opacity = "1";
  }
});



// ===================================================
// 🧾 Manage Billing Button (Stripe Portal)
// ===================================================
document.getElementById("manageBillingBtn")?.addEventListener("click", async () => {
  const manageBillingBtn = document.getElementById("manageBillingBtn");

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return alert("⚠️ You must be signed in to manage your billing.");

    manageBillingBtn.disabled = true;
    manageBillingBtn.textContent = "Opening...";
    manageBillingBtn.style.opacity = "0.6";

    const customerData = await safeFetch(`${window.API_BASE}/api/get-customer-id?user_id=${user.id}`);
    const customer_id = customerData?.customer_id;
    if (!customer_id) return alert("⚠️ Unable to retrieve your billing information.");

    const portalData = await safeFetch(`${window.API_BASE}/api/create-billing-portal-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customer_id }),
    });

    if (!portalData?.url) throw new Error("No billing portal URL returned.");

    window.location.href = portalData.url;
  } catch (err) {
    console.error("❌ Billing portal error:", err);
    alert("⚠️ We couldn’t open your billing page. Please try again in a few seconds.");
  } finally {
    manageBillingBtn.disabled = false;
    manageBillingBtn.textContent = "Manage Billing";
    manageBillingBtn.style.opacity = "1";
  }
});

// ===================================================
// 🎁 Free Sport Pass — Frontend Status
// ===================================================
function isFreePassActiveForSport(
  sport
) {

  if (
    !window.hasActiveFreePass
  ) {
    return false;
  }

  if (
    !window.freePassExpiresAt
  ) {
    return false;
  }


  const expiresAt =
    new Date(
      window.freePassExpiresAt
    );


  if (
    Number.isNaN(
      expiresAt.getTime()
    )
    ||
    expiresAt <= new Date()
  ) {

    window.hasActiveFreePass =
      false;

    return false;
  }


  const scope =
    String(
      window.freePassSport ||
      ""
    )
      .trim()
      .toLowerCase();


  const requestedSport =
    String(
      sport ||
      ""
    )
      .trim()
      .toLowerCase();


  // Universal trial
  if (
    scope ===
    "all_access"
  ) {
    return true;
  }


  // Legacy sport-specific trial
  return (
    requestedSport &&
    scope === requestedSport
  );

}
function hasActiveSiteTrial() {

  if (
    !window.hasActiveFreePass ||
    window.freePassSport !==
      "all_access" ||
    !window.freePassExpiresAt
  ) {

    return false;

  }


  const expires =
    new Date(
      window.freePassExpiresAt
    );


  return (
    !Number.isNaN(
      expires.getTime()
    )
    &&
    expires > new Date()
  );

}

// ===================================================
// 🎁 Refresh Free Pass Status From Backend
// ===================================================
async function refreshFreePassStatus(signal = undefined, report = null) {

  // Reset first so another account cannot inherit state
  window.freePassUsed = false;
  window.freePassSport = null;
  window.freePassExpiresAt = null;
  window.hasActiveFreePass = false;

  try {

    const {
      data: { session }
    } =
      await supabase.auth.getSession();

    if (signal?.aborted) return false;
    if (!session?.access_token) {

      updateMlbFreePassUI();

      return false;
    }


    const res =
      await fetch(
        `${window.API_BASE}/api/free-pass-status`,
        {
          signal,
          headers: {
            Authorization:
              `Bearer ${session.access_token}`
          }
        }
      );


    if (signal?.aborted) return false;
    if (!res.ok) {
      if (signal) throw Object.assign(new Error("Access check failed"), {status: res.status});

      console.warn(
        "⚠️ Free pass status request failed:",
        res.status
      );

      updateMlbFreePassUI();

      return false;
    }


    const data =
      await res.json();
    if (signal?.aborted) return false;

    const pass =
      data?.free_pass || {};


    window.freePassUsed =
      Boolean(pass.used);

    window.freePassSport =
      pass.sport || null;

    window.freePassExpiresAt =
      pass.expires_at || null;


    const expiresAt =
      window.freePassExpiresAt
        ? new Date(
            window.freePassExpiresAt
          )
        : null;


    window.hasActiveFreePass =
      Boolean(
        window.freePassUsed &&
        window.freePassSport &&
        expiresAt &&
        !Number.isNaN(
          expiresAt.getTime()
        ) &&
        expiresAt > new Date()
      );


    console.log(
      "🎁 Free pass status:",
      {
        active:
          window.hasActiveFreePass,

        sport:
          window.freePassSport,

        expires:
          window.freePassExpiresAt
      }
    );


    if (report && typeof pass.used === "boolean") report(pass);
    // Update all free-pass UI
    updateMlbFreePassUI();


    return window.hasActiveFreePass;


  } catch (err) {
    if (signal) throw err;

    console.error(
      "❌ Free pass status error:",
      err
    );

    updateMlbFreePassUI();

    return false;
  }

}

// ===================================================
// 🔐 MLB TRIAL FEATURE ACCESS
// Premium = full access
// Active MLB pass = MLB trial features
// ===================================================
async function canUseTrialFeatures() {

  const {
    data: { session }
  } =
    await supabase.auth.getSession();


  if (!session?.user) {

    openAuthModal(
      "signup"
    );

    return false;
  }


  if (
    window.hasPremiumAccess
  ) {

    return true;
  }


  await refreshFreePassStatus();


  return (
    hasActiveSiteTrial()
  );

}
// ===================================================
// 🎟️ FULL ACCESS TRIAL — CUSTOMER UI
//
// Function name retained for compatibility with
// existing calls elsewhere in script.js.
// ===================================================

function updateMlbFreePassUI() {

  const freePassBtn =
    document.getElementById(
      "startMlbFreePassBtn"
    );


  const message =
    document.getElementById(
      "freePassMessage"
    );


  const banner =
    document.getElementById(
      "freePassBanner"
    );


  const bannerExpires =
    document.getElementById(
      "freePassBannerExpires"
    );


  // ===================================================
  // 🧹 DEFAULT UI STATE
  // ===================================================

  if (freePassBtn) {

    freePassBtn.style.display =
      "none";

  }


  if (message) {

    message.style.display =
      "none";

    message.innerHTML =
      "";

  }


  if (banner) {

    banner.style.display =
      "none";

  }


  if (bannerExpires) {

    bannerExpires.textContent =
      "";

  }


  // ===================================================
  // 💳 PREMIUM USER
  // ===================================================

  if (
    window.hasPremiumAccess
  ) {

    updateSportAccessUI();


    console.log(
      "💳 Premium account — trial UI hidden"
    );


    return;

  }


  const scope =
    String(
      window.freePassSport ||
      ""
    )
      .trim()
      .toLowerCase();


  const isUniversalTrial =
    scope ===
      "all_access";


  const isLegacyMlbTrial =
    scope ===
      "baseball_mlb";


  // ===================================================
  // 🎟️ ACTIVE FREE PASS
  // ===================================================

  if (
    window.hasActiveFreePass &&
    window.freePassExpiresAt &&
    (
      isUniversalTrial ||
      isLegacyMlbTrial
    )
  ) {

    const expires =
      new Date(
        window.freePassExpiresAt
      );


    const expiresText =
      expires.toLocaleString(
        "en-US",
        {

          timeZone:
            "America/Chicago",

          month:
            "short",

          day:
            "numeric",

          hour:
            "numeric",

          minute:
            "2-digit"

        }
      );


    if (banner) {
      const title = banner.querySelector(".free-pass-banner-title");
      const detail = banner.querySelector(".free-pass-premium-line");
      if (title) title.textContent = isUniversalTrial
        ? "Your 24-hour Full Access Trial is active."
        : "Your MLB trial is active.";
      if (detail) detail.hidden = !isUniversalTrial;
      const intro = banner.querySelector(".free-pass-banner-text > div");
      if (intro) intro.textContent = isUniversalTrial
        ? "Your trial ends automatically. No card is needed for the trial."
        : "Your existing pass covers baseball only.";
      banner.style.display = "block";

    }


    if (bannerExpires) {

      bannerExpires.textContent =

        isUniversalTrial

          ? (
              `Full Access Trial ends ${expiresText} CT.`
            )

          : (
              `Legacy MLB Free Pass ends ${expiresText} CT.`
            );

    }


    if (message) {

      message.innerHTML =
        "";

      message.style.display =
        "none";

    }


    updateSportAccessUI();


    console.log(
      isUniversalTrial
        ? "🎟️ Active Full Access Trial UI shown"
        : "⚾ Active legacy MLB pass UI shown"
    );


    return;

  }


  // ===================================================
  // ⛔ PASS ALREADY USED / EXPIRED
  // ===================================================

  if (
    window.freePassUsed
  ) {

    if (message) {

      message.innerHTML = `
        Your one-time 24-hour trial
        has expired.
        <br>
        You can subscribe to keep access.
      `;


      message.style.display =
        "block";

    }


    updateSportAccessUI();


    return;

  }


  // ===================================================
  // ✅ NEW / ELIGIBLE FREE ACCOUNT
  // ===================================================

  if (freePassBtn) {

    freePassBtn.style.display =
      "inline-block";


    freePassBtn.textContent =
      "Try Full Access Free for 24 Hours";

  }


  if (message) {

    message.innerHTML = `
      One 24-hour trial per account. No card required. The trial ends automatically.
    `;


    message.style.display =
      "block";

  }


  updateSportAccessUI();

}


// ===================================================
// 💳 FREE PASS BANNER → EXISTING STRIPE CHECKOUT
// ===================================================
document
  .getElementById(
    "freePassUpgradeBtn"
  )
  ?.addEventListener(
    "click",
    () => {

      const existingSubscribeBtn =
        document.getElementById(
          "subscribeBtn"
        );

      if (!existingSubscribeBtn) {

        console.error(
          "❌ Subscribe button not found"
        );

        return;
      }


      console.log(
        "💳 Free-pass user selected Premium upgrade"
      );


      // Reuse your EXISTING checkout logic.
      existingSubscribeBtn.click();

    }
  );


// ===================================================
// 🎟️ ACTIVATE ONE-TIME 24-HOUR FULL ACCESS TRIAL
// ===================================================

document
  .getElementById(
    "startMlbFreePassBtn"
  )
  ?.addEventListener(
    "click",
    async () => {

      const btn =
        document.getElementById(
          "startMlbFreePassBtn"
        );


      if (!btn) {
        return;
      }


      const confirmed =
        confirm(
          "Start your 24-hour Full Access Trial now?\n\n" +
          "The 24-hour clock starts immediately and " +
          "can only be activated once per account."
        );


      if (!confirmed) {
        return;
      }


      try {

        btn.disabled =
          true;


        btn.textContent =
          "Activating Trial...";


        const {
          data: {
            session
          }
        } =
          await supabase.auth.getSession();


        if (
          !session?.access_token
        ) {

          throw new Error(
            "Please sign in before activating your Full Access Trial."
          );

        }


        const res =
          await fetch(
            `${window.API_BASE}/api/activate-free-pass`,
            {

              method:
                "POST",


              headers: {

                "Content-Type":
                  "application/json",

                Authorization:
                  `Bearer ${session.access_token}`

              },


              body:
                JSON.stringify({
                  sport:
                    "all_access"
                })

            }
          );


        const data =
          await res.json();


        if (!res.ok) {

          const detail =
            typeof data?.detail ===
              "string"

              ? data.detail

              : data?.detail?.message;


          throw new Error(
            detail ||
            "Unable to activate Full Access Trial."
          );

        }


        console.log(
          "🎟️ Full Access Trial activated:",
          data
        );


        // Get fresh pass state and redraw UI
        await refreshFreePassStatus();


        alert(
          "✅ Your 24-hour Full Access Trial is active!"
        );


      } catch (err) {

        console.error(
          "❌ Full Access Trial activation failed:",
          err
        );


        alert(
          err.message ||
          "Unable to activate your Full Access Trial."
        );


      } finally {

        btn.disabled =
          false;


        if (
          !window.hasActiveFreePass &&
          !window.freePassUsed
        ) {

          btn.textContent =
            "Try Full Access Free for 24 Hours";

        }

      }

    }
  );


// ===================================================
// 🔍 Check Subscription Status (Frontend UI Updater)
// ===================================================
// ===================================================
// 🔍 Check Subscription Status (Frontend UI Updater)
// ===================================================
async function checkSubscriptionStatus(user_id, r41subscription = null) {
  const overlay = document.getElementById("subscription-loading-overlay");
  if (overlay) overlay.classList.remove("hidden"); // 🔄 show spinner

  try {
    // ✅ Unified safe fetch with timeout + user alerts
    const data = r41subscription || await safeFetch(`${window.API_BASE}/api/subscription-details?user_id=${user_id}`);

    const subStatus = data.subscription_status || "inactive";
    const accessUntil = data.access_until;
    const lastPayment = data.last_payment_date;

    console.log("💳 Subscription status:", subStatus, "Access until:", accessUntil);

    // --- UI Elements ---
    const statusEl = document.getElementById("subscription-status");
    const accessEl = document.getElementById("access-until");
    const subscribeBtn = document.getElementById("subscribeBtn");
    const cancelBtn = document.getElementById("cancel-subscription-btn");
    const resumeBtn = document.getElementById("resume-subscription-btn");
    const manageBillingBtn = document.getElementById("manageBillingBtn");
    const loadBtn = document.getElementById("loadData");

    // 🧹 Reset all buttons + hide date
    [subscribeBtn, cancelBtn, resumeBtn, manageBillingBtn].forEach((btn) => {
      if (btn) btn.style.display = "none";
    });
    if (accessEl) accessEl.style.display = "none";


// -----------------------------------------------------------
// ⚙️ Enable or Disable Load Data Button
// -----------------------------------------------------------
const enableLoad = (enable) => {
  const loadBtn = document.getElementById("loadData");
  const refreshBtn = document.getElementById("refreshBtn");
  if (!loadBtn || !refreshBtn) return;

  [loadBtn, refreshBtn].forEach((btn) => {
    btn.disabled = !enable;
    btn.style.opacity = enable ? "1" : "0.5";
    btn.style.cursor = enable ? "pointer" : "not-allowed";
    btn.title = enable
      ? ""
      : "Data available only for active subscribers";
  });

  setRefreshEnabled(enable);
};

// ===================================================
// 🔐 Determine actual access
// ===================================================

const accessDate =
  accessUntil
    ? new Date(accessUntil)
    : null;

const hasFutureAccess =
  accessDate &&
  !Number.isNaN(accessDate.getTime()) &&
  accessDate > new Date();

const hasAccess =
  subStatus === "active" ||
  subStatus === "pending_cancel" ||
  hasFutureAccess;

window.hasPremiumAccess =
  Boolean(hasAccess);

// Also load authenticated free-pass status
let verifiedPass=false;
await refreshFreePassStatus(undefined,()=>{verifiedPass=true});

// Paid users can use everything.
// Free users must select their matching pass sport.
const hasCurrentAccess =
  window.hasPremiumAccess ||
  isFreePassActiveForSport(selectedSport);

// Update controls
enableLoad(hasCurrentAccess);


    // -----------------------------------------------------------
    // 🗓️ Handle Access Dates and Status Display
    // -----------------------------------------------------------
    if (accessUntil) {
      const accessDate = new Date(accessUntil);
      const today = new Date();
      const diffMs = accessDate - today;
      const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (subStatus === "pending_cancel") {
        accessEl.textContent = `Access until: ${accessDate.toLocaleDateString()} (${daysLeft} days left)`;
        accessEl.style.display = "block";
      } else if (subStatus === "inactive" || subStatus === "canceled") {
        accessEl.textContent =
          daysLeft > 0
            ? `Access until: ${accessDate.toLocaleDateString()} (${daysLeft} days left)`
            : `Access expired on ${accessDate.toLocaleDateString()}`;
        accessEl.style.display = "block";
      } else {
        // Active → hide date to avoid clutter
        accessEl.style.display = "none";
      }
    }

    // -----------------------------------------------------------
    // 🎛️ Determine Which Buttons to Show
    // -----------------------------------------------------------
    switch (subStatus) {
      case "active":
        if (cancelBtn) cancelBtn.style.display = "inline-block";
        if (manageBillingBtn) manageBillingBtn.style.display = "inline-block";
        break;

      case "pending_cancel":
        if (resumeBtn) resumeBtn.style.display = "inline-block";
        if (accessEl) accessEl.style.display = "block";
        break;

      case "inactive":
case "canceled": {

  let showSubscribe = true;

  // ===================================================
  // 🎁 ACTIVE FREE PASS
  //
  // The top banner already contains the Premium CTA,
  // so don't show a second Subscribe button here.
  // ===================================================
  if (window.hasActiveFreePass) {
    showSubscribe = false;
  }


  // R44: current access and Stripe status determine eligibility.
  if (hasAccess) showSubscribe=false;
  if (
    showSubscribe &&
    subscribeBtn
  ) {

    subscribeBtn.style.display =
      "inline-block";

  } else if (subscribeBtn) {

    subscribeBtn.style.display =
      "none";

  }


  break;
}

      default:
        if (subscribeBtn) subscribeBtn.style.display = "inline-block";
    }

    // -----------------------------------------------------------
    // 🧾 Update Text Status Label
    // -----------------------------------------------------------
    if (statusEl) {
      const label = subStatus
        .charAt(0)
        .toUpperCase() +
        subStatus.slice(1).replace("_", " ");
      statusEl.textContent = `Subscription: ${label}`;
      statusEl.style.color =
        subStatus === "active"
          ? "#22bb33"
          : subStatus === "pending_cancel"
          ? "#e67e22"
          : "#cc0000";
    }
    return verifiedPass || window.hasPremiumAccess ? data : null;
  } catch (err) {
    console.error("❌ Error fetching subscription status:", err);
    const statusEl = document.getElementById("subscription-status");
    if (statusEl) {
      statusEl.textContent = "Subscription: Error fetching status";
      statusEl.style.color = "#ff4444";
    }
    const loadBtn = document.getElementById("loadData");
    if (loadBtn) {
      loadBtn.disabled = true;
      loadBtn.style.opacity = "0.5";
      loadBtn.style.cursor = "not-allowed";
    }
  } finally {
    // ✅ Always hide overlay, even on failure
    if (overlay) overlay.classList.add("hidden");
  }
}


// ===================================================
// 🔧 Utility: Safe Event Binding
// ===================================================
function safeAddEventListener(
  el,
  evt,
  fn
) {

  if (
    el &&
    typeof el.addEventListener ===
      "function"
  ) {

    el.addEventListener(
      evt,
      fn
    );

  }

}


// ===================================================
// 🌍 GLOBAL DASHBOARD STATE
// ===================================================

let selectedSport =
  null;

let selectedMarkets =
  [];

let selectedGames =
  [];

let currentController =
  null;

const eventCache =
  {};
// ===================================================
// 📚 BTBT BOOKMAKER CONFIGURATION
//
// MODEL_SPORTSBOOKS:
// Always used internally for:
//   • sportsbook consensus
//   • fair / no-vig probability
//   • market median
//   • Brain / Fire signals
//
// DEFAULT_DISPLAY_BOOKS:
// Controls what the customer sees by default.
// Extra sportsbooks remain optional table columns.
// ===================================================

const MODEL_SPORTSBOOKS = [
  "fanduel",
  "draftkings",
  "betmgm",
  "fanatics",
  "caesars",
  "betrivers",
  "hardrock"
];


// ===================================================
// 👁️ DEFAULT VISIBLE TABLE BOOKS
// ===================================================

const DEFAULT_DISPLAY_BOOKS = [
  "fanduel",
  "draftkings",
  "betmgm",
  "fanatics",
  "prizepicks",
  "underdog",
  "dabble"
];


// ===================================================
// 🌍 ALL SUPPORTED BOOKS
// ===================================================

const ALL_BOOKS = [
  ...MODEL_SPORTSBOOKS,
  "prizepicks",
  "underdog",
  "dabble"
];


// ===================================================
// 📚 Global Bookmaker List
// ===================================================

const BOOKMAKERS = [
  ...ALL_BOOKS
];


// ===================================================
// 🧠 BACKWARD-COMPATIBLE CONSENSUS NAME
//
// Existing functions throughout script.js still
// reference CONSENSUS_BOOKS. It now means the full
// BTBT model sportsbook set.
// ===================================================

const CONSENSUS_BOOKS = [
  ...MODEL_SPORTSBOOKS
];


// ===================================================
// Legacy compatibility only.
// Display filters no longer control the model.
// ===================================================

const REQUIRED_CORE_BOOKS = [
  ...MODEL_SPORTSBOOKS
];
/** ===================================================
 * 🧮 Dynamic Consensus Price (SPORTSBOOKS ONLY, checkbox-aware)
 * =================================================== */
// ===================================================
// 🧮 MODEL CONSENSUS PRICE
//
// IMPORTANT:
// Table visibility does NOT affect this calculation.
// ===================================================

function getConsensusPrice(row) {

  if (!row) {
    return null;
  }


  const prices = [];


  for (
    const book
    of MODEL_SPORTSBOOKS
  ) {

    const price =
      getSafePrice(
        row,
        book
      );


    if (
      price !== null &&
      price !== undefined &&
      Number.isFinite(price)
    ) {

      prices.push(
        price
      );

    }

  }


  if (
    prices.length === 0
  ) {

    return null;

  }


  const avg =
    prices.reduce(
      (sum, price) =>
        sum + price,
      0
    )
    /
    prices.length;


  return Number.isFinite(avg)
    ? Math.round(avg)
    : null;
}

// ===================================================
// 📱 Mobile-friendly toast notification
// ===================================================
function showToast(message, type = "error") {

  let toast =
    document.getElementById("filter-toast");

  if (!toast) {

    toast =
      document.createElement("div");

    toast.id = "filter-toast";

    document.body.appendChild(toast);

  }

  toast.textContent = message;

  toast.className = "";
  toast.classList.add("show");

  if (type === "success")
    toast.classList.add("success");

  if (type === "info")
    toast.classList.add("info");

  // auto hide
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);

}

// ---------------------------------------------------
// Helpers
// ---------------------------------------------------
function sanitizeSavedBooks(saved) {

  if (!Array.isArray(saved)) {
    return [];
  }


  const cleaned =
    saved.filter(
      book =>
        ALL_BOOKS.includes(
          String(book)
            .toLowerCase()
        )
    );


  return [
    ...new Set(
      cleaned
    )
  ];
}

function persistSelectedBooks() {
  localStorage.setItem(
    "selectedBooks",
    JSON.stringify([...window.selectedBooks])
  );
}


function syncBookmakerCheckboxes() {
  const container = document.getElementById("bookmaker-filters");
  if (!container) return;

  const checkboxes = container.querySelectorAll("input[type='checkbox']");
  checkboxes.forEach(cb => {
    cb.checked = window.selectedBooks.has(cb.value.toLowerCase());
  });
}

function getSelectedBooksArray() {

  const selected =
    window.selectedBooks;


  if (
    !(selected instanceof Set) ||
    selected.size === 0
  ) {

    return [
      ...DEFAULT_DISPLAY_BOOKS
    ];

  }


  return [
    ...selected
  ];
}

// Expose helper (if other parts of script.js call it)
window.getSelectedBooksArray = getSelectedBooksArray;


function getEdgeClass(dfsLine, consensus, bestSide, noVigProb) {
  if (!dfsLine || !consensus || !bestSide) return "";

  const diff = dfsLine - consensus;
  const absDiff = Math.abs(diff);

  const HIGH_CONF = 0.56;

  // ❌ WRONG SIDE
  if (bestSide === "over" && dfsLine > consensus) return "edge-red";
  if (bestSide === "under" && dfsLine < consensus) return "edge-red";

  // 🔥 STRONG EDGE
  if (absDiff >= 0.5) return "edge-green-strong";

  // 👍 SMALL EDGE
  if (absDiff >= 0.25) return "edge-green";

  // 🧠 HIGH PROBABILITY SAVE
  if (noVigProb >= HIGH_CONF) return "edge-yellow-strong";

  return "edge-yellow";
}

function extractLine(value) {
  if (!value) return null;
  const match = value.toString().match(/[\d.]+/);
  return match ? parseFloat(match[0]) : null;
}

function parseBestSide(bestNoVigText) {
  if (!bestNoVigText) return null;
  return bestNoVigText.toLowerCase().includes("over") ? "over" : "under";
}

function parseNoVig(bestNoVigText) {
  if (!bestNoVigText) return 0;
  const match = bestNoVigText.match(/(\d+(\.\d+)?)%/);
  return match ? parseFloat(match[1]) / 100 : 0;
}
// ---------------------------------------------------
// Init state ONCE
// ---------------------------------------------------
function initializeBookmakerState() {
  let saved = null;

  try {
    saved = JSON.parse(localStorage.getItem("selectedBooks"));
  } catch (e) {
    saved = null;
  }

  // ✅ FORCE defaults if nothing valid
  if (
  !Array.isArray(saved) ||
  saved.length === 0
) {

  saved = [
    ...DEFAULT_DISPLAY_BOOKS
  ];

}
  // ===================================================
// 🥊 UFC uses sportsbook books only
// ===================================================
if (window.selectedSport === "mma_mixed_martial_arts") {

  saved = [
    "fanduel",
    "draftkings",
    "betmgm",
    "fanatics"
  ];

}

  // ✅ sanitize
  saved = sanitizeSavedBooks(saved);

  // ✅ create global Set
  window.selectedBooks = new Set(saved);

  if (
  window.selectedBooks.size === 0
) {

  window.selectedBooks =
    new Set(
      DEFAULT_DISPLAY_BOOKS
    );

  persistSelectedBooks();

}


  // ✅ persist corrected version
  persistSelectedBooks();

  console.log("📚 Bookmaker state initialized:", [...window.selectedBooks]);

  // ✅ CRITICAL: sync checkboxes AFTER state exists
  setTimeout(syncBookmakerCheckboxes, 0);
}
// ===================================================
// ➕ OPTIONAL EXPANDED SPORTSBOOK FILTERS
//
// Adds the new sportsbook display controls to the
// existing bookmaker filter container.
//
// They start unchecked unless the user previously
// selected them.
//
// IMPORTANT:
// These control TABLE VISIBILITY ONLY.
// BTBT always uses MODEL_SPORTSBOOKS internally.
// ===================================================

function ensureExpandedSportsbookFilters() {

  const container =
    document.getElementById(
      "bookmaker-filters"
    );


  if (!container) {
    return;
  }


  if (
    document.getElementById(
      "expandedSportsbookFilters"
    )
  ) {

    return;

  }


  const wrapper =
    document.createElement(
      "div"
    );


  wrapper.id =
    "expandedSportsbookFilters";


  wrapper.style.display =
    "flex";

  wrapper.style.flexWrap =
    "wrap";

  wrapper.style.alignItems =
    "center";

  wrapper.style.gap =
    "8px";

  wrapper.style.marginTop =
    "8px";


  wrapper.innerHTML = `

    <span
      style="
        font-weight:700;
        font-size:12px;
        opacity:0.8;
      "
    >
      More Sportsbooks:
    </span>


    <label>
      <input
        type="checkbox"
        value="caesars"
      >
      Caesars
    </label>


    <label>
      <input
        type="checkbox"
        value="betrivers"
      >
      BetRivers
    </label>


    <label>
      <input
        type="checkbox"
        value="hardrock"
      >
      Hard Rock
    </label>

  `;


  container.appendChild(
    wrapper
  );

}
// ---------------------------------------------------
// Bind checkbox listeners (safe, single-bind)
// ---------------------------------------------------
// ---------------------------------------------------
// Bind checkbox listeners (ENFORCE ≥1 CORE SPORTSBOOK)
// ---------------------------------------------------
// ===================================================
// 👁️ BOOKMAKER DISPLAY FILTER LISTENERS
//
// These checkboxes now control TABLE DISPLAY ONLY.
// They do NOT change BTBT consensus or no-vig logic.
// ===================================================

function attachBookmakerListeners() {

  const container =
    document.getElementById(
      "bookmaker-filters"
    );


  if (!container) {
    return;
  }


  const checkboxes =
    container.querySelectorAll(
      "input[type='checkbox']"
    );


  checkboxes.forEach(
    checkbox => {

      if (
        checkbox.dataset.bound ===
        "1"
      ) {

        return;

      }


      checkbox.dataset.bound =
        "1";


      checkbox.addEventListener(
        "change",
        () => {

          const book =
            String(
              checkbox.value ||
              ""
            )
              .toLowerCase();


          if (!book) {
            return;
          }


          if (
            checkbox.checked
          ) {

            window.selectedBooks.add(
              book
            );

          } else {

            window.selectedBooks.delete(
              book
            );

          }


          persistSelectedBooks();


          console.log(
            "👁️ Visible bookmaker columns:",
            [
              ...window.selectedBooks
            ]
          );


          if (
            window.lastRenderedData?.length
          ) {

            rerenderConsensusTable(
              window.lastRenderedData
            );

          }

        }
      );

    }
  );

}

// ---------------------------------------------------
// Single DOMContentLoaded init for bookmaker filters
// ---------------------------------------------------
document.addEventListener(
  "DOMContentLoaded",
  () => {

    ensureExpandedSportsbookFilters();

    initializeBookmakerState();

    syncBookmakerCheckboxes();

    attachBookmakerListeners();

  }
);







// ===================================================
// ⭐ LOAD TEAM LOGOS FROM JSON
// ===================================================
let TEAM_LOGO_MAP = {};

async function loadMetaMaps() {
  try {
    // FIXED: correct relative path for Live Server
    const res = await fetch("team_logos.json");

    TEAM_LOGO_MAP = await res.json();
    console.log("Loaded TEAM_LOGO_MAP:", Object.keys(TEAM_LOGO_MAP).length);
  } catch (err) {
    console.error("Failed to load team_logos.json:", err);
    TEAM_LOGO_MAP = {};
  }
}

function normalizeTeamLogoKey(teamName) {
  return String(teamName || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bstate\b/g, "st")
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
// ===================================================
// ⭐ GET TEAM LOGO URL — supports direct college URLs
// ===================================================
function getTeamLogoUrl(teamName) {
  if (!teamName) {
    console.warn("❌ getTeamLogoUrl(): no teamName received");
    return null;
  }

  const exactKey = teamName.toLowerCase().trim();

  // Try exact match first.
  let meta = TEAM_LOGO_MAP[exactKey];

  // Then try normalized provider-name matching.
  if (!meta) {
    const wanted = normalizeTeamLogoKey(teamName);

    const matchedKey = Object.keys(TEAM_LOGO_MAP).find(
      key => normalizeTeamLogoKey(key) === wanted
    );

    if (matchedKey) {
      meta = TEAM_LOGO_MAP[matchedKey];
    }
  }

  if (!meta) {
    console.warn(`❌ No logo meta found for team="${teamName}"`);
    return null;
  }

  // NCAAF direct CFBD logo URL.
  if (meta.url) {
    return meta.url;
  }

  // Existing pro / legacy logo behavior.
  const baseByLeague = {
    nfl:   "https://a.espncdn.com/i/teamlogos/nfl/500",
    nba:   "https://a.espncdn.com/i/teamlogos/nba/500",
    mlb:   "https://a.espncdn.com/i/teamlogos/mlb/500",
    nhl:   "https://a.espncdn.com/i/teamlogos/nhl/500",
    ncaaf: "https://a.espncdn.com/i/teamlogos/ncaa/500",
    ncaab: "https://a.espncdn.com/i/teamlogos/ncaa/500"
  };

  const base = baseByLeague[meta.league];

  if (!base || !meta.slug) {
    console.warn(`❌ Invalid logo meta for team="${teamName}"`, meta);
    return null;
  }

  return `${base}/${meta.slug}.png`;
}


// ===================================================
// ⭐ EXTRACT TEAM NAMES ("Team A vs Team B")
// ===================================================
function extractTeams(eventStr) {
  if (!eventStr || typeof eventStr !== "string") return [null, null];

  const parts = eventStr.split(/vs/i);
  if (parts.length !== 2) return [null, null];

  return [
    parts[0].trim(),
    parts[1].trim()
  ];
}


// ===================================================
// 📇 Helper: build a sorted list for Tap-to-Card view
// ===================================================
function getSortedCardRows(baseData) {
  // 🚫 HARD STOP — no data means NO card rows
  if (!Array.isArray(baseData) || baseData.length === 0) {
    return [];
  }

  const key = window.activeOptimalFilter || null;

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function abs(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.abs(n) : 0;
  }

  // ✅ Work on a copy only
  const rows = baseData.slice();

  rows.sort((a, b) => {
    const ppA = num(a.PrizePicksDifference);
    const ppB = num(b.PrizePicksDifference);
    const udA = num(a.UnderdogDifference);
    const udB = num(b.UnderdogDifference);
    const nvA = num(a.NoVigWinProb);
    const nvB = num(b.NoVigWinProb);

    switch (key) {

      // ---------------------------------------------------
      // ⭐ PrizePicks + EV → sort descending by PP diff
      // ---------------------------------------------------
      case "prize":
        return ppB - ppA;

      // ---------------------------------------------------
      // ⭐ Underdog + EV → sort descending by UD diff
      // ---------------------------------------------------
      case "underdog":
        return udB - udA;

      // ---------------------------------------------------
      // ⭐ Point Value Plays → largest absolute point diff
      // ---------------------------------------------------
      case "fantasy":
      case "pointvalue":
        return Math.max(abs(udB), abs(ppB)) - Math.max(abs(udA), abs(ppA));

      // ---------------------------------------------------
      // ⭐ High Confidence → by No-Vig Win % descending
      // ---------------------------------------------------
      case "high":
        return nvB - nvA;

      // ---------------------------------------------------
      // ⭐ DFS Line Difference (>2)
      //     → largest absolute PP/UD difference
      // ---------------------------------------------------
      case "dfs":
        return Math.max(abs(ppB), abs(udB)) - Math.max(abs(ppA), abs(udA));

      // ---------------------------------------------------
      // ⭐ Default Sort → blended edge + EV boost
      // ---------------------------------------------------
      default:
        const edgeA = Math.max(abs(ppA), abs(udA));
        const edgeB = Math.max(abs(ppB), abs(udB));
        const boostA = nvA ? (nvA - 50) / 5 : 0;
        const boostB = nvB ? (nvB - 50) / 5 : 0;
        return (edgeB + boostB) - (edgeA + boostA);
    }
  });

  return rows;
}




// ===================================================
// 🌍 GLOBAL BOOKMAKER LIST (CANONICAL — LOWERCASE)
// MUST match checkbox values and ALL_BOOKS
// ===================================================
window.BOOKMAKERS = [
  ...ALL_BOOKS
];

/** Convert American odds → implied probability (0–1) */
function americanToProb(odds) {
  const v = Number(odds);
  if (!Number.isFinite(v)) return null;
  return v > 0 ? 100 / (v + 100) : (-v) / ((-v) + 100);
}

// ===================================================
// 🛡️ SAFE HELPER — correct casing lookup
// ===================================================
function getSafePrice(row, book) {

  if (!row || !book) return null;

  // Convert lowercase book → proper field prefix
  const keyMap = {
  fanduel:
    "Fanduel",

  draftkings:
    "DraftKings",

  betmgm:
    "BetMGM",

  fanatics:
    "Fanatics",

  caesars:
    "Caesars",

  betrivers:
    "BetRivers",

  hardrock:
    "HardRock",

  prizepicks:
    "PrizePicks",

  underdog:
    "Underdog",

  dabble:
    "Dabble"
};

  const proper = keyMap[book.toLowerCase()];
  if (!proper) return null;

 const val =
    row?.[`${proper}Price`];

  // Missing sportsbook prices must stay missing.
  // Number(null) and Number("") both equal 0 in JavaScript.
  if (
    val === null ||
    val === undefined ||
    val === ""
  ) {
    return null;
  }

  const num = Number(val);

  // 0 is not a valid American sportsbook price.
  return (
    Number.isFinite(num) &&
    num !== 0
  )
    ? num
    : null;
}






// ===================================================
// 🧮 Dynamic Consensus Point (sportsbooks only, checkbox-aware)
// ===================================================
// ===================================================
// 🧠 BTBT MODEL CONSENSUS POINT
//
// Prefer the backend ConsensusPoint because the
// backend already calculates it from all available
// MODEL_SPORTSBOOKS.
//
// Display checkboxes NEVER affect this.
// ===================================================

function getFilteredConsensusPoint(
  row,
  baseData
) {

  if (!row) {
    return null;
  }


  const rawBackendConsensus =
    row.ConsensusPoint;

  const backendConsensus =
    (
      rawBackendConsensus === null ||
      rawBackendConsensus === undefined ||
      rawBackendConsensus === ""
    )
      ? null
      : Number(
          rawBackendConsensus
        );


  if (
    Number.isFinite(
      backendConsensus
    ) &&
    backendConsensus > 0
  ) {

    return backendConsensus;

  }


  // ===================================================
  // FALLBACK
  // Rebuild from all model books if needed.
  // ===================================================

  const pointMap = {
    fanduel:
      "FanduelPoint",

    draftkings:
      "DraftKingsPoint",

    betmgm:
      "BetMGMPoint",

    fanatics:
      "FanaticsPoint",

    caesars:
      "CaesarsPoint",

    betrivers:
      "BetRiversPoint",

    hardrock:
      "HardRockPoint"
  };


  const points = [];


  MODEL_SPORTSBOOKS.forEach(
    book => {

      const field =
        pointMap[book];


      const value =
        Number(
          row?.[field]
        );


      if (
        Number.isFinite(value) &&
        value > 0
      ) {

        points.push(
          value
        );

      }

    }
  );


  if (
    points.length === 0
  ) {

    return null;

  }


  return (
    points.reduce(
      (sum, value) =>
        sum + value,
      0
    )
    /
    points.length
  );

}

// ===================================================
// 🧠 TRUE CONSENSUS (IGNORES FILTERS — ALWAYS FULL MARKET)
// ===================================================
// ===================================================
// 🧠 TRUE BTBT CONSENSUS
// ===================================================

function getTrueConsensusPoint(row) {

  return getFilteredConsensusPoint(
    row
  );

}
// ===================================================
// 🧠 FACT CHECK MODE — GLOBAL SAFE INIT
// ===================================================

// ✅ ALWAYS define globally first
window.factCheckActive = false;
window.factCheckEnabled = window.factCheckEnabled || false;

const factCheckBtn = document.getElementById("factCheckBtn");

if (factCheckBtn && !window.factCheckEnabled) {

  factCheckBtn.addEventListener("click", () => {

    window.factCheckActive = !window.factCheckActive;

    factCheckBtn.style.backgroundColor =
      window.factCheckActive ? "#007bff" : "#333";

    console.log(
      window.factCheckActive
        ? "✅ Fact Check Mode enabled — click a row to inspect details."
        : "❌ Fact Check Mode disabled."
    );

  });

  window.factCheckEnabled = true;
}

// ===================================================
// 🔎 OPEN FACT CHECK MODAL (SAFE GLOBAL HANDLER)
// ===================================================
function openFactCheckModalLegacy(pick) {

  if (!pick) {
    console.warn("Fact Check called with invalid pick");
    return;
  }

  console.log("🔎 Fact Check Pick:", pick);

  // If you already have a modal system, call it here
  if (typeof showFactCheckModal === "function") {
    showFactCheckModal(pick);
    return;
  }

  // Safe fallback modal (never crashes)
  alert(
    `Fact Check\n\n` +
    `${pick.Description}\n` +
    `${pick.Market}\n\n` +
    `Consensus: ${pick.ConsensusPoint ?? "N/A"}`
  );
}


// ===================================================
// 🔎 SAFE FACT CHECK HELPER
//
// Uses ALL BTBT model sportsbooks regardless of
// which columns the customer has visible.
// ===================================================

function getFactCheckOdds(row) {

  if (!row) {
    return {
      book: null,
      odds: null
    };
  }


  for (
    const book
    of MODEL_SPORTSBOOKS
  ) {

    const odds =
      getSafePrice(
        row,
        book
      );


    if (
      Number.isFinite(
        odds
      )
    ) {

      return {
        book,
        odds
      };

    }

  }


  return {
    book: null,
    odds: null
  };
}

/** ===================================================
 * 🕹️ Toggle Refresh Button State
 * =================================================== */
function setRefreshEnabled(enabled) {

  const refreshBtn =
    document.getElementById("refreshBtn");

  if (!refreshBtn) return;

  if (enabled) {

    refreshBtn.disabled = false;
    refreshBtn.style.opacity = "";
    refreshBtn.style.cursor = "";
    refreshBtn.title = "";

  }
  else {

    refreshBtn.disabled = true;
    refreshBtn.style.opacity = "0.5";
    refreshBtn.style.cursor = "not-allowed";
    refreshBtn.title =
      "Load data first to enable refresh";

  }

}


// ===================================================
// 🔎 FACT CHECK MODAL — FAIR PROBABILITY AUDIT
// ===================================================
function openFactCheckModal(row) {
  if (!row) {
    alert("Fact Check Error: No row data available.");
    return;
  }

  const modal = document.getElementById("factCheckModal");
  const detailsEl = document.getElementById("factCheckDetails");
  if (!modal || !detailsEl) {
    console.error("Fact Check modal elements are missing.");
    return;
  }

  const sourceData =
    Array.isArray(window.fullDataset) && window.fullDataset.length
      ? window.fullDataset
      : Array.isArray(window.lastRenderedData) && window.lastRenderedData.length
      ? window.lastRenderedData
      : [];

  const curve = buildNoVigCurve(sourceData, row);
  const dfsEstimates = getDfsFairEstimates(sourceData, row);

  const fmtLine = value =>
    Number.isFinite(Number(value)) ? Number(value).toFixed(2) : "—";

  const fmtOdds = value => {
    const odds = Number(value);
    if (!Number.isFinite(odds)) return "—";
    return odds > 0 ? `+${odds}` : `${odds}`;
  };

const books = [

  [
    "FanDuel",
    "Fanduel"
  ],

  [
    "DraftKings",
    "DraftKings"
  ],

  [
    "BetMGM",
    "BetMGM"
  ],

  [
    "Fanatics",
    "Fanatics"
  ],

  [
    "Caesars",
    "Caesars"
  ],

  [
    "BetRivers",
    "BetRivers"
  ],

  [
    "Hard Rock",
    "HardRock"
  ]

];

  const sportsbookLines = books.map(([label, prefix]) =>
    `${label.padEnd(12)} Line ${fmtLine(row[`${prefix}Point`])} | Odds ${fmtOdds(row[`${prefix}Price`])}`
  );

  const curveLines = curve.length
    ? curve.map(point =>
        `${point.line.toFixed(2)}  Over ${point.over.toFixed(2)}% | Under ${point.under.toFixed(2)}%  (${point.booksUsed} book${point.booksUsed === 1 ? "" : "s"})`
      )
    : ["No valid same-line Over/Under sportsbook pairs were found."];

  const pairAuditLines = curve.length
    ? curve.flatMap(point =>
        (point.details || []).map(detail =>
          `${detail.book.padEnd(12)} ${point.line.toFixed(2)} | ` +
          `O ${fmtOdds(detail.overOdds)} / U ${fmtOdds(detail.underOdds)} → ` +
          `O ${detail.fairOver.toFixed(2)}% / U ${detail.fairUnder.toFixed(2)}%`
        )
      )
    : ["No paired sportsbook prices were available."];

  const estimateLines = dfsEstimates.length
    ? dfsEstimates.map(({ platform, line, estimate }) => {
        if (!estimate) {
          return `${platform.padEnd(12)} ${line.toFixed(2)} → unavailable (outside known fair-line range)`;
        }

        const method = estimate.method === "exact"
          ? "EXACT"
          : `INTERPOLATED ${estimate.lowerLine.toFixed(2)}–${estimate.upperLine.toFixed(2)}`;

        return (
          `${platform.padEnd(12)} ${line.toFixed(2)} → ` +
          `Over ${estimate.over.toFixed(2)}% | Under ${estimate.under.toFixed(2)}% ` +
          `[${method}; ${estimate.confidence.toUpperCase()} confidence]`
        );
      })
    : ["No DFS lines are available for this prop."];

  const medianPoint = getMarketMedianPoint(row);
  const clickedSide = getOutcomeSide(row);

  detailsEl.textContent =
`🧠 FACT CHECK DETAILS

Event: ${row.Event || "Unknown Event"}
Player: ${row.Description || "Unknown Player"}
Market: ${row.Market || "—"}
Outcome: ${row.Outcome || "—"}

Market Median: ${fmtLine(medianPoint)}
Book Average: ${fmtLine(row.ConsensusPoint)}

SPORTSBOOK DATA — CLICKED SIDE (${(clickedSide || "unknown").toUpperCase()})
${sportsbookLines.join("\n")}

FAIR PROBABILITY CURVE
${curveLines.join("\n")}

PAIRED ODDS USED FOR NO-VIG
${pairAuditLines.join("\n")}

DFS FAIR ESTIMATES
${estimateLines.join("\n")}

METHOD NOTES
• Exact = same sportsbook, same point, both Over and Under prices.
• Interpolated = log-odds estimate between two surrounding exact fair lines.
• One-sided raw implied prices are not labeled as no-vig.
• No extrapolation is performed outside the known line range.`;

  modal.style.display = "flex";

  const closeBtn = modal.querySelector(".close-btn");
  if (closeBtn) closeBtn.onclick = () => { modal.style.display = "none"; };

  modal.onclick = event => {
    if (event.target === modal) modal.style.display = "none";
  };
}

// ===================================================
// STRICT sportsbook-only list (never include DFS books)
// ===================================================
const SPORTSBOOKS = [
  "Fanduel",
  "DraftKings",
  "BetMGM",
  "Fanatics",
  "Caesars",
  "BetRivers",
  "HardRock"
];
/** ===================================================
 * 🧮 STEP 1: Compute true No-Vig fair probability (STRICT sportsbook-only)
 * — Requires BOTH Over and Under prices from same sportsbook
 * — NO FALLBACKS (prevents fake 100%)
 * =================================================== */
function computeNoVig(data, row) {

  const outcome =
    (row.Outcome || "").toLowerCase();

  const isOver =
    outcome.includes("over");

  const oppSide =
    isOver ? "under" :
    outcome.includes("under") ? "over" :
    null;

  if (!oppSide)
    return null;

  // find opposite row
  const opposite =
    data.find(r =>
      (r.Event || "").toLowerCase().trim() ===
      (row.Event || "").toLowerCase().trim() &&

      (r.Market || "").toLowerCase().trim() ===
      (row.Market || "").toLowerCase().trim() &&

      (r.Description || "").toLowerCase().trim() ===
      (row.Description || "").toLowerCase().trim() &&

      (r.Outcome || "").toLowerCase().includes(oppSide)
    );

  if (!opposite)
    return null;

  const fairValues = [];

  for (const book of SPORTSBOOKS) {

    const overOdds =
      Number(
        isOver
          ? row[`${book}Price`]
          : opposite[`${book}Price`]
      );

    const underOdds =
      Number(
        isOver
          ? opposite[`${book}Price`]
          : row[`${book}Price`]
      );

    if (
      !Number.isFinite(overOdds) ||
      !Number.isFinite(underOdds)
    )
      continue;

    const pOver =
      americanToProb(overOdds);

    const pUnder =
      americanToProb(underOdds);

    if (
      !Number.isFinite(pOver) ||
      !Number.isFinite(pUnder)
    )
      continue;

    const total =
      pOver + pUnder;

    if (total <= 0)
      continue;

    const fair =
      isOver
        ? (pOver / total) * 100
        : (pUnder / total) * 100;

    fairValues.push(fair);

  }

  if (!fairValues.length)
    return null;

  return fairValues.reduce((a,b)=>a+b,0) / fairValues.length;

}

/** ===================================================
 * 🧠 Table Fact-Check listener (With-Vig + True No-Vig comparison)
 * FULLY FIXED — NO SYNTAX ERRORS
 * =================================================== */
function attachFactCheckListener(data) {

  const tbody = document.querySelector("#results table tbody");
  if (!tbody) {
    console.warn("⚠️ Fact Check: tbody not found");
    return;
  }

  tbody.querySelectorAll("tr").forEach((tr) => {

    tr.addEventListener("click", () => {

      if (!window.factCheckActive) return;

      // Flash highlight
      tr.classList.add("flash-highlight");
      setTimeout(() => {
        tr.classList.remove("flash-highlight");
      }, 800);

      // Identify row
      const cells =
        Array.from(tr.querySelectorAll("td"))
          .map(td => td.textContent.trim());

      const eventName = cells[0];
      const description = cells[2];

      const index = tr.dataset.index;

let row = null;

if (
  index !== undefined &&
  window.lastRenderedData &&
  window.lastRenderedData[index]
) {
  row = window.lastRenderedData[index];
}

if (!row) {
  console.warn("⚠️ Fact Check row lookup failed, using fallback.");
  row = data.find(r =>
    (r.Description || "").trim() === description &&
    (r.Event || "").trim() === eventName
  );
}

if (!row) {
  alert("Fact Check Error: Could not locate sportsbook data.");
  return;
}


      if (!row) {
        console.warn("⚠️ Fact Check row not found");
        return;
      }

      // -------------------------------
      // 🧮 SPORTSBOOK ONLY books
      // -------------------------------

      let books =
        CONSENSUS_BOOKS.filter(b =>
          window.selectedBooks?.has(b)
        );

      if (books.length === 0)
        books = [...CONSENSUS_BOOKS];

      const impliedLines = [];
      const noVigLines = [];

      const fmtAmerican = (n) =>
        Number.isFinite(n)
          ? (n > 0 ? `+${n}` : `${n}`)
          : "N/A";

      const toProb = (odds) => {
        if (!Number.isFinite(odds)) return null;
        return odds > 0
          ? 100 / (odds + 100)
          : (-odds) / ((-odds) + 100);
      };

      const sideTxt =
        (row.Outcome || row.OverUnder || "")
        .toLowerCase();

      const rowIsOver = sideTxt.includes("over");
      const rowIsUnder = sideTxt.includes("under");

      const oppSide =
        rowIsOver ? "under"
        : rowIsUnder ? "over"
        : null;

      // find opposite row
      const opposite =
        oppSide
          ? (window.lastRenderedData || data).find(r =>
              (r.Event || "").toLowerCase().trim() === (row.Event || "").toLowerCase().trim() &&
              (r.Market || "").toLowerCase().trim() === (row.Market || "").toLowerCase().trim() &&
              (r.Description || "").toLowerCase().trim() === (row.Description || "").toLowerCase().trim() &&
              (r.Outcome || r.OverUnder || "").toLowerCase().includes(oppSide)
            )
          : null;

      for (const book of books) {

        const thisOdds =
          getSafePrice(row, book);

        const oppOdds =
          opposite
            ? getSafePrice(opposite, book)
            : null;

        const overOdds =
          rowIsOver ? thisOdds : oppOdds;

        const underOdds =
          rowIsOver ? oppOdds : thisOdds;

        const Otxt = fmtAmerican(overOdds);
        const Utxt = fmtAmerican(underOdds);

        const pO = toProb(overOdds);
        const pU = toProb(underOdds);

        const Owith =
          pO != null ? (pO * 100).toFixed(2) + "%" : "—";

        const Uwith =
          pU != null ? (pU * 100).toFixed(2) + "%" : "—";

        impliedLines.push(
          `• ${book}: O ${Otxt} / U ${Utxt} → Over ${Owith} | Under ${Uwith}`
        );

        if (pO != null && pU != null) {

          const total = pO + pU;

          if (total > 0) {

            const fairO =
              (pO / total) * 100;

            const fairU =
              (pU / total) * 100;

            noVigLines.push(
              `• ${book}: O ${Otxt} / U ${Utxt} → Over ${fairO.toFixed(2)}% | Under ${fairU.toFixed(2)}%`
            );

          }

        }
        else {

          noVigLines.push(
            `• ${book}: O ${Otxt} / U ${Utxt} → Over ${Owith} | Under ${Uwith}`
          );

        }

      }

      // -------------------------------
      // averages
      // -------------------------------

      const nv =
        computeNoVigBothSides(
          Array.isArray(window.fullDataset) &&
          window.fullDataset.length
            ? window.fullDataset
            : (
                window.lastRenderedData ||
                data
              ),
          row
        );

      const avgOverTxt =
        nv.avgOver != null
          ? nv.avgOver.toFixed(2) + "%"
          : "—";

      const avgUnderTxt =
        nv.avgUnder != null
          ? nv.avgUnder.toFixed(2) + "%"
          : "—";

      let rowSideFairTxt = "—";

      if (nv.sideIsOver && nv.avgOver != null)
        rowSideFairTxt = nv.avgOver.toFixed(2) + "%";

      if (nv.sideIsUnder && nv.avgUnder != null)
        rowSideFairTxt = nv.avgUnder.toFixed(2) + "%";

      if (rowSideFairTxt === "—" && nv.fallbackSide != null)
        rowSideFairTxt = nv.fallbackSide.toFixed(2) + "%";

      // -------------------------------
      // build modal text
      // -------------------------------

      const factText =
`🧠 FACT CHECK DETAILS
📊 ${row.Event} — ${row.Description} (${row.Outcome || "Even"})

Consensus Point: ${
  Number.isFinite(row.ConsensusPoint)
    ? row.ConsensusPoint.toFixed(2)
    : "—"
}

Average Price: ${
  Number.isFinite(getConsensusPrice(row))
    ? getConsensusPrice(row).toFixed(2)
    : "—"
}

📈 With-Vig Probabilities:
${impliedLines.join("\n")}

🎯 No-Vig Probabilities:
${noVigLines.join("\n")}

🧮 No-Vig Averages:
Over: ${avgOverTxt}
Under: ${avgUnderTxt}

➡️ Selected Side Fair:
${rowSideFairTxt}
`;

      // -------------------------------
      // show modal safely
      // -------------------------------

      const modal =
        document.getElementById("factCheckModal");

      const detailsEl =
        document.getElementById("factCheckDetails");

      const closeBtn =
        modal?.querySelector(".close-btn");

      if (!modal || !detailsEl || !closeBtn) {
        console.warn("⚠️ Fact check modal elements missing");
        return;
      }

      detailsEl.textContent = factText;

      modal.style.display = "flex";

      closeBtn.onclick =
        () => modal.style.display = "none";

      modal.onclick =
        (e) => {
          if (e.target === modal)
            modal.style.display = "none";
        };

    });

  });

}

// ===================================================
// 🧮 AVERAGE NO-VIG PROBABILITY
//
// Uses all BTBT model sportsbooks.
// Display filters do NOT affect this calculation.
// ===================================================

function getAverageNoVigProb(
  row,
  data
) {

  if (
    !row ||
    !Array.isArray(data)
  ) {

    return {
      avgOver: null,
      avgUnder: null,
      details: []
    };

  }


  const baseKey =
    `${(row.Event || "")
      .toLowerCase()
      .trim()}|` +
    `${(row.Market || "")
      .toLowerCase()
      .trim()}|` +
    `${(row.Description || "")
      .toLowerCase()
      .trim()}`;


  const side =
    String(
      row.Outcome ||
      row.OverUnder ||
      ""
    )
      .toLowerCase();


  const isOver =
    side.includes(
      "over"
    );


  const isUnder =
    side.includes(
      "under"
    );


  if (
    !isOver &&
    !isUnder
  ) {

    return {
      avgOver: null,
      avgUnder: null,
      details: []
    };

  }


  const oppositeSide =
    isOver
      ? "under"
      : "over";


  const opposite =
    data.find(
      candidate => {

        const candidateKey =
          `${(candidate.Event || "")
            .toLowerCase()
            .trim()}|` +
          `${(candidate.Market || "")
            .toLowerCase()
            .trim()}|` +
          `${(candidate.Description || "")
            .toLowerCase()
            .trim()}`;


        const candidateSide =
          String(
            candidate.Outcome ||
            candidate.OverUnder ||
            ""
          )
            .toLowerCase();


        return (
          candidateKey ===
            baseKey
          &&
          candidateSide.includes(
            oppositeSide
          )
        );

      }
    );


  if (!opposite) {

    return {
      avgOver: null,
      avgUnder: null,
      details: []
    };

  }


  const overValues = [];
  const underValues = [];
  const details = [];


  for (
    const book
    of MODEL_SPORTSBOOKS
  ) {

    const rowOdds =
      getSafePrice(
        row,
        book
      );


    const oppositeOdds =
      getSafePrice(
        opposite,
        book
      );


    const overOdds =
      isOver
        ? rowOdds
        : oppositeOdds;


    const underOdds =
      isOver
        ? oppositeOdds
        : rowOdds;


    const overProb =
      americanToProb(
        overOdds
      );


    const underProb =
      americanToProb(
        underOdds
      );


    if (
      !Number.isFinite(overProb) ||
      !Number.isFinite(underProb)
    ) {

      continue;

    }


    const total =
      overProb +
      underProb;


    if (
      total <= 0
    ) {

      continue;

    }


    const fairOver =
      (
        overProb /
        total
      ) * 100;


    const fairUnder =
      (
        underProb /
        total
      ) * 100;


    overValues.push(
      fairOver
    );


    underValues.push(
      fairUnder
    );


    details.push({
      book,
      noVigOver:
        fairOver,
      noVigUnder:
        fairUnder
    });

  }


  if (
    overValues.length === 0
  ) {

    return {
      avgOver: null,
      avgUnder: null,
      details: []
    };

  }


  const avgOver =
    overValues.reduce(
      (sum, value) =>
        sum + value,
      0
    )
    /
    overValues.length;


  const avgUnder =
    underValues.reduce(
      (sum, value) =>
        sum + value,
      0
    )
    /
    underValues.length;


  return {

    avgOver:
      Number.isFinite(avgOver)
        ? avgOver
        : null,

    avgUnder:
      Number.isFinite(avgUnder)
        ? avgUnder
        : null,

    details

  };
}








// ===================================================
// 🧹 Final Smart Dedupe — ignore small consensus noise
// ===================================================
function dedupeMarkets(data) {
  const grouped = {};

  for (const row of data) {
    const isAlt =
      row.IsAlternateMarket === true ||
      row.PrizePicksIsAlternate === true;

    const altLine = isAlt
      ? (
          row.SourceLinePoint ??
          row.PrizePickPoint ??
          row.ConsensusPoint ??
          ""
        )
      : "standard";

    const variant = isAlt
      ? (row.PrizePicksVariant || "alternate")
      : "standard";

    const key =
      `${row.Event}|${row.Market}|${row.Description}|` +
      `${(row.Outcome || "").toLowerCase()}|${altLine}|${variant}`;

    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(row);
  }

  const results = [];

  for (const [key, rows] of Object.entries(grouped)) {
    if (rows.length === 1) {
      results.push(rows[0]);
      continue;
    }

    // Sort by strongest edge (NoVigProb), fallback to consensus value
    rows.sort((a, b) => {
      const pA = parseFloat(a.NoVigProb ?? 0);
      const pB = parseFloat(b.NoVigProb ?? 0);

      if (Math.abs(pB - pA) > 0.01) return pB - pA;

      const cA = parseFloat(a.ConsensusPoint ?? 0);
      const cB = parseFloat(b.ConsensusPoint ?? 0);

      return cB - cA; // simple fallback sort
    });

    results.push(rows[0]);
  }

  return results;
}


// ===================================================
// 🏟️ Refresh Button beside Date Picker
// ===================================================
const refreshGamesBtn = document.createElement("button");
refreshGamesBtn.id = "refreshGamesBtn";
refreshGamesBtn.textContent = "🔄 Refresh Games";
refreshGamesBtn.classList.add("action-btn", "refresh-games-btn");
refreshGamesBtn.style.display = "none";

if (dateInput && dateInput.parentNode) {
  dateInput.parentNode.insertBefore(refreshGamesBtn, dateInput.nextSibling);
}

// ===================================================
// ⛔ Load Data Disabled Until Games Are Ready
// ===================================================
if (loadDataBtn) {
  loadDataBtn.disabled = true;
  loadDataBtn.title = "Load Data unavailable until games are loaded";
}

// ===================================================
// 🎡 Spinner Overlay Control
// ===================================================
function showGameSpinner(show) {
  if (!gameSpinnerOverlay || !gameFilterContainer) return;
  gameSpinnerOverlay.style.display = show ? "flex" : "none";
  gameFilterContainer.style.pointerEvents = show ? "none" : "auto";
  gameFilterContainer.style.opacity = show ? "0.4" : "1";
}

// ===================================================
// 🎮 Load Games (with Cache + Spinner)
// ===================================================

// BTBT Step 1G. Race even non-cancellable session checks against Stop.
function btbtWaitFor(work, controller, ms) {
  const signal = controller.signal;
  return new Promise((resolve, reject) => {
    const stop = () => reject(Object.assign(new Error("Stopped"), {name:"AbortError"}));
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, {once:true});
    const timer = setTimeout(() => {
      reject(Object.assign(new Error("Request timed out"), {name:"TimeoutError"}));
      controller.abort();
    }, ms);
    Promise.resolve().then(() => {
      if (!signal.aborted) return work();
    }).then(resolve, reject).finally(() => {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
    });
    signal.addEventListener("abort", () => clearTimeout(timer), {once:true});
  });
}

let btbtGamesRequest = null;
async function loadGames(forceRefresh = false) {
  window.BTBoard?.clear();
  if (!selectedSport || !dateInput.value) return;

  const cacheKey = `${selectedSport}_${dateInput.value}`;
  btbtGamesRequest?.abort();
  const owner = btbtGamesRequest = new AbortController();
  if (currentController) {
    currentController.abort();
    currentController = null;
    loadingDiv.style.display = "none";
  }
  refreshGamesBtn.style.display = "inline-block";
  const same = () => btbtGamesRequest === owner && cacheKey === selectedSport + "_" + dateInput.value;
  disableLoadData();
  showGameSpinner(true);

  try {
  // ✅ Use cache if available
  if (!forceRefresh && eventCache[cacheKey]) {
    console.log(`✅ Using cached games for ${cacheKey}`);
    populateGameButtons(eventCache[cacheKey]);
    progressText.textContent = "";
    enableLoadData();
    return;
  }

    console.log("🌐 Fetching games for", cacheKey);
    progressText.textContent = "Loading games...";
    refreshGamesBtn?.classList.add("loading");

    const events = await btbtWaitFor(async () => {
    const res = await fetch(
      `${window.API_BASE}/api/events?sport=${selectedSport}&date=${dateInput.value}`, {signal:owner.signal}
    );
    if (!res.ok) throw new Error("Failed to fetch events");
    return res.json();
    }, owner, 20000);
    if (!same()) return;

    if (!Array.isArray(events) || events.length === 0) {
      progressText.textContent = "⚠️ No games found for this date.";
      disableLoadData();
      showGameSpinner(false);
      refreshGamesBtn.classList.remove("loading");
      return;
    }

    eventCache[cacheKey] = events;
    populateGameButtons(events);
    enableLoadData();
    refreshGamesBtn.style.display = "inline-block";
    progressText.textContent = "";
  } catch (err) {
    if (same()) progressText.textContent = err.name === "TimeoutError"
      ? "Games timed out. Try Refresh Games." : "Could not load games. Try Refresh Games.";
  } finally {
    if (btbtGamesRequest === owner) {
      btbtGamesRequest = null;
      showGameSpinner(false);
      refreshGamesBtn?.classList.remove("loading");
    }
  }
}

// ===================================================
// 🎮 Populate Game Buttons (Modern Multi-Select)
// ===================================================
function populateGameButtons(events) {
  if (!gameButtonContainer) return;
  gameButtonContainer.innerHTML = "";

  if (!Array.isArray(events) || events.length === 0) {
    gameFilterContainer.style.display = "none";
    disableLoadData();
    return;
  }

  // ✅ Re-show the container in grid mode
  gameButtonContainer.style.display = "grid";

  events.forEach((e) => {
    const btn = document.createElement("button");
    btn.classList.add("game-btn");
    btn.dataset.id = e.id;

    // Format kickoff time
    let kickoffText = "TBD";
    try {
      const dateObj = new Date(e.commence_time);
      const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const tzParts = new Intl.DateTimeFormat("en-US", {
        timeZone: userTimeZone,
        timeZoneName: "short",
      }).formatToParts(dateObj);
      const tzLabel = tzParts.find((p) => p.type === "timeZoneName")?.value || "";
      kickoffText =
        dateObj.toLocaleString([], {
          hour: "numeric",
          minute: "2-digit",
          weekday: "short",
          timeZone: userTimeZone,
        }) + ` ${tzLabel}`;
    } catch {}

    btn.innerHTML = `
      <div class="game-title">${e.name}</div>
      <div class="game-time">🕒 ${kickoffText}</div>
    `;

    btn.addEventListener("click", () => {
      btn.classList.toggle("active");
      updateSelectedGames();
    });

    gameButtonContainer.appendChild(btn);
  });

  gameFilterContainer.style.display = "block";
  enableLoadData();
}


// ===================================================
// 🎯 Game Selection Logic
// ===================================================
function updateSelectedGames() {
  window.BTBoard?.clear();
  const active = document.querySelectorAll(".game-btn.active");
  selectedGames = Array.from(active).map((b) => b.textContent);
}

// ===================================================
// ✅ Select / Deselect / Search Controls
// ===================================================
safeAddEventListener(selectAllGamesBtn, "click", () => {
  document.querySelectorAll(".game-btn").forEach((b) => b.classList.add("active"));
  updateSelectedGames();
});

safeAddEventListener(deselectAllGamesBtn, "click", () => {
  document.querySelectorAll(".game-btn").forEach((b) => b.classList.remove("active"));
  updateSelectedGames();
});

safeAddEventListener(gameSearchInput, "input", () => {
  const term = gameSearchInput.value.toLowerCase();
  document.querySelectorAll(".game-btn").forEach((b) => {
    b.style.display = b.textContent.toLowerCase().includes(term) ? "" : "none";
  });
});

// ===================================================
// 🧩 Enable/Disable Load Data Button
// ===================================================
function enableLoadData() {

  if (!loadDataBtn) return;

  // ===================================================
  // 🔐 PAID OR MATCHING ACTIVE FREE SPORT PASS
  // ===================================================
  const hasAccess =
    window.hasPremiumAccess ||
    isFreePassActiveForSport(
      selectedSport
    );

  if (!hasAccess) {

    loadDataBtn.disabled = true;

    loadDataBtn.classList.add(
      "disabled"
    );

    loadDataBtn.style.opacity =
      "0.5";

    loadDataBtn.style.cursor =
      "not-allowed";

    if (
      window.hasActiveFreePass &&
      window.freePassSport
    ) {

      loadDataBtn.title =
        "Your free pass is active for another sport";

    } else {

      loadDataBtn.title =
        "Premium or an eligible trial is required";

    }

    return;
  }

  loadDataBtn.disabled = false;

  loadDataBtn.classList.remove(
    "disabled"
  );

  loadDataBtn.style.opacity = "1";

  loadDataBtn.style.cursor = "pointer";

  loadDataBtn.title = "";

  if (
    !window.hasPremiumAccess &&
    isFreePassActiveForSport(
      selectedSport
    )
  ) {

    console.log(
      `🎁 Load Data unlocked by free pass: ${selectedSport}`
    );

  }

}
function disableLoadData() {
  if (loadDataBtn) {
    loadDataBtn.disabled = true;
    loadDataBtn.classList.add("disabled");
    loadDataBtn.title = "Please load games first";
  }
}

// ===================================================
// 🔁 Refresh Button
// ===================================================
safeAddEventListener(refreshGamesBtn, "click", () => {
  console.log("🔁 Refreshing games...");
  disableLoadData();
  loadGames(true); // directly reloads games without animation
});


// ===================================================
// 🏈 Sport Selection + Market Groups + Auto Game Load (Dynamic Version)
// ===================================================

// 🧠 Define all sport markets in one place
const SPORT_MARKETS = {
  "basketball_nba": {
    "player_points": "Player Points",
    "player_assists": "Player Assists",
    "player_rebounds": "Rebounds",
    "player_threes": "3-Pointers",
    "player_points_rebounds_assists": "Points + Rebounds + Assists",
    "player_points_rebounds": "Points + Rebounds",
    "player_points_assists": "Points + Assists",
    "player_rebounds_assists": "Rebounds + Assists",
  },
  "basketball_ncaab": {
    "player_points": "Player Points",
    "player_assists": "Player Assists",
    "player_rebounds": "Rebounds",
    "player_threes": "3-Pointers",
    "player_points_rebounds_assists": "Points + Rebounds + Assists",
    "player_points_rebounds": "Points + Rebounds",
    "player_points_assists": "Points + Assists",
    "player_rebounds_assists": "Rebounds + Assists",
  },

  "basketball_wnba": {
    "player_points": "Player Points",
    "player_assists": "Player Assists",
    "player_rebounds": "Rebounds",
    "player_threes": "3-Pointers",
    "player_points_rebounds_assists": "Points + Rebounds + Assists",
    "player_points_rebounds": "Points + Rebounds",
    "player_points_assists": "Points + Assists",
    "player_rebounds_assists": "Rebounds + Assists"
  },



  "americanfootball_nfl": {
    "player_pass_tds": "Passing TDs",
    "player_pass_rush_yds": "Pass + Rush Yards",
    "player_pass_yds": "Pass Yards",
    "player_receptions": "Receptions",
    "player_reception_tds": "Reception TDs",
    "player_reception_yds": "Reception Yards",
    "player_rush_attempts": "Rush Attempts",
    "player_rush_reception_yds": "Rush + Reception Yards",
    "player_rush_tds": "Rush TDs",
    "player_rush_yds": "Rush Yards",
    "player_kicking_points": "Kicking Points",
  },
  "americanfootball_ncaaf": {
    "player_pass_tds": "Passing TDs",
    "player_pass_rush_yds": "Pass + Rush Yards",
    "player_pass_yds": "Pass Yards",
    "player_receptions": "Receptions",
    "player_reception_tds": "Reception TDs",
    "player_reception_yds": "Reception Yards",
    "player_rush_attempts": "Rush Attempts",
    "player_rush_reception_yds": "Rush + Reception Yards",
    "player_rush_tds": "Rush TDs",
    "player_rush_yds": "Rush Yards",
    "player_kicking_points": "Kicking Points",

  },
"baseball_mlb": {
  "batter_total_bases": "Total Bases",
  "batter_hits": "Hits",
  "batter_hits_runs_rbis": "Hits + Runs + RBIs",
  "batter_home_runs": "Home Runs",
  "pitcher_strikeouts": "Pitcher Strikeouts",
  "pitcher_outs": "Pitcher Outs",
  "pitcher_earned_runs": "Pitcher Earned Runs",
  "pitcher_walks": "Pitcher Walks",
},
  "icehockey_nhl": {
    "player_shots_on_goal": "Shots on Goal",
    "player_total_saves": "Total Saves",
    "player_assists": "Assists",
  },

    "mma_mixed_martial_arts": {
    "h2h": "Fight Winner",
    "totals": "Fight Total"
  },
};

// 🧹 Reset & update helpers
function resetAllMarkets() {
  document.querySelectorAll(".market-list button[data-market]").forEach((b) =>
    b.classList.remove("active")
  );
  selectedMarkets = [];
}


/** ===================================================
 * 🎯 FAIR-PROBABILITY ENGINE
 * Exact two-sided sportsbook pairs first; logit interpolation second.
 * Never treats a one-sided raw implied probability as true no-vig.
 * =================================================== */

const SPORTSBOOK_FIELD_PREFIX = {

  fanduel:
    "Fanduel",

  draftkings:
    "DraftKings",

  betmgm:
    "BetMGM",

  fanatics:
    "Fanatics",

  caesars:
    "Caesars",

  betrivers:
    "BetRivers",

  hardrock:
    "HardRock"

};

function normalizeMarketValue(value) {
  return String(value || "").toLowerCase().trim();
}

function samePlayerMarket(a, b) {
  return (
    normalizeMarketValue(a?.Event) === normalizeMarketValue(b?.Event) &&
    normalizeMarketValue(a?.Market) === normalizeMarketValue(b?.Market) &&
    normalizeMarketValue(a?.Description) === normalizeMarketValue(b?.Description)
  );
}

// ===================================================
// ⚡ NO-VIG DATASET CACHE
// Build the player/market index ONCE per loaded dataset.
// WeakMap automatically releases old datasets.
// ===================================================
const noVigDatasetCache = new WeakMap();

function getNoVigCacheKey(row) {
  return (
    `${normalizeMarketValue(row?.Event)}|` +
    `${normalizeMarketValue(row?.Market)}|` +
    `${normalizeMarketValue(row?.Description)}`
  );
}

function getNoVigDatasetState(data) {
  if (!Array.isArray(data)) return null;

  let state = noVigDatasetCache.get(data);

  if (state) {
    return state;
  }

  const rowsByKey = new Map();

  for (const candidate of data) {
    const key = getNoVigCacheKey(candidate);

    if (!rowsByKey.has(key)) {
      rowsByKey.set(key, []);
    }

    rowsByKey.get(key).push(candidate);
  }

  state = {
    rowsByKey,
    curvesByKey: new Map()
  };

  noVigDatasetCache.set(data, state);

  console.log(
    `⚡ No-vig cache built: ${data.length} rows → ${rowsByKey.size} player/markets`
  );

  return state;
}

function getMarketRows(data, row) {
  if (!Array.isArray(data) || !row) return [];

  const state = getNoVigDatasetState(data);

  if (!state) return [];

  return (
    state.rowsByKey.get(
      getNoVigCacheKey(row)
    ) || []
  );
}

function getBookPoint(row, book) {
  const prefix = SPORTSBOOK_FIELD_PREFIX[book];
  if (!prefix || !row) return null;

  const raw = row[`${prefix}Point`];
  if (raw === null || raw === undefined || raw === "") return null;

  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function getBookPrice(row, book) {
  const prefix = SPORTSBOOK_FIELD_PREFIX[book];
  if (!prefix || !row) return null;

  const raw = row[`${prefix}Price`];
  if (raw === null || raw === undefined || raw === "") return null;

  const value = Number(raw);
  return Number.isFinite(value) && value !== 0 ? value : null;
}

function getOutcomeSide(row) {
  const side = normalizeMarketValue(row?.Outcome || row?.OverUnder);
  if (side.includes("over")) return "over";
  if (side.includes("under")) return "under";
  return null;
}

function median(values) {
  // Missing sportsbook lines must stay missing. Number(null) === 0,
  // which previously pulled the market median toward zero and broke
  // equal/better/worse DFS cell coloring.
  const nums = values
    .filter(value => value !== null && value !== undefined && value !== "")
    .map(Number)
    .filter(value => Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b);

  if (!nums.length) return null;

  const mid = Math.floor(nums.length / 2);
  return nums.length % 2
    ? nums[mid]
    : (nums[mid - 1] + nums[mid]) / 2;
}

function getMarketMedianPoint(row) {
  const values = CONSENSUS_BOOKS.map(book => getBookPoint(row, book));
  return median(values);
}

function buildNoVigCurve(data, row) {

  if (!Array.isArray(data) || !row) {
    return [];
  }

  const state =
    getNoVigDatasetState(data);

  const cacheKey =
    getNoVigCacheKey(row);

  // ===================================================
  // ⚡ RETURN PREVIOUSLY CALCULATED CURVE
  // ===================================================
  if (
    state &&
    state.curvesByKey.has(cacheKey)
  ) {
    return state.curvesByKey.get(cacheKey);
  }

  const marketRows =
    state?.rowsByKey.get(cacheKey) ||
    [];

  // ===================================================
  // 🧠 NO-VIG MODEL BOOKS
  // ===================================================
  const selectedBooks = [
    ...MODEL_SPORTSBOOKS
  ];

  const byLine = new Map();

  for (const book of selectedBooks) {

    const overs = [];
    const unders = [];

    for (const candidate of marketRows) {

      const side =
        getOutcomeSide(candidate);

      const line =
        getBookPoint(candidate, book);

      const odds =
        getBookPrice(candidate, book);

      if (
        !side ||
        !Number.isFinite(line) ||
        !Number.isFinite(odds)
      ) {
        continue;
      }

      const entry = {
        row: candidate,
        line,
        odds
      };

      if (side === "over") {
        overs.push(entry);
      }

      if (side === "under") {
        unders.push(entry);
      }
    }

    for (const over of overs) {

      const under =
        unders.find(
          item =>
            Math.abs(
              item.line - over.line
            ) < 0.0001
        );

      if (!under) continue;

      const pOver =
        americanToProb(over.odds);

      const pUnder =
        americanToProb(under.odds);

      if (
        !Number.isFinite(pOver) ||
        !Number.isFinite(pUnder)
      ) {
        continue;
      }

      const total =
        pOver + pUnder;

      if (!(total > 0)) continue;

      const fairOver =
        (pOver / total) * 100;

      const fairUnder =
        (pUnder / total) * 100;

      const lineKey =
        over.line.toFixed(4);

      if (!byLine.has(lineKey)) {
        byLine.set(lineKey, {
          line: over.line,
          overValues: [],
          underValues: [],
          books: [],
          details: []
        });
      }

      const bucket =
        byLine.get(lineKey);

      bucket.overValues.push(
        fairOver
      );

      bucket.underValues.push(
        fairUnder
      );

      bucket.books.push(book);

      bucket.details.push({
        book,
        line: over.line,
        overOdds: over.odds,
        underOdds: under.odds,
        fairOver,
        fairUnder
      });
    }
  }

  const curve =
    [...byLine.values()]
      .map(bucket => ({
        line: bucket.line,

        over:
          bucket.overValues.reduce(
            (a, b) => a + b,
            0
          ) /
          bucket.overValues.length,

        under:
          bucket.underValues.reduce(
            (a, b) => a + b,
            0
          ) /
          bucket.underValues.length,

        booksUsed:
          bucket.books.length,

        books: [
          ...bucket.books
        ],

        details:
          bucket.details
      }))
      .filter(
        point =>
          Number.isFinite(point.over) &&
          Number.isFinite(point.under)
      )
      .sort(
        (a, b) =>
          a.line - b.line
      );

  // ===================================================
  // ⚡ CACHE RESULT
  // Same player/market no longer gets recalculated.
  // ===================================================
  if (state) {
    state.curvesByKey.set(
      cacheKey,
      curve
    );
  }

  return curve;
}

function probabilityToLogit(probabilityPct) {
  const p = Math.min(Math.max(Number(probabilityPct) / 100, 0.000001), 0.999999);
  return Math.log(p / (1 - p));
}

function logitToProbability(logit) {
  return (1 / (1 + Math.exp(-logit))) * 100;
}

function interpolateFairProbability(targetLine, lower, upper) {
  if (!lower || !upper || upper.line === lower.line) return null;
  const weight = (targetLine - lower.line) / (upper.line - lower.line);
  if (weight < 0 || weight > 1) return null;

  const overLogit =
    probabilityToLogit(lower.over) +
    weight * (probabilityToLogit(upper.over) - probabilityToLogit(lower.over));

  const over = logitToProbability(overLogit);
  return {
    line: targetLine,
    over,
    under: 100 - over,
    method: "interpolated",
    lowerLine: lower.line,
    upperLine: upper.line,
    booksUsed: Math.min(lower.booksUsed, upper.booksUsed),
    confidence: (() => {
      const gap = Math.abs(upper.line - lower.line);
      const totalBooks = Number(lower.booksUsed || 0) + Number(upper.booksUsed || 0);

      // Interpolation confidence reflects the total market evidence on both
      // surrounding lines, while penalizing unusually wide gaps.
      if (gap <= 1.0 && totalBooks >= 5) return "high";
      if (gap <= 1.0 && totalBooks >= 3) return "medium";
      if (gap <= 0.5 && totalBooks >= 2) return "medium";
      return "low";
    })()
  };
}

function estimateFairAtLine(curve, targetLine) {
  const target = Number(targetLine);
  if (!Array.isArray(curve) || !curve.length || !Number.isFinite(target)) return null;

  const exact = curve.find(point => Math.abs(point.line - target) < 0.0001);
  if (exact) {
    return {
      ...exact,
      method: "exact",
      confidence:
        exact.booksUsed >= 3 ? "high" : exact.booksUsed >= 2 ? "medium" : "low"
    };
  }

  const lower = [...curve].reverse().find(point => point.line < target);
  const upper = curve.find(point => point.line > target);
  if (!lower || !upper) return null;

  return interpolateFairProbability(target, lower, upper);
}

function toValidLine(value) {
  if (value === null || value === undefined || value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

// ===================================================
// 🛡️ VALID FAIR-PROBABILITY HELPER
//
// IMPORTANT:
// Number(null) and Number("") both equal 0 in JavaScript.
// Missing sportsbook data must remain missing instead of
// becoming a fake 0.00% Over/Under recommendation.
// ===================================================
function toValidProbabilityPct(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return null;
  }

  // Support either 0-1 probability format or 0-100 percentage format.
  const pct =
    numeric > 0 &&
    numeric <= 1
      ? numeric * 100
      : numeric;

  return (
    Number.isFinite(pct) &&
    pct > 0 &&
    pct < 100
  )
    ? pct
    : null;
}

function getPrimaryDfsTarget(row) {
  const candidates = [
    { platform: "PrizePicks", line: toValidLine(row?.PrizePickPoint ?? row?.PrizePicksPoint) },
    { platform: "Underdog", line: toValidLine(row?.UnderdogPoint) },
    { platform: "Dabble", line: toValidLine(row?.DabblePoint) }
  ].filter(item => Number.isFinite(item.line) && item.line > 0);

  return candidates[0] || null;
}

/**
 * Backward-compatible result used by the current table renderer.
 * avgOver / avgUnder refer to the primary DFS target line.
 */
function computeNoVigBothSides(data, row, targetLine = null) {
  const side = getOutcomeSide(row);
  const curve = buildNoVigCurve(data, row);
  // null/undefined/empty must NOT become line 0. Number(null) === 0,
  // which previously forced BestNoVig to an invalid @ 0.00 target and caused
  // it to use a different fallback percentage than the DFS platform cells.
  const requestedLine = toValidLine(targetLine);
  const primary = Number.isFinite(requestedLine)
    ? { platform: "Requested", line: requestedLine }
    : getPrimaryDfsTarget(row);

  const fallbackLine = getMarketMedianPoint(row);
  const resolvedTarget = primary ||
    (Number.isFinite(fallbackLine) ? { platform: "Market Median", line: fallbackLine } : null);

  const estimate = resolvedTarget
    ? estimateFairAtLine(curve, resolvedTarget.line)
    : null;

  return {
    perBook: estimate?.details || [],
    avgOver: Number.isFinite(estimate?.over) ? estimate.over : null,
    avgUnder: Number.isFinite(estimate?.under) ? estimate.under : null,
    fallbackSide: null,
    sideIsOver: side === "over",
    sideIsUnder: side === "under",
    curve,
    targetLine: resolvedTarget?.line ?? null,
    targetPlatform: resolvedTarget?.platform ?? null,
    method: estimate?.method ?? "unavailable",
    confidence: estimate?.confidence ?? "unavailable",
    booksUsed: estimate?.booksUsed ?? 0,
    lowerLine: estimate?.lowerLine ?? null,
    upperLine: estimate?.upperLine ?? null
  };
}

function getDfsFairEstimates(data, row) {
  const curve = buildNoVigCurve(data, row);
  const platforms = [
    ["PrizePicks", row?.PrizePickPoint ?? row?.PrizePicksPoint],
    ["Underdog", row?.UnderdogPoint],
    ["Dabble", row?.DabblePoint]
  ];

  return platforms
    .map(([platform, line]) => {
      const numericLine = toValidLine(line);
      if (!Number.isFinite(numericLine)) return null;
      return {
        platform,
        line: numericLine,
        estimate: estimateFairAtLine(curve, numericLine)
      };
    })
    .filter(Boolean);
}

// ===================================================
// ✅ Market Select/Deselect Setup Function (NEW)
// ===================================================
function setupMarketSelectButtons() {
  const marketSections = [
    { container: footballMarkets, selectAll: "selectAllFootball", deselectAll: "deselectAllFootball" },
    { container: nbaMarkets, selectAll: "selectAllNBA", deselectAll: "deselectAllNBA" },
    { container: mlbMarkets, selectAll: "selectAllMLB", deselectAll: "deselectAllMLB" },
    { container: hockeyMarkets, selectAll: "selectAllNHL", deselectAll: "deselectAllNHL" },
    { container: ncaabMarkets, selectAll: "selectAllNCAAB", deselectAll: "deselectAllNCAAB" },
  ];

  marketSections.forEach(({ container, selectAll, deselectAll }) => {
    const selectBtn = document.getElementById(selectAll);
    const deselectBtn = document.getElementById(deselectAll);

    if (!container) return;

    if (selectBtn) {
      selectBtn.onclick = () => {
        container.querySelectorAll("button[data-market]").forEach((b) => b.classList.add("active"));
        updateSelectedMarkets();
      };
    }

    if (deselectBtn) {
      deselectBtn.onclick = () => {
        container.querySelectorAll("button[data-market]").forEach((b) => b.classList.remove("active"));
        updateSelectedMarkets();
      };
    }
  });
}

function updateSelectedMarkets() {
  window.BTBoard?.clear();
  const activeBtns = Array.from(
    document.querySelectorAll(".market-list button.active[data-market]")
  );
  selectedMarkets = activeBtns.map((b) => b.getAttribute("data-market"));
}

// 🧠 Main sport button logic
// Premium = all sports
// MLB Free Pass = MLB only
sportButtons.forEach((btn) => {

  btn.addEventListener("click", () => {

    const requestedSport =
      btn.getAttribute(
        "data-sport"
      );


    // ===================================================
    // 🔒 MLB TRIAL — OTHER SPORTS REQUIRE PREMIUM
    // ===================================================
    const hasMlbTrial =
      !window.hasPremiumAccess &&
      window.hasActiveFreePass &&
      window.freePassSport ===
        "baseball_mlb" &&
      isFreePassActiveForSport(
        "baseball_mlb"
      );


    if (
      hasMlbTrial &&
      requestedSport !==
        "baseball_mlb"
    ) {

      alert(
        `${btn.textContent.trim()} is available with Premium.\n\n` +
        `Your 24-hour Free Pass includes full MLB access.`
      );

      return;
    }


    // ===================================================
    // ✅ NORMAL SPORT SELECTION
    // ===================================================
    sportButtons.forEach(
      b =>
        b.classList.remove(
          "active"
        )
    );

    btn.classList.add(
      "active"
    );

    selectedSport =
      requestedSport;
// ===================================================
// 👁️ PRESERVE USER DISPLAY PREFERENCES
//
// Switching sports must NOT change which columns
// the customer chose to display.
// ===================================================

if (
  !(window.selectedBooks instanceof Set) ||
  window.selectedBooks.size === 0
) {

  window.selectedBooks =
    new Set(
      DEFAULT_DISPLAY_BOOKS
    );

}


persistSelectedBooks();

syncBookmakerCheckboxes();

    resultsDiv.innerHTML = "";
    progressText.textContent = "";
    resetAllMarkets();

    if (gameButtonContainer) {
      gameButtonContainer.style.display = "none";
      gameButtonContainer.innerHTML = "";
    }
    if (gameFilterContainer) gameFilterContainer.style.display = "none";

    // --- Render market buttons dynamically ---
    Object.keys(SPORT_MARKETS).forEach((sport) => {
      const groupEl = document.getElementById(`${sport}Markets`);
      if (!groupEl) return;
      const listEl = groupEl.querySelector(".market-list");
      listEl.innerHTML = "";

      if (selectedSport === sport) {
        groupEl.style.display = "block";
        const markets = SPORT_MARKETS[sport];
        Object.entries(markets).forEach(([key, label]) => {
          const btnEl = document.createElement("button");
          btnEl.textContent = label;
          btnEl.setAttribute("data-market", key);
          btnEl.addEventListener("click", () => {
            btnEl.classList.toggle("active");
            updateSelectedMarkets();
          });
          listEl.appendChild(btnEl);
        });

        // ✅ Rebind Select/Deselect All buttons for this sport
        const selectAllBtn = groupEl.querySelector(".select-all-btn");
        const deselectAllBtn = groupEl.querySelector(".deselect-all-btn");
        if (selectAllBtn && deselectAllBtn) {
          selectAllBtn.onclick = () => {
            setActiveFor(marketButtonsIn(groupEl), true);
            updateSelectedMarkets();
          };
          deselectAllBtn.onclick = () => {
            setActiveFor(marketButtonsIn(groupEl), false);
            updateSelectedMarkets();
          };
        }
      } else {
        groupEl.style.display = "none";
      }
    });

    // 🚀 Load games automatically if date chosen
    if (dateInput.value) {
      disableLoadData();
      loadGames();
    }
  });
});



// ===================================================
// 📅 DATE CHANGE — PREMIUM VS FREE MLB PASS
// ===================================================

function getCentralTodayYMD() {

  const parts =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone: "America/Chicago",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }
    ).formatToParts(new Date());

  const getPart = (type) =>
    parts.find(
      part => part.type === type
    )?.value;

  return (
    `${getPart("year")}-` +
    `${getPart("month")}-` +
    `${getPart("day")}`
  );
}


// ✅ Reload when date changes

safeAddEventListener(
  dateInput,
  "change",
  () => {

    // ===================================================
    // 🎁 LEGACY SPORT-SPECIFIC PASS
    // Today's board ONLY
    //
    // New all_access trials DO NOT enter this block.
    // ===================================================

    const hasLegacySportPass =
      !window.hasPremiumAccess &&
      window.hasActiveFreePass &&
      window.freePassSport &&
      window.freePassSport !==
        "all_access";


    if (
      hasLegacySportPass
    ) {

      const centralToday =
        getCentralTodayYMD();


      if (
        dateInput.value !==
          centralToday
      ) {

        dateInput.value =
          centralToday;


        selectedGames =
          [];


        if (
          gameButtonContainer
        ) {

          gameButtonContainer.innerHTML =
            "";

        }


        if (resultsDiv) {

          resultsDiv.innerHTML = `
            <div
              style="
                padding:14px;
                margin:12px 0;
                border-radius:10px;
                background:#eef6ff;
                font-weight:600;
                text-align:center;
              "
            >
              Your legacy free sport pass includes
              today's board only.
              <br>
              Upgrade to Premium for continued access.
            </div>
          `;

        }


        console.log(
          "🎁 Legacy free pass date restricted to:",
          centralToday
        );


        if (
          selectedSport
        ) {

          loadGames();

        }


        return;

      }

    }


    // ===================================================
    // 💳 PREMIUM OR UNIVERSAL TRIAL
    // Normal past / today / future behavior
    // ===================================================

    if (
      selectedSport &&
      dateInput.value
    ) {

      loadGames();

    }

  }
);


// ===================================================
// 🎯 Market Button Interactions
// ===================================================
document.querySelectorAll(".market-list button[data-market]").forEach((btn) => {
  btn.addEventListener("click", () => {
    btn.classList.toggle("active");
    updateSelectedMarkets();
  });
});

// Select/Deselect All per sport
const selectAllFootball = document.getElementById("selectAllFootball");
const deselectAllFootball = document.getElementById("deselectAllFootball");
const selectAllNBA = document.getElementById("selectAllNBA");
const deselectAllNBA = document.getElementById("deselectAllNBA");
const selectAllMLB = document.getElementById("selectAllMLB");
const deselectAllMLB = document.getElementById("deselectAllMLB");

safeAddEventListener(selectAllFootball, "click", () => {
  setActiveFor(marketButtonsIn(footballMarkets), true);
  updateSelectedMarkets();
});
safeAddEventListener(deselectAllFootball, "click", () => {
  setActiveFor(marketButtonsIn(footballMarkets), false);
  updateSelectedMarkets();
});
safeAddEventListener(selectAllNBA, "click", () => {
  setActiveFor(marketButtonsIn(nbaMarkets), true);
  updateSelectedMarkets();
});
safeAddEventListener(deselectAllNBA, "click", () => {
  setActiveFor(marketButtonsIn(nbaMarkets), false);
  updateSelectedMarkets();
});
safeAddEventListener(selectAllMLB, "click", () => {
  setActiveFor(marketButtonsIn(mlbMarkets), true);
  updateSelectedMarkets();
});
safeAddEventListener(deselectAllMLB, "click", () => {
  setActiveFor(marketButtonsIn(mlbMarkets), false);
  updateSelectedMarkets();
});

function marketButtonsIn(container) {
  return container
    ? Array.from(container.querySelectorAll("button[data-market]"))
    : [];
}
function setActiveFor(buttons, active = true) {
  buttons.forEach((b) =>
    active ? b.classList.add("active") : b.classList.remove("active")
  );
}


// ===================================================
// 📊 Load Data Handler (with user_id + subscription check + inline banner)
// ===================================================
async function loadData() {
  if (btbtGamesRequest) return;
  if (!selectedSport || selectedMarkets.length === 0) {
    alert("Select a sport & markets first.");
    return;
  }
  if (!dateInput.value) {
    alert("Select a date first.");
    return;
  }

  // 🏟️ Collect selected games (by ID)
  const activeGameBtns = document.querySelectorAll(".game-btn.active");
  const selectedGameIds = Array.from(activeGameBtns).map((b) => b.dataset.id);

  // Clear UI + show loading state
  currentController?.abort();
  const owner = currentController = new AbortController();
  window.BTBoard?.clear();
  const signal = owner.signal;
  const sport = selectedSport, date = dateInput.value;
  const markets = JSON.stringify(selectedMarkets);
  const same = () => currentController === owner && sport === selectedSport &&
    date === dateInput.value && markets === JSON.stringify(selectedMarkets) &&
    JSON.stringify(selectedGameIds) === JSON.stringify(
      Array.from(document.querySelectorAll(".game-btn.active"), b => b.dataset.id));
  const valid = () => same() && !signal.aborted;
  const clearBoard = () => {
    resultsDiv.innerHTML = "";
    window.fullDataset = [];
    window.visibleDataset = [];
    window.lastRenderedData = [];
    window.filterDataset = [];
    window.groupedFinal = {};
  };
  clearBoard();
  progressText.textContent = "Fetching data...";
  loadingDiv.style.display = "block";
  setRefreshEnabled(false);
  if (loadDataBtn) loadDataBtn.disabled = true;
  try {
    const { data: { session } } = await btbtWaitFor(() => supabase.auth.getSession(), owner, 15000);
    if (!valid()) return;
    const user = session?.user;
    const user_id = user?.id || "";
    const accessToken = session?.access_token || "";
    if (!user_id) {
      // 🧱 Inline message for guests
      resultsDiv.innerHTML = `
        <div class="subscription-banner fade-in">
          <p>🚫 You must be signed in to access player data.</p>
          <button id="signinRedirectBtn" class="cta-btn">Sign In</button>
        </div>`;
      document.getElementById("signinRedirectBtn")?.addEventListener("click", () => {
        window.location.href = "/signin.html";
      });
      loadingDiv.style.display = "none";
      return;
    }

    // ===================================================
// 🔐 Verify Paid OR Active Free Sport Pass
// ===================================================

// Paid access was checked at login.
// Refresh free-pass status for non-premium accounts.
if (!window.hasPremiumAccess) {
  await btbtWaitFor(() => refreshFreePassStatus(signal), owner, 15000);
  if (!valid()) return;
}

const hasPropsAccess =
  window.hasPremiumAccess ||
  isFreePassActiveForSport(
    selectedSport
  );

if (!hasPropsAccess) {

  resultsDiv.innerHTML = `
    <div class="subscription-banner fade-in">

      <h3>🔒 Access Required</h3>

      <p>
        This sport requires Premium or an eligible trial.
      </p>
      <p class="btbt-offer">Enter <strong>BETTHAT</strong> at checkout for your first month free. Card required. Premium automatically renews at $9.99/month unless you cancel before renewal. Check that the total due today is $0 before subscribing.
      </p>

      <button
        id="subscribeNowBtn"
        class="cta-btn"
      >
        Continue to checkout
      </button>

    </div>
  `;

  document
    .getElementById("subscribeNowBtn")
    ?.addEventListener(
      "click",
      () => {
        document.getElementById("subscribeBtn")?.click();
      }
    );

  loadingDiv.style.display = "none";

  return;
}
    // ===================================================
    // 🔍 Build query params
    // ===================================================
    const params = new URLSearchParams();

    params.append("sport", selectedSport);
    params.append("date", dateInput.value);

    selectedMarkets.forEach((m) => {
      params.append("markets", m);
    });

    selectedGameIds.forEach((id) => {
      params.append("event_ids", id);
    });

    // ===================================================
    // 🔍 Fetch + Inspect Response (Safe + Deduped)
    // ===================================================
    const allData = await btbtWaitFor(async () => {
      const res = await fetch(`${window.API_BASE}/api/data?${params.toString()}`, {
        signal, headers: {Authorization: `Bearer ${accessToken}`}
      });
      if (!res.ok) throw Object.assign(new Error("Props unavailable"), {status:res.status});
      return res.json();
    }, owner, 90000);
    if (!valid()) return;
    if (!Array.isArray(allData)) throw new Error("Invalid prop data");

    let cleanedData = dedupeMarkets(allData);

    // Keep sportsbook-only alternate rows in fullDataset so the no-vig
    // engine can price PrizePicks Goblin/Demon lines. CurveOnly rows
    // are calculation helpers and must never appear as user-facing picks.
    // Read-only calculation source: avoid doubling memory/CPU through JSON deep copy.
    window.fullDataset = cleanedData;

    let visibleData =
      cleanedData.filter(
        row => row.CurveOnly !== true
      );

    // ⚾ MLB: Only show player props
    if (selectedSport === "baseball_mlb") {

      visibleData = visibleData.filter(row => {

        const market =
          String(row.Market || "").toLowerCase();

        return (
          market.startsWith("pitcher_") ||
          market.startsWith("batter_")
        );

      });

    }

    console.log(
      `🧹 Deduped from ${allData.length} → ` +
      `${cleanedData.length} rows (${visibleData.length} visible)`
    );
    console.log("📦 Sample row:", visibleData[0]);

    // Keep the SAME row objects used by the renderer.
    // renderTableInBatches hydrates _brainPlay / _fireLevel / platform signals
    // onto these objects. A deep clone here caused Ben's Picks to read stale
    // rows until a second interaction.
    window.visibleDataset = visibleData;
    window.lastRenderedData = visibleData;

    // A new board/date/sport needs a fresh stable filter base.
    window.filterDataset = [];

    progressText.textContent = "Rendering table...";
    await renderTableInBatches(
      visibleData,
      50,
      false, valid
    );
    if (!valid()) return;

    window.lastRenderedData = visibleData;
    progressText.textContent = "";

    if (typeof setRefreshEnabled === "function") {
      setRefreshEnabled(cleanedData.length > 0);
    }

    if (window.BTBoard && visibleData.length) {
      const events = eventCache[sport + "_" + date] || [];
      window.BTBoard.setBoard(visibleData,sport,date,events);
    }
    if (!window.BTBoard && allData.some(row => row.OddsStale === true || row.OddsFetchedAt === null)) {
      const warning = document.createElement("p");
      warning.textContent = "Some odds may be old or incomplete. Refresh and verify lines before use.";
      warning.setAttribute("role","status");
      resultsDiv.prepend(warning);
    }
  } catch (err) {
    if (!same()) return;
    clearBoard();
    const message = err?.name === "TimeoutError" ? "Request timed out. Try again or select fewer games."
      : signal.aborted ? "Loading stopped."
      : err?.status === 401 ? "Session expired. Sign in again."
      : err?.status === 403 ? "Check your access for this sport."
      : err?.status === 429 ? "Too many requests. Wait a moment before retrying."
      : "Could not load props. Check your connection and try again.";
    progressText.textContent = "";
    const note = document.createElement("p");
    note.setAttribute("role","status");
    note.textContent = message;
    resultsDiv.appendChild(note);
    if (![401,403].includes(err?.status)) {
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "cta-btn";
      retry.textContent = "Retry";
      retry.addEventListener("click", () => loadData());
      resultsDiv.appendChild(retry);
    }
  } finally {
    if (currentController === owner) {
      if (!same() && !btbtGamesRequest && sport === selectedSport && date === dateInput.value) {
        clearBoard();
        progressText.textContent = "Selection changed. Load data again.";
      }
      currentController = null;
      loadingDiv.style.display = "none";
      window.BTBoard?.finishLoad();
      if (!btbtGamesRequest && sport === selectedSport && date === dateInput.value) enableLoadData();
    }
  }
}

safeAddEventListener(loadDataBtn, "click", loadData);
safeAddEventListener(refreshBtn, "click", loadData);
safeAddEventListener(stopBtn, "click", () => currentController?.abort());

// ===================================================
// 🎯 Consensus Display Helper (with 55%+ highlight)
// ===================================================
function getConsensusDisplay(row) {
  const rawPoint =
    row.ConsensusPoint;

  const rawPrice =
    row.ConsensusPrice;

  const point =
    (
      rawPoint === null ||
      rawPoint === undefined ||
      rawPoint === ""
    )
      ? null
      : Number(rawPoint);

  const price =
    (
      rawPrice === null ||
      rawPrice === undefined ||
      rawPrice === ""
    )
      ? null
      : Number(rawPrice);

  const validPoint =
    Number.isFinite(point) &&
    point > 0
      ? point
      : null;

  const validPrice =
    Number.isFinite(price) &&
    price !== 0
      ? price
      : null;

  // Gracefully handle missing data
  if (
    validPoint === null &&
    validPrice === null
  ) {
    return "";
  }

  // 🧮 Format helper: 2 decimals max, trim .00 and trailing zero
  const formatNum = n =>
    parseFloat(n)
      .toFixed(2)
      .replace(/\.00$/, "")
      .replace(/(\.\d)0$/, "$1");

  // 🎯 Convert American odds → implied win probability (no-vig estimate)
  const impliedProb =
    validPrice != null
      ? validPrice > 0
        ? 100 / (validPrice + 100)
        : -validPrice / (-validPrice + 100)
      : null;

  // 📊 Build display string
  let display = "";
  if (validPoint != null && validPrice != null) {
    const probText =
      impliedProb != null
        ? ` • <span class="probability ${impliedProb * 100 >= 55 ? "highlight-green" : ""}">
            ${formatNum(impliedProb * 100)}%</span>`
        : "";
    display = `${formatNum(validPoint)} (${validPrice > 0 ? `+${formatNum(validPrice)}` : formatNum(validPrice)})${probText}`;
  } else if (validPoint != null) {
    display = `${formatNum(validPoint)}`;
  }

  return display;
}
// ===================================================
// Compatibility wrapper — fixes legacy filter calls and update 
// ===================================================
function rerenderConsensusTable(data) {

  if (!Array.isArray(data) || data.length === 0) {

    console.warn("⚠️ rerenderConsensusTable called with empty data");

    document.body.classList.remove("blur");

    const overlay =
      document.getElementById("loadingOverlay");

    if (overlay)
      overlay.style.display = "none";

    return;
  }

  window.lastRenderedData = data;

  renderTableInBatches(data, 50, true);

}




// ===================================================
// 👺😈 PrizePicks Goblin / Demon badge helper
// GLOBAL: used by main table, legend, and Tap-to-Card.
// ===================================================
function getPrizePicksVariantBadgeHtml(variant, mode = "compact") {

  const normalized =
    String(variant || "")
      .toLowerCase();

  if (
    normalized !== "goblin" &&
    normalized !== "demon"
  ) {
    return "";
  }

  const label =
    normalized === "goblin"
      ? "Goblin"
      : "Demon";

  const iconSrc =
    normalized === "goblin"
      ? "goblin.png"
      : "demon.png";

  return `
    <span
      class="pp-variant-badge ${normalized}"
      title="${label}"
    >
      <img
        src="${iconSrc}"
        alt="${label}"
        class="pp-variant-icon"
      />

      <span class="pp-variant-text">
        ${label}
      </span>
    </span>
  `;
}


async function renderTableInBatches(data, batchSize = 50, isFiltered = false, valid = null) {

  // 🧹 Clear previous results and cache dataset pointer
  resultsDiv.innerHTML = "";

  // ===================================================
  // ✅ CRITICAL: Always store raw dataset added a fix 
  // ===================================================
  window.lastRenderedData = data;

  // ===================================================
  // 🔥 HYDRATE NO-VIG FIELDS BEFORE TABLE / FILTER LOGIC
  // Uses exact two-sided pairs first, then interpolation.
  // Keeps the legacy row fields used by Brain / Fire / sorting.
  // ===================================================
  window.lastRenderedData.forEach(row => {
    // Keep any valid backend no-vig result as a fallback. MLB feeds may expose
    // only the selected side to this renderer, which prevents reconstruction
    // of a two-sided pair in the browser.
    const backendCandidates = [
      row.NoVigWinProb,
      row.NoVigProb,
      row.no_vig_win_prob,
      row.no_vig_prob
    ];

    let backendPct =
      backendCandidates
        .map(toValidProbabilityPct)
        .find(value => value !== null);

    if (
      backendPct === undefined &&
      typeof row.BestNoVig === "string"
    ) {
      const match =
        row.BestNoVig.match(
          /(\d+(?:\.\d+)?)%/
        );

      if (match) {
        backendPct =
          toValidProbabilityPct(
            match[1]
          );
      }
    }

    if (backendPct === undefined) {
      backendPct = null;
    }

    const backendSideSource =
      row.BestNoVigSide || row.best_no_vig_side || row.BestNoVig || "";
    const backendSide = /under/i.test(String(backendSideSource))
      ? "Under"
      : /over/i.test(String(backendSideSource))
      ? "Over"
      : null;

    const noVigSource =
      Array.isArray(window.fullDataset) &&
      window.fullDataset.length
        ? window.fullDataset
        : window.lastRenderedData;

    const nv =
      computeNoVigBothSides(
        noVigSource,
        row
      );

    let pct = null;
    let side = null;
    let method = "unavailable";
    let confidence = "unavailable";

    if (Number.isFinite(nv?.avgOver) && Number.isFinite(nv?.avgUnder)) {
      const overIsBest = nv.avgOver >= nv.avgUnder;
      pct = overIsBest ? nv.avgOver : nv.avgUnder;
      side = overIsBest ? "Over" : "Under";
      method = nv.method || "exact";
      confidence = nv.confidence || "low";
    } else if (backendPct !== null && backendSide) {
      pct = backendPct;
      side = backendSide;
      method = "backend";
      confidence = row.NoVigConfidence || "backend";
    }

    row.NoVigProb = Number.isFinite(pct) ? pct : null;
    row.NoVigWinProb = Number.isFinite(pct) ? pct : null;
    row.BestNoVigSide = Number.isFinite(pct) ? side : null;
    row.BestNoVig = Number.isFinite(pct) ? `${side} ${pct.toFixed(2)}%` : "";
    row.NoVigMethod = method;
    row.NoVigConfidence = confidence;
    row.NoVigTargetLine = Number.isFinite(nv?.targetLine) ? nv.targetLine : null;
  });

  // ===================================================
  // 💾 Keep stable dataset reference
  // ===================================================
  // Refresh the raw market dataset on every unfiltered load. Filtered renders
  // keep the original full set so opposite-side rows remain available.
  if (
    !Array.isArray(window.fullDataset) ||
    !window.fullDataset.length
  ) {
    window.fullDataset = data;
  }

  // ===================================================
  // ⚙️ Cache initialization
  // ===================================================
  if (!window.baseNoVigCache || !isFiltered) {
    window.baseNoVigCache = {};
  }

  if (isFiltered) {
    console.log("♻️ Reusing existing baseNoVigCache for filtered render.");
  } else {
    console.log("🧮 Fresh full render — baseNoVigCache intact or newly created.");
  }

  // ===================================================
  // 🧩 Restore selected books safely
  // (UI can still include DFS books — computeNoVig ignores them)
  // ===================================================
  let savedBooks = [];

  try {
    savedBooks =
      JSON.parse(
        localStorage.getItem("selectedBooks") || "[]"
      );
  } catch (e) {
    console.warn("⚠️ Failed to parse selectedBooks");
    savedBooks = [];
  }

  const selectedBooks =
    new Set(
      savedBooks.length > 0
        ? savedBooks
        : [
            "Fanduel",
            "DraftKings",
            "BetMGM",
            "Fanatics",
            "PrizePicks",
            "Underdog",
            "Dabble"
          ]
    );

  console.log("📚 Active books in render:", [...selectedBooks]);

  const summaryDiv =
    document.getElementById("consensus-summary");






 

  // ===================================================
// ===================================================
// 🧩 Group & Deduplicate Rows — STANDARD + PP SPECIAL SAFE
//
// CRITICAL RULES:
//   1. Standard rows are deduped exactly as before.
//   2. PrizePicks Goblin/Demon rows NEVER compete with a standard row.
//   3. Each special line keeps its own identity by line + variant + side.
//   4. groupedFinal remains STANDARD-only so existing O/U / Fact Check
//      behavior cannot be polluted by alternate PrizePicks rows.
//   5. Qualified special rows are injected immediately after the
//      standard player/market row. Qualification is applied later in
//      renderOddsTable(), after the exact-line fair-probability signal
//      has been hydrated from window.fullDataset.
// ===================================================

const normalizeRenderToken = (value) =>
  String(value ?? "")
    .toLowerCase()
    .trim();

const getRenderBaseKey = (row) =>
  `${normalizeRenderToken(row?.Event)}|` +
  `${normalizeRenderToken(row?.Market)}|` +
  `${normalizeRenderToken(row?.Description)}`;

const isPrizePicksSpecialRow = (row) => {
  const variant = normalizeRenderToken(
    row?.PrizePicksVariant || "standard"
  );

  return (
    row?.PrizePicksIsAlternate === true &&
    (variant === "goblin" || variant === "demon")
  );
};

const standardRows =
  data.filter(row => !isPrizePicksSpecialRow(row));

const prizePicksSpecialRows =
  data.filter(row => isPrizePicksSpecialRow(row));

// ===================================================
// STANDARD rows: preserve the historical one-row-per-player/market behavior.
// ===================================================
const groupedBySide = {};

standardRows.forEach((row) => {
  const key =
    `${getRenderBaseKey(row)}|` +
    `${normalizeRenderToken(row?.Outcome || row?.OverUnder)}`;

  let prob =
    toValidProbabilityPct(
      row.NoVigWinProb ??
      row.NoVigProb
    );

  // Legacy fallback only when no fair probability exists.
  const sportsbookPrices = [
    row.FanduelPrice,
    row.DraftKingsPrice,
    row.BetMGMPrice,
    row.FanaticsPrice
  ].filter(
    p => p != null && Number.isFinite(Number(p))
  );

  if (
    !Number.isFinite(prob) &&
    sportsbookPrices.length >= 2
  ) {
    const probs =
      sportsbookPrices
        .map(p => americanToProb(Number(p)))
        .filter(p => p != null);

    if (probs.length >= 2) {
      prob =
        (
          probs.reduce((a, b) => a + b, 0) /
          probs.length
        ) * 100;
    }
  }

  if (!groupedBySide[key]) {
    groupedBySide[key] = [];
  }

  groupedBySide[key].push({ row, prob });
});

// Collapse true STANDARD duplicates by strongest probability.
const collapsed =
  Object.values(groupedBySide).map((rows) =>
    rows.length === 1
      ? rows[0]
      : rows.reduce((best, curr) =>
          (curr.prob ?? 0) > (best.prob ?? 0)
            ? curr
            : best
        )
  );

// ===================================================
// Regroup STANDARD rows by Event/Market/Player for O/U comparison.
// IMPORTANT: special PrizePicks rows are intentionally excluded here.
// ===================================================
const groupedFinal = {};

collapsed.forEach(({ row, prob }) => {
  const baseKey = getRenderBaseKey(row);
  const sideText =
    normalizeRenderToken(
      row.Outcome || row.OverUnder
    );

  const side =
    sideText.includes("under")
      ? "Under"
      : sideText.includes("over")
      ? "Over"
      : "Even";

  if (!groupedFinal[baseKey]) {
    groupedFinal[baseKey] = {
      Over: null,
      Under: null,
      Even: null
    };
  }

  groupedFinal[baseKey][side] = {
    row,
    prob
  };
});

console.log(
  "✅ Standard GroupedFinal keys:",
  Object.keys(groupedFinal)
);

// Keep only the stronger STANDARD side, exactly as the legacy table did.
const dedupedStandard = [];

Object.entries(groupedFinal).forEach(([key, sides]) => {
  const { Over, Under, Even } = sides;

  if (Over && Under) {
    const overEdge =
      Over.prob != null
        ? Math.abs(Over.prob - 50)
        : -1;

    const underEdge =
      Under.prob != null
        ? Math.abs(Under.prob - 50)
        : -1;

    dedupedStandard.push(
      overEdge >= underEdge
        ? Over.row
        : Under.row
    );
  } else if (Over) {
    dedupedStandard.push(Over.row);
  } else if (Under) {
    dedupedStandard.push(Under.row);
  } else if (Even) {
    dedupedStandard.push(Even.row);
  }
});

// ===================================================
// PRIZEPICKS SPECIAL rows: preserve each distinct offered line.
// This is the key protection that prevents Goblin/Demon from replacing
// the normal PrizePicks projection.
// ===================================================
const specialByIdentity = new Map();

prizePicksSpecialRows.forEach((row) => {
  const variant =
    normalizeRenderToken(
      row.PrizePicksVariant || "alternate"
    );

  const line =
    toValidLine(
      row.PrizePickPoint ??
      row.PrizePicksPoint ??
      row.SourceLinePoint
    );

  if (!Number.isFinite(line)) {
    return;
  }

  const identity =
    `${getRenderBaseKey(row)}|` +
    `${normalizeRenderToken(row.Outcome)}|` +
    `${line}|${variant}`;

  const existing =
    specialByIdentity.get(identity);

  if (!existing) {
    specialByIdentity.set(identity, row);
    return;
  }

  const existingProb =
    toValidProbabilityPct(
      existing.NoVigWinProb ??
      existing.NoVigProb
    ) ?? -1;

  const candidateProb =
    toValidProbabilityPct(
      row.NoVigWinProb ??
      row.NoVigProb
    ) ?? -1;

  if (candidateProb > existingProb) {
    specialByIdentity.set(identity, row);
  }
});

const dedupedSpecial =
  [...specialByIdentity.values()];

const specialByBase = new Map();

dedupedSpecial.forEach((row) => {
  const baseKey = getRenderBaseKey(row);

  if (!specialByBase.has(baseKey)) {
    specialByBase.set(baseKey, []);
  }

  specialByBase.get(baseKey).push(row);
});

const sortSpecialRows = (rows, standardRow = null) => {
  const standardLine =
    toValidLine(
      standardRow?.PrizePickPoint ??
      standardRow?.PrizePicksPoint ??
      standardRow?.ConsensusPoint
    );

  return [...rows].sort((a, b) => {
    const variantA =
      normalizeRenderToken(
        a.PrizePicksVariant
      );

    const variantB =
      normalizeRenderToken(
        b.PrizePicksVariant
      );

    // Keep Goblins together, then Demons.
    const rankA =
      variantA === "goblin" ? 0 : 1;

    const rankB =
      variantB === "goblin" ? 0 : 1;

    if (rankA !== rankB) {
      return rankA - rankB;
    }

    const lineA =
      toValidLine(
        a.PrizePickPoint ??
        a.PrizePicksPoint ??
        a.SourceLinePoint
      );

    const lineB =
      toValidLine(
        b.PrizePickPoint ??
        b.PrizePicksPoint ??
        b.SourceLinePoint
      );

    if (
      Number.isFinite(standardLine) &&
      Number.isFinite(lineA) &&
      Number.isFinite(lineB)
    ) {
      const distanceA =
        Math.abs(lineA - standardLine);

      const distanceB =
        Math.abs(lineB - standardLine);

      if (distanceA !== distanceB) {
        return distanceA - distanceB;
      }
    }

    return (
      (Number.isFinite(lineA) ? lineA : 0) -
      (Number.isFinite(lineB) ? lineB : 0)
    );
  });
};

// ===================================================
// FINAL DISPLAY ORDER
// Standard row first, then its PrizePicks special lines.
// Unqualified specials are still included here long enough to have their
// exact-line platform signal hydrated; renderOddsTable() hides them before
// DOM insertion unless specialLineQualified === true.
// ===================================================
const finalData = [];
const attachedSpecialKeys = new Set();

dedupedStandard.forEach((standardRow) => {
  finalData.push(standardRow);

  const baseKey =
    getRenderBaseKey(standardRow);

  const specials =
    specialByBase.get(baseKey) || [];

  if (specials.length) {
    finalData.push(
      ...sortSpecialRows(
        specials,
        standardRow
      )
    );

    attachedSpecialKeys.add(baseKey);
  }
});

// If a PrizePicks special exists without a standard sibling, do not discard it.
// It can still render if the Vegas curve supports the special-line threshold.
for (const [baseKey, specials] of specialByBase.entries()) {
  if (attachedSpecialKeys.has(baseKey)) {
    continue;
  }

  finalData.push(
    ...sortSpecialRows(specials)
  );
}

// Last-resort fallback for non-standard market shapes.
if (finalData.length === 0 && data.length > 0) {
  finalData.push(...data);
}

console.log(
  `🧹 Frontend rows: ${data.length} input → ` +
  `${dedupedStandard.length} standard + ` +
  `${dedupedSpecial.length} PP special candidates`
);

// ✅ Make STANDARD groupedFinal globally available for Fact Check.
window.groupedFinal = groupedFinal;

// ===================================================
// 🎯 STABLE FILTER DATASET
//
// Keep all distinct PP special candidates in the stable base so each line
// can be re-evaluated by PrizePicks +EV / Ben's Picks filters. The DOM renderer
// will suppress special candidates that fail their exact-line qualification.
// ===================================================
if (
  !isFiltered ||
  !Array.isArray(window.filterDataset) ||
  window.filterDataset.length === 0
) {
  window.filterDataset = finalData;
}

// ✅ Render table
await renderOddsTable(finalData, batchSize, groupedFinal, isFiltered, valid);

}

// ===================================================
// 🧱 Odds Table Renderer (with integrated Fact Check + highlight flash)
// ===================================================
async function renderOddsTable(data, batchSize = 50, groupedFinal = {}, isFiltered = false, valid = null) {

  if (!Array.isArray(data) || data.length === 0) {
    resultsDiv.innerHTML = "<p>No data available to render.</p>";
    return;
  }
// ---- helpers (place near top of renderOddsTable) ----
const bookPointKeys = {

  Fanduel:
    "FanduelPoint",

  DraftKings:
    "DraftKingsPoint",

  BetMGM:
    "BetMGMPoint",

  Fanatics:
    "FanaticsPoint",

  Caesars:
    "CaesarsPoint",

  BetRivers:
    "BetRiversPoint",

  HardRock:
    "HardRockPoint"

};


const bookPriceKeys = {

  Fanduel:
    "FanduelPrice",

  DraftKings:
    "DraftKingsPrice",

  BetMGM:
    "BetMGMPrice",

  Fanatics:
    "FanaticsPrice",

  Caesars:
    "CaesarsPrice",

  BetRivers:
    "BetRiversPrice",

  HardRock:
    "HardRockPrice"

};


// ===================================================
// ✅ SAFE GLOBAL BOOKMAKER STATE
// ===================================================

// Always use global shared Set
window.selectedBooks =
  window.selectedBooks instanceof Set
    ? window.selectedBooks
    : new Set(
        JSON.parse(localStorage.getItem("selectedBooks") || "[]")
      );

// fallback to all books if empty
if (
  window.selectedBooks.size === 0
) {

  window.selectedBooks =
    new Set(
      DEFAULT_DISPLAY_BOOKS
    );

}

// Use global everywhere
const activeBookmakers =
  window.selectedBooks.size > 0
    ? [...window.selectedBooks]
    : Object.keys(bookPointKeys);



const avg = (arr) =>
  arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

// ===================================================
// 🧮 Consensus Point Calculator (SPORTSBOOKS ONLY)
//   - Only uses core sportsbooks (NOT DFS)
//   - Respects window.selectedBooks filter, but guarantees
//     at least 1 core sportsbook is used
// ===================================================





// ===================================================
// 🧠 BTBT CONSENSUS POINT
//
// Table visibility does NOT affect the model.
// Uses the shared backend / 7-book consensus helper.
// ===================================================

function getConsensusPoint(row) {

  return getFilteredConsensusPoint(
    row
  );

}



const getNoVigProbForRow = (row) => {
  // Normalize keys to avoid whitespace / case mismatches
  const baseKey = `${(row.Event || "").toLowerCase().trim()}|${(row.Market || "").toLowerCase().trim()}|${(row.Description || "").toLowerCase().trim()}`;

  // Look up the grouped entry
  const sideSet = groupedFinal?.[baseKey];
  if (!sideSet) {
    console.warn("❌ No match in groupedFinal for:", baseKey);
    return null;
  }

  // Determine which side (Over / Under / Even)
  const side = (row.Outcome || "").toLowerCase().includes("under")
    ? "Under"
    : (row.Outcome || "").toLowerCase().includes("over")
    ? "Over"
    : "Even";

  const prob = sideSet[side]?.prob ?? null;

  // Optional debug log to confirm values
  if (prob != null) {
    console.log(`✅ No-Vig probability for ${row.Description} (${side}): ${prob.toFixed(2)}%`);
  }

  return Number.isFinite(prob) ? prob : null;
};

// ===================================================
// 🥊 UFC / MMA Detection
// ===================================================

const isUFC =
  selectedSport === "mma_mixed_martial_arts";

// ===================================================
// 🧩 Dynamic Table Columns
// ===================================================

const columns = [
  "Event",
  "Market",
  "Description",
  "OverUnder",

  // ===================================================
// SPORTSBOOKS
// ===================================================

"FanduelPoint",
"DraftKingsPoint",
"BetMGMPoint",
"FanaticsPoint",

// Optional expanded books
"CaesarsPoint",
"BetRiversPoint",
"HardRockPoint",

  // DFS books ONLY for non-UFC
  ...(!isUFC ? [
    "PrizePickPoint",
    "UnderdogPoint",
    "DabblePoint"
  ] : []),

  "ConsensusPoint",
  "BestNoVig",

  // Difference columns ONLY for non-UFC
  ...(!isUFC ? [
    "PrizePicksDifference",
    "UnderdogDifference",
    "DabbleDifference"
  ] : [])
];

// ===================================================
// 📌 Always Visible Columns
// ===================================================

const alwaysShow = [
  "Event",
  "Market",
  "Description",

  "DraftKingsPoint",
  "ConsensusPoint",
  "BestNoVig",

  // UFC sportsbook books
  ...(isUFC ? [
    "FanduelPoint",
    "BetMGMPoint",
    "FanaticsPoint"
  ] : []),

  // DFS difference columns ONLY for non-UFC
  ...(!isUFC ? [
    "PrizePicksDifference",
    "UnderdogDifference",
    "DabbleDifference"
  ] : [])
];

// ===================================================
// ✅ Active Columns
// ===================================================

// ===================================================
// 👁️ SPORTSBOOK COLUMN VISIBILITY
// ===================================================

const sportsbookColumnToBook = {

  FanduelPoint:
    "fanduel",

  DraftKingsPoint:
    "draftkings",

  BetMGMPoint:
    "betmgm",

  FanaticsPoint:
    "fanatics",

  CaesarsPoint:
    "caesars",

  BetRiversPoint:
    "betrivers",

  HardRockPoint:
    "hardrock"

};


const activeColumns =
  columns.filter(
    col => {
      if(col==="OverUnder")return false;

      const sportsbookBook =
        sportsbookColumnToBook[
          col
        ];


      // =================================================
      // SPORTSBOOK COLUMN
      // Must be selected for DISPLAY.
      // =================================================

      if (
        sportsbookBook
      ) {

        if (
          !window.selectedBooks?.has(
            sportsbookBook
          )
        ) {

          return false;

        }


        return (
          alwaysShow.includes(
            col
          )
          ||
          data.some(
            row =>
              row[col] !== null &&
              row[col] !== undefined &&
              row[col] !== ""
          )
        );

      }


      // =================================================
      // NORMAL COLUMN
      // =================================================

      return (
        alwaysShow.includes(
          col
        )
        ||
        data.some(
          row =>
            row[col] !== null &&
            row[col] !== undefined &&
            row[col] !== ""
        )
      );

    }
  );


  // Create table
const table = document.createElement("table");
table.classList.add("odds-table");

const thead = document.createElement("thead");
const headerRow = document.createElement("tr");

activeColumns.forEach((c) => {
  // 🧹 Skip the OverUnder column entirely
  if (c === "OverUnder") return;

  const th = document.createElement("th");
  th.dataset.column = c;

  th.textContent = c
    .replace("Point", "")
    .replace("Difference", " Δ")
    .replace("PrizePick", "PrizePicks")
    .replace("Fanduel", "FanDuel");

if (c === "ConsensusPoint") th.textContent = "Consensus";

  th.style.cursor = "pointer";
  headerRow.appendChild(th);
});

thead.appendChild(headerRow);
table.appendChild(thead);

// ===================================================
// 🔼 Sortable Table Columns (Ascending / Descending)
// ===================================================
const sortHeaders=Array.from(thead.querySelectorAll('th'));
const bestIndex=sortHeaders.findIndex(th=>th.dataset.column==='BestNoVig');
let sortState={col:bestIndex,asc:true};
const sortButton=document.createElement("button");
sortButton.type="button";sortButton.className="noVigSort";sortButton.textContent="Sort by BestNoVig";
sortButton.onclick=()=>sortHeaders[bestIndex]?.click();
function orderRows(){
 const {col,asc}=sortState;
 if(col<0)return;
 sortButton.textContent=col===bestIndex?(asc?"BestNoVig ↑ Low to high":"BestNoVig ↓ High to low"):"Sort by BestNoVig";
 sortButton.title=col===bestIndex&&asc?"Show highest first":"Show lowest first";
 const mapped=Array.from(tbody.rows,row=>{
   const cell=row.cells[col];
   if(col===bestIndex){
     const value=Number(cell?.dataset.sort);
     return {row,value,blank:!(value>0&&value<=100)};
   }
   const value=cell?.dataset.sort || cell?.textContent.trim() || '';
   return {row,value,blank:!value||value==='—'};
 });
 const cmp=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
 mapped.sort((a,b)=>{
   if(a.blank||b.blank)return Number(a.blank)-Number(b.blank);
   const x=parseFloat(a.value),y=parseFloat(b.value);
   const diff=Number.isFinite(x)&&Number.isFinite(y)?x-y:cmp.compare(a.value,b.value);
   return asc?diff:-diff;
 });
 const frag=document.createDocumentFragment();
 for(const entry of mapped)frag.appendChild(entry.row);
 tbody.appendChild(frag);
 sortHeaders.forEach((th,i)=>i===col?th.setAttribute('aria-sort',asc?'ascending':'descending'):th.removeAttribute('aria-sort'));
}
sortHeaders.forEach((th,col)=>{
 th.tabIndex=0;
 const toggle=()=>{sortState={col,asc:sortState.col!==col||!sortState.asc};orderRows()};
 th.addEventListener('click',toggle);
 th.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}});
});
  const tbody = document.createElement("tbody");
  table.appendChild(tbody);
  // ============================
  // ============================
// 📊 Legend (Explains icons)
// ============================
const legend = document.createElement("div");
legend.className = "picks-legend";

legend.innerHTML = `
  <div class="legend-item" data-tooltip="High win probability (54%+). These are safer plays where the model expects more consistent outcomes. Usually close to consensus with less line edge but a higher hit rate.">
    🧠 High win %
  </div>

  <div class="legend-item" data-tooltip="Strong edge vs the betting market. Triggered when the DFS line is better than consensus and the no-vig probability supports the side. More fire means a stronger line edge.">
    🔥 Strong edge
  </div>

  <div class="legend-item" data-tooltip="Mismatch between the platform line and the sharp market direction. This can signal a soft or stale line and is often one of the best value opportunities.">
    ⚡ Line mismatch
  </div>

  <div class="legend-item" data-tooltip="PrizePicks special alternate lines. Goblin lines are softer alternate lines that usually carry a higher Vegas hit rate. Demon lines are more aggressive alternate lines. A VALUE tag means Vegas no-vig win probability is 54% or better at that exact PrizePicks line.">
    ${getPrizePicksVariantBadgeHtml("goblin")}
    ${getPrizePicksVariantBadgeHtml("demon")}
  </div>
`;

// One shared helper panel prevents duplicate/clipped pseudo-tooltips.
// Desktop: hover/focus. Mobile: tap/focus.
const legendHelper =
  document.createElement("div");

legendHelper.className =
  "legend-helper";

legendHelper.setAttribute(
  "aria-live",
  "polite"
);

legend.appendChild(
  legendHelper
);

const showLegendHelp = (item) => {
  const text =
    String(
      item?.dataset?.tooltip ||
      ""
    ).trim();

  if (!text) return;

  legendHelper.textContent =
    text;

  legendHelper.classList.add(
    "show"
  );
};

const hideLegendHelp = () => {
  legendHelper.classList.remove(
    "show"
  );
};

legend
  .querySelectorAll(
    ".legend-item"
  )
  .forEach(item => {

    item.tabIndex = 0;

    item.addEventListener(
      "mouseenter",
      () => showLegendHelp(item)
    );

    item.addEventListener(
      "focus",
      () => showLegendHelp(item)
    );

    item.addEventListener(
      "click",
      () => showLegendHelp(item)
    );

    item.addEventListener(
      "mouseleave",
      hideLegendHelp
    );

    item.addEventListener(
      "blur",
      hideLegendHelp
    );

  });

// ✅ CLEAR OLD CONTENT (prevents duplicates)
resultsDiv.innerHTML = "";

// ✅ ADD LEGEND FIRST
resultsDiv.appendChild(legend);
if(bestIndex>=0)resultsDiv.appendChild(sortButton);

// ✅ THEN ADD TABLE
resultsDiv.appendChild(table);

// ===================================================
// 🧱 Render rows in batches for smoother performance
// ===================================================
for (let i = 0; i < data.length; i += batchSize) {
  const batch = data.slice(i, i + batchSize);

  batch.forEach((row) => {
    const tr = document.createElement("tr");

    // -----------------------------------
// 📌 Build pick object ONCE per row
// -----------------------------------

// -----------------------------------
tr.addEventListener("click", (e) => {

  // ===================================================
  // 🧠 FACT CHECK MODE — override everything
  // ===================================================
  if (window.factCheckActive) {

    e.stopPropagation();
    e.preventDefault();

    // Call your existing fact check logic
    openFactCheckModal(row);

    return; // 🔥 prevents pick tracker from firing
  }

  // ===================================================
  // 🎯 NORMAL PICK TRACKER MODE
  // ===================================================
  const pick=window.btTrackerPick(row,window.pickTracker.platform);
  if(!pick)return alert('No supported line and side for the selected platform.');
  togglePickTrackerSelection(pick);
});





// ===================================================
// 🧮 Dynamic consensus based on selected sportsbooks
// ===================================================

const consensusPoint =
  getFilteredConsensusPoint(row);

const consensusPrice =
  getConsensusPrice(row);



// Reset row-level signal state ONCE before rendering platform cells.
// Individual DFS platforms may then promote the row to Brain or Fire without
// a later platform erasing an earlier valid signal.
row._brainPlay = false;
row._fireLevel = 0;
row._signalPlatforms = [];


// ===================================================
// 🎯 PRECOMPUTE DFS PLATFORM STATUS + SIGNALS ONCE PER ROW
// ===================================================
// This runs BEFORE any cell is rendered so BestNoVig, platform colors,
// Brain, and Fire all use the same source of truth.
row._platformSignals = {};

{
  const signalData =
    Array.isArray(window.fullDataset) && window.fullDataset.length
      ? window.fullDataset
      : Array.isArray(data)
      ? data
      : [];

 const signalCurve = buildNoVigCurve(signalData, row);

// ===================================================
// 🎯 DFS CONDITIONAL FORMATTING REFERENCE LINE
//
// IMPORTANT:
// Use the SAME full-market BTBT consensus that is
// displayed in the Consensus column and used for
// PrizePicks / Underdog / Dabble Δ calculations.
//
// Order:
//   1. Full BTBT consensus
//   2. Backend ConsensusPoint
//   3. Market median only as last-resort fallback
// ===================================================

let signalMarketLine =
  toValidLine(
    getTrueConsensusPoint(row)
  );

if (!Number.isFinite(signalMarketLine)) {
  signalMarketLine =
    toValidLine(
      row.ConsensusPoint
    );
}

if (!Number.isFinite(signalMarketLine)) {
  signalMarketLine =
    toValidLine(
      getMarketMedianPoint(row)
    );
}

if (!Number.isFinite(signalMarketLine)) {
  signalMarketLine =
    toValidLine(
      row.ConsensusPoint
    );
}

// PrizePicks alternate rows may not carry an exact sportsbook
// consensus in their own merged row. Use the standard sibling
// row as the baseline, while fullDataset supplies the alternate
// sportsbook curve used for the Vegas win probability.
if (
  !Number.isFinite(signalMarketLine) &&
  Array.isArray(signalData)
) {
  const sibling =
    signalData.find(candidate =>
      candidate !== row &&
      candidate.CurveOnly !== true &&
      candidate.PrizePicksIsAlternate !== true &&
      String(candidate.Event || "") ===
        String(row.Event || "") &&
      String(candidate.Market || "") ===
        String(row.Market || "") &&
      String(candidate.Description || "") ===
        String(row.Description || "") &&
      Number.isFinite(
        toValidLine(candidate.ConsensusPoint)
      )
    );

  if (sibling) {
    signalMarketLine =
      toValidLine(
        sibling.ConsensusPoint
      );
  }
}

  const platformDefinitions = [
    ["PrizePickPoint", "PrizePicks", row.PrizePickPoint ?? row.PrizePicksPoint],
    ["UnderdogPoint", "Underdog", row.UnderdogPoint],
    ["DabblePoint", "Dabble", row.DabblePoint]
  ];

  // Calculate the row-level canonical no-vig recommendation for BestNoVig.
  // IMPORTANT: this is only the row-level summary. Each DFS platform below
  // must choose its OWN best side at its OWN posted line. PrizePicks,
  // Underdog, and Dabble can legitimately prefer different sides when their
  // lines differ, so the +EV filters must not inherit one shared DFS side.
  const canonicalNoVig = computeNoVigBothSides(signalData, row);

// The DFS target may be outside the known fair curve.
// Only use the DFS-target estimate when it is genuinely available.
const canonicalHasFairEstimate =
  Number.isFinite(canonicalNoVig?.avgOver) &&
  Number.isFinite(canonicalNoVig?.avgUnder);

const marketEstimate =
  Number.isFinite(signalMarketLine)
    ? estimateFairAtLine(signalCurve, signalMarketLine)
    : null;

const rowEstimate =
  canonicalHasFairEstimate
    ? {
        over: canonicalNoVig.avgOver,
        under: canonicalNoVig.avgUnder,
        method: canonicalNoVig.method,
        confidence: canonicalNoVig.confidence,
        booksUsed: canonicalNoVig.booksUsed,
        line: canonicalNoVig.targetLine
      }
    : marketEstimate;

  let sharedBestSide = null;
  let sharedBestPct = null;

  if (rowEstimate && Number.isFinite(rowEstimate.over) && Number.isFinite(rowEstimate.under)) {
    sharedBestSide = rowEstimate.over >= rowEstimate.under ? "over" : "under";
    sharedBestPct = Number(rowEstimate[sharedBestSide]);
  }

  row._canonicalNoVig = {
  side: sharedBestSide,
  probability: sharedBestPct,

  // Show the line where this probability was actually calculated.
  targetLine: canonicalHasFairEstimate
    ? canonicalNoVig.targetLine
    : Number.isFinite(marketEstimate?.line)
    ? marketEstimate.line
    : Number.isFinite(signalMarketLine)
    ? signalMarketLine
    : null,

  method: canonicalHasFairEstimate
    ? canonicalNoVig.method
    : marketEstimate?.method ?? "unavailable",

  confidence: canonicalHasFairEstimate
    ? canonicalNoVig.confidence
    : marketEstimate?.confidence ?? "unavailable",

  booksUsed: canonicalHasFairEstimate
    ? canonicalNoVig.booksUsed
    : marketEstimate?.booksUsed ?? 0,

  over: Number.isFinite(rowEstimate?.over)
    ? rowEstimate.over
    : null,

  under: Number.isFinite(rowEstimate?.under)
    ? rowEstimate.under
    : null
};

  // Hydrated/backend fallback only when the curve cannot produce a side.
  if (!sharedBestSide) {
    const existingSide =
      String(
        row.BestNoVigSide ||
        row.BestNoVig ||
        ""
      ).toLowerCase();
    if (existingSide.includes("over")) sharedBestSide = "over";
    else if (existingSide.includes("under")) sharedBestSide = "under";
  }

  if (!Number.isFinite(sharedBestPct)) {
    const backendPct =
      [
        row.NoVigWinProb,
        row.NoVigProb,
        row.BestNoVigProb,
        row.FairWinProb
      ]
        .map(toValidProbabilityPct)
        .find(value => value !== null);

    if (
      backendPct !== undefined &&
      backendPct !== null
    ) {
      sharedBestPct =
        backendPct;
    }
  }

  if (sharedBestSide) row.BestNoVigSide = sharedBestSide === "over" ? "Over" : "Under";
  if (Number.isFinite(sharedBestPct)) row.NoVigWinProb = sharedBestPct;

  const EPSILON = 0.001;

  for (const [column, platform, rawLine] of platformDefinitions) {
    const dfsLine = Number(rawLine);

    if (
      !Number.isFinite(dfsLine) ||
      dfsLine <= 0
    ) {
      row._platformSignals[column] = {
        platform,
        available: false
      };
      continue;
    }

    const estimate =
      estimateFairAtLine(
        signalCurve,
        dfsLine
      );

    // PrizePicks Goblin/Demon probability must describe the ACTUAL offered
    // side (More/Over or Less/Under). Standard DFS platforms are different:
    // each one must independently select the stronger Vegas side at ITS OWN
    // posted line. Reusing the row-level/PrizePicks side here made Underdog
    // and Dabble filters evaluate the wrong side whenever platform lines
    // straddled the market.
    const offeredOutcome =
      String(
        row.PrizePicksOutcome ||
        row.Outcome ||
        ""
      )
        .trim()
        .toLowerCase();

    const ppVariant =
      String(
        row.PrizePicksVariant ||
        "standard"
      )
        .trim()
        .toLowerCase();

    const isPrizePicksSpecial =
      platform === "PrizePicks" &&
      (
        ppVariant === "goblin" ||
        ppVariant === "demon"
      );

    let platformBestSide = null;
    let sideProbPct = null;
    let confidence = "unavailable";
    let booksUsed = 0;

    const hasPlatformEstimate =
      estimate &&
      Number.isFinite(Number(estimate.over)) &&
      Number.isFinite(Number(estimate.under));

    if (hasPlatformEstimate) {
      if (
        isPrizePicksSpecial &&
        (
          offeredOutcome === "over" ||
          offeredOutcome === "under"
        )
      ) {
        // Special PrizePicks lines are one-sided offers. Grade the side that
        // PrizePicks actually offers, even if the opposite side is > 50%.
        platformBestSide = offeredOutcome;
        sideProbPct = Number(estimate[offeredOutcome]);
      } else {
        // Standard PrizePicks / Underdog / Dabble each get their own side at
        // their own line. This is the key +EV filter correction.
        platformBestSide =
          Number(estimate.over) >= Number(estimate.under)
            ? "over"
            : "under";

        sideProbPct = Number(estimate[platformBestSide]);
      }

      confidence =
        estimate.confidence ||
        "unavailable";

      booksUsed =
        Number(
          estimate.booksUsed || 0
        );
    }

    if (!platformBestSide) {
      if (
        isPrizePicksSpecial &&
        (
          offeredOutcome === "over" ||
          offeredOutcome === "under"
        )
      ) {
        platformBestSide = offeredOutcome;
      } else {
        platformBestSide = sharedBestSide;
      }
    }

    const hasMarketBaseline =
      Number.isFinite(
        signalMarketLine
      );

    const isEqual =
      hasMarketBaseline
        ? Math.abs(
            dfsLine -
            signalMarketLine
          ) <= EPSILON
        : false;

    const isBetter =
      hasMarketBaseline
        ? (
            platformBestSide === "over"
              ? dfsLine <
                signalMarketLine -
                EPSILON
              : platformBestSide ===
                "under"
              ? dfsLine >
                signalMarketLine +
                EPSILON
              : false
          )
        : false;

    const isWorse =
      hasMarketBaseline
        ? (
            platformBestSide === "over"
              ? dfsLine >
                signalMarketLine +
                EPSILON
              : platformBestSide ===
                "under"
              ? dfsLine <
                signalMarketLine -
                EPSILON
              : false
          )
        : false;

    const availableOutcome =
  String(
    platform === "Dabble"
      ? (
          row.DabbleOutcome ||
          row.Outcome ||
          ""
        )
      : (
          row.Outcome ||
          ""
        )
  )
    .trim()
    .toLowerCase();

const recommendedOutcome =
  String(
    platformBestSide || ""
  )
    .trim()
    .toLowerCase();

// If Dabble supplies an explicit one-side outcome, it must match.
// When Dabble supplies both sides, DabbleAvailableSides below is authoritative.
const playableSideMatches =
  platform !== "Dabble" ||
  row.DabbleOffersBothSides === true ||
  (
    availableOutcome &&
    recommendedOutcome &&
    availableOutcome === recommendedOutcome
  );

// ===================================================
// 🎯 Confirm the recommended Dabble side is playable
// ===================================================
const normalizedBestSide =
  String(platformBestSide || "")
    .trim()
    .toLowerCase();

const dabbleAvailableSides =
  Array.isArray(row.DabbleAvailableSides)
    ? row.DabbleAvailableSides.map(side =>
        String(side).trim().toLowerCase()
      )
    : [];

// PrizePicks and Underdog continue using existing logic.
// For Dabble, prefer the backend side list when present. Some feeds expose
// only DabbleOutcome instead of DabbleAvailableSides; in that case the
// explicit offered outcome is a valid fallback and must not be rejected.
const platformSideIsAvailable =
  platform !== "Dabble" ||
  (
    dabbleAvailableSides.length > 0
      ? dabbleAvailableSides.includes(normalizedBestSide)
      : playableSideMatches
  );

// ===================================================
// 🎯 STANDARD DFS SIGNALS vs PRIZEPICKS SPECIAL LINES
//
// Goblins/Demons must NOT use the normal 54% Brain rule.
// A Goblin is intentionally an easier line, so 54% is expected
// and would label nearly every Goblin as a Brain play.
//
// Special-line thresholds below are QUALITY HEURISTICS only.
// They are not payout-adjusted mathematical EV because the
// actual PrizePicks payout depends on the final lineup mix.
// ===================================================
const isPrizePicksSpecialLine =
  platform === "PrizePicks" &&
  (
    ppVariant === "goblin" ||
    ppVariant === "demon"
  );

let brain =
  !isPrizePicksSpecialLine &&
  platformSideIsAvailable &&
  Number.isFinite(sideProbPct) &&
  sideProbPct >= 54 &&
  (isEqual || isBetter);

let fireLevel = 0;

if (
  !isPrizePicksSpecialLine &&
  platformSideIsAvailable &&
  isBetter &&
  Number.isFinite(sideProbPct)
) {
  if (
    sideProbPct >= 62 &&
    confidence === "high" &&
    booksUsed >= 3
  ) {
    fireLevel = 3;
  } else if (
    sideProbPct >= 59 &&
    confidence === "high" &&
    booksUsed >= 2
  ) {
    fireLevel = 2;
  } else if (
    sideProbPct >= 56 &&
    confidence !== "low"
  ) {
    fireLevel = 1;
  }
}

// PrizePicks special-line quality bands.
// Goblin: easier line -> require a much higher hit-rate threshold.
// Demon: harder line -> a mid-40s fair rate can still be notable,
// but we label it as a special-line signal rather than normal Brain/Fire.
let specialLineLabel = "";
let specialLineQualified = false;
let specialLineBenPick = false;

if (
  isPrizePicksSpecialLine &&
  Number.isFinite(sideProbPct) &&
  confidence !== "unavailable"
) {
  if (ppVariant === "goblin") {
    if (
      sideProbPct >= 70 &&
      booksUsed >= 2
    ) {
      specialLineLabel =
        "ELITE HIT";
      specialLineQualified =
        true;
      specialLineBenPick =
        true;
    } else if (
      sideProbPct >= 65 &&
      booksUsed >= 2
    ) {
      specialLineLabel =
        "HIGH HIT";
      specialLineQualified =
        true;
    }
  } else if (
    ppVariant === "demon"
  ) {
    if (
      sideProbPct >= 47 &&
      booksUsed >= 2
    ) {
      specialLineLabel =
        "ELITE DEMON";
      specialLineQualified =
        true;
      specialLineBenPick =
        true;
    } else if (
      sideProbPct >= 45 &&
      booksUsed >= 2
    ) {
      specialLineLabel =
        "DEMON VALUE";
      specialLineQualified =
        true;
    }
  }
}

// ===================================================
// 🎯 SIDE-SPECIFIC DFS PAYOUT
// ===================================================
let platformMultiplier = null;

if (platform === "Underdog") {

  const payoutRow =
    signalData.find(candidate => {

      if (!samePlayerMarket(candidate, row)) {
        return false;
      }

      // Match the side BTBT recommends
      const candidateSide =
        getOutcomeSide(candidate);

      const recommendedSide =
        String(platformBestSide || "")
          .trim()
          .toLowerCase();

      if (candidateSide !== recommendedSide) {
        return false;
      }

      // Match the exact Underdog line
      const candidateLine =
        toValidLine(candidate.UnderdogPoint);

      if (
        !Number.isFinite(candidateLine) ||
        Math.abs(candidateLine - dfsLine) > EPSILON
      ) {
        return false;
      }

      // Must have an Underdog adjustment multiplier
      const rawMultiplier =
        candidate.UnderdogMultiplier;

      return (
        rawMultiplier !== null &&
        rawMultiplier !== undefined &&
        rawMultiplier !== "" &&
        Number.isFinite(Number(rawMultiplier))
      );
    });

  if (payoutRow) {

    const rawMultiplier =
      Number(
        payoutRow.UnderdogMultiplier
      );

    // Underdog API adjustment → approximate displayed payout
    platformMultiplier =
      (rawMultiplier * 1.7535) + 0.1153;
  }

} else if (platform === "Dabble") {

  const raw =
    row.DabbleMultiplier;

  if (
    raw !== null &&
    raw !== undefined &&
    raw !== "" &&
    Number.isFinite(Number(raw))
  ) {
    platformMultiplier =
      Number(raw);
  }
}

// ===================================================
// 🧠 UNDERDOG PAYOUT-AWARE BRAIN CHECK
//
// Keep the normal 54% Vegas requirement,
// but Underdog must also offer a payout that
// has non-negative expected value.
// ===================================================
let underdogPayoutEV = null;

if (
  platform === "Underdog" &&
  Number.isFinite(sideProbPct) &&
  Number.isFinite(platformMultiplier)
) {

  underdogPayoutEV =
    ((sideProbPct / 100) * platformMultiplier) - 1;

  const underdogPayoutQualified =
    underdogPayoutEV >= 0;

  // Underdog Brain requires BOTH:
  // normal BTBT qualification + acceptable payout
  brain =
    brain &&
    underdogPayoutQualified;

  // Don't show Fire on a payout-negative Underdog play either
  if (!underdogPayoutQualified) {
    fireLevel = 0;
  }
}
const sideUnavailable =
  platform === "Dabble" &&
  !platformSideIsAvailable;

  row._platformSignals[column] = {
  platform,
  available: true,
  dfsLine,
  marketLine: signalMarketLine,
  benInterpolated: estimate?.method === "interpolated",
  bestSide: platformBestSide,
  probability: sideProbPct,
  multiplier: platformMultiplier,
  payoutEV: underdogPayoutEV,
  confidence,
  booksUsed,
  isEqual,
  isBetter,
  isWorse,
  brain,
  fireLevel,

  prizePicksVariant:
    platform === "PrizePicks"
      ? ppVariant
      : "standard",

  specialLineLabel,
  specialLineQualified,
  specialLineBenPick,

  // Kept for compatibility with any existing card code.
  // Special lines now use their own quality thresholds above.
  vegasValue:
    specialLineQualified,

  // Dabble availability information
  platformSideIsAvailable,
  availableSides:
    platform === "Dabble"
      ? dabbleAvailableSides
      : [],
  offeredOutcome:
    platform === "Dabble"
      ? String(row.DabbleOutcome || row.Outcome || "")
          .trim()
          .toLowerCase()
      : null,

  sideUnavailable
};
    row[`_${platform}Side`] = platformBestSide;

    if (brain) {
      row._brainPlay = true;
      row._signalPlatforms.push(column);
    }
    if (fireLevel > 0) {
      row._fireLevel = Math.max(row._fireLevel, fireLevel);
      if (!row._signalPlatforms.includes(column)) row._signalPlatforms.push(column);
    }
  }
}

// ===================================================
// 👺😈 PRIZEPICKS SPECIAL ROW DISPLAY GATE
//
// Standard rows ALWAYS render.
// Goblin/Demon rows render only when the exact PrizePicks line has passed
// the dedicated special-line qualification above. This prevents the table
// from exploding with every raw alternate while preserving the regular line.
// ===================================================
const renderedPrizePicksVariant =
  String(
    row.PrizePicksVariant ||
    "standard"
  )
    .trim()
    .toLowerCase();

const isRenderedPrizePicksSpecial =
  row.PrizePicksIsAlternate === true &&
  (
    renderedPrizePicksVariant === "goblin" ||
    renderedPrizePicksVariant === "demon"
  );

if (isRenderedPrizePicksSpecial) {
  const specialSignal =
    row._platformSignals
      ?.PrizePickPoint;

  row._showPrizePicksSpecial =
    specialSignal
      ?.specialLineQualified === true;

  if (!row._showPrizePicksSpecial) {
    return;
  }

  tr.classList.add(
    "pp-special-row",
    `pp-${renderedPrizePicksVariant}-row`
  );
}

// --- Render each cell ---
activeColumns.forEach((col) => {
  const td = document.createElement("td");
  td.dataset.column = col;

  let value = row[col];

  // ===================================================
// 🌟 Best No-Vig Win % (Over vs Under) — MUST RUN FIRST
// ===================================================
if (col === "BestNoVig") {

    // ===================================================
  // 🥊 UFC H2H No-Vig
  // ===================================================
  if (
    selectedSport === "mma_mixed_martial_arts" &&
    (row.Market || "").toLowerCase() === "h2h"
  ) {
    const baseForCompute =
  Array.isArray(window.fullDataset) && window.fullDataset.length
    ? window.fullDataset
    : data;

const opponent = baseForCompute.find(r =>
  (r.Event || "") === (row.Event || "") &&
  (r.Market || "").toLowerCase() === "h2h" &&
  (r.Description || "") !== (row.Description || "")
);

if (!opponent) {
  td.textContent = "—";
  tr.appendChild(td);
  return;
}

const fairVals = [];

for (const book of CONSENSUS_BOOKS) {
  const thisOdds = getSafePrice(row, book);
  const oppOdds = getSafePrice(opponent, book);

  const pThis = americanToProb(thisOdds);
  const pOpp = americanToProb(oppOdds);

  if (pThis == null || pOpp == null) continue;

  const total = pThis + pOpp;
  if (total <= 0) continue;

  fairVals.push((pThis / total) * 100);
}

const pct =
  fairVals.length
    ? fairVals.reduce((a, b) => a + b, 0) / fairVals.length
    : null;

if (!Number.isFinite(pct)) {
  td.textContent = "—";
  tr.appendChild(td);
  return;
}

row.NoVigWinProb = pct;
row.BestNoVigSide = row.Description;

td.textContent = `${pct >= 50 ? "▲" : "▼"} 🧮 ${row.Description} ${pct.toFixed(2)}%`;
td.dataset.sort = pct.toFixed(2);

if (pct >= 60) {
  td.classList.add("best-novig-elite");
  td.style.setProperty("background", "#0b3d0b", "important");
  td.style.setProperty("color", "#ffffff", "important");
  td.style.fontWeight = "800";
} else if (pct >= 54) {
  td.classList.remove("best-novig-elite");
  td.style.background = "#d8f8df";
  td.style.color = "#1f2937";
  td.style.fontWeight = "700";
} else {
  td.style.background = "#fff3cd";
  td.style.color = "#856404";
}

tr.appendChild(td);
return;
  }
  // Ensure cache exists
  if (!window.baseNoVigCache) window.baseNoVigCache = {};

  // Reuse cached values during filtered re-renders
  // Always recompute from the current shared engine. Cached values from an
  // earlier dataset/date can disagree with Fact Check, so they are not used
  // as the source of truth here.
  if (false && isFiltered) {
    const cacheKey = `${row.Event}|${row.Market}|${row.Description}`;
    const cached = window.baseNoVigCache[cacheKey];
    // Reuse only a VALID cached probability. Never let an earlier blank result
    // prevent a fresh calculation after the complete Over/Under dataset loads.
    if (cached && Number.isFinite(Number(cached.pct)) && cached.side) {
      td.textContent = cached.text || "—";
      td.dataset.sort = Number(cached.pct).toFixed(2);
      row.NoVigWinProb = Number(cached.pct);
      row.BestNoVigSide = cached.side;

      // 🎨 Re-apply color on cached render
      if (Number.isFinite(cached.pct)) {
        if (cached.pct >= 60) {
          td.classList.add("best-novig-elite");
          td.style.setProperty("background", "#0b3d0b", "important");
          td.style.setProperty("color", "#ffffff", "important");
          td.style.fontWeight = "800";
        } else if (cached.pct >= 54) {
          td.classList.remove("best-novig-elite");
          td.style.background = "#d8f8df";
          td.style.color = "#1f2937";
          td.style.fontWeight = "700";
        } else {
          td.style.background = "#fff3cd";
          td.style.color = "#856404";
        }
      }

      tr.appendChild(td);
      return;
    }
  }

  // Fresh compute (first render / unfiltered)
  const baseForCompute =
    Array.isArray(window.fullDataset) && window.fullDataset.length
      ? window.fullDataset
      : Array.isArray(data)
      ? data
      : [];

  const nv = computeNoVigBothSides(baseForCompute, row);

  let text = "—";
  let pct = null;
  let side = null;

  // Consume the exact same canonical result used by the platform cells.
  const canonical = row._canonicalNoVig;
  if (canonical?.side && Number.isFinite(Number(canonical.probability))) {
    pct = Number(canonical.probability);
    side = canonical.side === "over" ? "Over" : "Under";
    const methodMarker = canonical.method === "interpolated" ? "≈" : "";
    const lineLabel = Number.isFinite(Number(canonical.targetLine))
      ? ` @ ${Number(canonical.targetLine).toFixed(2)}`
      : "";
    text = `${side === "Over" ? "▲" : "▼"} ${methodMarker}🧮 ${side} ${pct.toFixed(2)}%${lineLabel}`;
  } else if (
    nv &&
    Number.isFinite(nv.avgOver) &&
    Number.isFinite(nv.avgUnder)
  ) {
    const over = nv.avgOver;
    const under = nv.avgUnder;
    const isOverBetter = over >= under;
    pct = isOverBetter ? over : under;
    side = isOverBetter ? "Over" : "Under";
    const methodMarker = nv.method === "interpolated" ? "≈" : "";
    const lineLabel = Number.isFinite(nv.targetLine) ? ` @ ${nv.targetLine.toFixed(2)}` : "";
    text = `${isOverBetter ? "▲" : "▼"} ${methodMarker}🧮 ${side} ${pct.toFixed(2)}%${lineLabel}`;
  }

  // If the primary DFS target is unavailable, use the exact/interpolated
  // fair estimate at the displayed consensus/market line. This keeps the
  // BestNoVig column populated even when a particular DFS platform has no line.
  if (!Number.isFinite(pct) && Array.isArray(nv?.curve) && nv.curve.length) {
    const marketTarget = toValidLine(row.ConsensusPoint) ?? getMarketMedianPoint(row);
    const marketEstimate = estimateFairAtLine(nv.curve, marketTarget);

    if (
      marketEstimate &&
      Number.isFinite(marketEstimate.over) &&
      Number.isFinite(marketEstimate.under)
    ) {
      const isOverBetter = marketEstimate.over >= marketEstimate.under;
      pct = isOverBetter ? marketEstimate.over : marketEstimate.under;
      side = isOverBetter ? "Over" : "Under";
      const methodMarker = marketEstimate.method === "interpolated" ? "≈" : "";
      text = `${isOverBetter ? "▲" : "▼"} ${methodMarker}🧮 ${side} ${pct.toFixed(2)}%`;
    }
  }

  // If the browser cannot rebuild the pair, use the value preserved during
  // hydration instead of blanking the table cell.
  if (!Number.isFinite(pct)) {
    const hydratedPct =
      toValidProbabilityPct(
        row.NoVigWinProb ??
        row.NoVigProb
      );
    const hydratedSideRaw = String(row.BestNoVigSide || "");
    const hydratedSide = /under/i.test(hydratedSideRaw)
      ? "Under"
      : /over/i.test(hydratedSideRaw)
      ? "Over"
      : null;

    if (hydratedPct !== null && hydratedSide) {
      pct = hydratedPct;
      side = hydratedSide;
      text = `${side === "Over" ? "▲" : "▼"} 🧮 ${side} ${pct.toFixed(2)}%`;
    }
  }

  // 🎨 COLOR TIERING (UPDATED — adds background)
  if (Number.isFinite(pct)) {
    if (pct >= 60) {
      td.classList.add("best-novig-elite");
      td.style.setProperty("background", "#0b3d0b", "important");
      td.style.setProperty("color", "#ffffff", "important");
      td.style.fontWeight = "800";
    } else if (pct >= 54) {
      td.classList.remove("best-novig-elite");
      td.style.background = "#d8f8df";
      td.style.color = "#1f2937";
      td.style.fontWeight = "700";
    } else {
      td.style.background = "#fff3cd";
      td.style.color = "#856404";
    }
  }

  row.NoVigWinProb = Number.isFinite(pct) ? pct : null;
  row.BestNoVigSide = Number.isFinite(pct) ? side : null;

  // Cache for later filter re-renders
  if (row.Event && row.Market && row.Description) {
    const cacheKey = `${row.Event}|${row.Market}|${row.Description}`;
    if (Number.isFinite(pct) && side) {
      window.baseNoVigCache[cacheKey] = {
        pct,
        side,
        text,
        method: nv.method,
        targetLine: nv.targetLine,
        confidence: nv.confidence
      };
    } else {
      // Do not cache unavailable results. The initial render can occur before
      // the opposite-side rows are available, and a blank cache would keep the
      // BestNoVig column empty on every later rerender.
      delete window.baseNoVigCache[cacheKey];
    }
  }

 const marketPriceKeys = [
  "FanduelPrice",
  "DraftKingsPrice",
  "BetMGMPrice",
  "FanaticsPrice",
  "CaesarsPrice",
  "BetRiversPrice",
  "HardRockPrice"
];

const validMarketPrices =
  marketPriceKeys
    .map(k => row[k])
    .filter(v =>
      v !== null &&
      v !== undefined &&
      v !== "" &&
      Number.isFinite(Number(v))
    )
    .map(Number);

const marketFavoredOver =
  validMarketPrices.some(
    price => price < 0
  );

const marketFavored =
  validMarketPrices.length === 0
    ? "—"
    : marketFavoredOver
    ? "Over"
    : "Under";
  const modelFavored = side || "—";

  // Add the row-level signal generated from the actual DFS platform lines.
  // Brain = >=54% fair probability at a matching market line.
  // Fire = favorable line edge, with level determined by the existing score.
  const signalPrefix = row._fireLevel >= 3
    ? "🔥🔥🔥 "
    : row._fireLevel === 2
    ? "🔥🔥 "
    : row._fireLevel === 1
    ? "🔥 "
    : row._brainPlay
    ? "🧠 "
    : "";

  text = signalPrefix + text;
  row.BestNoVig = Number.isFinite(pct) && side ? `${side} ${pct.toFixed(2)}%` : "";

  td.textContent = text;
  td.dataset.sort = Number.isFinite(pct) ? pct.toFixed(2) : 0;

  if (
    modelFavored !== "—" &&
    marketFavored !== "—" &&
    modelFavored !== marketFavored &&
    Number.isFinite(pct) &&
    Math.abs(pct - 50) >= 2
  ) {
    const badge = document.createElement("span");
    badge.textContent = "⚡ Mismatch";
    badge.classList.add("mismatch-badge");
    badge.title = `Market favors ${marketFavored}, model favors ${modelFavored}`;
    badge.style.marginLeft = "4px";
    badge.style.fontSize = "11px";
    badge.style.color = "#d94f4f";
    badge.style.fontWeight = "bold";
    td.appendChild(badge);
  }

  tr.appendChild(td);
  return;
}

  // ===================================================
  // 🛡️ SAFE DFS PLATFORM HANDLING
  // ===================================================
  if (col === "PrizePickPoint") value = row.PrizePickPoint ?? row.PrizePicksPoint ?? null;
  else if (col === "UnderdogPoint") value = row.UnderdogPoint ?? null;
  else if (col === "DabblePoint") value = row.DabblePoint ?? null;

  // ===================================================
  // 🎯 DFS PLATFORM CELL — SINGLE SOURCE OF TRUTH
  // ===================================================
  if (col === "PrizePickPoint" || col === "UnderdogPoint" || col === "DabblePoint") {
    const signal = row._platformSignals?.[col];

    if (signal?.sideUnavailable) {
  td.innerHTML = `
    <div class="dfs-line-main">${signal.dfsLine.toFixed(2)}</div>
    <div class="dfs-fair-prob">
      Dabble offers ${signal.availableOutcome || "opposite side"} only
    </div>
  `;

  td.style.setProperty("background", "#f8dada", "important");
  td.style.setProperty("color", "#c0392b", "important");
  td.style.fontWeight = "700";

  tr.appendChild(td);
  return;
}

// ===================================================
// 🚫 Dabble does not offer the recommended Vegas side
// ===================================================
if (
  col === "DabblePoint" &&
  signal.platformSideIsAvailable === false
) {
  const offeredSides =
    Array.isArray(signal.availableSides)
      ? signal.availableSides
      : [];

  const offeredText =
    offeredSides.length === 1
      ? `${offeredSides[0].charAt(0).toUpperCase()}${offeredSides[0].slice(1)} only`
      : offeredSides.length > 1
      ? offeredSides
          .map(side =>
            `${side.charAt(0).toUpperCase()}${side.slice(1)}`
          )
          .join(" / ")
      : "Recommended side unavailable";

  td.innerHTML = `
    <div class="dfs-line-main">
      ${signal.dfsLine.toFixed(2)}
    </div>
    <div class="dfs-fair-prob">
      ${offeredText}
    </div>
  `;

  td.style.setProperty(
    "background",
    "#f8dada",
    "important"
  );

  td.style.setProperty(
    "color",
    "#c0392b",
    "important"
  );

  td.style.fontWeight = "700";
  td.title =
    `Vegas prefers ${signal.bestSide || "the opposite side"}, ` +
    `but Dabble offers ${offeredText}.`;

  const unavailableText =
    td.querySelector(".dfs-fair-prob");

  if (unavailableText) {
    unavailableText.style.fontSize = "10px";
    unavailableText.style.lineHeight = "1.15";
    unavailableText.style.marginTop = "2px";
    unavailableText.style.whiteSpace = "nowrap";
  }

  tr.appendChild(td);
  return;
}

    if (!signal || !signal.available) {

  const rawDfsLine =
    col === "PrizePickPoint"
      ? toValidLine(
          row.PrizePickPoint ??
          row.PrizePicksPoint
        )
      : col === "UnderdogPoint"
      ? toValidLine(
          row.UnderdogPoint
        )
      : toValidLine(
          row.DabblePoint
        );

  // DFS has posted a line but sportsbooks have not.
  if (Number.isFinite(rawDfsLine)) {

    td.innerHTML = `
      <div class="dfs-line-main">
        ${rawDfsLine.toFixed(2)}
      </div>

      <div class="dfs-fair-prob">
        Vegas pending
      </div>
    `;

    td.style.setProperty(
      "background",
      "transparent",
      "important"
    );

    td.style.setProperty(
      "color",
      "inherit",
      "important"
    );

    td.title =
      "DFS line available; sportsbook prop market has not posted enough data yet.";

  } else {

    td.textContent = "—";

    td.style.setProperty(
      "background",
      "transparent",
      "important"
    );

    td.style.setProperty(
      "color",
      "inherit",
      "important"
    );
  }

  tr.appendChild(td);
  return;
}


    // Background color represents line quality ONLY.
    if (signal.isEqual) {
      td.style.setProperty("background", "#fff3cd", "important");
      td.style.setProperty("color", "#856404", "important");
    } else if (signal.isBetter) {
      td.style.setProperty("background", "#d8f8df", "important");
      td.style.setProperty("color", "#1f2937", "important");
    } else if (signal.isWorse) {
      td.style.setProperty("background", "#f8dada", "important");
      td.style.setProperty("color", "#c0392b", "important");
    } else {
      td.style.setProperty("background", "transparent", "important");
      td.style.setProperty("color", "inherit", "important");
    }

    const icons = [];
    if (signal.brain) icons.push("🧠");
    if (signal.fireLevel === 1) icons.push("🔥");
    else if (signal.fireLevel === 2) icons.push("🔥🔥");
    else if (signal.fireLevel === 3) icons.push("🔥🔥🔥");

    const variantBadgeHtml =
      getPrizePicksVariantBadgeHtml(
        signal.prizePicksVariant
      );

    td.style.fontWeight =
      icons.length ||
      signal.isWorse ||
      variantBadgeHtml
        ? "700"
        : "600";

    const iconText =
      icons.length
        ? `${icons.join(" ")} `
        : "";

    const multiplierText =
      (col === "DabblePoint" || col === "UnderdogPoint") &&
      Number.isFinite(signal.multiplier)
        ? ` • ${signal.multiplier
          .toFixed(2)
          .replace(/0+$/, "")
          .replace(/\.$/, "")}x`
      : "";

    const topLine =
      `${variantBadgeHtml}${iconText}${signal.dfsLine.toFixed(2)}${multiplierText}`;

    const sideArrow =
      signal.bestSide === "under"
        ? "▼"
        : "▲";

    const specialTag =
      signal.specialLineQualified &&
      signal.specialLineLabel
        ? ` • ${signal.specialLineLabel}`
        : "";

    const probabilityLine =
      Number.isFinite(
        signal.probability
      )
        ? `${sideArrow} Vegas ${signal.probability.toFixed(1)}%${specialTag}`
        : "";

    td.innerHTML = probabilityLine
      ? `<div class="dfs-line-main">${topLine}</div><div class="dfs-fair-prob">${probabilityLine}</div>`
      : `<div class="dfs-line-main">${topLine}</div>`;

    if(probabilityLine)window.btModelCell?.(row,col,signal,td);
    const probEl = td.querySelector(".dfs-fair-prob");
    if (probEl) {
      probEl.style.fontSize = "10px";
      probEl.style.lineHeight = "1.15";
      probEl.style.marginTop = "2px";
      probEl.style.opacity = "0.82";
      probEl.style.whiteSpace = "nowrap";
    }

    tr.appendChild(td);
    return;
  }

  // ===================================================
  // 🎲 Sportsbook columns (line + price + favored arrow)
  // ===================================================
  if (
  [
    "FanduelPoint",
    "DraftKingsPoint",
    "BetMGMPoint",
    "FanaticsPoint",
    "CaesarsPoint",
    "BetRiversPoint",
    "HardRockPoint"
  ].includes(col)
) {
    const priceCol = col.replace("Point", "Price");
    const lineNum = Number(row[col]);
    const priceNum = Number(row[priceCol]);

    let arrow = "⟷";
    let arrowColor = "#888";
    let tooltip = "Even odds";

    if (Number.isFinite(priceNum)) {
      if (priceNum < 0) {
        arrow = "▲";
        arrowColor = "#28a745";
        tooltip = "Over favored";
      } else if (priceNum > 0) {
        arrow = "▼";
        arrowColor = "#d94f4f";
        tooltip = "Under favored";
      }
    }

    const arrowSpan = document.createElement("span");
    arrowSpan.textContent = ` ${arrow}`;
    arrowSpan.style.color = arrowColor;
    arrowSpan.title = tooltip;

    if (Number.isFinite(lineNum) && Number.isFinite(priceNum)) {
      td.textContent = `${lineNum.toFixed(2)} (${priceNum > 0 ? `+${priceNum}` : priceNum})`;
      td.appendChild(arrowSpan);
    } else if (Number.isFinite(lineNum)) {
      td.textContent = lineNum.toFixed(2);
      td.appendChild(arrowSpan);
    } else {
      td.textContent = "—";
    }

    tr.appendChild(td);
    return;
  }


// ===================================================
// 🧠 Consensus column (FULLY FILTERED + LIVE)
// ===================================================
if (col === "ConsensusPoint") {

  const isUFC =
    selectedSport === "mma_mixed_martial_arts";

  const market =
    (row.Market || "").toLowerCase();

  const consensusPoint = getFilteredConsensusPoint(row);
  const consensusPrice = getConsensusPrice(row);

  if (isUFC && market === "h2h") {
    td.textContent = Number.isFinite(consensusPrice)
      ? `${consensusPrice > 0 ? `+${consensusPrice}` : consensusPrice}`
      : "—";
  } else {
    const parts = [];

    if (Number.isFinite(consensusPoint)) {
      parts.push(consensusPoint.toFixed(2));
    }

    if (!(isUFC && market === "totals") && Number.isFinite(consensusPrice)) {
      parts.push(`(${consensusPrice > 0 ? `+${consensusPrice}` : consensusPrice})`);
    }

    td.textContent = parts.join(" ") || "—";
  }

  td.dataset.sort = Number.isFinite(consensusPoint)
    ? consensusPoint
    : Number.isFinite(consensusPrice)
    ? consensusPrice
    : -9999;

  tr.appendChild(td);
  return;
}




  // ===================================================
  // 🎯 Difference columns (PrizePicks / Underdog / Dabble)
  //   - Adds side markers for filters: _PrizePicksSide, _UnderdogSide, _DabbleSide
  // ===================================================
  // ===================================================
// 🎯 Difference columns (PrizePicks / Underdog / Dabble)
// ===================================================
if (col === "PrizePicksDifference" || col === "UnderdogDifference" || col === "DabbleDifference") {

  const dfsLine = col === "PrizePicksDifference"
    ? toValidLine(row.PrizePickPoint ?? row.PrizePicksPoint)
    : col === "UnderdogDifference"
    ? toValidLine(row.UnderdogPoint)
    : toValidLine(row.DabblePoint);

  // Difference columns use the displayed book average/consensus, matching the
  // table label and the historical meaning of these columns.
  let marketLine =
  toValidLine(
    getTrueConsensusPoint(row)
  );

if (!Number.isFinite(marketLine)) {
  marketLine =
    toValidLine(
      row.ConsensusPoint
    );
}

  if (!Number.isFinite(dfsLine) || !Number.isFinite(marketLine)) {
    row[col] = null;
    td.textContent = "—";
    tr.appendChild(td);
    return;
  }

  const diff = Math.round(Math.abs(marketLine - dfsLine) * 100) / 100;
  row[col] = diff;

  td.style.color = diff > 0 ? "#1e8449" : "#6c757d";
  td.textContent = diff.toFixed(2);
  td.dataset.sort = diff.toFixed(2);

  tr.appendChild(td);
  return;
}


  // ===================================================
  // 🧾 Default fallback
  // ===================================================

if (col === "Description") {

  const isMLBPlayerProp =
    selectedSport === "baseball_mlb" &&
    value &&
    value !== "None" &&
    (
      row.Market?.startsWith("pitcher_") ||
      row.Market?.startsWith("batter_")
    );

 const isNCAAFPlayerProp =
  selectedSport ===
    "americanfootball_ncaaf" &&
  value &&
  value !== "None" &&
  row.Market?.startsWith(
    "player_"
  );


const isNFLPlayerProp =
  selectedSport ===
    "americanfootball_nfl" &&
  value &&
  value !== "None" &&
  row.Market?.startsWith(
    "player_"
  ) &&
  row.BTBTNFLMatched ===
    true;


const isNCAABPlayerProp =
  selectedSport === "basketball_ncaab" &&
  value && value !== "None" &&
  row.Market?.startsWith("player_");

const hasEdgeProfile =
  isMLBPlayerProp ||
  isNCAAFPlayerProp ||
  isNFLPlayerProp ||
  isNCAABPlayerProp;

  td.innerHTML = `
    <div class="player-cell-with-edge">
      <span>${value === null || value === undefined || value === "" ? "—" : String(value)}</span>

    </div>
  `;

  if(window.btDetailButton)td.appendChild(window.btDetailButton(row));
  tr.appendChild(td);
  return;
}


td.textContent =
  value === null ||
  value === undefined ||
  value === ""
    ? "—"
    : String(value);

tr.appendChild(td);
});




    window.btBindTrackerRow(tr,row);
    tbody.appendChild(tr);
  });

  // Yield between batches to keep UI responsive
  await new Promise((r) => setTimeout(r, 0));
  if (valid && !valid()) throw new DOMException("Stopped", "AbortError");
}

orderRows();
// ===================================================
// ✅ Attach Fact Check listener after table is rendered
// ===================================================
// Fact Check is handled by the row click listener above.
// attachFactCheckListener(data);
}


// ===================================================
// 🧮 Filters that match visible table fields (Δ columns)
// ===================================================

// Helper to extract direction and numeric value from Δ strings
function parseDelta(deltaText) {
  const text = (deltaText || "").toLowerCase();
  const isOver = text.includes("over");
  const isUnder = text.includes("under");
  const value = parseFloat(text.match(/(-?\d+(\.\d+)?)/)?.[0] || "0");
  return { isOver, isUnder, value };
}

// ===================================================
// 🧮 Optimal Filters Logic — must come before setupOptimalFilters()
// ===================================================

// ------------------------------
// 🔎 Helpers
// ------------------------------
function getBestSide(row) {
  if (row.BestNoVigSide) return row.BestNoVigSide.toLowerCase();
  const t = (row.BestNoVig || "").toLowerCase();
  if (t.includes("over")) return "over";
  if (t.includes("under")) return "under";
  return null;
}

function getPPside(row) {
  if (row._PrizePicksSide) return row._PrizePicksSide.toLowerCase();
  const pp = Number(row.PrizePickPoint);
  const cons = Number(row.ConsensusPoint);
  if (Number.isFinite(pp) && Number.isFinite(cons)) {
    return pp < cons ? "over" : pp > cons ? "under" : null;
  }
  return null;
}

function getUDside(row) {
  if (row._UnderdogSide) return row._UnderdogSide.toLowerCase();
  const ud = Number(row.UnderdogPoint);
  const cons = Number(row.ConsensusPoint);
  if (Number.isFinite(ud) && Number.isFinite(cons)) {
    return ud < cons ? "over" : ud > cons ? "under" : null;
  }
  return null;
}

function hasMeaningfulDelta(val, min = 0.25) {
  const n = Number(val);
  return Number.isFinite(n) && Math.abs(n) >= min;
}

// ===================================================
// 🎯 Robust Optimal Filters — derive best side from groupedFinal
// ===================================================

// Get the best side (over/under) using groupedFinal (preferred) or computeNoVigBothSides (fallback)
function getBestSideStrict(row) {
  const baseKey = `${(row.Event || "").toLowerCase().trim()}|${(row.Market || "").toLowerCase().trim()}|${(row.Description || "").toLowerCase().trim()}`;

  // 1) Use groupedFinal if present (built in renderTableInBatches)
  const gf = (window.groupedFinal && window.groupedFinal[baseKey]) ? window.groupedFinal[baseKey] : null;
  if (gf) {
    const overProb  = gf.Over?.prob ?? null;
    const underProb = gf.Under?.prob ?? null;
    if (overProb != null || underProb != null) {
      if (overProb != null && underProb != null) {
        return overProb >= underProb ? "over" : "under";
      }
      if (overProb != null)  return "over";
      if (underProb != null) return "under";
    }
  }

  // 2) Fallback: compute on the fly from the currently rendered dataset
  const dataForCompute =
    Array.isArray(window.fullDataset) &&
    window.fullDataset.length
      ? window.fullDataset
      : Array.isArray(window.lastRenderedData)
      ? window.lastRenderedData
      : [];

  const nv = computeNoVigBothSides(dataForCompute, row);
  if (nv && (nv.avgOver != null || nv.avgUnder != null)) {
    if (nv.avgOver != null && nv.avgUnder != null) {
      return nv.avgOver >= nv.avgUnder ? "over" : "under";
    }
    if (nv.avgOver != null)  return "over";
    if (nv.avgUnder != null) return "under";
  }

  return null;
}

// Direction of PrizePicks relative to consensus (over if PP line < consensus)
function getPPside(row) {
  const pp = Number(row.PrizePickPoint);
  const cons = Number(row.ConsensusPoint);
  if (!Number.isFinite(pp) || !Number.isFinite(cons)) return null;
  return pp < cons ? "over" : pp > cons ? "under" : null;
}

// Direction of Underdog relative to consensus
function getUDside(row) {
  const ud = Number(row.UnderdogPoint);
  const cons = Number(row.ConsensusPoint);
  if (!Number.isFinite(ud) || !Number.isFinite(cons)) return null;
  return ud < cons ? "over" : ud > cons ? "under" : null;
}

// Numeric Δ guard
function hasMeaningfulDelta(val, min = 0.25) {
  const n = Number(val);
  return Number.isFinite(n) && Math.abs(n) >= min;
}

// ================================
// 🧪 Filters
// ================================
window.addEventListener("DOMContentLoaded", () => {

  // ===========================================
  // ♻️ Clear All Filters (Restore Full Table)
  // ===========================================
  function clearAllOptimalFilters() {
    console.log("♻️ Clearing all optimal filters...");

    // 🔹 Remove the blue-glow active filter highlight
    document
      .querySelectorAll(".active-filter")
      .forEach((b) => b.classList.remove("active-filter"));

    // 🔹 Reset the global card-sorter filter state
    window.activeOptimalFilter = null;

    // 🔹 Choose best available dataset
    const base =
      Array.isArray(window.filterDataset) &&
      window.filterDataset.length
        ? window.filterDataset
        : Array.isArray(window.visibleDataset) &&
          window.visibleDataset.length
        ? window.visibleDataset
        : Array.isArray(window.lastRenderedData)
        ? window.lastRenderedData
        : [];

    if (!Array.isArray(base) || base.length === 0) {
      console.warn("⚠️ No cached data to restore.");
      const resultsDiv = document.getElementById("results");
      if (resultsDiv)
        resultsDiv.innerHTML = `
          <div class="no-results-message">
            <p>No data available to display.</p>
          </div>`;
      return;
    }

    // 🔹 Restore full unfiltered table
    renderTableInBatches(base, 50, true);

    console.log(`✅ Filters cleared — restored ${base.length} rows.`);
  }

  // 🔹 Make available globally so card-view can call it if needed
  window.clearAllOptimalFilters = clearAllOptimalFilters;
});


// ===================================================
// 🎯 PLATFORM-SPECIFIC +EV FILTER HELPER
//
// IMPORTANT:
// Platform signal probability is stored as percentage points (59.7),
// while the edge formula expects a decimal probability (0.597).
// Also, each DFS platform must use the probability at ITS OWN line.
// ===================================================
function platformSignalPassesValueFilter(row, column) {
  const signal =
    row?._platformSignals?.[column];

  if (
    !signal ||
    signal.available !== true ||
    signal.platformSideIsAvailable === false
  ) {
    return false;
  }

  const line =
    Number(signal.dfsLine);

  const marketLine =
    Number(signal.marketLine);

  const probabilityPct =
    toValidProbabilityPct(
      signal.probability
    );

  const bestSide =
    String(
      signal.bestSide || ""
    )
      .trim()
      .toLowerCase();

  if (
    !Number.isFinite(line) ||
    !Number.isFinite(marketLine) ||
    marketLine <= 0 ||
    probabilityPct === null ||
    !(
      bestSide === "over" ||
      bestSide === "under"
    )
  ) {
    return false;
  }

  const isFavorable =
    signal.isBetter === true ||
    (
      bestSide === "over" &&
      line < marketLine
    ) ||
    (
      bestSide === "under" &&
      line > marketLine
    );

  if (!isFavorable) {
    return false;
  }

  const normalizedEdge =
    Math.abs(
      line - marketLine
    ) / marketLine;

  const probabilityDecimal =
    probabilityPct / 100;

  const edgeScore =
    normalizedEdge +
    (
      probabilityDecimal - 0.5
    ) * 0.6;

  const passesEdge =
    edgeScore >= 0.02;

  const passesQuality =
    probabilityPct >= 51 ||
    row._isMismatch === true;

  return (
    passesEdge &&
    passesQuality
  );
}

  // ===========================================
// ✅ PrizePicks +EV (DYNAMIC — CROSS-SPORT SAFE)
// ===========================================
function filterPrizePicksOptimal(data) {
  if (!Array.isArray(data)) return [];

  const seen = new Set();

  const result = data.filter((row) => {
    const variant =
      String(
        row.PrizePicksVariant ||
        "standard"
      ).toLowerCase();

    const isSpecial =
      variant === "goblin" ||
      variant === "demon";

    const key =
      isSpecial
        ? (
            `${row.Event}|${row.Market}|${row.Description}|` +
            `${row.Outcome}|${row.PrizePickPoint}|${variant}`
          )
        : (
            `${row.Event}|${row.Market}|${row.Description}`
          );

    if (seen.has(key)) return false;

    if (isSpecial) {
      const ppSignal =
        row._platformSignals
          ?.PrizePickPoint;

      if (
        ppSignal
          ?.specialLineQualified ===
        true
      ) {
        seen.add(key);
        return true;
      }

      return false;
    }

    if (
      platformSignalPassesValueFilter(
        row,
        "PrizePickPoint"
      )
    ) {
      seen.add(key);
      return true;
    }

    return false;
  });

  console.log(`🎯 PrizePicks +EV (dynamic): ${result.length}/${data.length} rows`);
  return result;
}
  // ===========================================
// ✅ Underdog +EV (DYNAMIC — CROSS-SPORT SAFE)
// ===========================================
function filterUnderdogOptimal(data) {
  if (!Array.isArray(data)) return [];

  const seen = new Set();

  const result = data.filter((row) => {
    const underdogLine = toValidLine(row?.UnderdogPoint);

    // The row must actually contain an Underdog offering.
    if (!Number.isFinite(underdogLine)) {
      return false;
    }

    let signal =
      row?._platformSignals
        ?.UnderdogPoint || null;

    // Underdog can be sparse. If its hydrated signal is missing or did not
    // receive a fair probability during the first table render, rebuild the
    // probability at the ACTUAL Underdog line from the full sportsbook curve.
    const existingProbability =
      toValidProbabilityPct(
        signal?.probability
      );

    if (
      !signal ||
      existingProbability === null
    ) {
      const signalData =
        Array.isArray(window.fullDataset) &&
        window.fullDataset.length
          ? window.fullDataset
          : data;

      const curve =
        buildNoVigCurve(
          signalData,
          row
        );

      const estimate =
        estimateFairAtLine(
          curve,
          underdogLine
        );

      const marketLine =
        toValidLine(
          getTrueConsensusPoint(row)
        ) ??
        toValidLine(
          row?.ConsensusPoint
        ) ??
        toValidLine(
          getMarketMedianPoint(row)
        );

      // Underdog must choose the stronger side at the ACTUAL Underdog line.
      // Do not inherit BestNoVigSide/_canonicalNoVig from PrizePicks or the
      // row-level summary; those may have been calculated at a different line.
      let bestSide = null;

      if (
        Number.isFinite(estimate?.over) &&
        Number.isFinite(estimate?.under)
      ) {
        bestSide =
          Number(estimate.over) >=
          Number(estimate.under)
            ? "over"
            : "under";
      }

      if (!bestSide) {
        const fallbackSide =
          String(
            row?.BestNoVigSide ||
            row?._canonicalNoVig?.side ||
            ""
          )
            .trim()
            .toLowerCase();

        if (
          fallbackSide === "over" ||
          fallbackSide === "under"
        ) {
          bestSide = fallbackSide;
        }
      }

      const probability =
        bestSide === "over" ||
        bestSide === "under"
          ? toValidProbabilityPct(
              estimate?.[bestSide]
            )
          : null;

      const isBetter =
        Number.isFinite(marketLine) &&
        (
          (
            bestSide === "over" &&
            underdogLine < marketLine
          ) ||
          (
            bestSide === "under" &&
            underdogLine > marketLine
          )
        );

      signal = {
        ...(signal || {}),
        platform: "Underdog",
        available: true,
        dfsLine: underdogLine,
        marketLine,
        bestSide,
        probability,
        confidence:
          estimate?.confidence ||
          signal?.confidence ||
          "unavailable",
        booksUsed:
          Number(
            estimate?.booksUsed ||
            signal?.booksUsed ||
            0
          ),
        isBetter,
        isEqual:
          Number.isFinite(marketLine) &&
          Math.abs(
            underdogLine - marketLine
          ) <= 0.001,
        isWorse:
          Number.isFinite(marketLine) &&
          !isBetter &&
          Math.abs(
            underdogLine - marketLine
          ) > 0.001,
        platformSideIsAvailable: true
      };

      row._platformSignals =
        row._platformSignals || {};

      row._platformSignals.UnderdogPoint =
        signal;
    }

    // Underdog must have a usable signal for its own line.
    if (
      !signal ||
      signal.available === false ||
      signal.platformSideIsAvailable === false
    ) {
      return false;
    }

    const key =
      `${row.Event}|${row.Market}|${row.Description}|${underdogLine}`;

    if (seen.has(key)) {
      return false;
    }

    if (
      platformSignalPassesValueFilter(
        row,
        "UnderdogPoint"
      )
    ) {
      seen.add(key);
      return true;
    }

    return false;
  });

  console.log(
    `🎯 Underdog +EV (actual Underdog line): ${result.length}/${data.length} rows`
  );

  return result;
}

 // ===========================================
// ✅ Dabble +EV (DYNAMIC — CROSS-SPORT SAFE)
// ===========================================
function filterDabbleOptimal(data) {
  if (!Array.isArray(data)) return [];

  const seen = new Set();

  const result = data.filter((row) => {
    const key =
      `${row.Event}|${row.Market}|${row.Description}`;

    if (seen.has(key)) {
      return false;
    }

    const signal =
      row?._platformSignals
        ?.DabblePoint;

    // Dabble must actually offer the recommended side.
    if (
      !signal ||
      signal.platformSideIsAvailable === false
    ) {
      return false;
    }

    if (
      platformSignalPassesValueFilter(
        row,
        "DabblePoint"
      )
    ) {
      seen.add(key);
      return true;
    }

    return false;
  });

  console.log(
    `🎯 Dabble +EV (Dabble fair %): ${result.length}/${data.length} rows`
  );

  return result;
}

// ===========================================
// 🔥 Ben's Picks — brain, fire, or mismatch
// ===========================================
function filterBensPicks(data) {

  if (!Array.isArray(data)) return [];

  const out = data.filter((row) => {

    const platformSignals =
      Object.values(
        row._platformSignals || {}
      );

    // 🧠 Brain plays — inspect hydrated platform signals directly.
    const hasBrain =
      row._brainPlay === true ||
      platformSignals.some(
        signal =>
          signal?.brain === true
      );

    // 🔥 Fire plays — inspect hydrated platform signals directly.
    const hasFire =
      Number(
        row._fireLevel || 0
      ) >= 1 ||
      platformSignals.some(
        signal =>
          Number(
            signal?.fireLevel || 0
          ) >= 1
      );

    // 👺😈 Premium PrizePicks special line
    // Value-filter thresholds are intentionally looser than Ben's Picks.
    const hasQualifiedSpecial =
      row._platformSignals
        ?.PrizePickPoint
        ?.specialLineBenPick ===
      true;

    // ⚡ Mismatch
    const hasMismatch =
      String(row.BestNoVig || "")
        .toLowerCase()
        .includes("mismatch");

    return (
      hasBrain ||
      hasFire ||
      hasQualifiedSpecial ||
      hasMismatch
    );
  });

  console.log(`🔥 Ben's Picks: ${out.length}/${data.length} match`);

  return out;
}

  // ===========================================
// ✅ High No-Vig — DATA FILTER
// Keeps table + Tap-to-Card in sync
// ===========================================
function filterHighNoVig(data, threshold = 54) {
  if (!Array.isArray(data)) return [];

  const filtered = data.filter((row) => {

    // Primary source — already hydrated during table render
    let pct = toValidProbabilityPct(
      row.NoVigWinProb ??
      row.NoVigProb
    );

    // Fallback to BestNoVig text if needed
    if (!Number.isFinite(pct)) {
      const match = String(row.BestNoVig || "")
        .match(/(\d+(?:\.\d+)?)%/);

      pct = match
        ? Number(match[1])
        : null;
    }

    return (
      Number.isFinite(pct) &&
      pct >= threshold
    );
  });

  console.log(
    `💪 High No-Vig ≥ ${threshold}% → ${filtered.length}/${data.length} rows`
  );

  return filtered;
}

  

// ===========================================
// ⚔️ DFS Line Difference (SHOW ALL DIFFERENCES)
// ===========================================
function filterDfsDifference(data) {
  if (!Array.isArray(data)) return [];

  const filtered = data.filter((row) => {
    const ppVal = Number(row.PrizePickPoint || row.PrizePicksPoint);
    const udVal = Number(row.UnderdogPoint);
    const dabbleVal = Number(row.DabblePoint);

    // Collect valid values
    const values = [ppVal, udVal, dabbleVal].filter(Number.isFinite);

    // Need at least 2 platforms to compare
    if (values.length < 2) return false;

    // Check if NOT all equal
    const min = Math.min(...values);
    const max = Math.max(...values);

    return min !== max; // ANY difference
  });

  console.log(`⚔️ DFS Difference (ALL): ${filtered.length}/${data.length} rows`);
  return filtered;
}
// ===================================================
// 🧮 Filter Button Wiring (Toggle + Reset)
// ===================================================
const filterBtns = {
  prize: document.getElementById("filterPrizePicksOptimalBtn"),
  underdog: document.getElementById("filterUnderdogOptimalBtn"),
  dabble: document.getElementById("filterDabbleOptimalBtn"),   // ✅ ADD THIS
  benspicks: document.getElementById("filterBensPicksBtn"),
  dfs: document.getElementById("filterDfsDifferenceBtn"),
  high: document.getElementById("filterHighNoVigBtn"),
  clear: document.getElementById("clearOptimalFiltersBtn"),
};


let activeFilter = null;

function clearActiveHighlights() {
  Object.values(filterBtns).forEach((btn) =>
    btn?.classList.remove("active-filter")
  );
}

Object.entries(filterBtns).forEach(([key, btn]) => {
  if (!btn) return;

  btn.addEventListener("click", () => {
      // 🔑 Base must reflect what is currently shown in the table
    const base =
  Array.isArray(window.filterDataset) &&
  window.filterDataset.length
    ? window.filterDataset
    : Array.isArray(window.visibleDataset) &&
      window.visibleDataset.length
    ? window.visibleDataset
    : Array.isArray(window.lastRenderedData)
    ? window.lastRenderedData
    : [];


    let filtered = [];

    // --------------------------------------
    // Toggle OFF if clicking same filter
    // --------------------------------------
    if (activeFilter === key && key !== "clear") {
      activeFilter = null;
      window.activeOptimalFilter = null;     // ← NEW: disable modal sort
      clearActiveHighlights();
      clearAllOptimalFilters();
      return;
    }

    // --------------------------------------
    // Run the appropriate filter logic
    // --------------------------------------
    switch (key) {
      case "prize":
        filtered = filterPrizePicksOptimal(base);
        window.activeOptimalFilter = "prize";   // ← NEW
        break;

      case "underdog":
        filtered = filterUnderdogOptimal(base);
        window.activeOptimalFilter = "underdog"; // ← NEW
        break;

      case "dabble":
        filtered = filterDabbleOptimal(base);
        window.activeOptimalFilter = "dabble";
        break;


      case "benspicks":
        filtered = filterBensPicks(base);
        window.activeOptimalFilter = "benspicks";
        break;

      case "dfs":
        filtered = filterDfsDifference(base);
        window.activeOptimalFilter = "dfs";       // ← NEW
        break;

      case "high":
        filtered = filterHighNoVig(base, 54);
        window.activeOptimalFilter = "high";
        break;

      case "clear":
        clearActiveHighlights();
        clearAllOptimalFilters();
        activeFilter = null;
        window.activeOptimalFilter = null;        // ← NEW
        console.log("🔄 Filters reset");
        return;
    }

    // --------------------------------------
    // UI updates after filtering
    // --------------------------------------
    clearActiveHighlights();
    btn.classList.add("active-filter");
    activeFilter = key;

    const resultsDiv = document.getElementById("results");
    const shimmer = document.getElementById("shimmerOverlay");

    if (shimmer) shimmer.classList.remove("hidden");

    const currentScroll = window.scrollY || document.documentElement.scrollTop;

    setTimeout(() => {
      if (filtered.length > 0) {
        rerenderConsensusTable(filtered);
        console.log(
          `✅ Applied filter "${key}" → ${filtered.length}/${base.length} rows`
        );
        
      } else {
        console.log(
          `⚠️ Filter "${key}" → 0 results (showing no-results message)`
        );
        window.lastRenderedData = [];
        resultsDiv.innerHTML = `
          <div class="no-results-message fade-in">
            <p>⚠️ No props matched your filters.</p>
            <button id="resetFiltersInline" class="reset-inline-btn">Reset Filters</button>
          </div>
        `;

        document
          .getElementById("resetFiltersInline")
          ?.addEventListener("click", clearAllOptimalFilters);
      }

      if (shimmer) setTimeout(() => shimmer.classList.add("hidden"), 250);

      window.scrollTo({ top: currentScroll, behavior: "instant" });
    }, 100);

    console.log("🔍 Active filter set:", window.activeOptimalFilter);
  });
});







// ===================================================
// 🔠 Table Sort Helper
// ===================================================
function sortTableByColumn(table, columnIndex, ascending) {
  const tbody = table.querySelector("tbody");
  const rows = Array.from(tbody.querySelectorAll("tr"));
  rows.sort((a, b) => {
    const aText = a.children[columnIndex].textContent.trim();
    const bText = b.children[columnIndex].textContent.trim();
    const aNum = parseFloat(aText);
    const bNum = parseFloat(bText);
    if (!isNaN(aNum) && !isNaN(bNum))
      return ascending ? aNum - bNum : bNum - aNum;
    return ascending
      ? aText.localeCompare(bText)
      : bText.localeCompare(aText);
  });
  rows.forEach((r) => {
  const newRow = r.cloneNode(true);
  tbody.appendChild(newRow);
});
}



// ===================================================
// 🔐 Authentication Logic (Fixed Redirect)
// ===================================================

// --- Sign In ---
// ===================================================
// 🔐 Authentication Logic (Fixed Redirect)
// ===================================================

// --- Sign In ---

// BTBT_R41
const r41 = (() => {
 const el=id=>document.getElementById(id), panel=el('r41panel'), banner=el('r41trial');
 if(!panel||!banner||!signinForm||!signupForm)return null;
 let address='',busy=false,deadline=0,tick,who='',pending=null,epoch=0,expiryTimer;
 const notice=msg=>{el('r41notice').textContent=msg};
 function mode(name){
  notice('');
  signinForm.hidden=name!=='signin';signupForm.hidden=name!=='signup';
  panel.hidden=name!=='verify';el('forgot-btn').hidden=signinForm.hidden;
  el('r41switch').textContent=name==='signin'?'New here? Create a free account':'Already confirmed? Sign in';
  if(name==='signup')el('r41switch').textContent='Already registered? Sign in';
  if(address&&name==='signin')el('signin-email').value=address;
  if(name==='verify')el('r41address').textContent=address;
  const target=name==='verify'?el('r41title'):el(name+'-email');
  target?.focus({preventScroll:true});
  panel.closest('.auth-card').scrollTop=0;
 }
 el('r41switch').onclick=()=>{if(!busy){if(!signupForm.hidden)address=el('signup-email').value.trim();mode(signinForm.hidden?'signin':'signup')}};
 el('r41edit').onclick=()=>{if(!busy){mode('signup');el('signup-email').value=address}};
 function countdown(){
  const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  el('r41resend').disabled=busy||left>0;
  el('r41resend').textContent=left?'Resend in '+left+'s':'Resend confirmation';
  if(!left)clearInterval(tick)
 }
 function cooldown(){
  clearInterval(tick);deadline=Date.now()+60000;tick=setInterval(countdown,1000);countdown()
 }
 function block(flag){
  busy=flag;for(const id of ['signin-btn','signup-btn','r41switch','r41edit'])el(id).disabled=flag;
  countdown()
 }
 function verify(email){
  address=email;signupForm.reset();el('signin-password').value='';mode('verify')
 }
 el('r41resend').onclick=async()=>{
  if(busy||Date.now()<deadline||!address)return;
  block(true);notice('Requesting a new link…');
  try{
   const {error}=await supabase.auth.resend({type:'signup',email:address});
   if(error)throw error;
   notice('If confirmation is pending, check your inbox for a fresh link.')
  }catch{notice('Could not resend yet. Wait a minute or sign in if already confirmed.')}
  finally{cooldown();block(false)}
 };
 async function profile(user){
  const response=await fetch(window.API_BASE+'/api/create-user',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user_id:user.id,email:user.email}),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Profile unavailable')
 }
 signupForm.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||signupForm.hidden)return;
  const email=el('signup-email').value.trim(),password=el('signup-password').value.trim();
  if(!email||!password||password!==el('signup-confirm').value.trim())return notice('Enter an email and two matching passwords.');
  if(email.toLowerCase()===address.toLowerCase()&&Date.now()<deadline){verify(email);return}
  block(true);notice('Creating your account…');
  try{
   const {data,error}=await supabase.auth.signUp({email,password,options:{data:{btbt_trial_flow:'r41'}}});
   if(error)throw error;
   const u=data?.user;
   if(!data?.session){verify(email);cooldown()}else start(data.session)
   if(u?.id&&u.email&&u.identities?.length&&!data?.session){
    try{await profile(u)}catch{notice('Continue with email confirmation. We’ll check your profile at sign-in.')}
   }
  }catch(err){
   if(err.code==='user_already_exists'||err.code==='email_exists'){verify(email)}
   else if(err.status===429){verify(email);cooldown();notice('Too many requests. Wait a minute before trying again.')}
   else notice(err.message||'Could not create your account. Try again.')
  }finally{block(false)}
 });
 signinForm.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||signinForm.hidden)return;
  const email=el('signin-email').value.trim(),password=el('signin-password').value.trim();
  block(true);notice('Signing in…');
  try{
   const {data,error}=await supabase.auth.signInWithPassword({email,password});
   if(error)throw error;
   signinForm.reset();if(data?.session)start(data.session)
  }catch(err){
   if(err.code==='email_not_confirmed'||/email not confirmed/i.test(err.message))verify(email);
   else notice('Could not sign in. Check your email and password or use Forgot Password.')
  }finally{block(false)}
 });
 function draw(msg,label,fn){
  clearTimeout(expiryTimer);delete banner.dataset.phase;banner.hidden=!msg;banner.replaceChildren();
  if(!msg)return;
  const copy=document.createElement('span');copy.textContent=msg;banner.append(copy);
  if(label){
   const b=document.createElement('button');b.type='button';b.textContent=label;
   b.onclick=()=>{b.disabled=true;fn()};banner.append(b)
  }
 }
 function reset(){
  epoch++;who='';pending=null;draw('');window.hasPremiumAccess=false;
  window.hasActiveFreePass=false;window.freePassUsed=false;window.freePassExpiresAt=null;window.freePassSport=null
 }
 function start(s,manual=false){
  const u=s?.user;if(!u?.id||!s.access_token)return;
  if(who===u.id&&pending)return pending;
  if(who!==u.id)reset();
  who=u.id;const n=epoch;
  const current=()=>epoch===n&&who===u.id;
  showMainContent();clearInterval(tick);address='';deadline=0;signupForm.reset();signinForm.reset();
  draw('Checking your access…');
  const retry=()=>{if(current())draw('We couldn’t verify access. Your trial may already be active.','Check again',()=>start(s))};
  async function run(){
   let prechecked;
   const fresh=(await supabase.auth.getSession()).data.session;
   if(!current()||fresh?.user?.id!==u.id)return;
   const headers={Authorization:'Bearer '+fresh.access_token};
   const read=()=>fetch(window.API_BASE+'/api/free-pass-status',{headers,cache:'no-store',signal:AbortSignal.timeout(15000)});
   const auto=u.user_metadata?.btbt_trial_flow==='r41';
   if((auto||manual)&&u.email_confirmed_at){
   let response=await read();
   if([404,500].includes(response.status)&&u.email_confirmed_at&&current()){await profile(u);response=await read()}
   if(!response.ok)throw Error();
   const pass=(await response.json()).free_pass;
   if(!current()||!pass)throw Error();
   if(pass.eligible===true&&pass.used===false&&u.email_confirmed_at&&(auto||manual)){
    const sub=prechecked=await safeFetch(window.API_BASE+'/api/subscription-details?user_id='+encodeURIComponent(u.id));
    if(!current())return;
    if(!sub?.subscription_status)throw Error();
    if(sub.subscription_status==='inactive'&&!sub.last_payment_date&&!sub.stripe_subscription_id&&(!sub.access_until||Date.parse(sub.access_until)<=Date.now())){
     draw('Starting your 24-hour trial…');
     const result=await fetch(window.API_BASE+'/api/activate-free-pass',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({sport:'all_access'}),signal:AbortSignal.timeout(20000)});
     if(!result.ok&&result.status!==409&&result.status!==400)throw Error()
    }
   }
   }
   if(!current())return;
   const result=await checkSubscriptionStatus(u.id,prechecked);
   if(!current())return;
   if(!result){retry();return}
   const plans=()=>document.querySelector('#rail [data-go="account"]')?.click();
   if(window.hasPremiumAccess)return draw('');
   if(window.hasActiveFreePass||window.freePassUsed){
    const end=Date.parse(window.freePassExpiresAt);
    const active=window.hasActiveFreePass&&Number.isFinite(end);
    draw('');
    banner.hidden=false;
    const copy=document.createElement('div'),title=document.createElement('strong'),terms=document.createElement('small'),btn=document.createElement('button');
    copy.append(title,terms);banner.append(copy,btn);
    btn.type='button';btn.className='bt44buy';btn.textContent='Continue to Stripe →';btn.onclick=bt44Checkout;
    terms.textContent='Premium renews at $9.99/month until canceled. Card required. Optional code BETTHAT gives eligible customers the first month free. Check for $0 due after applying.';
    function update(){
     if(!current()||!title.isConnected)return;
     const left=active?end-Date.now():0;
     const mins=Math.ceil(left/60000);
     banner.dataset.phase=left<=0?'ended':left<=14400000?'soon':'active';
     title.textContent=left<=0?'Your free trial has ended':(left<=14400000?'Trial ends in ':'Free trial · ')+(mins>=60?Math.floor(mins/60)+'h ':'')+(mins%60)+'m'+(left<=14400000?'':' remaining');
     if(left>0)expiryTimer=setTimeout(update,Math.min(left+50,30000));
     else if(active){window.hasActiveFreePass=false;updateMlbFreePassUI();if(!pending)start(s)}
    }
    update();return
   }
   if(manual||!u.email_confirmed_at||result.last_payment_date||result.stripe_subscription_id||result.subscription_status!=='inactive')return draw('Review your access in My Account.','My Account',()=>{plans();banner.querySelector('button').disabled=false});
   draw('Your one-time 24-hour trial is ready. No card required.','Start free trial',()=>start(s,true))
  }
  pending=run().catch(async()=>{if(current()){await checkSubscriptionStatus(u.id);if(current()&&window.hasPremiumAccess)draw('');else if(current()&&window.hasActiveFreePass)draw('Trial active. Choose a sport to get started.');else retry()}}).finally(()=>{if(current())pending=null});
  return pending
 }
 let authRevision=0;
 supabase.auth.onAuthStateChange((event,s)=>{
  const rev=++authRevision;
  if(!s){reset();if(event!=='INITIAL_SESSION'||!authContainer?.classList.contains('open'))showGuestLanding();return}
  if(event==='PASSWORD_RECOVERY')return;
  if(event==='TOKEN_REFRESHED'&&s.user.id===who)return;
  setTimeout(()=>{if(rev===authRevision&&s.user.id!==who)start(s)},0)
 });
 return {mode}
})();

if(!r41){
if (signinForm) {
  signinForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("signin-email")?.value.trim();
    const password = document.getElementById("signin-password")?.value.trim();

    if (!email || !password) {
      alert("Please enter email and password.");
      return;
    }

    signinBtn.classList.add("loading");
    const spinner = document.getElementById("signin-spinner");
    if (spinner) spinner.style.display = "inline-block";

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;

      const user = data.user;
      if (!user) throw new Error("No user returned from Supabase.");

      // ✅ Check subscription and redirect to main content
      await checkSubscriptionStatus(user.id);
      showMainContent();

    } catch (err) {
      console.error("Sign-in error:", err);
      alert(`Sign-in failed: ${err.message}`);
    } finally {
      signinBtn.classList.remove("loading");
      if (spinner) spinner.style.display = "none";
    }
  });
}


// --- Sign Up ---
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("signup-email")?.value.trim();
    const pass = document.getElementById("signup-password")?.value.trim();
    const confirm = document.getElementById("signup-confirm")?.value.trim();

    if (!email || !pass || !confirm) {
      alert("Please complete all sign-up fields.");
      return;
    }

    if (pass !== confirm) {
      alert("Passwords do not match!");
      return;
    }

    // these elements may not exist on every page
    if (signupBtn) signupBtn.classList.add("loading");
    const signupSpinner = document.getElementById("signup-spinner");
    if (signupSpinner) signupSpinner.style.display = "inline-block";

    try {
      const { data, error } = await supabase.auth.signUp({ email, password: pass });
      if (error) throw error;

      const user = data.user;
      if (user) {
        const createUserRes = await fetch(
  `${window.API_BASE}/api/create-user`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      user_id: user.id,
      email: email
    })
  }
);

if (!createUserRes.ok) {
  const errorText = await createUserRes.text();

  throw new Error(
    errorText ||
    "Unable to create user profile."
  );
}

alert(
  "✅ Account created! Please check your email to verify your account before signing in."
);
      }
    } catch (err) {
      alert(`Sign-up failed: ${err.message}`);
    } finally {
      if (signupBtn) signupBtn.classList.remove("loading");
      if (signupSpinner) signupSpinner.style.display = "none";
    }
  });
} else {
  // Not an error: many pages (like pick-tracker.html) don't include the signup form
  // console.log("ℹ️ No signup form on this page — skipping signup binding.");
}


// ===================================================

}
// 🧹 Clear Account-Specific Dashboard State
// ===================================================
function resetAccountScopedState() {
  window.BTBoard?.clear();

  console.log("🧹 Clearing account-specific browser state");

  // ===================================================
  // 1️⃣ Reset actual dashboard selection variables
  // ===================================================
  selectedSport = null;
  selectedMarkets = [];
  selectedGames = [];

  // Reset access until the next account is checked
  window.hasPremiumAccess = false;

  // Reset active filter state
  activeFilter = null;
  window.activeOptimalFilter = null;

  // ===================================================
  // 2️⃣ Stop any request still running
  // ===================================================
  if (currentController) {
    try {
      currentController.abort();
    } catch (err) {
      console.warn("⚠️ Could not abort old request:", err);
    }

    currentController = null;
  }

  // ===================================================
  // 3️⃣ Completely clear cached games
  btbtGamesRequest?.abort();
  btbtGamesRequest = null;
  showGameSpinner(false);
  loadingDiv.style.display = "none";
  // ===================================================
  Object.keys(eventCache).forEach((key) => {
    delete eventCache[key];
  });

  // ===================================================
  // 4️⃣ Clear loaded prop datasets
  // ===================================================
  window.lastRenderedData = [];
  window.fullDataset = [];
  window.visibleDataset = [];
  window.baseNoVigCache = {};
  window.groupedFinal = {};

  // ===================================================
  // 5️⃣ Clear selected sport buttons
  // ===================================================
  sportButtons.forEach((btn) => {
    btn.classList.remove("active");
  });

  // ===================================================
  // 6️⃣ Clear selected market buttons
  // ===================================================
  document
    .querySelectorAll(".market-list button[data-market]")
    .forEach((btn) => {
      btn.classList.remove("active");
    });

  // Hide all sport market sections
  Object.keys(SPORT_MARKETS).forEach((sport) => {

    const marketGroup =
      document.getElementById(`${sport}Markets`);

    if (marketGroup) {
      marketGroup.style.display = "none";
    }

  });

  // ===================================================
  // 7️⃣ Completely clear games
  // ===================================================
  document
    .querySelectorAll(".game-btn")
    .forEach((btn) => {
      btn.classList.remove("active");
    });

  if (gameButtonContainer) {
    gameButtonContainer.innerHTML = "";
    gameButtonContainer.style.display = "none";
  }

  if (gameFilterContainer) {
    gameFilterContainer.style.display = "none";
  }

  if (gameSearchInput) {
    gameSearchInput.value = "";
  }

  // Hide Refresh Games button
  if (refreshGamesBtn) {
    refreshGamesBtn.style.display = "none";
  }

  // ===================================================
  // 8️⃣ Clear rendered props/table
  // ===================================================
  if (resultsDiv) {
    resultsDiv.innerHTML = "";
  }

  if (progressText) {
    progressText.textContent = "";
  }

  // ===================================================
  // 9️⃣ Clear Pick Tracker
  // ===================================================
  if (window.pickTracker?.selections) {
    window.pickTracker.selections.clear();
  }

  document
    .querySelectorAll(
      ".tracker-selected, .picked, .selected, [data-selected='true']"
    )
    .forEach((el) => {

      el.classList.remove(
        "tracker-selected",
        "picked",
        "selected"
      );

      el.removeAttribute("data-selected");
    });

  if (typeof updatePickTrackerBarUI === "function") {
    updatePickTrackerBarUI();
  }

  // ===================================================
  // 🔟 Clear filter button highlights
  // ===================================================
  document
    .querySelectorAll(".active-filter")
    .forEach((btn) => {
      btn.classList.remove("active-filter");
    });

  // ===================================================
  // 1️⃣1️⃣ Reset data buttons
  // ===================================================
  disableLoadData();

  if (typeof setRefreshEnabled === "function") {
    setRefreshEnabled(false);
  }

  console.log("✅ Account-specific state fully cleared");
}


// ===================================================
// 🚪 Sign Out — CLEAN LOCAL ACCOUNT SWITCH
// ===================================================
if (signoutBtn) {

  signoutBtn.addEventListener("click", async () => {

    signoutBtn.classList.add("loading");

    const logoutSpinner =
      document.getElementById("logout-spinner");

    if (logoutSpinner) {
      logoutSpinner.style.display = "inline-block";
    }

    try {

      console.log("🚪 Signing out current browser session...");

      // IMPORTANT:
      // Only sign out THIS browser session.
      // Avoid Supabase global logout request.
      const { error } =
        await supabase.auth.signOut({
          scope: "local"
        });

      if (error) {
        throw error;
      }

      console.log("✅ Local Supabase session cleared");

      // Clear any dashboard state we know about
      resetAccountScopedState();

      // Completely wipe JS memory/cache by reloading
      window.location.reload();

    } catch (err) {

      console.error(
        "❌ Sign out error:",
        err
      );

      alert(
        "Unable to sign out. Check console for details."
      );

      signoutBtn.classList.remove("loading");

      if (logoutSpinner) {
        logoutSpinner.style.display = "none";
      }

    }

  });

}

// ===================================================
// 🌐 PUBLIC LANDING + AUTH MODAL
// ===================================================

function openAuthModal(mode = "signin") {
  // R41 uses one visible form.

  if (!authContainer) return;


  authContainer.classList.add(
    "open"
  );

  authContainer.style.display =
    "flex";

  authContainer.setAttribute(
    "aria-hidden",
    "false"
  );

  document.body.classList.add(
    "auth-modal-open"
  );


  // -----------------------------------
  if (r41) { r41.mode(mode); return; }
  // Focus requested form
  // -----------------------------------
  if (mode === "signup") {

    setTimeout(() => {

      document
        .getElementById(
          "signup-email"
        )
        ?.focus();

    }, 50);

  } else {

    setTimeout(() => {

      document
        .getElementById(
          "signin-email"
        )
        ?.focus();

    }, 50);

  }

}



function closeAuthModal() {

  if (!authContainer) return;


  authContainer.classList.remove(
    "open"
  );

  authContainer.style.display =
    "none";

  authContainer.setAttribute(
    "aria-hidden",
    "true"
  );

  document.body.classList.remove(
    "auth-modal-open"
  );

}



// ===================================================
// 🌐 LOGGED-OUT PUBLIC LANDING
// ===================================================
function showGuestLanding() {
  window.BTBoard?.resetView();
  window.BTBoard?.clear();

  window.hasPremiumAccess = false;


  if (
    typeof disableLoadData ===
    "function"
  ) {

    disableLoadData();

  }


  if (
    typeof setRefreshEnabled ===
    "function"
  ) {

    setRefreshEnabled(false);

  }


  document.body.classList.add(
    "auth-mode"
  );


  if (publicLanding) {

    publicLanding.style.display =
      "block";

  }


  if (mainContent) {

    mainContent.style.display =
      "none";

  }


  closeAuthModal();


  console.log(
    "🌐 Public landing page shown"
  );

}



// ===================================================
// ✅ LOGGED-IN DASHBOARD
// ===================================================
function showMainContent() {

  document.body.classList.remove(
    "auth-mode"
  );


  if (publicLanding) {

    publicLanding.style.display =
      "none";

  }


  closeAuthModal();


  if (mainContent) {

    mainContent.style.display =
      "block";

  }


  console.log(
    "✅ Dashboard shown for signed-in user"
  );

}



// ===================================================
// 🧭 PUBLIC BUTTONS
// ===================================================

openAuthBtn
  ?.addEventListener(
    "click",
    () => {

      openAuthModal("signin");

    }
  );


// ===================================================
// 🆓 NAV TRY FREE BUTTON
// ===================================================

document
  .getElementById("navTryFreeBtn")
  ?.addEventListener(
    "click",
    () => {

      tryMlbFreeLandingBtn?.click();

    }
  );


tryMlbFreeLandingBtn
  ?.addEventListener(
    "click",
    () => {

      openAuthModal("signup");

    }
  );


closeAuthBtn
  ?.addEventListener(
    "click",
    closeAuthModal
  );


// Click dark background to close
authContainer
  ?.addEventListener(
    "click",
    (event) => {

      if (
        event.target ===
        authContainer
      ) {

        closeAuthModal();

      }

    }
  );



// ESC closes modal
document.addEventListener(
  "keydown",
  (event) => {

    if (
      event.key === "Escape" &&
      authContainer
        ?.classList
        .contains("open")
    ) {

      closeAuthModal();

    }

  }
);



// ===================================================

if(!r41){
// 🔄 AUTO LOGIN
// ===================================================
supabase.auth
  .getSession()
  .then(
    async ({ data }) => {

      const session =
        data.session;


      if (session?.user) {

        console.log(
          "Auto-login session found:",
          session.user.email
        );


        showMainContent();


        await checkSubscriptionStatus(
          session.user.id
        );


      } else {

        showGuestLanding();

      }

    }
  );



// ===================================================
// 🔐 AUTH STATE LISTENER
// ===================================================
supabase.auth.onAuthStateChange(
  (event, session) => {

    if (
      session &&
      session.user
    ) {

      console.log(
        "✅ Authenticated user:",
        session.user.email
      );


      showMainContent();


    } else {

      console.log(
        "🚪 User logged out or not authenticated"
      );


      showGuestLanding();

    }

  }
);


// -----------------------------------------------------------

}
// ⚙️ Enable or Disable Data Buttons
// -----------------------------------------------------------
if (typeof subStatus !== "undefined") {
  if (subStatus === "active") {
    // ✅ Active subscribers can load data
    if (loadBtn) {
      loadBtn.disabled = false;
      loadBtn.style.opacity = "1";
      loadBtn.style.cursor = "pointer";
      loadBtn.title = "";
    }
    // Keep "Refresh" disabled until actual data load occurs
    setRefreshEnabled(false);
  } else {
    // ❌ Inactive / canceled / pending users — disable "Load Data"
    if (loadBtn) {
      loadBtn.disabled = true;
      loadBtn.style.opacity = "0.5";
      loadBtn.style.cursor = "not-allowed";
      loadBtn.title = "Data access available only for active subscribers";
    }
    setRefreshEnabled(false);
  }
}



// ===================================================
// 💾 Export Functions (CSV & Excel)
// ===================================================

// Helper to extract table data
function getTableData() {
  const table = document.querySelector("#results table");
  if (!table) {
    alert("No data to export!");
    return null;
  }

  const rows = Array.from(table.querySelectorAll("tr")).map((row) =>
    Array.from(row.querySelectorAll("th, td")).map((cell) =>
      cell.textContent.replace(/(\r\n|\n|\r)/gm, "").trim()
    )
  );
  return rows;
}

// Export to CSV
function exportToCSV() {
  const rows = getTableData();
  if (!rows) return;

  const csvContent =
    "data:text/csv;charset=utf-8," +
    rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `BenThereBetThat_${selectedSport || "data"}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ===============================
// 📘 Column Info Modal Controls
// ===============================
const columnInfoModal = document.getElementById("columnInfoModal");
const openInfoBtn = document.getElementById("columnInfoBtn");
const closeColumnInfo = document.getElementById("closeColumnInfo");
const bottomCloseColumnInfo = document.getElementById("bottomCloseColumnInfo");

// Open modal
openInfoBtn?.addEventListener("click", () => {
  columnInfoModal.style.display = "block";
  document.body.style.overflow = "hidden"; // lock background scroll
});

// Close modal (both buttons)
[closeColumnInfo, bottomCloseColumnInfo].forEach(btn =>
  btn?.addEventListener("click", () => {
    columnInfoModal.style.display = "none";
    document.body.style.overflow = "auto";
  })
);

// Close when tapping outside
window.addEventListener("click", (e) => {
  if (e.target === columnInfoModal) {
    columnInfoModal.style.display = "none";
    document.body.style.overflow = "auto";
  }
});

// ==============================
// 📱 Collapsible Table Controls
// ==============================
document.querySelectorAll('.collapse-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const section = btn.closest('.collapsible-section');
    section.classList.toggle('active');
    btn.classList.toggle('open');
  });
});


// Export to Excel (.xlsx)
function exportToExcel() {
  const rows = getTableData();
  if (!rows) return;

  // Create a simple Excel file using SheetJS (if available) or fallback to CSV
  if (typeof XLSX !== "undefined") {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Odds Data");
    XLSX.writeFile(wb, `BenThereBetThat_${selectedSport || "data"}.xlsx`);
  } else {
    // fallback to CSV if SheetJS not loaded
    exportToCSV();
  }
}
// ===================================================
// 🏈 Enhanced Game Lines Table Renderer
// ===================================================
function btbtHtml(value) {
  return String(value ?? "—").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function btbtNumber(value, digits = 1, suffix = "") {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toFixed(digits)}${suffix}` : "—";
}

function btbtDetailGrid(values) {
  return `<div class="btbt-detail-grid">${values.map(([label, value]) =>
    `<div class="btbt-detail-metric"><span>${btbtHtml(label)}</span><strong>${btbtHtml(value)}</strong></div>`
  ).join("")}</div>`;
}

function btbtNcaabDetail(game) {
  const d = game.debug || {};
  const books = game.books || {};
  const rows = Object.entries(books).flatMap(([team, markets]) =>
    Object.entries(markets || {}).map(([book, spread]) =>
      `<tr><td>${btbtHtml(team)}</td><td>${btbtHtml(game.book_names?.[book] || book)}</td><td>${btbtHtml(btbtNumber(spread))}</td></tr>`)
  ).join("");
  const available = d.home_found !== false && d.away_found !== false;
  return `
    <h4>Model vs. sportsbook consensus</h4>
    ${btbtDetailGrid([
      ["Home model margin", btbtNumber(game.model_spread, 2)],
      ["Home market spread", btbtNumber(game.consensus_home, 2)],
      ["Home model edge (points)", btbtNumber(game.edge_home, 2)],
      ["Away model edge (points)", btbtNumber(game.edge_away, 2)],
      ["Recommended side", game.recommended_team || "No edge"],
      ["Model version", d.model_version || "Torvik"],
    ])}
    <h4>Torvik efficiency and pace</h4>
    ${btbtDetailGrid([
      ["Home adj. offense", btbtNumber(d.home_adj_off)],
      ["Home adj. defense", btbtNumber(d.home_adj_def)],
      ["Away adj. offense", btbtNumber(d.away_adj_off)],
      ["Away adj. defense", btbtNumber(d.away_adj_def)],
      ["Home tempo", btbtNumber(d.home_tempo)],
      ["Away tempo", btbtNumber(d.away_tempo)],
      ["Efficiency margin", btbtNumber(d.eff_margin, 2)],
      ["Tempo offset", btbtNumber(d.tempo_offset, 2)],
      ["Home Barthag", btbtNumber(d.home_barthag, 3)],
      ["Away Barthag", btbtNumber(d.away_barthag, 3)],
    ])}
    <h4>Explainable model contributions (home-margin points)</h4>
    ${btbtDetailGrid([
      ["Intercept", btbtNumber(d.intercept_contribution, 2)],
      ["Vegas contribution", btbtNumber(d.vegas_contribution, 2)],
      ["Efficiency contribution", btbtNumber(d.eff_contribution, 2)],
      ["Tempo contribution", btbtNumber(d.tempo_contribution, 2)],
      ["Torvik reference spread", btbtNumber(d.torvik_spread, 2)],
    ])}
    <p class="btbt-explain">Positive model margin favors the home team; negative favors the away team. Sportsbook spreads use the opposite sign from expected winning margin. Contributions explain the current model, not a guaranteed result.</p>
    ${available ? "" : `<p class="btbt-explain">Some team rating mappings are missing. Verify team aliases before relying on this projection.</p>`}
    <h4>Live sportsbook spread comparison</h4>
    ${rows ? `<div class="btbt-scroll"><table class="btbt-book-table"><thead><tr><th>Team</th><th>Book</th><th>Spread</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p>Spread prices are not available for this matchup.</p>`}
  `;
}

function btbtMarketDetail(game) {
  const context = game.model_context || {};
  const picks = Array.isArray(game.market_picks) ? game.market_picks : [];
  return `
    <h4>Model and market diagnostics</h4>
    ${btbtDetailGrid([
      ["Method", game.model_version || "Market consensus"],
      ["Model status", context.model_status || "Market only"],
      ["Confidence", context.confidence_label || "Market confidence"],
      ["Market picks", String(picks.length)],
      ["Market board selections", String(game.market_board?.length || 0)],
      ["Home projected spread", btbtNumber(context.projected_home_spread, 2)],
      ["Sportsbook home spread", btbtNumber(context.market_home_spread, 2)],
    ])}
    <h4>Top value selections</h4>
    ${picks.length ? `<div class="btbt-scroll"><table class="btbt-book-table"><thead><tr><th>Selection</th><th>Market</th><th>EV</th><th>Confidence</th></tr></thead><tbody>${picks.slice(0, 10).map(p => `
      <tr><td>${btbtHtml(p.pick_label)}</td><td>${btbtHtml(p.market_label)}</td><td>${btbtHtml(btbtNumber(p.expected_value_pct, 1, "%"))}</td><td>${btbtHtml(p.model_confidence)}</td></tr>`).join("")}</tbody></table></div>` : "<p>No qualifying pregame value selections.</p>"}
    <p class="btbt-explain">The market consensus and model diagnostics are estimates, not guarantees. NFL/NCAAF/MLB use their existing models; these details do not trigger additional API requests.</p>
  `;
}

function renderStructuredGameLines(data, resultsDiv) {
  if (!document.getElementById("btbt-game-line-style")) {
    const sheet = document.createElement("style");
    sheet.id = "btbt-game-line-style";
    sheet.textContent = `
      .btbt-game-lines{display:grid;gap:12px;max-width:1100px;margin:auto}
      .btbt-game-card{border:1px solid #ccd5df;border-radius:12px;background:var(--card-bg,#fff);color:var(--text-color,#172338);overflow:hidden}
      .btbt-game-card summary{cursor:pointer;padding:16px;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap}
      .btbt-game-card summary::-webkit-details-marker{display:none}
      .btbt-game-head{font-size:1rem;font-weight:700}
      .btbt-game-minor{font-size:.81rem;color:#607083}
      .btbt-game-headline{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
      .btbt-game-pill{font-size:.81rem;border-radius:6px;padding:5px 8px;background:#e9eef5;color:#24334c;font-weight:600}
      .btbt-game-more{font-size:.85rem;color:#3065ab}
      .btbt-game-body{padding:16px;border-top:1px solid #d9e1e8}
      .btbt-game-body h4{font-size:.94rem;margin:16px 0 9px}
      .btbt-detail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}
      .btbt-detail-metric{padding:10px;background:#f3f6fa;color:#1d2d44;border-radius:8px;min-width:0}
      .btbt-detail-metric span{display:block;font-size:.76rem;color:#607083;margin-bottom:3px}
      .btbt-detail-metric strong{font-size:.99rem;overflow-wrap:anywhere}
      .btbt-scroll{overflow-x:auto}
      .btbt-book-table{border-collapse:collapse;width:100%;font-size:.85rem}
      .btbt-book-table th,.btbt-book-table td{padding:8px;border-bottom:1px solid #e0e5eb;text-align:left}
      .btbt-explain{font-size:.83rem;color:#667083;margin:12px 0}
      @media(max-width:520px){.btbt-game-card summary{padding:12px}.btbt-game-body{padding:12px}}
    `;
    document.head.appendChild(sheet);
  }
  const wrapper = document.createElement("div");
  wrapper.className = "btbt-game-lines";
  const fragment = document.createDocumentFragment();
  data.forEach((game, index) => {
    const card = document.createElement("details");
    card.className = "btbt-game-card";
    const ncaab = game.mode === "basketball_model";
    const favor = game.recommended_team || null;
    const headline = ncaab
      ? `Model ${btbtNumber(game.model_spread, 1)} · Market ${btbtNumber(game.consensus_home, 1)}`
      : `${game.market_picks?.length || 0} value selections`;
    card.innerHTML = `<summary><div><div class="btbt-game-head">${btbtHtml(game.event_title || `${game.away_team} @ ${game.home_team}`)}</div>
      <div class="btbt-game-minor">${btbtHtml(game.game_time_display || game.game_time || "")}</div></div>
      <div class="btbt-game-headline"><span class="btbt-game-pill">${btbtHtml(headline)}</span>${favor ? `<span class="btbt-game-pill">Lean ${btbtHtml(favor)}</span>` : ""}<span class="btbt-game-more">Details ▾</span></div></summary><div class="btbt-game-body" hidden></div>`;
    card.addEventListener("toggle", () => {
      const panel = card.querySelector(".btbt-game-body");
      if (card.open && panel && panel.hidden) {
        panel.innerHTML = ncaab ? btbtNcaabDetail(game) : btbtMarketDetail(game);
        panel.hidden = false;
      }
    });
    fragment.appendChild(card);
  });
  wrapper.appendChild(fragment);
  resultsDiv.appendChild(wrapper);
}

function renderGameTable(data) {
  const resultsDiv = document.getElementById("results");
  resultsDiv.innerHTML = "";

  if (!Array.isArray(data) || data.length === 0) {
    resultsDiv.innerHTML = "<p>No game line data available.</p>";
    return;
  }
  if (data[0] && ["basketball_model", "ncaaf_market", "mlb_market"].includes(data[0].mode)) {
    renderStructuredGameLines(data, resultsDiv);
    return;
  }

  const table = document.createElement("table");
  table.classList.add("odds-table");

  // Define headers
  const headers = [
    "Event",
    "Market",
    "FanDuel",
    "DraftKings",
    "BetMGM",
    "Fanatics",
    "Spreads (+/-)",
    "Over / Under"
  ];

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  headers.forEach(h => {
    const th = document.createElement("th");
    th.textContent = h;
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

 data.forEach((row, index) => {

  const tr = document.createElement("tr");

  // ✅ CRITICAL FIX — store index for fact check
  tr.dataset.index = index;

    // Event
    const eventCell = document.createElement("td");
    eventCell.textContent = row.Event || "—";
    tr.appendChild(eventCell);

    // Market
    const marketCell = document.createElement("td");
    marketCell.textContent = row.Market || "—";
    tr.appendChild(marketCell);

    // Bookmaker columns
    ["Fanduel", "DraftKings", "BetMGM", "Fanatics"].forEach(book => {
      const cell = document.createElement("td");
      const line = row[`${book}Line`];
      const price = row[`${book}Price`];

      if (line != null && price != null) {
        cell.textContent = `${line > 0 ? "+" + line : line} (${price > 0 ? "+" + price : price})`;
      } else {
        cell.textContent = "—";
      }

      tr.appendChild(cell);
    });

    // Spread (+/-)
    const spreadCell = document.createElement("td");
    if (row.HomeSpread != null && row.AwaySpread != null) {
      spreadCell.textContent = `${row.HomeSpread > 0 ? "+" + row.HomeSpread : row.HomeSpread} / ${row.AwaySpread > 0 ? "+" + row.AwaySpread : row.AwaySpread}`;
    } else {
      spreadCell.textContent = "—";
    }
    tr.appendChild(spreadCell);

    // Over / Under
    const ouCell = document.createElement("td");
    if (row.Over != null && row.Under != null) {
      ouCell.innerHTML = `
        <div>O ${row.Over} (${row.OverPrice != null ? (row.OverPrice > 0 ? "+" + row.OverPrice : row.OverPrice) : "—"})</div>
        <div>U ${row.Under} (${row.UnderPrice != null ? (row.UnderPrice > 0 ? "+" + row.UnderPrice : row.UnderPrice) : "—"})</div>
      `;
    } else {
      ouCell.textContent = "—";
    }
    tr.appendChild(ouCell);

    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  resultsDiv.appendChild(table);
}


// Attach event listeners
const exportCsvBtn = document.getElementById("exportCsv");
const exportExcelBtn = document.getElementById("exportExcel");

if (exportCsvBtn) exportCsvBtn.addEventListener("click", exportToCSV);
if (exportExcelBtn) exportExcelBtn.addEventListener("click", exportToExcel);



// ===================================================
// 🔁 View Toggle Logic (Props ↔ Game Lines)
// ===================================================
const viewPropsBtn = document.getElementById("viewProps");
const viewGamesBtn = document.getElementById("viewGames");

if (viewPropsBtn && viewGamesBtn) {
  // 🎯 Player Props View
  viewPropsBtn.addEventListener("click", () => {
    viewPropsBtn.classList.add("active");
    viewGamesBtn.classList.remove("active");
    resultsDiv.innerHTML = "";
    // Re-render last known dataset if available
    if (window.lastRenderedData) {
      renderTableInBatches(window.lastRenderedData);
    } else {
      resultsDiv.innerHTML = "<p>Select a sport and click Load Data to begin.</p>";
    }
  });

// 🏈 Game Lines View
viewGamesBtn.addEventListener("click", async () => {
  viewGamesBtn.classList.add("active");
  viewPropsBtn.classList.remove("active");
  resultsDiv.innerHTML = "<p>Loading game line data...</p>";

  const date = document.getElementById("dateInput").value;
  const sport = window.selectedSport || "americanfootball_nfl"; // fallback if none selected

  try {
    // ===================================================
    // 🏟️ FIX: Always include selected game IDs
    // ===================================================
    const params = new URLSearchParams({
      sport,
      date
    });

    // ✅ THIS IS THE IMPORTANT FIX
    if (Array.isArray(selectedGames) && selectedGames.length > 0) {
      selectedGames.forEach(eventId => {
        params.append("event_ids", eventId);
      });
    }

    const res = await fetch(
      `${window.API_BASE}/api/game-lines?${params.toString()}`
    );

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    renderGameTable(data);

  } catch (err) {
    console.error("Error fetching game lines:", err);
    resultsDiv.innerHTML =
      "<p>⚠️ Error loading game line data. Please try again.</p>";
  }
});

}

// ===================================================
// 💬 Support Button + Modal Logic
// ===================================================
document.addEventListener("DOMContentLoaded", () => {
  const supportBtn = document.getElementById("support-btn");
  const supportModal = document.getElementById("supportModal");
  const closeSupportModal = document.getElementById("closeSupportModal");
  const emailSupportBtn = document.getElementById("emailSupportBtn");
  // ===================================================
// 🎯 Pick Tracker — Platform Buttons (NEW)
// ===================================================
// ===================================================
// 🎯 Pick Tracker — Platform Buttons (UPDATED: PrizePicks, Underdog, Dabble)
// ===================================================
const ppTrackerBtn = document.getElementById("pickTrackerPrizePicksBtn");
const udTrackerBtn = document.getElementById("pickTrackerUnderdogBtn");
const dabbleTrackerBtn = document.getElementById("pickTrackerDabbleBtn");

function setActiveTrackerButton(activePlatform) {

  if (ppTrackerBtn)
    ppTrackerBtn.classList.toggle(
      "active",
      activePlatform === "prizepicks"
    );

  if (udTrackerBtn)
    udTrackerBtn.classList.toggle(
      "active",
      activePlatform === "underdog"
    );

  if (dabbleTrackerBtn)
    dabbleTrackerBtn.classList.toggle(
      "active",
      activePlatform === "dabble"
    );

}

if (ppTrackerBtn) {
  ppTrackerBtn.addEventListener("click", () => {

    setPickTrackerPlatform("prizepicks");

    setActiveTrackerButton("prizepicks");

    console.log("🎯 Pick Tracker platform → PrizePicks");

  });
}

if (udTrackerBtn) {
  udTrackerBtn.addEventListener("click", () => {

    setPickTrackerPlatform("underdog");

    setActiveTrackerButton("underdog");

    console.log("🎯 Pick Tracker platform → Underdog");

  });
}

if (dabbleTrackerBtn) {
  dabbleTrackerBtn.addEventListener("click", () => {

    setPickTrackerPlatform("dabble");

    setActiveTrackerButton("dabble");

    console.log("🎯 Pick Tracker platform → Dabble");

  });
}



  if (!supportBtn || !supportModal) {
    console.warn("⚠️ Support elements not found in DOM.");
    return;
  }

  // Open modal
  supportBtn.addEventListener("click", () => {
    supportModal.style.display = "flex";
  });

  // Close modal
  closeSupportModal.addEventListener("click", () => {
    supportModal.style.display = "none";
  });

  // Close when clicking outside the modal
  supportModal.addEventListener("click", (e) => {
    if (e.target === supportModal) supportModal.style.display = "none";
  });

  // Launch default mail app
  emailSupportBtn.addEventListener("click", () => {
    const subject = encodeURIComponent("Ben There Bet That! Support Request");
    const body = encodeURIComponent(
      "Hi Ben There Bet That! team,\n\nI'm experiencing an issue with my account or app.\n\nDetails:\n(Please describe your issue here)\n\nThank you!"
    );
    window.location.href = `mailto:bentherebetthat@gmail.com?subject=${subject}&body=${body}`;
    supportModal.style.display = "none";
  });
});




// ===================================================//
// 📇 Tap-to-Card View Modal Logic – Pro Analytics
// ===================================================
function buildPickCardHtml(row, cardIndex) {
  const event = row.Event || "Event";
  const desc = row.Description || "Player Prop";
  const market = row.Market || "";

  // ======================================
// 🔥🧠 Build Badge Icons
// ======================================
let badges = "";

if (row._brainPlay) {
  badges += " 🧠";
}

if (row._fireLevel === 1) {
  badges += " 🔥";
} else if (row._fireLevel === 2) {
  badges += " 🔥🔥";
} else if (row._fireLevel === 3) {
  badges += " 🔥🔥🔥";
}

const hasMismatch =
  String(row.BestNoVig || "")
    .toLowerCase()
    .includes("mismatch");

if (hasMismatch) {
  badges += " ⚡";
}

  // ==============================
  // 🏈 Extract teams for logo display
  // ==============================
  const [homeTeam, awayTeam] = extractTeams(event);
  console.log("📌 Event:", event);
  console.log("➡️ Extracted Teams:", homeTeam, awayTeam);
  console.log("🏈 Home Logo:", homeTeam, getTeamLogoUrl(homeTeam));
  console.log("🏈 Away Logo:", awayTeam, getTeamLogoUrl(awayTeam));
  const homeLogoUrl = homeTeam ? getTeamLogoUrl(homeTeam) : null;
  const awayLogoUrl = awayTeam ? getTeamLogoUrl(awayTeam) : null;


  // ====================================
  // 🔢 Data values
  // ====================================
  const optionalNumber = value => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return null;
    }

    const numeric =
      Number(value);

    return Number.isFinite(numeric)
      ? numeric
      : null;
  };

  const cons =
    optionalNumber(
      row.ConsensusPoint
    );

  const ppLine =
    optionalNumber(
      row.PrizePickPoint
    );

  const udLine =
    optionalNumber(
      row.UnderdogPoint
    );

  const dabbleLine =
    optionalNumber(
      row.DabblePoint
    );

  const ppDiff =
    optionalNumber(
      row.PrizePicksDifference
    );

  const udDiff =
    optionalNumber(
      row.UnderdogDifference
    );

  const dabbleDiff =
    optionalNumber(
      row.DabbleDifference
    );

  const noVig =
    toValidProbabilityPct(
      row.NoVigWinProb
    );

  const ppVariant =
    String(
      row.PrizePicksVariant ||
      "standard"
    ).toLowerCase();

  const ppVariantBadgeHtml =
    getPrizePicksVariantBadgeHtml(
      ppVariant
    );

  const ppVegasPct =
    toValidProbabilityPct(
      row._platformSignals
        ?.PrizePickPoint
        ?.probability
    );

  const ppSignal =
    row._platformSignals
      ?.PrizePickPoint ||
    {};

  const ppSpecialLabel =
    String(
      ppSignal.specialLineLabel ||
      ""
    );

  const ppVegasValue =
    ppSignal.specialLineQualified ===
    true;

  const consStr = Number.isFinite(cons) ? cons.toFixed(2) : "—";
  const ppLineStr = Number.isFinite(ppLine) ? ppLine.toFixed(2) : "—";
  const udLineStr = Number.isFinite(udLine) ? udLine.toFixed(2) : "—";
  const dabbleLineStr = Number.isFinite(dabbleLine) ? dabbleLine.toFixed(2) : "—";

  const ppDiffStr = Number.isFinite(ppDiff) ? `${ppDiff.toFixed(2)} pts` : "—";
  const udDiffStr = Number.isFinite(udDiff) ? `${udDiff.toFixed(2)} pts` : "—";
  const dabbleDiffStr = Number.isFinite(dabbleDiff) ? `${dabbleDiff.toFixed(2)} pts` : "—";

  // ====================================
  // 🎯 EV Strength classification
  // ====================================
  const bestSide = (row.BestNoVigSide || "").toLowerCase();
  const bestSideLabel =
    bestSide === "over" ? "Over" :
    bestSide === "under" ? "Under" : null;

  let novigClass = "neutral";
  if (Number.isFinite(noVig)) {
    if (noVig >= 54) novigClass = "strong";
    else if (noVig >= 52) novigClass = "soft";
  }

  const evPct = Number.isFinite(noVig)
    ? Math.max(0, Math.min(noVig, 100))
    : 0;

  const evSideClass = bestSide === "under" ? "under" : "over";

// ====================================
// ⚡ Mismatch logic (FULL — detect ALL platform mismatches)
// ====================================
let mismatchPlatforms = [];

if (
  row.BestNoVigSide &&
  row._PrizePicksSide &&
  row._PrizePicksSide.toLowerCase() !== row.BestNoVigSide.toLowerCase()
) {
  mismatchPlatforms.push("PrizePicks");
}

if (
  row.BestNoVigSide &&
  row._UnderdogSide &&
  row._UnderdogSide.toLowerCase() !== row.BestNoVigSide.toLowerCase()
) {
  mismatchPlatforms.push("Underdog");
}

if (
  row.BestNoVigSide &&
  row._DabbleSide &&
  row._DabbleSide.toLowerCase() !== row.BestNoVigSide.toLowerCase()
) {
  mismatchPlatforms.push("Dabble");
}

// Build final message
let mismatchText = "";

if (mismatchPlatforms.length === 1) {
  mismatchText = `⚡ ${mismatchPlatforms[0]} line opposes the sharp side.`;
}
else if (mismatchPlatforms.length > 1) {
  mismatchText =
    `⚡ ${mismatchPlatforms.join(" & ")} lines oppose the sharp side.`;
}


  // ====================================
  // 🧑 Inline badge formatting
  // ====================================
  const novigLabel = Number.isFinite(noVig)
    ? `${noVig.toFixed(2)}% fair win`
    : "No-vig not available";

  const novigBadgeClasses = `pro-card-novig-badge ${
    novigClass === "strong" ? "strong" :
    novigClass === "soft" ? "soft" : ""
  }`;

  const ppDeltaClass = !Number.isFinite(ppDiff)
    ? "neutral"
    : ppDiff < 0
      ? (bestSide === "over" ? "pos" : "neg")
      : (bestSide === "under" ? "pos" : "neg");

  const udDeltaClass = !Number.isFinite(udDiff)
    ? "neutral"
    : udDiff < 0
      ? (bestSide === "over" ? "pos" : "neg")
      : (bestSide === "under" ? "pos" : "neg");

  const dabbleDeltaClass = !Number.isFinite(dabbleDiff)
  ? "neutral"
  : dabbleDiff < 0
    ? (bestSide === "over" ? "pos" : "neg")
    : (bestSide === "under" ? "pos" : "neg");


  const evLabelText = bestSideLabel
    ? `Model leans ${bestSideLabel}${Number.isFinite(noVig) ? ` · ${noVig.toFixed(1)}%` : ""}`
    : (Number.isFinite(noVig) ? `Model edge · ${noVig.toFixed(1)}%` : "Model edge");

    // ====================================
  // 🧠🔥 Platform Badges
  // ====================================

  const ppBadge =
    row._brainPlay && Math.abs(ppDiff) <= 0.5
     ? " 🧠"
      : row._fireLevel >= 1 && Math.abs(ppDiff) >= 0.33
      ? " 🔥"
      : "";

  const udBadge =
    row._brainPlay && Math.abs(udDiff) <= 0.5
      ? " 🧠"
      : row._fireLevel >= 1 && Math.abs(udDiff) >= 0.33
      ? " 🔥"
      : "";

  const dabbleBadge =
    row._brainPlay && Math.abs(dabbleDiff) <= 0.5
      ? " 🧠"
      : row._fireLevel >= 1 && Math.abs(dabbleDiff) >= 0.33
      ? " 🔥"
      : "";
// ====================================
// 🧩 FINAL HTML
// ====================================

return `
  <article class="pro-pick-card">

    <header class="pro-card-hero">

      <!-- Player + Event Details -->
      <div class="pro-card-header-text">
        <div class="pro-card-player-name">${desc}</div>
        <div class="pro-card-event">${event}</div>
        <div class="pro-card-market">${market}</div>
      </div>

      <!-- ⭐ TEAM LOGOS -->
      <div class="pro-card-team-logos">
        ${
          homeLogoUrl
            ? `<img 
                 src="${homeLogoUrl}" 
                 alt="${homeTeam} logo"
                 class="pro-card-team-logo card-img-fade"
                 loading="lazy"
                 onload="this.classList.add('loaded')"
               />`
            : ""
        }
        ${
          awayLogoUrl
            ? `<img 
                 src="${awayLogoUrl}" 
                 alt="${awayTeam} logo"
                 class="pro-card-team-logo card-img-fade"
                 loading="lazy"
                 onload="this.classList.add('loaded')"
               />`
            : ""
        }
      </div>

    </header>

    <!-- EV Row -->
    <section class="pro-card-ev-row">
      <div class="pro-ev-label"><strong>${evLabelText}</strong></div>
      <div class="pro-ev-bar-shell">
        <div class="pro-ev-bar-fill ${evSideClass}" style="width: ${evPct}%;"></div>
      </div>
    </section>

    <!-- Metrics -->
    <section class="pro-card-metrics">

      <div class="pro-card-metric-row">
        <span class="pro-metric-label">Consensus</span>
        <span class="pro-metric-value">${consStr}</span>
        <span class="pro-metric-delta">
          <span class="${novigBadgeClasses}">${novigLabel}</span>
        </span>
      </div>

      <!-- PrizePicks (default highlighted) -->
      <div
        class="pro-card-metric-row platform-row prizepicks active-platform"
        data-platform="prizepicks"
      >
        <span class="pro-metric-label">
          PrizePicks${ppVariantBadgeHtml ? ` ${ppVariantBadgeHtml}` : ""}${ppBadge}
        </span>
        <span class="pro-metric-value">${ppLineStr}</span>
        <span class="pro-metric-delta ${ppDeltaClass}">
          ${
            ppVariantBadgeHtml &&
            Number.isFinite(ppVegasPct)
              ? `Vegas ${ppVegasPct.toFixed(1)}%${ppVegasValue && ppSpecialLabel ? ` • ${ppSpecialLabel}` : ""}`
              : ppDiffStr
          }
        </span>
      </div>

      <!-- Underdog -->
      <div
        class="pro-card-metric-row platform-row underdog"
        data-platform="underdog"
      >
        <span class="pro-metric-label">
          Underdog${udBadge}
        </span>
        <span class="pro-metric-value">${udLineStr}</span>
        <span class="pro-metric-delta ${udDeltaClass}">${udDiffStr}</span>
      </div>
      
      <!-- Dabble -->
      <div
        class="pro-card-metric-row platform-row dabble"
        data-platform="dabble"
      >     
        <span class="pro-metric-label">
          Dabble${dabbleBadge}
        </span>
        <span class="pro-metric-value">${dabbleLineStr}</span>
        <span class="pro-metric-delta ${dabbleDeltaClass}">${dabbleDiffStr}</span>
      </div>

      
    </section>

    ${mismatchText ? `<footer class="pro-card-footnote">${mismatchText}</footer>` : ""}

    <div class="tap-card-actions">

  <button
    type="button"
    class="tap-pick-btn"
    data-card-index="${cardIndex}"
  >
    ➕ Add to Pick Tracker
  </button>

  ${
  (
    selectedSport ===
      "baseball_mlb"
    ||
    selectedSport ===
      "americanfootball_ncaaf"
    ||
    (
      selectedSport === "basketball_ncaab" &&
      row.Market?.startsWith("player_")
    )
    ||
    (
      selectedSport ===
        "americanfootball_nfl"
      &&
      row.BTBTNFLMatched ===
        true
    )
  )
    ? `
      <button
        type="button"
        class="tap-ai-btn"
        data-card-index="${cardIndex}"
      >
        ${selectedSport === "basketball_ncaab" ? "📊 Player Details" : "🧠 AI Details"}
      </button>
    `
    : ""
}

</div>

</article>
`;

}
// ===================================================
// 🧠 Deduplicate card rows — prefer model-lean rows
// ===================================================
function dedupeCardRowsPreferModel(rows) {
  const map = new Map();

  rows.forEach(row => {
    const keyParts = [
      row.Event,
      row.Description,
      row.Market
    ];

    if (
      row.PrizePicksIsAlternate === true
    ) {
      keyParts.push(
        row.Outcome || "",
        row.PrizePickPoint ?? "",
        row.PrizePicksVariant ||
          "alternate"
      );
    }

    const key =
      keyParts
        .join("|")
        .toLowerCase();

    const hasModelLean =
      row.BestNoVigSide &&
      row.BestNoVigSide !== "" &&
      Number.isFinite(row.NoVigWinProb);

    if (!map.has(key)) {
      map.set(key, row);
      return;
    }

    const existing = map.get(key);
    const existingHasLean =
      existing.BestNoVigSide &&
      existing.BestNoVigSide !== "" &&
      Number.isFinite(existing.NoVigWinProb);

    // ✅ Prefer rows WITH model lean
    if (hasModelLean && !existingHasLean) {
      map.set(key, row);
    }
  });

  return Array.from(map.values());
}

// ===================================================
// 🎨 Sync platform highlight inside card modal
// ===================================================
function syncCardPlatformHighlight() {
  const content = document.getElementById("cardViewContent");
  if (!content) return;

  const activePlatform = window.pickTracker.platform || "prizepicks";

  content.querySelectorAll(".platform-row").forEach(row => {
    row.classList.remove("active-platform", "underdog-active");
  });

  content
    .querySelectorAll(`.platform-row.${activePlatform}`)
    .forEach(row => {
      row.classList.add("active-platform");
      if (activePlatform === "underdog") {
        row.classList.add("underdog-active");
      }
    });
}


// ===================================================
// 📇 Open the modal and render cards
// ===================================================
function renderCardViewModal() {
  const modal = document.getElementById("cardViewModal");
  const content = document.getElementById("cardViewContent");
  const closeBtn = document.getElementById("cardCloseBtn");

  if (!modal || !content) return;

  // 🚫 DO NOT FALL BACK when filters return zero rows
    const base = Array.isArray(window.lastRenderedData)
      ? window.lastRenderedData
      : [];

      if (!base.length) {
  content.innerHTML = `
    <div style="padding:24px;text-align:center;color:#666;">
      ⚠️ No props matched your filters.
    </div>
  `;
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  if (closeBtn) closeBtn.classList.remove("hidden");
  return;
}



  if (!base.length) {
    content.innerHTML = `<p>No data available. Load a sport + markets first.</p>`;
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (closeBtn) closeBtn.classList.remove("hidden");
    return;
  }

  // 🧠 Sort first
const sortedRows = getSortedCardRows(base);

// 🧹 Deduplicate — keep only model-lean cards
const dedupedRows = dedupeCardRowsPreferModel(sortedRows);

// ✂️ Limit cards
const topN = dedupedRows.slice(0, 40);


  content.innerHTML = topN
    .map((row, index) => {
      try {
        return buildPickCardHtml(
          row,
          index
        );
      } catch (error) {
        console.error(
          "❌ Tap-to-Card row render failed:",
          row,
          error
        );
        return "";
      }
    })
    .join("");

  bindCardPlatformToggles();
  updateCardPlatformHighlights(); // ⭐ default PrizePicks highlight


// ===================================================
// 🎨 Sync platform highlight inside card modal
// ===================================================
function syncCardPlatformHighlight() {
  const content = document.getElementById("cardViewContent");
  if (!content) return;

  const activePlatform = window.pickTracker.platform || "prizepicks";

  content.querySelectorAll(".platform-row").forEach(row => {
    row.classList.remove("active-platform", "underdog-active");
  });

  content
    .querySelectorAll(`.platform-row.${activePlatform}`)
    .forEach(row => {
      row.classList.add("active-platform");
      if (activePlatform === "underdog") {
        row.classList.add("underdog-active");
      }
    });
}


  // ===================================================
// 🎨 Highlight active platform in cards (default)
// ===================================================
const activePlatform = window.pickTracker.platform || "prizepicks";

content.querySelectorAll(".platform-row").forEach(row => {
  row.classList.remove("active-platform", "underdog");
});

content.querySelectorAll(`.platform-row.${activePlatform}`).forEach(row => {
  row.classList.add("active-platform");
  if (activePlatform === "underdog") {
    row.classList.add("underdog");
  }
});


// ===================================================
// 🧠 Wire Pick Tracker buttons inside Tap-to-Card view
// ===================================================

const pickButtons = content.querySelectorAll(".tap-pick-btn");

// ===================================================
// 🧠 Wire AI Detail buttons inside Tap-to-Card view
// ===================================================
const aiButtons = content.querySelectorAll(".tap-ai-btn");

aiButtons.forEach(btn => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();

    const cardIndex = Number(btn.dataset.cardIndex);
    const row = topN[cardIndex];

    if (!row) {
      console.warn("⚠️ AI card row not found:", cardIndex);
      return;
    }

    closeCardViewModal();
    window.btShowDetail(row,true);
  });
});

pickButtons.forEach(btn => {
  const cardIndex = Number(btn.dataset.cardIndex);
  const row = topN[cardIndex];

  if (!row) {
    console.warn("⚠️ Pick Tracker card row not found:", cardIndex);
    return;
  }

  function currentPick(){return window.btTrackerPick(row,window.pickTracker.platform)}
  function syncButtonState() {

    const pick=currentPick();
    const selected=pick&&isPickSelected(pick);

    btn.textContent =
      selected
        ? "✔ Picked"
        : "➕ Add to Pick Tracker";

    btn.classList.toggle("picked", selected);

  }

  btn.addEventListener("click", (e) => {

    e.stopPropagation();

    const pick=currentPick();
    if(!pick)return alert('No supported line and side for the selected platform.');
    togglePickTrackerSelection(pick);
    syncButtonState();

  });

  syncButtonState();

});



  // Show modal
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  // ⭐ Show floating close button
  if (closeBtn) {
    closeBtn.classList.remove("hidden");
  }
}






// ===================================================
// ❌ Close the modal
// ===================================================
function closeCardViewModal() {
  const modal = document.getElementById("cardViewModal");
  const closeBtn = document.getElementById("cardCloseBtn");
  if (!modal) return;

  modal.classList.add("hidden");
  document.body.style.overflow = "";

  // ⭐ Hide floating close button
  if (closeBtn) {
    closeBtn.classList.add("hidden");
  }
}

// ===================================================
// 🎛 Tap-to-Card Event Wiring — ROBUST / IDEMPOTENT
//
// This initializer can safely run more than once. It works whether
// script.js executes before or after DOMContentLoaded and prevents
// duplicate listeners with data attributes / a window flag.
// ===================================================
function initTapToCardView() {
  const tapBtn =
    document.getElementById(
      "tapToCardBtn"
    );

  const modal =
    document.getElementById(
      "cardViewModal"
    );

  const closeBtn =
    document.getElementById(
      "cardCloseBtn"
    );

  if (
    tapBtn &&
    tapBtn.dataset.cardViewBound !==
      "true"
  ) {
    tapBtn.addEventListener(
      "click",
      event => {
        event.preventDefault();
        event.stopPropagation();
        renderCardViewModal();
      }
    );

    tapBtn.dataset.cardViewBound =
      "true";
  }

  if (
    closeBtn &&
    closeBtn.dataset.cardViewBound !==
      "true"
  ) {
    closeBtn.addEventListener(
      "click",
      event => {
        event.preventDefault();
        event.stopPropagation();
        closeCardViewModal();
      }
    );

    closeBtn.dataset.cardViewBound =
      "true";
  }

  if (
    modal &&
    modal.dataset.cardViewBound !==
      "true"
  ) {
    modal.addEventListener(
      "click",
      event => {
        if (
          event.target === modal
        ) {
          closeCardViewModal();
        }
      }
    );

    modal.dataset.cardViewBound =
      "true";
  }

  if (
    window._btbtCardEscapeBound !==
      true
  ) {
    window.addEventListener(
      "keydown",
      event => {
        if (
          event.key === "Escape"
        ) {
          closeCardViewModal();
        }
      }
    );

    window._btbtCardEscapeBound =
      true;
  }
}

function initDashboardMetaAndCards() {
  // loadMetaMaps is async; don't let a metadata problem prevent
  // the Tap-to-Card button itself from being wired.
  try {
    Promise.resolve(
      loadMetaMaps()
    ).catch(error => {
      console.warn(
        "⚠️ Metadata maps failed to load:",
        error
      );
    });
  } catch (error) {
    console.warn(
      "⚠️ Metadata maps failed to initialize:",
      error
    );
  }

  initTapToCardView();
}

if (
  document.readyState === "loading"
) {
  document.addEventListener(
    "DOMContentLoaded",
    initDashboardMetaAndCards,
    { once: true }
  );
} else {
  initDashboardMetaAndCards();
}





// ===================================================
// 🧩 Diagnostic Startup Check — Verify Script Loading
// ===================================================

// Confirm script executed
console.log("✅ script.js loaded and running!");

// Check if DOM and key elements are available
document.addEventListener("DOMContentLoaded", () => {
  const prizeBtn = document.getElementById("filterPrizePicksOptimalBtn");
  const underdogBtn = document.getElementById("filterUnderdogOptimalBtn");
  const resultsDiv = document.getElementById("results");

  console.group("🔍 DOM Element Diagnostic");
  console.log("PrizePicks Button:", prizeBtn ? "✅ Found" : "❌ Missing");
  console.log("Underdog Button:", underdogBtn ? "✅ Found" : "❌ Missing");
  console.log("Results Div:", resultsDiv ? "✅ Found" : "❌ Missing");
  console.groupEnd();

  // Confirm your JS is allowed to run (no blocking errors)
  console.log("🧮 Checking if filters initialized...");
  if (window.initializeOptimalFilters) {
    console.log("✅ Filter logic function exists and ready.");
  } else {
    console.warn("⚠️ Filter logic function not found — check filter script block.");
  }

  // Simple sanity check for data
  if (window.lastRenderedData) {
    console.log(`📊 lastRenderedData loaded (${window.lastRenderedData.length} rows)`);
  } else {
    console.warn("⚠️ lastRenderedData not yet populated — data may not have loaded.");
  }
});

// ===================================================
// 🎯 Pick Tracker Platform Button Wiring (STEP 3)
// ===================================================
document.addEventListener("DOMContentLoaded", () => {
  const prizeBtn = document.getElementById("pickTrackerPrizePicksBtn");
  const dogBtn = document.getElementById("pickTrackerUnderdogBtn");

  if (!prizeBtn || !dogBtn) {
    console.warn("⚠️ Pick Tracker platform buttons not found");
    return;
  }

  prizeBtn.addEventListener("click", () => {
    setPickTrackerPlatform("prizepicks");
  });

  dogBtn.addEventListener("click", () => {
    setPickTrackerPlatform("underdog");
  });

  // Initial visual + state sync
  setPickTrackerPlatform(
    window.pickTracker?.platform || "prizepicks"
  );
});


// ===================================================
// 📊 PICK TRACKER
// Premium OR universal 24-hour trial
// ===================================================

const trackerBtn =
  document.getElementById(
    "openPickTrackerBtn"
  );


if (trackerBtn) {

  trackerBtn.addEventListener(
    "click",
    async () => {

      const allowed =
        await canUseTrialFeatures();


      if (!allowed) {

        alert(
          "📊 Pick Tracker requires Premium or an active 24-hour Full Access Trial."
        );


        return;

      }


      window.location.href =
        "pick-tracker.html";

    }
  );

}

function getPlayFlag(projectedWinRate) {

  if (projectedWinRate >= 58)
    return "🔥 Strong Play";

  if (projectedWinRate >= 54)
    return "✅ Good Play";

  if (projectedWinRate >= 51)
    return "⚠️ Lean";

  return "❌ No Edge";
}

function renderNcaafEdgeProfile({
  rowData,
  profile,
  line,
  outcome,
  noVig,
  availableLines,
  lineEdge,
  bestSide,
  bestSideLower,
  numericLine
}) {
  const matchup = profile.matchup || {};
  const weights = profile.weights || {};
  const identity = profile.identity || {};
  const modelWin = Number(profile.projected_win_rate || 0);
  const marketAvailable = profile.market_available === true && Number.isFinite(Number(profile.market_probability));
  const marketWin = marketAvailable ? Number(profile.market_probability) : null;

  const aiNotes = [];

  if (!marketAvailable) {
    aiNotes.push("Vegas has not posted enough two-sided prop data yet, so this AI read is informational only and receives Low confidence.");
  }

  if (identity.match_confidence === "Unavailable") {
    aiNotes.push("No player history was safely matched, so the model stays market-driven.");
  } else if (Number(profile.prior_2025_games || 0) > 0) {
    aiNotes.push(
      `2025 history currently contributes ${Number(weights.prior_2025_pct || 0).toFixed(1)}% and automatically fades as 2026 games accumulate.`
    );
  }

  if (Number(profile.season_games || 0) > 0) {
    aiNotes.push(
      `${profile.season_games} current-season game${Number(profile.season_games) === 1 ? "" : "s"} are now feeding the 2026 component.`
    );
  }

  if (matchup.verdict && !String(matchup.verdict).includes("Neutral")) {
    aiNotes.push(matchup.verdict.replace(/^[🔥🧠⚠️➖]\s*/, ""));
  }

  if (marketAvailable && modelWin && marketWin) {
    const delta = modelWin - marketWin;
    if (delta >= 2) {
      aiNotes.push(`Player history and matchup add ${delta.toFixed(1)} percentage points above the market lean.`);
    } else if (delta <= -2) {
      aiNotes.push(`Player history and matchup reduce the market lean by ${Math.abs(delta).toFixed(1)} points.`);
    }
  }

  if (Number(profile.season_games || 0) < 3 && profile.model_status !== "market_only") {
    aiNotes.push("Early-season sample is still small, so Vegas remains the dominant input.");
  }

  const aiRead = aiNotes.length
    ? aiNotes.slice(0, 4).join(" ")
    : "Market-driven early-season projection; no strong statistical adjustment yet.";

  let edgeSymbol = marketAvailable ? "📊" : "⏳";
  let edgeLabel = !marketAvailable
    ? "Vegas Market Pending"
    : profile.model_status === "market_only"
    ? "Market-Only Profile"
    : "Early-Season AI";

  if (
    marketAvailable &&
    marketWin >= 60 &&
    modelWin >= 58 &&
    lineEdge !== null &&
    lineEdge > 0
  ) {
    edgeSymbol = "🔥";
    edgeLabel = "Market + AI Agree";
  } else if (
    marketAvailable &&
    marketWin >= 54 &&
    modelWin >= 54
  ) {
    edgeSymbol = "🧠";
    edgeLabel = "Market + AI Agree";
  }

  document.getElementById("edgeFlag").textContent =
    `${edgeSymbol} ${edgeLabel} · ${profile.confidence_label || "Low"} Confidence`;

  document.getElementById("edgeKeyPoints").innerHTML = `
    <div class="edge-hero-read">
      <div class="edge-hero-main">
        <span class="edge-small-label">Best Side</span>
        <strong>${bestSide || "N/A"}</strong>
      </div>

      <div class="edge-side-pill ${bestSideLower || ""}">
        ${bestSide || "N/A"} ${line || ""}
      </div>

      <div class="edge-confidence">
        <div class="edge-confidence-top">
          <span>Vegas Fair Win Rate</span>
          <strong>${marketAvailable ? `${marketWin.toFixed(1)}%` : "N/A"}</strong>
        </div>
        <div class="edge-confidence-track">
          <div
            class="edge-confidence-fill"
            style="width:${marketAvailable ? Math.min(marketWin, 100) : 0}%;"
          ></div>
        </div>
      </div>

      <div class="edge-confidence">
        <div class="edge-confidence-top">
          <span>NCAAF AI Projection</span>
          <strong>${modelWin ? `${modelWin.toFixed(1)}%` : "N/A"}</strong>
        </div>
        <div class="edge-confidence-track">
          <div
            class="edge-confidence-fill"
            style="width:${Math.min(modelWin || 0, 100)}%;"
          ></div>
        </div>
      </div>
    </div>

    <div class="edge-summary-card">
      <h4>📈 Line Shopping</h4>
      ${availableLines || `<div class="edge-line-row"><span>Lines</span><strong>N/A</strong></div>`}
      <div class="edge-line-row edge-line-edge">
        <span>Line Edge</span>
        <strong>
          ${lineEdge !== null
            ? `${lineEdge > 0 ? "+" : ""}${lineEdge.toFixed(2)} pts`
            : "N/A"}
        </strong>
      </div>
    </div>

    <div class="edge-summary-grid">
      <div class="edge-mini-card">
        <span>Last 5</span>
        <strong>${profile.last5_record || "N/A"}</strong>
        <small>Avg ${profile.last5_avg ?? "N/A"}</small>
      </div>

      <div class="edge-mini-card">
        <span>Last 10</span>
        <strong>${profile.last10_record || "N/A"}</strong>
        <small>Avg ${profile.last10_avg ?? "N/A"}</small>
      </div>

      <div class="edge-mini-card">
        <span>2026</span>
        <strong>${profile.season_record || "N/A"}</strong>
        <small>Avg ${profile.season_avg ?? "N/A"}</small>
      </div>

      <div class="edge-mini-card">
        <span>2025 Prior</span>
        <strong>${profile.prior_2025_record || "N/A"}</strong>
        <small>Avg ${profile.prior_2025_avg ?? "N/A"}</small>
      </div>
    </div>

    <div class="edge-summary-card">
      <h4>⚔️ Matchup</h4>
      <div class="edge-line-row">
        <span>Player Team</span>
        <strong>${matchup.player_team || identity.team || "N/A"}</strong>
      </div>
      <div class="edge-line-row">
        <span>Opponent</span>
        <strong>${matchup.opponent || "N/A"}</strong>
      </div>
      <div class="edge-line-row">
        <span>Run Defense</span>
        <strong>${matchup.rush_defense_description || "N/A"}</strong>
      </div>
      <div class="edge-line-row">
        <span>Pass Defense</span>
        <strong>${matchup.pass_defense_description || "N/A"}</strong>
      </div>
      <div class="edge-line-row">
        <span>Team Offense</span>
        <strong>${matchup.team_offense_description || "N/A"}</strong>
      </div>

      <div class="edge-ai-read edge-ai-large">
        🤖 <strong>AI Analysis:</strong><br>
        ${aiRead}
      </div>
    </div>
  `;

  const realGameLog = Array.isArray(profile.game_log) ? profile.game_log : [];
  const vals = realGameLog
    .map(g => Number(g.value))
    .filter(Number.isFinite);

  const scaleMax = Math.max(
    numericLine || 0,
    ...vals,
    1
  ) * 1.15;

  const formatShortDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  document.getElementById("edgeGameLogChart").innerHTML =
    realGameLog.length
      ? realGameLog.map((g, index) => {
          const value = Number(g.value || 0);
          const width = Math.min((value / scaleMax) * 100, 100);
          const isUnder = String(outcome || "").toLowerCase() === "under";
          const isHit = isUnder ? value < numericLine : value > numericLine;
          const seasonTag = Number(g.season) === 2025 ? " '25" : "";
          return `
            <div class="edge-log-row">
              <span>${g.date ? formatShortDate(g.date) : `G${index + 1}`}${seasonTag}</span>
              <div class="edge-log-bar-track">
                <div class="edge-log-bar ${isHit ? "hit" : "miss"}" style="width:${width}%"></div>
              </div>
              <strong>${value}</strong>
            </div>
          `;
        }).join("")
      : `<p>No historical game log matched. This is normal for new starters/freshmen.</p>`;

  document.getElementById("edgeGameLogTable").innerHTML = `
    <tr><td>Line</td><td>${numericLine || "N/A"}</td></tr>
    <tr><td>Last 5 Hit Rate</td><td>${profile.last5_record || "N/A"}</td></tr>
    <tr><td>Last 5 Average</td><td>${profile.last5_avg ?? "N/A"}</td></tr>
    <tr><td>Last 10 Hit Rate</td><td>${profile.last10_record || "N/A"}</td></tr>
    <tr><td>Last 10 Average</td><td>${profile.last10_avg ?? "N/A"}</td></tr>
    <tr><td>2026 Hit Rate</td><td>${profile.season_record || "N/A"}</td></tr>
    <tr><td>2026 Average</td><td>${profile.season_avg ?? "N/A"}</td></tr>
    <tr><td>2025 Prior</td><td>${profile.prior_2025_record || "N/A"}</td></tr>
  `;

  document.getElementById("edgeMatchupTable").innerHTML = `
    <tr><td>Opponent</td><td>${matchup.opponent || "N/A"}</td></tr>
    <tr><td>Matchup Grade</td><td>${matchup.verdict || "N/A"}</td></tr>
    <tr><td>Run Defense</td><td>${matchup.rush_defense_description || "N/A"}</td></tr>
    <tr><td>Rush Yds Allowed/G</td><td>${matchup.rush_yards_allowed_pg ?? "N/A"}</td></tr>
    <tr><td>Rush Yds/Att Allowed</td><td>${matchup.rush_yards_allowed_per_attempt ?? "N/A"}</td></tr>
    <tr><td>Pass Defense</td><td>${matchup.pass_defense_description || "N/A"}</td></tr>
    <tr><td>Pass Yds Allowed/G</td><td>${matchup.pass_yards_allowed_pg ?? "N/A"}</td></tr>
    <tr><td>Pass Yds/Att Allowed</td><td>${matchup.pass_yards_allowed_per_attempt ?? "N/A"}</td></tr>
    <tr><td>Scoring Defense</td><td>${matchup.scoring_defense_description || "N/A"}</td></tr>
    <tr><td>Team Offense</td><td>${matchup.team_offense_description || "N/A"}</td></tr>
  `;

  document.getElementById("edgeDetailsTable").innerHTML = `
    <tr><td>Model Status</td><td>${profile.model_status || "N/A"}</td></tr>
    <tr><td>Confidence</td><td>${profile.confidence_label || "N/A"}</td></tr>
    <tr><td>Vegas Weight</td><td>${Number(weights.market_pct || 0).toFixed(1)}%</td></tr>
    <tr><td>2026 Weight</td><td>${Number(weights.current_2026_pct || 0).toFixed(1)}%</td></tr>
    <tr><td>2025 Weight</td><td>${Number(weights.prior_2025_pct || 0).toFixed(1)}%</td></tr>
    <tr><td>Matchup Weight</td><td>${Number(weights.matchup_pct || 0).toFixed(1)}%</td></tr>
    <tr><td>Identity Match</td><td>${identity.match_method || "N/A"} (${identity.match_confidence || "N/A"})</td></tr>
    <tr><td>Position</td><td>${identity.position || "N/A"}</td></tr>
    <tr><td>2026 Games</td><td>${profile.season_games ?? 0}</td></tr>
    <tr><td>2025 Prior Games</td><td>${profile.prior_2025_games ?? 0}</td></tr>
  `;
}

// ===================================================
// 🏈 NFL BTBT AI EDGE PROFILE
//
// NFL model data is already attached to the /api/data
// row, so this does NOT make another backend request.
// ===================================================

// ===================================================
// 🏈 NFL GAME LOG BAR GRAPH
//
// Uses the same edge-log-row / edge-log-bar classes as the
// other BTBT sport profiles. The backend returns up to 20
// recent NFL regular-season games, newest first.
// ===================================================

function renderNflGameLogBars({
  gameLog,
  line,
  outcome,
  historical,
  sampleGames
}) {

  const chart =
    document.getElementById(
      "edgeGameLogChart"
    );

  const table =
    document.getElementById(
      "edgeGameLogTable"
    );

  if (!chart || !table) {
    return;
  }


  const numericLine =
    Number(line);

  const hasLine =
    Number.isFinite(
      numericLine
    );

  const side =
    String(
      outcome ||
      ""
    )
      .trim()
      .toLowerCase();

  const isUnder =
    side === "under";


  const rows =
    Array.isArray(gameLog)
      ? gameLog.filter(
          game =>
            Number.isFinite(
              Number(
                game?.value
              )
            )
        )
      : [];


  const fmtValue = value => {

    const number =
      Number(value);

    if (!Number.isFinite(number)) {
      return "N/A";
    }

    return Number.isInteger(number)
      ? String(number)
      : number
          .toFixed(1)
          .replace(/\.0$/, "");
  };


  const renderWindow = count => {

    const windowRows =
      rows.slice(
        0,
        count
      );


    const heading =
      chart
        .closest(
          ".edge-section"
        )
        ?.querySelector(
          "h3"
        );

    if (heading) {
      heading.textContent =
        `Last ${Math.min(count, rows.length || count)} Games`;
    }


    if (!windowRows.length) {

      chart.innerHTML = `
        <p>
          No detailed NFL game log found for this market yet.
        </p>
      `;

      table.innerHTML = `
        <tr>
          <td>Historical Baseline</td>
          <td>${fmtValue(historical)}</td>
        </tr>
        <tr>
          <td>Historical Sample</td>
          <td>
            ${
              Number.isFinite(Number(sampleGames))
                ? `${Number(sampleGames)} games`
                : "N/A"
            }
          </td>
        </tr>
      `;

      return;
    }


    const values =
      windowRows.map(
        game =>
          Number(game.value)
      );


    const chartMax =
      Math.max(
        1,
        ...values,
        (
          hasLine
            ? numericLine * 1.15
            : 0
        )
      );


    const bars =
      windowRows
        .map(
          game => {

            const value =
              Number(
                game.value
              );

            const hit =
              hasLine
                ? (
                    isUnder
                      ? value < numericLine
                      : value > numericLine
                  )
                : false;


            const hitClass =
              hasLine
                ? (
                    hit
                      ? "hit"
                      : "miss"
                  )
                : "";


            const width =
              Math.max(
                2,
                Math.min(
                  100,
                  (
                    value /
                    chartMax
                  ) * 100
                )
              );


            const opponent =
              game.opponent
                ? ` vs ${game.opponent}`
                : "";


            const season =
              game.season
                ? String(game.season).slice(-2)
                : "";


            const week =
              game.week !== null &&
              game.week !== undefined
                ? `W${game.week}`
                : "Game";


            const label =
              season
                ? `${season} ${week}${opponent}`
                : `${week}${opponent}`;


            return `
              <div
                class="edge-log-row"
                title="${label}: ${fmtValue(value)}"
              >
                <span>${label}</span>

                <div class="edge-log-bar-track">
                  <div
                    class="edge-log-bar ${hitClass}"
                    style="width:${width}%"
                  ></div>
                </div>

                <strong>${fmtValue(value)}</strong>
              </div>
            `;

          }
        )
        .join("");


    const average =
      values.reduce(
        (sum, value) =>
          sum + value,
        0
      )
      /
      values.length;


    const hits =
      hasLine
        ? values.filter(
            value =>
              isUnder
                ? value < numericLine
                : value > numericLine
          ).length
        : null;


    const hitRate =
      hits !== null
        ? (
            (
              hits /
              values.length
            ) * 100
          ).toFixed(0)
        : null;


    chart.innerHTML = `

      <div
        class="nfl-log-window-controls"
        style="
          display:flex;
          align-items:center;
          justify-content:flex-end;
          gap:8px;
          margin:0 0 12px;
        "
      >
        <label
          for="nflGameLogCount"
          style="
            font-size:12px;
            font-weight:700;
            opacity:.8;
          "
        >
          Show
        </label>

        <select
          id="nflGameLogCount"
          style="
            background:#1f2937;
            color:#fff;
            border:1px solid #475569;
            border-radius:6px;
            padding:5px 8px;
          "
        >
          <option value="5" ${count === 5 ? "selected" : ""}>
            Last 5
          </option>

          <option value="10" ${count === 10 ? "selected" : ""}>
            Last 10
          </option>

          <option value="17" ${count === 17 ? "selected" : ""}>
            Last 17
          </option>
        </select>
      </div>

      ${bars}

    `;


    table.innerHTML = `

      <tr>
        <td>Line</td>
        <td>
          ${hasLine ? fmtValue(numericLine) : "N/A"}
        </td>
      </tr>

      <tr>
        <td>Last ${values.length} Average</td>
        <td>${fmtValue(average)}</td>
      </tr>

      <tr>
        <td>Last ${values.length} Hit Rate</td>
        <td>
          ${
            hitRate !== null
              ? `${hits}/${values.length} (${hitRate}%)`
              : "N/A"
          }
        </td>
      </tr>

      <tr>
        <td>Historical Baseline</td>
        <td>${fmtValue(historical)}</td>
      </tr>

      <tr>
        <td>Historical Sample</td>
        <td>
          ${
            Number.isFinite(Number(sampleGames))
              ? `${Number(sampleGames)} games`
              : "N/A"
          }
        </td>
      </tr>

    `;


    document
      .getElementById(
        "nflGameLogCount"
      )
      ?.addEventListener(
        "change",
        event => {

          const next =
            Number(
              event.target.value
            );

          renderWindow(
            Number.isFinite(next)
              ? next
              : 10
          );

        }
      );

  };


  renderWindow(
    rows.length >= 10
      ? 10
      : rows.length
      ? Math.min(10, rows.length)
      : 10
  );

}


async function loadNflGameLogForEdge({signal,onForm,onError,
  player,
  team,
  market,
  line,
  outcome,
  historical,
  sampleGames
}) {

  const chart =
    document.getElementById(
      "edgeGameLogChart"
    );

  const table =
    document.getElementById(
      "edgeGameLogTable"
    );


  if (chart) {
    chart.innerHTML = `
      <p>
        Loading NFL game log...
      </p>
    `;
  }


  try {

    const params =
      new URLSearchParams();

    params.set(
      "player",
      player
    );

    params.set(
      "market",
      market
    );

    params.set(
      "limit",
      "20"
    );

    if (
      team &&
      team !== "N/A"
    ) {
      params.set(
        "team",
        team
      );
    }


    const response =
      await fetch(
        `${window.API_BASE}/api/nfl/player-game-log?${params.toString()}`,{signal}
      );


    if (!response.ok) {
      throw new Error(
        `NFL game log failed: ${response.status}`
      );
    }


    const data =
      await response.json();


    if(signal.aborted)return;
    onForm(data?.game_log);
    renderNflGameLogBars({
      gameLog:
        data?.game_log || [],

      line,
      outcome,
      historical,
      sampleGames
    });


  } catch (error) {

    if(signal.aborted)return;
    onError();
    console.error(
      "🏈 NFL game log error:",
      error
    );


    if (chart) {
      chart.innerHTML = `
        <p>
          NFL game log is temporarily unavailable.
        </p>
      `;
    }


    if (table) {
      table.innerHTML = `
        <tr>
          <td>Historical Baseline</td>
          <td>
            ${
              Number.isFinite(Number(historical))
                ? Number(historical).toFixed(2)
                : "N/A"
            }
          </td>
        </tr>
        <tr>
          <td>Historical Sample</td>
          <td>
            ${
              Number.isFinite(Number(sampleGames))
                ? `${Number(sampleGames)} games`
                : "N/A"
            }
          </td>
        </tr>
      `;
    }

  }

}


function renderNflEdgeProfile({
  rowData,
  line,
  outcome,
  prettyMarket
}) {

    if (
    selectedSport !==
    "americanfootball_nfl"
  ) {

    console.warn(
      "🏈 Blocked NFL renderer for:",
      selectedSport
    );

    return;

  }

  // ===================================================
  // HELPERS
  // ===================================================

  const numberOrNull = value => {

    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return null;
    }

    const numeric =
      Number(value);

    return Number.isFinite(numeric)
      ? numeric
      : null;
  };


  const fmt = (
    value,
    digits = 2
  ) => {

    const numeric =
      numberOrNull(
        value
      );

    if (numeric === null) {
      return "N/A";
    }

    return numeric
      .toFixed(digits)
      .replace(/\.00$/, "")
      .replace(/(\.\d)0$/, "$1");
  };


  const fmtPct = value => {

    const numeric =
      numberOrNull(
        value
      );

    return numeric === null
      ? "N/A"
      : `${numeric.toFixed(1)}%`;
  };


  const ordinalRank = value => {

    const rank =
      Number(value);

    if (
      !Number.isFinite(rank) ||
      rank <= 0
    ) {
      return "N/A";
    }


    const mod100 =
      rank % 100;

    const mod10 =
      rank % 10;


    let suffix =
      "th";


    if (
      mod100 < 11 ||
      mod100 > 13
    ) {

      if (mod10 === 1) {
        suffix = "st";
      }
      else if (mod10 === 2) {
        suffix = "nd";
      }
      else if (mod10 === 3) {
        suffix = "rd";
      }

    }


    return `${rank}${suffix} of 32`;
  };


  // ===================================================
  // CORE MODEL DATA
  // ===================================================

  const market =
    String(
      rowData.Market ||
      ""
    );


  const projection =
    numberOrNull(
      rowData.BTBTProjection
    );


  const modelProjection =
    numberOrNull(
      rowData.BTBTModelProjection
    );


  const historical =
    numberOrNull(
      rowData.BTBTHistoricalBaseline
    );


  const matchupAdjustment =
    numberOrNull(
      rowData.BTBTMatchupAdjustmentPct
    );


  const consensus =
    numberOrNull(
      rowData.ConsensusPoint
    );


  const projectionEdge =
    numberOrNull(
      rowData.BTBTProjectionEdge
    );


  const sampleGames =
    numberOrNull(
      rowData.BTBTSampleGames
    );


  const offenseRank =
    numberOrNull(
      rowData.BTBTOffenseRank
    );


  const defenseRank =
    numberOrNull(
      rowData.BTBTOpponentDefenseRank
    );


  const playerTeam =
    rowData.BTBTPlayerTeam ||
    rowData.Team ||
    rowData.team ||
    "N/A";


  const opponent =
    rowData.BTBTOpponent ||
    "N/A";


  const previousTeam =
    rowData.BTBTPreviousTeam ||
    null;


  const confidence =
    rowData.BTBTConfidence ||
    "N/A";


  const availability =
    rowData.BTBTAvailability ||
    "UNKNOWN";


  const rosterStatus =
    rowData.BTBTRosterStatus ||
    "UNKNOWN";


  const availabilityNote =
    rowData.BTBTAvailabilityNote ||
    "";


  const eligible =
    rowData.BTBTRecommendationEligible
    !== false;


  const modelReason =
    rowData.BTBTNFLReason ||
    "UNKNOWN";

// ===================================================
// 📊 SPORTSBOOK MARKET QUALITY
//
// Uses backend market-quality fields when available.
// Falls back to the actual sportsbook lines on the row.
// ===================================================

const modelBookPoints = [

  numberOrNull(
    rowData.FanduelPoint
  ),

  numberOrNull(
    rowData.DraftKingsPoint
  ),

  numberOrNull(
    rowData.BetMGMPoint
  ),

  numberOrNull(
    rowData.FanaticsPoint
  ),

  numberOrNull(
    rowData.CaesarsPoint
  ),

  numberOrNull(
    rowData.BetRiversPoint
  ),

  numberOrNull(
    rowData.HardRockPoint
  )

].filter(
  value =>
    value !== null &&
    value > 0
);


const sportsbookBookCount =
  numberOrNull(
    rowData.SportsbookBookCount
  )
  ??
  modelBookPoints.length;


// ---------------------------------------------------
// Median fallback
// ---------------------------------------------------

const sportsbookMedian =
  numberOrNull(
    rowData.SportsbookMedianPoint
  )
  ??
  (
    modelBookPoints.length
      ? (() => {

          const sorted =
            [...modelBookPoints]
              .sort(
                (a, b) =>
                  a - b
              );


          const middle =
            Math.floor(
              sorted.length / 2
            );


          return (
            sorted.length % 2
              ? sorted[middle]
              : (
                  sorted[middle - 1] +
                  sorted[middle]
                ) / 2
          );

        })()
      : null
  );


// ---------------------------------------------------
// Low / High
// ---------------------------------------------------

const sportsbookLow =
  numberOrNull(
    rowData.SportsbookLineLow
  )
  ??
  (
    modelBookPoints.length
      ? Math.min(
          ...modelBookPoints
        )
      : null
  );


const sportsbookHigh =
  numberOrNull(
    rowData.SportsbookLineHigh
  )
  ??
  (
    modelBookPoints.length
      ? Math.max(
          ...modelBookPoints
        )
      : null
  );


const sportsbookRange =
  numberOrNull(
    rowData.SportsbookLineRange
  )
  ??
  (
    sportsbookLow !== null &&
    sportsbookHigh !== null
      ? sportsbookHigh -
        sportsbookLow
      : null
  );


// ---------------------------------------------------
// Relative disagreement
// ---------------------------------------------------

const sportsbookRangePct =
  sportsbookMedian !== null &&
  sportsbookMedian > 0 &&
  sportsbookRange !== null

    ? (
        sportsbookRange /
        sportsbookMedian
      ) * 100

    : null;

// ===================================================
// 📈 MARKET AGREEMENT CLASSIFICATION
//
// HIGH:
// Market is well populated and tightly clustered.
//
// MEDIUM:
// Enough information exists, but books disagree
// somewhat or coverage is thin.
//
// LOW:
// Very limited coverage or meaningful disagreement.
// ===================================================

const marketLower =
  market.toLowerCase();


const isReceptionCount =
  marketLower ===
    "player_receptions";


const isTouchdownMarket =
  marketLower.includes(
    "_td"
  )
  ||
  marketLower.includes(
    "_tds"
  );


const isAttemptMarket =
  marketLower.includes(
    "rush_attempts"
  );


let marketAgreement =
  "UNKNOWN";


let marketAgreementReason =
  "Sportsbook market data is limited.";


// ===================================================
// COVERAGE FIRST
// ===================================================

if (
  sportsbookBookCount <= 1
) {

  marketAgreement =
    "LOW";

  marketAgreementReason =
    "Only one sportsbook currently has a usable line.";

}


// ===================================================
// RECEPTIONS / TD COUNTS
// ===================================================

else if (
  isReceptionCount ||
  isTouchdownMarket
) {

  if (
    sportsbookRange !== null &&
    sportsbookRange <= 0.01 &&
    sportsbookBookCount >= 3
  ) {

    marketAgreement =
      "HIGH";

    marketAgreementReason =
      "Multiple sportsbooks are posting essentially the same line.";

  }

  else if (
    sportsbookRange !== null &&
    sportsbookRange <= 0.5
  ) {

    marketAgreement =
      "MEDIUM";

    marketAgreementReason =
      "Sportsbooks are reasonably close on this count-based market.";

  }

  else {

    marketAgreement =
      "LOW";

    marketAgreementReason =
      "Sportsbooks show meaningful disagreement on this count-based market.";

  }

}


// ===================================================
// RUSH ATTEMPTS
// ===================================================

else if (
  isAttemptMarket
) {

  if (
    sportsbookRange !== null &&
    sportsbookRange <= 1 &&
    sportsbookBookCount >= 3
  ) {

    marketAgreement =
      "HIGH";

    marketAgreementReason =
      "Multiple sportsbooks are tightly grouped on expected volume.";

  }

  else if (
    sportsbookRange !== null &&
    sportsbookRange <= 2
  ) {

    marketAgreement =
      "MEDIUM";

    marketAgreementReason =
      "Sportsbooks show moderate disagreement on expected volume.";

  }

  else {

    marketAgreement =
      "LOW";

    marketAgreementReason =
      "Sportsbooks disagree materially on expected rushing volume.";

  }

}


// ===================================================
// YARDAGE / COMBO MARKETS
// ===================================================

else if (
  sportsbookRangePct !== null
) {

  if (
    sportsbookBookCount >= 3 &&
    sportsbookRangePct <= 3
  ) {

    marketAgreement =
      "HIGH";

    marketAgreementReason =
      "Multiple sportsbooks are tightly clustered around the same projection.";

  }

  else if (
    sportsbookRangePct <= 7
  ) {

    marketAgreement =
      "MEDIUM";

    marketAgreementReason =
      "The market has usable agreement, with some sportsbook dispersion.";

  }

  else {

    marketAgreement =
      "LOW";

    marketAgreementReason =
      "Sportsbook lines are widely dispersed for this market.";

  }

}

const marketAgreementIcon =
  marketAgreement === "HIGH"
    ? "🟢"
    : marketAgreement === "MEDIUM"
    ? "🟡"
    : marketAgreement === "LOW"
    ? "🔴"
    : "⚪";


const marketRangeText =
  sportsbookLow !== null &&
  sportsbookHigh !== null

    ? (
        sportsbookLow ===
        sportsbookHigh

          ? fmt(
              sportsbookLow
            )

          : `${fmt(
              sportsbookLow
            )} – ${fmt(
              sportsbookHigh
            )}`
      )

    : "N/A";
  // ===================================================
  // PLATFORM DATA
  // ===================================================

  const platformRows = [

    {
      key:
        "prizepicks",

      label:
        "PrizePicks",

      line:
        numberOrNull(
          rowData.PrizePickPoint ??
          rowData.PrizePicksPoint
        ),

      side:
        rowData.BTBTPrizePicksSide ||
        null,

      probability:
        numberOrNull(
          rowData.BTBTPrizePicksProbability
        ),

      overProbability:
        numberOrNull(
          rowData.BTBTPrizePicksOverProbability
        ),

      edgeProbability:
        numberOrNull(
          rowData.BTBTPrizePicksEdgeProbability
        ),

      rating:
        rowData.BTBTPrizePicksRating ||
        null
    },


    {
      key:
        "underdog",

      label:
        "Underdog",

      line:
        numberOrNull(
          rowData.UnderdogPoint
        ),

      side:
        rowData.BTBTUnderdogSide ||
        null,

      probability:
        numberOrNull(
          rowData.BTBTUnderdogProbability
        ),

      overProbability:
        numberOrNull(
          rowData.BTBTUnderdogOverProbability
        ),

      edgeProbability:
        numberOrNull(
          rowData.BTBTUnderdogEdgeProbability
        ),

      rating:
        rowData.BTBTUnderdogRating ||
        null
    },


    {
      key:
        "dabble",

      label:
        "Dabble",

      line:
        numberOrNull(
          rowData.DabblePoint
        ),

      side:
        rowData.BTBTDabbleSide ||
        null,

      probability:
        numberOrNull(
          rowData.BTBTDabbleProbability
        ),

      overProbability:
        numberOrNull(
          rowData.BTBTDabbleOverProbability
        ),

      edgeProbability:
        numberOrNull(
          rowData.BTBTDabbleEdgeProbability
        ),

      rating:
        rowData.BTBTDabbleRating ||
        null
    }

  ];
// ===================================================
// 🛡️ NFL MARKET-QUALITY RECOMMENDATION GUARDRAIL
//
// IMPORTANT:
// • Does NOT alter projection
// • Does NOT alter model probability
// • Does NOT affect MLB / NCAAF
// • Only controls how aggressively BTBT labels the play
// ===================================================

platformRows.forEach(
  platform => {

    const rawRating =
      String(
        platform.rating ||
        ""
      )
        .trim()
        .toUpperCase();


    platform.rawRating =
      rawRating || null;


    platform.guardrailApplied =
      false;


    platform.guardrailReason =
      null;


    // -----------------------------------------------
    // Nothing to guard
    // -----------------------------------------------

    if (
      platform.line === null ||
      !platform.side
    ) {

      return;

    }


    // PASS already means no actionable recommendation
    if (
      platform.side === "PASS" ||
      rawRating === "PASS"
    ) {

      return;

    }


    // -----------------------------------------------
    // Player unavailable
    // -----------------------------------------------

    if (!eligible) {

      platform.rating =
        "NO ACTION";

      platform.guardrailApplied =
        true;

      platform.guardrailReason =
        "Player is not currently recommendation eligible.";

      return;

    }


    // -----------------------------------------------
    // NO ESTABLISHED SPORTSBOOK MARKET
    //
    // One book is not enough validation.
    // Keep the model lean/probability visible,
    // but don't advertise it as a strong play.
    // -----------------------------------------------

    if (
      sportsbookBookCount < 2 ||
      consensus === null
    ) {

      platform.rating =
        "WAIT";

      platform.guardrailApplied =
        true;

      platform.guardrailReason =
        "Sportsbook market is not established yet.";

      return;

    }


    // -----------------------------------------------
    // 🔴 LOW MARKET AGREEMENT
    //
    // Maximum actionable label = LEAN
    // -----------------------------------------------

    if (
      marketAgreement ===
        "LOW"
    ) {

      if (
        rawRating === "STRONG" ||
        rawRating === "GOOD"
      ) {

        platform.rating =
          "LEAN";

        platform.guardrailApplied =
          true;

        platform.guardrailReason =
          "Sportsbooks disagree materially on the market line.";

      }


      return;

    }


    // -----------------------------------------------
    // 🟡 MEDIUM MARKET AGREEMENT
    //
    // STRONG gets capped at GOOD.
    // -----------------------------------------------

    if (
      marketAgreement ===
        "MEDIUM" &&
      rawRating ===
        "STRONG"
    ) {

      platform.rating =
        "GOOD";

      platform.guardrailApplied =
        true;

      platform.guardrailReason =
        "Moderate sportsbook disagreement prevents a STRONG designation.";

      return;

    }


    // -----------------------------------------------
    // 🟢 HIGH MARKET AGREEMENT
    //
    // Leave original rating unchanged.
    // -----------------------------------------------

  }
);

  const activePlatform =
    rowData._reportPlatform || window.pickTracker?.platform ||
    "prizepicks";


  let primaryPlatform =
    platformRows.find(
      platform =>
        platform.key ===
          activePlatform &&
        platform.line !== null
    );


  if (!primaryPlatform) {

    primaryPlatform =
      platformRows.find(
        platform =>
          platform.line !==
          null
      )
      ||
      platformRows[0];

  }


  // ===================================================
  // MATCHUP TYPE
  // ===================================================

  const isRunMatchup =
    market.includes(
      "rush_reception"
    )
    ||
    (
      market.includes(
        "rush"
      )
      &&
      !market.includes(
        "pass_rush"
      )
    );


  const offenseLabel =
    isRunMatchup
      ? "Run Offense"
      : "Pass Offense";


  const defenseLabel =
    isRunMatchup
      ? "Opponent Run Defense"
      : "Opponent Pass Defense";


  // ===================================================
  // PRIMARY RECOMMENDATION
  // ===================================================

  const primarySide =
    primaryPlatform?.side ||
    null;


  const primaryProbability =
    primaryPlatform?.probability ??
    null;


  const primaryRating =
    primaryPlatform?.rating ||
    null;


  const primaryLine =
    primaryPlatform?.line ??
    numberOrNull(line);


  // ===================================================
  // FLAG
  // ===================================================

  let flagText =
    `🏈 BTBT NFL • ${confidence}`;


  if (!eligible) {

    flagText =
      "⛔ PLAYER NOT CURRENTLY ELIGIBLE";

  }
  else if (
    primarySide &&
    primarySide !== "PASS" &&
    primaryProbability !== null
  ) {

    flagText =
      `${primaryRating || "BTBT"} • ` +
      `${primarySide} ` +
      `${primaryProbability.toFixed(1)}%`;

  }
  else if (
    primarySide ===
    "PASS"
  ) {

    flagText =
      `PASS • ${primaryProbability !== null
        ? primaryProbability.toFixed(1) + "%"
        : confidence}`;

  }


  document
    .getElementById(
      "edgeFlag"
    )
    .textContent =
      flagText;


  // ===================================================
  // AI READ
  // ===================================================

  let aiRead = "";


  if (!eligible) {

    aiRead =
      `BTBT is suppressing a recommendation because the player's ` +
      `current roster availability is ${availability}.`;

  }
  else if (
    modelReason ===
    "NO_HISTORY_FOR_MARKET"
    ||
    projection === null
  ) {

    aiRead =
      `BTBT matched the player, but there is not enough NFL history ` +
      `for this market to create a reliable projection yet. ` +
      `The market line remains visible, but no model pick is being forced.`;

  }
  else if (
    primarySide ===
    "PASS"
  ) {

    aiRead =
      `The BTBT projection is too close to the ${primaryPlatform.label} ` +
      `line to justify an actionable edge. The model recommends passing ` +
      `rather than forcing an Over or Under.`;

  }
  else if (
    primarySide &&
    primaryProbability !== null
  ) {

    aiRead =
      `BTBT projects ${fmt(projection)} for ${prettyMarket}. ` +
      `${primaryPlatform.label} is offering ${fmt(primaryLine)}, ` +
      `creating a ${primarySide} lean with an estimated ` +
      `${primaryProbability.toFixed(1)}% model probability. ` +
      `The matchup uses the ${ordinalRank(offenseRank)} ${offenseLabel.toLowerCase()} ` +
      `against the ${ordinalRank(defenseRank)} opponent defense profile.`;

  }
  else {

    aiRead =
      `BTBT projects ${fmt(projection)} for this market using ` +
      `historical production, current roster context, team strength, ` +
      `opponent strength, and available sportsbook consensus data.`;

  }


  // ===================================================
  // SUMMARY TAB
  // ===================================================

  const platformSummary =
    platformRows
      .filter(
        platform =>
          platform.line !==
          null
      )
      .map(
        platform => {

          const recommendation =
            platform.side
              ? (
                  platform.side === "PASS"
                    ? "PASS"
                    : `${platform.side}${
                        platform.probability !== null
                          ? ` ${platform.probability.toFixed(1)}%`
                          : ""
                      }`
                )
              : "Probability Pending";


          const rating =
            platform.rating
              ? ` • ${platform.rating}`
              : "";


          return `
            <div class="edge-line-row">
              <span>${platform.label}</span>
              <strong>
                ${fmt(platform.line)}
                •
                ${recommendation}${rating}
              </strong>
            </div>
          `;

        }
      )
      .join("");


  document
    .getElementById(
      "edgeKeyPoints"
    )
    .innerHTML = `

      <li>
        <strong>BTBT Projection:</strong>
        ${fmt(projection)}
        ${
          consensus !== null
            ? `vs ${fmt(consensus)} sportsbook consensus`
            : ""
        }
      </li>

      <li>
        <strong>Historical Baseline:</strong>
        ${fmt(historical)}
        ${
          sampleGames !== null
            ? `across ${fmt(sampleGames, 0)} games`
            : ""
        }
      </li>

      <li>
        <strong>Matchup:</strong>
        ${playerTeam} ${offenseLabel}
        ${ordinalRank(offenseRank)}
        vs
        ${opponent} defense
        ${ordinalRank(defenseRank)}
      </li>

      <li>
        <strong>Availability:</strong>
        ${availability}
        (${rosterStatus})
      </li>

      ${
        previousTeam &&
        previousTeam !== playerTeam
          ? `
            <li>
              <strong>Team Change:</strong>
              ${previousTeam} → ${playerTeam}
            </li>
          `
          : ""
      }

      ${
        availabilityNote
          ? `
            <li>
              <strong>Availability Note:</strong>
              ${availabilityNote}
            </li>
          `
          : ""
      }

    `;


  const summaryPanel =
    document.getElementById(
      "reportSummary"
    );


  if (summaryPanel) {

    const oldNflSummary =
      summaryPanel.querySelector(
        ".nfl-edge-summary"
      );


    if (oldNflSummary) {
      oldNflSummary.remove();
    }


    const nflSummary =
      document.createElement(
        "div"
      );


    nflSummary.className =
      "nfl-edge-summary";


    nflSummary.innerHTML = `

      <div class="edge-summary-card edge-primary-card">

        <h4>
          🏈 BTBT Projection
        </h4>

        <div class="edge-line-row">
          <span>Historical Baseline</span>
          <strong>${fmt(historical)}</strong>
        </div>

        <div class="edge-line-row">
          <span>Matchup Adjustment</span>
          <strong>
            ${
              matchupAdjustment !== null
                ? (
                    `${matchupAdjustment > 0 ? "+" : ""}` +
                    `${matchupAdjustment.toFixed(2)}%`
                  )
                : "N/A"
            }
          </strong>
        </div>

        <div class="edge-line-row">
          <span>Raw BTBT Model</span>
          <strong>${fmt(modelProjection)}</strong>
        </div>

        <div class="edge-line-row">
          <span>Sportsbook Consensus</span>
          <strong>${fmt(consensus)}</strong>
        </div>

        <div class="edge-line-row">
          <span>Final BTBT Projection</span>
          <strong>${fmt(projection)}</strong>
        </div>

        <div class="edge-line-row">
          <span>Projection Edge</span>
          <strong>
            ${
              projectionEdge !== null
                ? (
                    `${projectionEdge > 0 ? "+" : ""}` +
                    `${projectionEdge.toFixed(2)}`
                  )
                : "N/A"
            }
          </strong>
        </div>

      </div>


      <div class="edge-summary-card">

        <h4>
          🎯 Platform Recommendations
        </h4>

        ${
          platformSummary ||
          `
            <div class="edge-line-row">
              <span>DFS Platforms</span>
              <strong>No lines available</strong>
            </div>
          `
        }

      </div>


      <div class="edge-ai-read edge-ai-large">

        🤖
        <strong>
          BTBT Analysis:
        </strong>

        <br>

        ${aiRead}

      </div>

    `;


    summaryPanel.appendChild(
      nflSummary
    );

  }


  // ===================================================
  // GAME LOG TAB
  //
  // Pull the actual nfl_player_game_logs rows lazily only when
  // this player profile opens. This keeps /api/data lightweight.
  // ===================================================

  rowData._registerLog(signal=>loadNflGameLogForEdge({signal,onForm:rowData._form,onError:rowData._formError,
    player:
      rowData.Description || "",

    team:
      playerTeam,

    market,
    line,
    outcome,
    historical,
    sampleGames
  }));


  // ===================================================
  // MATCHUP TAB
  // ===================================================

  document
    .getElementById(
      "edgeMatchupTable"
    )
    .innerHTML = `

      <tr>
        <td>Player Team</td>
        <td>${playerTeam}</td>
      </tr>

      <tr>
        <td>Opponent</td>
        <td>${opponent}</td>
      </tr>

      <tr>
        <td>${offenseLabel}</td>
        <td>${ordinalRank(offenseRank)}</td>
      </tr>

      <tr>
        <td>${defenseLabel}</td>
        <td>${ordinalRank(defenseRank)}</td>
      </tr>

      <tr>
        <td>Matchup Adjustment</td>
        <td>
          ${
            matchupAdjustment !== null
              ? (
                  `${matchupAdjustment > 0 ? "+" : ""}` +
                  `${matchupAdjustment.toFixed(2)}%`
                )
              : "N/A"
          }
        </td>
      </tr>

    `;


  // ===================================================
  // MODEL TAB
  // ===================================================

  document
    .getElementById(
      "edgeDetailsTable"
    )
    .innerHTML = `

      <tr>
        <td>Projection Source</td>
        <td>
          ${rowData.BTBTProjectionSource || "N/A"}
        </td>
      </tr>

      <tr>
        <td>Historical Baseline</td>
        <td>${fmt(historical)}</td>
      </tr>

      <tr>
        <td>Raw Model Projection</td>
        <td>${fmt(modelProjection)}</td>
      </tr>

      <tr>
        <td>Final BTBT Projection</td>
        <td>${fmt(projection)}</td>
      </tr>

      <tr>
        <td>Sportsbook Consensus</td>
        <td>${fmt(consensus)}</td>
      </tr>
      <tr>
        <td>Sportsbooks Used</td>
        <td>
          ${sportsbookBookCount || "N/A"}
          of 7
        </td>
      </tr>

      <tr>
        <td>Market Median</td>
        <td>
          ${fmt(
            sportsbookMedian
          )}
        </td>
      </tr>

      <tr>
        <td>Book Range</td>
        <td>
          ${marketRangeText}
        </td>
      </tr>

      <tr>
        <td>Market Agreement</td>
        <td>
          <strong>
            ${marketAgreementIcon}
            ${marketAgreement}
          </strong>
        </td>
        </tr>
      <tr>
        <td>Consensus Model Over %</td>
        <td>
          ${fmtPct(
            rowData.BTBTConsensusOverProbability
          )}
        </td>
      </tr>

      <tr>
        <td>Confidence</td>
        <td>${confidence}</td>
      </tr>

      <tr>
        <td>Sample Games</td>
        <td>
          ${
            sampleGames !== null
              ? fmt(sampleGames, 0)
              : "N/A"
          }
        </td>
      </tr>

      <tr>
        <td>Roster Status</td>
        <td>${rosterStatus}</td>
      </tr>

      <tr>
        <td>Recommendation Eligible</td>
        <td>
          ${eligible ? "YES" : "NO"}
        </td>
      </tr>

    `;


  console.log(
    "🏈 NFL AI profile rendered:",
    {
      player:
        rowData.Description,

      market:
        rowData.Market,

      projection:
        rowData.BTBTProjection,

      primaryPlatform:
        primaryPlatform?.label,

      side:
        primarySide,

      probability:
        primaryProbability,

      confidence:
        confidence
    }
  );

}

// ===================================================
// 🏀 NCAAB player box-score modal (CBBD -> cron -> Supabase -> API)
// ===================================================
async function loadNcaabEdgeProfile({rowData, player, market, line, outcome, playerTeam, teamA, teamB, signal}) {
  const chart = document.getElementById("edgeGameLogChart");
  const table = document.getElementById("edgeGameLogTable");
  const matchup = document.getElementById("edgeMatchupTable");
  const details = document.getElementById("edgeDetailsTable");
  const summary = document.getElementById("edgeKeyPoints");
  const flag = document.getElementById("edgeFlag");
  const escapeText = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  const fmt = (v) => v === null || v === undefined ? "N/A" : Number(v).toFixed(1);
  const reqId = (window._ncaabProfileRequestId || 0) + 1;
  window._ncaabProfileRequestId = reqId;
  try {
    const params = new URLSearchParams({player, market, limit:"10"});
    if (line !== "" && line !== null && line !== undefined) params.set("line", line);
    if (outcome) params.set("outcome", outcome);
    if (playerTeam) params.set("player_team", playerTeam);
    if (teamA) params.set("team_a", teamA);
    if (teamB) params.set("team_b", teamB);
    const response = await fetch(`${window.API_BASE}/api/ncaab/player-profile?${params.toString()}`,{signal});
    if (!response.ok) throw new Error(`Player details unavailable (${response.status})`);
    const data = await response.json();
    if (window._ncaabProfileRequestId !== reqId || signal?.aborted) return;
    rowData._form(data?.available?data.game_log:[],data?.previous_season?'Previous season':'');
    if (!data?.available || !Array.isArray(data.game_log) || !data.game_log.length) {
      flag.textContent = "🏀 NCAAB player history pending";
      summary.innerHTML = `<li>${escapeText(data.message || "No matching completed game logs have been imported for this player and team yet.")}</li>`;
      chart.innerHTML = "<p>No game log is available for this player yet.</p>";
      table.innerHTML = `<tr><td>Status</td><td>${escapeText(data.reason || "Not available")}</td></tr>`;
      matchup.innerHTML = "<tr><td>Data source</td><td>CollegeBasketballData</td></tr>";
      details.innerHTML = "<tr><td>Player model</td><td>Not calculated from missing game logs</td></tr>";
      return;
    }
    const isPrevious = data.previous_season === true;
    const seasonLabel = `${data.season - 1}–${String(data.season).slice(-2)}`;
    const side = String(outcome || "").toLowerCase();
    const lineN = Number(line);
    const validLine = line !== "" && line !== null && Number.isFinite(lineN);
    const games = data.game_log;
    const projection = data.projection || {};
    flag.textContent = isPrevious
      ? `🏀 ${seasonLabel} previous-season game logs (not current form)`
      : `🏀 ${seasonLabel} current-season game logs`;
    summary.innerHTML = `
      <div class="edge-summary-grid">
        <div class="edge-mini-card"><span>Last 5</span><strong>${escapeText(data.last5?.record || "N/A")}</strong><small>Avg ${fmt(data.last5?.average)}</small></div>
        <div class="edge-mini-card"><span>Last 10</span><strong>${escapeText(data.last10?.record || "N/A")}</strong><small>Avg ${fmt(data.last10?.average)}</small></div>
      </div>
      <div class="edge-summary-card">
        <h4>🏀 Recent player performance</h4>
        <div class="edge-line-row"><span>Player team</span><strong>${escapeText(data.team)}</strong></div>
        <div class="edge-line-row"><span>Stat market</span><strong>${escapeText(market.replaceAll("_", " "))}</strong></div>
        <div class="edge-line-row"><span>Sample</span><strong>${games.length} games (${escapeText(seasonLabel)})</strong></div>
        <div class="edge-line-row"><span>Last 10 hit rate</span><strong>${data.last10?.hit_rate == null ? "N/A" : `${fmt(data.last10.hit_rate)}%`}</strong></div>
      </div>
      <div class="edge-summary-card">
        <h4>🏀 BTBT experimental player estimate</h4>
        <div class="edge-line-row"><span>Estimated ${escapeText(market.replaceAll("_", " "))}</span><strong>${projection.available ? fmt(projection.value) : "N/A"}</strong></div>
        <div class="edge-line-row"><span>Data status</span><strong>${escapeText(projection.status_label || "Not enough history")}</strong></div>
        <div class="edge-ai-read">${escapeText(projection.explanation || projection.message || "Provisional baseline only")}</div>
      </div>
      <div class="edge-ai-read edge-ai-large">
        📊 <strong>Data read:</strong> Historical results are descriptive, not a model prediction.
        ${isPrevious ? "These stats are from last season and may not reflect the current roster or playing time." : "Early-season samples may be small."}
      </div>`;
    const maxVal = Math.max(...games.map(g => Number(g.value) || 0), validLine ? lineN : 0, 1);
    chart.innerHTML = games.map(g => {
      const val = Number(g.value) || 0;
      const hit = validLine && (side === "over" ? val > lineN : side === "under" ? val < lineN : false);
      const push = validLine && val === lineN;
      const suffix = (g.date || "").slice(5);
      return `<div class="edge-log-row"><span>${escapeText(suffix)}</span>
        <div class="edge-log-bar-track"><div class="edge-log-bar ${hit ? "hit" : "miss"}" style="width:${Math.max(5, Math.round(val / maxVal * 100))}%"></div></div>
        <strong>${val}${push ? " (P)" : ""}</strong></div>`;
    }).join("");
    table.innerHTML = `<tr><td>DFS line</td><td>${validLine ? lineN : "N/A"}</td></tr>
      <tr><td>Side</td><td>${escapeText(outcome)}</td></tr>
      <tr><td>Last 5</td><td>${escapeText(data.last5?.record || "N/A")}, avg ${fmt(data.last5?.average)}</td></tr>
      <tr><td>Last 10</td><td>${escapeText(data.last10?.record || "N/A")}, avg ${fmt(data.last10?.average)}</td></tr>
      <tr><td>Season sample</td><td>${games.length} games, avg ${fmt(data.season_sample?.average)}</td></tr>`;
    matchup.innerHTML = `<tr><td>Current team</td><td>${escapeText(data.team)}</td></tr>
      <tr><td>Selected matchup</td><td>${escapeText([teamA,teamB].filter(Boolean).join(" vs ") || "N/A")}</td></tr>
      <tr><td>Opponents in log</td><td>${escapeText(games.map(g => g.opponent).filter(Boolean).slice(0,5).join(", ") || "N/A")}</td></tr>`;
    details.innerHTML = `<tr><td>Source</td><td>CollegeBasketballData (Supabase cache)</td></tr>
      <tr><td>Season</td><td>${escapeText(seasonLabel)}</td></tr>
      <tr><td>Statistic</td><td>${escapeText(market.replaceAll("_", " "))}</td></tr>
      <tr><td>BTBT statistical estimate</td><td>${projection.available ? `${fmt(projection.value)} (${escapeText(projection.status_label)})` : escapeText(projection.message || "Not available")}</td></tr>
      <tr><td>Sample</td><td>${games.length} games</td></tr>`;
  } catch (err) {
    if (window._ncaabProfileRequestId !== reqId || signal?.aborted) return;
    rowData._formError();
    console.warn("NCAAB player profile:", err);
    flag.textContent = "🏀 Player details temporarily unavailable";
    summary.innerHTML = "<li>Couldn't retrieve cached player statistics. Existing props remain available.</li>";
    chart.innerHTML = "<p>Game log unavailable.</p>";
    table.innerHTML = "<tr><td>Status</td><td>Unavailable</td></tr>";
    matchup.innerHTML = "<tr><td>Status</td><td>Unavailable</td></tr>";
    details.innerHTML = "<tr><td>Status</td><td>Unavailable</td></tr>";
  }
}

async function openEdgeProfile(
  rowData,
  options = {}
) {

  const selectedSport=options.sport;
  const modal =
    document.getElementById(
      "edgeProfileModal"
    );

  const isNCAAF =
    selectedSport ===
    "americanfootball_ncaaf";

  const isNFL =
    selectedSport ===
    "americanfootball_nfl";

  const isNCAAB =
    selectedSport === "basketball_ncaab";

  // ===================================================
  // 🧹 CLEAR SPORT-SPECIFIC PROFILE CONTENT
  //
  // NFL adds a custom summary section dynamically.
  // Remove any previous NFL summary before rendering
  // MLB, NCAAF, or another NFL player.
  // ===================================================

  const summaryPanel =
    document.getElementById(
      "reportSummary"
    );


  summaryPanel
    ?.querySelectorAll(
      ".nfl-edge-summary"
    )
    .forEach(
      element =>
        element.remove()
    );

const eventName = rowData.Event || "";
const [teamA, teamB] = extractTeams(eventName);
const homeTeam = rowData.home_team || rowData.HomeTeam || "";
const awayTeam = rowData.away_team || rowData.AwayTeam || "";
const playerTeam =
  rowData.BTBTPlayerTeam ||
  rowData.Team ||
  rowData.team ||
  rowData.PlayerTeam ||
  rowData.player_team ||
  "";

const matchupOpponent =
  playerTeam && teamA && teamB
    ? playerTeam === teamA
      ? teamB
      : playerTeam === teamB
      ? teamA
      : ""
    : "";
const teamALogo = teamA ? getTeamLogoUrl(teamA) : null;
const teamBLogo = teamB ? getTeamLogoUrl(teamB) : null;

let logoWrap = modal.querySelector(".edge-team-logos");

// create once
if (!logoWrap) {
  const oldImg = modal.querySelector("img");

  logoWrap = document.createElement("div");
  logoWrap.className = "edge-team-logos";

  if (oldImg) {
    oldImg.replaceWith(logoWrap);
  }
}

// clear old logos every click
logoWrap.innerHTML = `
  ${
    teamALogo
      ? `<img src="${teamALogo}" alt="${teamA} logo" class="edge-team-logo">`
      : ""
  }
  ${
    teamBLogo
      ? `<img src="${teamBLogo}" alt="${teamB} logo" class="edge-team-logo">`
      : ""
  }
`;

  const player = rowData.Description || "";
  const market = rowData.Market || "";

  const prettyMarket = market
  .replace("pitcher_", "")
  .replace("batter_", "")
  .replace("player_", "")
  .replaceAll("_", " ")
  .replace(/\b\w/g, c => c.toUpperCase());

  const line=rowData._reportLine;
  const outcomeRaw =
    rowData.BestNoVigSide ||
    rowData.bestNoVigSide ||
    rowData.Outcome ||
    "";

  const outcome = outcomeRaw
    ? outcomeRaw.charAt(0).toUpperCase() +
      outcomeRaw.slice(1).toLowerCase()
    : "";

  document.getElementById("edgePlayerName").textContent = player;

  document.getElementById("edgeMarketLine").textContent =
  `${prettyMarket} • ${outcome} ${line}`;

  document
  .getElementById(
    "edgeFlag"
  )
  .textContent =
    isNFL
      ? "Loading NFL BTBT AI profile..."
      : isNCAAF
      ? "Loading NCAAF AI profile..."
      : isNCAAB
      ? "Loading college basketball player stats..."
      : "Loading MLB profile...";

  document.getElementById("edgeKeyPoints").innerHTML = `
    <li>Loading edge report...</li>
  `;

  document.getElementById("edgeBarGraph")?.replaceChildren();
  document.getElementById("edgeGameLogChart").innerHTML = "";

  document.getElementById("edgeGameLogTable").innerHTML = `
    <tr>
      <td>Loading...</td>
      <td>Please wait</td>
    </tr>
  `;

  document.getElementById("edgeMatchupTable").innerHTML = `
    <tr>
      <td>Loading...</td>
      <td>Please wait</td>
    </tr>
  `;

  document.getElementById("edgeDetailsTable").innerHTML = `
    <tr>
      <td>Loading...</td>
      <td>Please wait</td>
    </tr>
  `;

  modal.classList.remove(
  "hidden"
);


// ===================================================
// 🏀 NCAAB: lightweight, cached box scores; no live CBBD API calls.
// ===================================================
if (isNCAAB) {
  await loadNcaabEdgeProfile({
    rowData, player, market, line, outcome,
    playerTeam, teamA, teamB, signal:options.signal
  });
  return;
}

// ===================================================
// 🏈 NFL
//
// All NFL BTBT model fields already exist on rowData.
// Do NOT make another profile API request.
// ===================================================

if (isNFL) {

  renderNflEdgeProfile({
    rowData,
    line,
    outcome,
    prettyMarket
  });

  return;
}


try {

    const params = new URLSearchParams();

    params.append("player", player);
    params.append("market", market);

    if (line !== "") params.append("line", line);
    if (outcome !== "") params.append("outcome", outcome);
    
    if (teamA) params.append("team_a", teamA);
    if (teamB) params.append("team_b", teamB);
    if (homeTeam) params.append("home_team", homeTeam);
    if (awayTeam) params.append("away_team", awayTeam);

    // Needed so the backend can identify which game team is the opponent.
    if (playerTeam) params.append("player_team", playerTeam);

    if (isNCAAF) {
      const fairProb = Number(
        rowData.NoVigWinProb ??
        rowData.NoVigProb ??
        rowData._canonicalNoVig?.probability
      );

      const booksUsed = Number(
        rowData._canonicalNoVig?.booksUsed ??
        rowData.NoVigBooksUsed ??
        0
      );

      if (Number.isFinite(fairProb) && fairProb > 0 && fairProb < 100) {
        params.append("no_vig", fairProb);
      }

      if (Number.isFinite(booksUsed) && booksUsed > 0) {
        params.append("books_used", booksUsed);
      }
    }

    const profilePath = isNCAAF
      ? "/api/ncaaf/player-profile"
      : "/api/mlb/player-profile";

    const res = await fetch(
      `${window.API_BASE}${profilePath}?${params.toString()}`,{signal:options.signal}
    );

    if (!res.ok) {
      throw new Error(`${isNCAAF ? "NCAAF" : "MLB"} profile failed: ${res.status}`);
    }

    const profile = await res.json();
    if(options.signal.aborted)return;
    rowData._form(profile.game_log);



    const modelWin =
      Number(profile.projected_win_rate || 0);

    const noVig =
      Number(rowData.NoVigWinProb ?? rowData.NoVigProb ?? 0);

    const vegasWin = noVig;

    console.log(
      "MODAL DEBUG",
      rowData.Description,
      rowData.Market,
      "Clicked:", rowData.Outcome,
      "Best:", rowData.BestNoVigSide,
      "NoVigWinProb:", rowData.NoVigWinProb,
      "NoVigProb:", rowData.NoVigProb,
      "Used:", noVig
    );

    const edgeBoost =
      modelWin && vegasWin
        ? modelWin - vegasWin
        : 0;

    const numericLine =
      Number(line || 0);

    const realGameLog =
      Array.isArray(profile.game_log)
        ? profile.game_log
        : [];

    const latestGame =
      realGameLog.length ? realGameLog[0] : null;




// ===================================================
// 📝 Summary Tab — Line Shopping + AI Read
// ===================================================
const ppLine = rowData.PrizePickPoint ?? rowData.PrizePicksPoint ?? null;
const udLine = rowData.UnderdogPoint ?? null;
const dabbleLine = rowData.DabblePoint ?? null;
const vegasLine = rowData.ConsensusPoint ?? null;

const matchup = profile.matchup || {};

const bestSide =
  rowData.BestNoVigSide ||
  rowData.bestNoVigSide ||
  "N/A";




const sideText =
  bestSide !== "N/A"
    ? `${bestSide} favored by Vegas`
    : "Best side unavailable";

const getPlatformBadge = (diff) => {
  const n = Number(diff);

  if (rowData._brainPlay) {
    return "🧠";
  }

  if (Number(rowData._fireLevel || 0) >= 1 && Number.isFinite(n) && Math.abs(n) >= 0.25) {
    return "🔥";
  }

  return "";
};

const ppBadge = getPlatformBadge(rowData.PrizePicksDifference);
const udBadge = getPlatformBadge(rowData.UnderdogDifference);
const dabbleBadge = getPlatformBadge(rowData.DabbleDifference);

const lineRows = [
  { label: `${ppBadge} PrizePicks`, value: ppLine },
  { label: `${udBadge} Underdog`, value: udLine },
  { label: `${dabbleBadge} Dabble`, value: dabbleLine },
  { label: "Vegas Consensus", value: vegasLine }
];

const availableLines = lineRows
  .filter(x => x.value !== null && x.value !== undefined && x.value !== "")
  .map(x => `
    <div class="edge-line-row">
      <span>${x.label}</span>
      <strong>${x.value}</strong>
    </div>
  `)
  .join("");



const dfsLines = [ppLine, udLine, dabbleLine]
  .filter(v => v !== null && v !== undefined && v !== "")
  .map(Number)
  .filter(Number.isFinite);

const bestDfsLine=Number(line);
const vegasNum = Number(vegasLine);

const bestSideLower =
  String(bestSide || "").toLowerCase();

const lineEdge =
  bestDfsLine !== null &&
  Number.isFinite(vegasNum) &&
  vegasNum > 0
    ? bestSideLower === "over"
      ? vegasNum - bestDfsLine
      : bestSideLower === "under"
      ? bestDfsLine - vegasNum
      : null
    : null;

if (isNCAAF) {
  renderNcaafEdgeProfile({
    rowData,
    profile,
    line,
    outcome,
    noVig,
    availableLines,
    lineEdge,
    bestSide,
    bestSideLower,
    numericLine
  });
  return;
}

// ===================================================
// 🧠 AI Verdict / Outlook
// ===================================================
const aiNotes = [];

const marketLower =
  String(market || "").toLowerCase();

const last10Rate =
  Number(profile.last10_hit_rate || 0);

const seasonRate =
  Number(profile.season_hit_rate || 0);

const sampleSize =
  Array.isArray(profile.game_log)
    ? profile.game_log.length
    : 0;

// Line edge
if (lineEdge !== null && lineEdge > 0) {
  aiNotes.push(
    `DFS line is ${lineEdge.toFixed(1)} pts better than Vegas for the ${bestSide}.`
  );
} else if (lineEdge !== null && lineEdge < 0) {
  aiNotes.push(
    `DFS line is ${Math.abs(lineEdge).toFixed(1)} pts worse than Vegas for the ${bestSide}.`
  );
}

// Recent form
if (last10Rate >= 70) {
  aiNotes.push("Recent form strongly supports this side.");
} else if (last10Rate >= 60) {
  aiNotes.push("Recent form leans positive.");
} else if (last10Rate <= 40 && sampleSize >= 5) {
  aiNotes.push("Recent form is weak for this side.");
}

// Season form
if (seasonRate >= 60) {
  aiNotes.push("Season-long results support the play.");
} else if (seasonRate <= 45 && sampleSize >= 8) {
  aiNotes.push("Season-long results are weak for this side.");
}

// Sample size
if (sampleSize > 0 && sampleSize < 5) {
  aiNotes.push("Small sample size — use caution.");
}

// Prop-specific matchup notes
if (marketLower.includes("strikeouts")) {

  if (matchup.k_rate_rank && matchup.k_rate_rank <= 10) {
    aiNotes.push("Opponent strikes out at a high rate.");
  } else if (matchup.k_rate_rank && matchup.k_rate_rank >= 24) {
    aiNotes.push("Opponent is difficult to strike out.");
  }

} else if (marketLower.includes("outs")) {

  if (matchup.runs_rank && matchup.runs_rank >= 24) {
    aiNotes.push("Opponent offense creates risk for pitcher outs.");
  } else if (matchup.runs_rank && matchup.runs_rank <= 10) {
    aiNotes.push("Opponent profile is favorable for pitching deeper into the game.");
  }

} else if (marketLower.includes("earned_runs")) {

  if (
    (matchup.ops_rank && matchup.ops_rank >= 24) ||
    (matchup.runs_rank && matchup.runs_rank >= 24)
  ) {
    aiNotes.push("Strong offense increases earned-run risk.");
  } else if (
    (matchup.ops_rank && matchup.ops_rank <= 10) ||
    (matchup.runs_rank && matchup.runs_rank <= 10)
  ) {
    aiNotes.push("Weak offense supports run prevention.");
  }


} else if (marketLower.includes("walks")) {

  const walkRate =
    Number(matchup.walk_rate || 0);

  if (walkRate >= 10) {
    aiNotes.push("Opponent walk rate increases walk risk.");
  } else if (walkRate > 0 && walkRate <= 7) {
    aiNotes.push("Opponent rarely walks, which supports the under.");
  }

}

const aiRead =
  aiNotes.length
    ? aiNotes.slice(0, 3).join(" ")
    : "Neutral supporting evidence.";
  

 // ===================================================
// 🏷 Banner / Edge Label
// ===================================================
let edgeSymbol = "⚪";
let edgeLabel = "No Clear Edge";

if (
  noVig >= 60 &&
  lineEdge !== null &&
  lineEdge > 0
) {
  edgeSymbol = "🔥";
  edgeLabel = "Strong Line Edge";

} else if (
  noVig >= 54 &&
  lineEdge !== null &&
  lineEdge > 0
) {
  edgeSymbol = "🧠";
  edgeLabel = "Value Lean";

} else if (noVig >= 54) {
  edgeSymbol = "📊";
  edgeLabel = "Vegas Lean";
}

document.getElementById("edgeFlag").textContent =
  `${edgeSymbol} ${edgeLabel}`;

   
document.getElementById("edgeKeyPoints").innerHTML = `
  <div class="edge-hero-read">

    <div class="edge-hero-main">
      <span class="edge-small-label">Best Side</span>
      <strong>${bestSide}</strong>
    </div>

    <div class="edge-side-pill ${bestSideLower}">
      ${bestSide} ${line}
    </div>

    <div class="edge-confidence">
      <div class="edge-confidence-top">
        <span>Fair Win Rate</span>
        <strong>${noVig.toFixed(1)}%</strong>
      </div>

      <div class="edge-confidence-track">
        <div
          class="edge-confidence-fill"
          style="width:${Math.min(noVig, 100)}%;"
        ></div>
      </div>
    </div>

  </div>

  <div class="edge-summary-card">

    <h4>📈 Line Shopping</h4>

    ${availableLines}

    <div class="edge-line-row edge-line-edge">
      <span>Line Edge</span>
      <strong>
        ${lineEdge !== null
          ? `${lineEdge > 0 ? "+" : ""}${lineEdge.toFixed(2)} pts`
          : "N/A"}
      </strong>
    </div>

  </div>

  <div class="edge-summary-grid">

    <div class="edge-mini-card">
      <span>Last 10</span>
      <strong>${profile.last10_record || "N/A"}</strong>
      <small>Avg ${profile.last10_avg ?? "N/A"}</small>
    </div>

    <div class="edge-mini-card">
      <span>Season</span>
      <strong>${profile.season_record || "N/A"}</strong>
      <small>Avg ${profile.season_avg ?? "N/A"}</small>
    </div>

  </div>

  <div class="edge-summary-card">

    <h4>⚔️ Matchup</h4>

    <div class="edge-line-row">
      <span>Opponent</span>
      <strong>${matchup.opponent || "N/A"}</strong>
    </div>

    <div class="edge-line-row">
  <span>
    ${
      marketLower.includes("outs")
        ? "Run Environment"
        : marketLower.includes("earned_runs")
        ? "Offensive Profile"
        : marketLower.includes("walks")
        ? "Walk Profile"
        : "Strikeout Profile"
    }
  </span>

  <strong>
    ${
      marketLower.includes("outs")
  ? matchup.runs_rank
    ? matchup.runs_rank >= 24
      ? `#${matchup.runs_rank} High-Scoring`
      : matchup.runs_rank <= 10
      ? `#${matchup.runs_rank} Low-Scoring`
      : `#${matchup.runs_rank} Average`
    : "N/A"

  : marketLower.includes("earned_runs")
  ? matchup.ops_rank
    ? matchup.ops_rank >= 24
      ? `#${matchup.ops_rank} Strong Offense`
      : matchup.ops_rank <= 10
      ? `#${matchup.ops_rank} Weak Offense`
      : `#${matchup.ops_rank} Average`
    : "N/A"

        : marketLower.includes("walks")
        ? matchup.walk_rate
          ? `${matchup.walk_rate}%`
          : "N/A"

        : matchup.k_rate_rank
        ? matchup.k_rate_rank <= 10
          ? `#${matchup.k_rate_rank} High-K`
          : matchup.k_rate_rank >= 24
          ? `#${matchup.k_rate_rank} Low-K`
          : `#${matchup.k_rate_rank} Average`
        : "N/A"
    }
  </strong>
</div>

  <div class="edge-ai-read edge-ai-large">
    🤖 <strong>AI Analysis:</strong><br>
    ${aiRead}
  </div>
`;

// ===================================================
// 📊 Game Log Tab
// ===================================================
const formatShortDate = (dateStr) => {
  if (!dateStr) return "";

  const d =
    new Date(dateStr + "T00:00:00");

  return d.toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric"
    }
  );
};

const gameLogValues =
  realGameLog.map((g, index) => ({
    game: g.date
      ? formatShortDate(g.date)
      : `G${index + 1}`,

    opponent: g.opponent || "",

    homeAway: g.home_away || "",

    value: Number(g.value || 0)
  }));

document.getElementById("edgeGameLogChart").innerHTML =
  gameLogValues.length
    ? gameLogValues.map(g => {

        const barWidth =
          Math.min(g.value * 10, 100);

        const isUnder =
          String(outcome).toLowerCase() === "under";

        const isHit =
          isUnder
            ? g.value < numericLine
            : g.value > numericLine;

        const hitClass =
          isHit ? "hit" : "miss";

        return `
          <div class="edge-log-row">
            <span>${g.game}</span>

            <div class="edge-log-bar-track">
              <div
                class="edge-log-bar ${hitClass}"
                style="width:${barWidth}%"
              ></div>
            </div>

            <strong>${g.value}</strong>
          </div>
        `;
      }).join("")
    : `<p>No game log found yet.</p>`;

document.getElementById("edgeGameLogTable").innerHTML = `
  <tr>
    <td>Line</td>
    <td>${numericLine || "N/A"}</td>
  </tr>

  <tr>
    <td>Last 10 Hit Rate</td>
    <td>${profile.last10_record || "N/A"}</td>
  </tr>

  <tr>
    <td>Last 10 Average</td>
    <td>${profile.last10_avg ?? "N/A"}</td>
  </tr>

  <tr>
    <td>Season Hit Rate</td>
    <td>${profile.season_record || "N/A"}</td>
  </tr>

  <tr>
    <td>Season Average</td>
    <td>${profile.season_avg ?? "N/A"}</td>
  </tr>
`;

// ===================================================
// ⚾ Matchup Tab
// ===================================================
// ===================================================
// ⚾ Matchup Tab

const rankTierText = (rank, highLabel, lowLabel) => {
  const r = Number(rank);

  if (!Number.isFinite(r)) return "N/A";

  const fromTop =
    31 - r;

  if (r >= 26) {
    return `Top ${fromTop} ${highLabel}`;
  }

  if (r <= 5) {
    return `Bottom ${r} ${lowLabel}`;
  }

  if (r >= 21) {
    return `Above Avg ${highLabel}`;
  }

  if (r <= 10) {
    return `Below Avg ${lowLabel}`;
  }

  return "League Avg";
};
const kProfileText =
  matchup.k_rate_rank
    ? matchup.k_rate_rank <= 10
      ? `#${matchup.k_rate_rank} high-K team`
      : matchup.k_rate_rank >= 24
      ? `#${matchup.k_rate_rank} low-K team`
      : `#${matchup.k_rate_rank} average K team`
    : "N/A";

const opsProfileText =
  matchup.ops_rank
    ? rankTierText(
        matchup.ops_rank,
        "OPS Offense",
        "OPS Offense"
      )
    : "N/A";



const runsProfileText =
  matchup.runs_rank
    ? rankTierText(
        matchup.runs_rank,
        "Scoring Offense",
        "Scoring Offense"
      )
    : "N/A";

let matchupGrade = "Neutral Matchup";

if (marketLower.includes("strikeouts")) {
  matchupGrade =
    matchup.k_rate_rank <= 10
      ? "🔥 Favorable Strikeout Matchup"
      : matchup.k_rate_rank >= 24
      ? "⚠️ Tough Strikeout Matchup"
      : "➖ Neutral Strikeout Matchup";
} else if (marketLower.includes("outs")) {
  matchupGrade =
    matchup.runs_rank >= 24
      ? "⚠️ Tough Pitching Environment"
      : matchup.runs_rank <= 10
      ? "🔥 Favorable To Pitch Deep"
      : "➖ Neutral Pitching Environment";
} else if (marketLower.includes("earned_runs")) {
  matchupGrade =
    matchup.ops_rank >= 24 || matchup.runs_rank >= 24
      ? "⚠️ Run Risk Matchup"
      : matchup.ops_rank <= 10 || matchup.runs_rank <= 10
      ? "🔥 Run Prevention Matchup"
      : "➖ Neutral Run Matchup";

} else if (marketLower.includes("walks")) {
  matchupGrade =
    Number(matchup.walk_rate || 0) >= 10
      ? "⚠️ High Walk Opponent"
      : Number(matchup.walk_rate || 0) > 0 &&
        Number(matchup.walk_rate || 0) <= 7
      ? "🔥 Low Walk Opponent"
      : "➖ Neutral Walk Matchup";
}

document.getElementById("edgeMatchupTable").innerHTML = `
  <tr>
    <td>Opponent</td>
    <td>${matchup.opponent || "N/A"}</td>
  </tr>

  <tr>
    <td>Matchup Grade</td>
    <td>${matchupGrade}</td>
  </tr>

  <tr>
    <td>K Profile</td>
    <td>${matchup.strikeout_rate || "N/A"}% (${kProfileText})</td>
  </tr>

  <tr>
    <td>OPS</td>
    <td>${matchup.ops || "N/A"} (${opsProfileText})</td>
  </tr>

  <tr>
    <td>Runs/Game</td>
    <td>${matchup.runs_per_game || "N/A"} (${runsProfileText})</td>
  </tr>
`;
// ===================================================
// 🧠 Model Tab — Evidence Only
// ===================================================
document.getElementById("edgeDetailsTable").innerHTML = `
  <tr>
    <td>Last 10 Average</td>
    <td>${profile.last10_avg ?? "N/A"}</td>
  </tr>

  <tr>
    <td>Last 10 Hit Rate</td>
    <td>${profile.last10_record || "N/A"}</td>
  </tr>

  <tr>
    <td>Season Average</td>
    <td>${profile.season_avg ?? "N/A"}</td>
  </tr>

  <tr>
    <td>Season Hit Rate</td>
    <td>${profile.season_record || "N/A"}</td>
  </tr>

  <tr>
    <td>Sample Size</td>
    <td>${profile.game_log?.length || "N/A"}</td>
  </tr>
`;

  } catch (err) {

    if(!options.signal.aborted)throw err;
  }
}
// ===================================================
// 📅 MAIN PROPS — DEFAULT DATE TO CENTRAL TIME
// ===================================================
window.addEventListener("load", () => {

  const input =
    document.getElementById("dateInput");

  if (!input) return;

  const parts =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone: "America/Chicago",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }
    ).formatToParts(new Date());

  const getPart = (type) =>
    parts.find(p => p.type === type)?.value;

  const centralToday =
    `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

  input.value = centralToday;

  console.log(
    "📅 Main props default date (Central):",
    centralToday
  );

});
;
/* BTBT Phase 2: Quick Picks and tracker. */
(function(root){
'use strict';
const fields={prizepicks:['PrizePickPoint','BTBTPrizePicks'],underdog:['UnderdogPoint','BTBTUnderdog'],dabble:['DabblePoint','BTBTDabble']};
const num=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const pct=v=>{const n=num(v);return n!==null&&n>0&&n<100?n:null;};
const norm=v=>String(v??'').trim().toLowerCase();
const age=(p,now)=>now-p.stamp;
function modelFor(r,col,line,side,sport=r.sport){
 const key=Object.keys(fields).find(k=>fields[k][0]===col);
 const projection=String(r.BTBTProjection??'').trim()===''?null:num(r.BTBTProjection);
 const missing={model:null,modelSide:'',opposite:null,projection,pass:false};
 if(sport==='basketball_nba')return {...missing,projection:null};
 if(!key || !['over','under'].includes(side))return missing;
 const prefix=fields[key][1];
 const target=num(r[col]??(key==='prizepicks'?r.PrizePicksPoint:null));
 const stated=num(r[prefix+'Line']);
 if([target,stated].some(v=>v!==null&&Math.abs(v-line)>.0001))return missing;
 const dir=norm(r[prefix+'Side']),prob=pct(r[prefix+'Probability']);
 missing.pass=dir==='pass'||norm(r[prefix+'Rating'])==='pass';
 if(['under','over'].includes(dir)&&prob!==null)
   return {...missing,modelSide:dir,model:dir===side?prob:null,opposite:dir!==side?prob:null};
 const over=pct(r[prefix+'OverProbability']);
 if(side==='over'&&over!==null)return {...missing,modelSide:side,model:over};
 const under=pct(r[prefix+'UnderProbability']);
 if(side==='under'&&under!==null)return {...missing,modelSide:side,model:under};
 // NFL service reports Over in percent. Complement only a matched half-point line, where a push is impossible.
 if(sport==='americanfootball_nfl'&&side==='under'&&dir==='pass'&&over!==null&&
    ['prizepicks','underdog'].includes(key)&&target===line&&Number.isFinite(line)&&line%1===0.5)
   return {...missing,modelSide:side,model:Number((100-over).toFixed(1))};
 return missing;
}
function modelText(p){
 if(p.model!==null)return p.side.toUpperCase()+' '+p.model.toFixed(1)+'%';
 if(p.opposite!=null)return p.modelSide.toUpperCase()+' '+p.opposite.toFixed(1)+'%';
 return '—';
}
const sourceRows=new WeakMap();
function candidates(rows,platform,events,now=Date.now()/1000, research=false,sport,snapshot=false){
 const f=fields[platform];if(!f)return [];
 const times=new Map((events||[]).map(e=>[String(e.id),Date.parse(e.commence_time)/1000]));
 const unique=new Map();
 for(const r of rows||[]){
  if(['goblin','demon'].includes(norm(r._platformSignals?.[f[0]]?.prizePicksVariant))||r.CurveOnly===true||r.IsAlternateMarket===true||r.PrizePicksIsAlternate===true||['goblin','demon'].includes(norm(r.PrizePicksVariant))||(!snapshot&&r.OddsStale===true)||r.BTBTRecommendationEligible===false)continue;
  const s=r._platformSignals?.[f[0]], p=pct(s?.probability), line=num(s?.dfsLine), vegas=num(s?.marketLine), stamp=num(r.OddsFetchedAt), side=norm(s?.bestSide), eventId=String(r.event_id??''), start=times.get(eventId);
  if(!s||s.available!==true||s.platformSideIsAvailable===false||s.sideUnavailable===true||!p||p<(research?50:52)||line===null||vegas===null||line<=0||vegas<=0||!['over','under'].includes(side)||!Number.isInteger(num(s.booksUsed))||num(s.booksUsed)<2||(!snapshot&&(!stamp||stamp>now+5||now-stamp>=60))||!eventId||!Number.isFinite(start)||start<=now||!r.Event||!r.Description||!r.Market)continue;
  const edge=side==='over'?vegas-line:line-vegas;
  if(edge < -0.001&&!research)continue;
  // Existing BTBT +EV filter is a line/probability score, not actual entry EV.
  const score=Math.max(0,edge)/vegas+(p/100-.5)*.6;
  const value= edge>0.001&&score>=.02;
  const estimate=modelFor(r,f[0],line,side,sport);
  const key=JSON.stringify([eventId,norm(r.Description),norm(r.Market),side,line]);
  const item={key,eventId,event:String(r.Event),player:String(r.Description),market:String(r.Market),side,line,vegas,p,...estimate,books:Number(s.booksUsed),ev:num(s.payoutEV),brain:s.brain===true,ben:edge>=-.001&&p>=52&&(s.brain===true||num(s.payoutEV)>=0.03),score,value,stamp,start,platform,edge,qualifies:edge>=-0.001&&p>=52,team:String(r.BTBTPlayerTeam||r.Team||r.team||r.PlayerTeam||r.player_team||""),home:String(r.home_team||r.HomeTeam||""),away:String(r.away_team||r.AwayTeam||"")};
  sourceRows.set(item,r);const old=unique.get(key);if(!old||item.books>old.books||(item.books===old.books&&item.stamp>old.stamp))unique.set(key,item);
 }
 return [...unique.values()].sort((a,b)=>b.p-a.p||b.score-a.score||a.key.localeCompare(b.key));
}
function fresh(p,now=Date.now()/1000){return age(p,now)<60&&p.start>now&&age(p,now)>=-5;}
function compatible(p,others,sameGame=false){return !others.some(q=>(!sameGame&&q.eventId===p.eventId)||norm(q.player)===norm(p.player));}
function defaults(pool,n,sameGame=false){const result=[];for(const p of pool){if(compatible(p,result,sameGame))result.push(p);if(result.length===n)break;}return result;}
function calc(picks,m){if(!picks.length||new Set(picks.map(x=>x.eventId).filter(Boolean)).size!==picks.filter(x=>x.eventId).length)return null;const p=picks.reduce((v,x)=>v*x.p/100,1);return {p, fair:1/p, american:p<=.5?Math.round(100*(1-p)/p):-Math.round(100*p/(1-p)),ev:Number.isFinite(m)&&m>1?p*m-1:null};}
function gamePool(rows,platform,events,eventId,now=Date.now()/1000){return candidates(rows,platform,events,now,true).filter(p=>p.eventId===eventId);}
function gameDefaults(pool,n,min=52){const eligible=pool.filter(p=>p.edge>=-0.001);return defaults([...eligible.filter(p=>p.p>=min),...eligible.filter(p=>p.p<min)],n,true);}
function summarize(log,line,side){const values=(Array.isArray(log)?log:[]).map(g=>({value:num(g.value),label:g.date||[g.season,g.week?'W'+g.week:''].filter(Boolean).join(' '),opponent:g.opponent||''})).filter(g=>g.value!==null).slice(0,10);const outcomes=values.map(g=>({...g,result:g.value===line?'push':(side==='over'?g.value>line:g.value<line)?'hit':'miss'}));const wins=outcomes.filter(g=>g.result==='hit').length,pushes=outcomes.filter(g=>g.result==='push').length,losses=outcomes.length-wins-pushes;return {games:outcomes,wins,losses,pushes,rate:wins+losses?100*wins/(wins+losses):null,average:values.length?values.reduce((a,g)=>a+g.value,0)/values.length:null};}
function grade(p){
 return p>=60?'A+':p>=57?'A':p>=54?'A−':p>=53?'B':p>=52?'B−':'C';
}
const api={recentForm,propTitle,grade,modelFor,modelText,candidates,defaults,compatible,calc,fresh,gamePool,gameDefaults,summarize};
if(typeof module==='object'&&module.exports){module.exports=api;return;}
if(!root.document)return;
const D=root.document,$=id=>D.getElementById(id);
const el=(tag,text='',cls='')=>{const x=D.createElement(tag);x.className=cls;x.textContent=text;return x};
const btn=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
const book=$('hubBook'),game=$('hubGame'),sort=$('hubSort'),body=$('hubBody'),msg=$('hubMessage'),menu=$('btMenu');
let view='picks',board=null,pool=[];
const fmt=x=>x.toFixed(1)+'%',market=p=>p.market.replace(/^(player|batter|pitcher)_/,'').replaceAll('_',' ');
const desc=p=>p.player+' · '+p.side.toUpperCase()+' '+p.line+' '+market(p);
const platformNames={prizepicks:'PrizePicks',underdog:'Underdog',dabble:'Dabble'};
function offer(r,k){
 const col=fields[k][0],s=r._platformSignals?.[col];
 const line=num(r[col]??(k==='prizepicks'?r.PrizePicksPoint:null)??s?.dfsLine);
 const matched=line!==null&&line===num(s?.dfsLine);
 const valid=matched&&s.available===true&&!s.sideUnavailable&&s.platformSideIsAvailable!==false;
 const model=fields[k][1];
 const modelLine=num(r[model+'Line']);
 const modelSide=modelLine===null||modelLine===line?norm(r[model+'Side']):'';
 const side=valid?norm(s.bestSide):modelSide;
 const p=valid&&['over','under'].includes(side)?pct(s.probability):null;
 return {col,line,side,p,s:valid?s:null};
}
// R46A · The Prop Report. Use an isolated snapshot of the open slip.
const snap46=new WeakMap();
function capture46(p,row,col){
 const m=modelFor(row,col,p.line,p.outcome,p.sport);
 const team=row.BTBTPlayerTeam||row.player_team||row.PlayerTeam||row.Team||row.team||'';
 snap46.set(p,{team,model:m.model,projection:m.projection});
 return p;
}
(function(){
 const dialog=$('bt46'),image=$('bt46image'),save=$('bt46download'),share=$('bt46share'),copy=$('bt46copy'),status=$('bt46status');
 const leagues={basketball_nba:'NBA',basketball_wnba:'WNBA',basketball_ncaab:'NCAAB',americanfootball_nfl:'NFL',americanfootball_ncaaf:'NCAAF',baseball_mlb:'MLB',icehockey_nhl:'NHL',mma_mixed_martial_arts:'MMA'};
 const league=p=>leagues[p.sport]||String(p.sport||'Sport').split('_').pop().toUpperCase();
 const stat=p=>({player_points_rebounds_assists:'PTS + REB + AST',player_points_rebounds:'PTS + REB',player_points_assists:'PTS + AST',player_rebounds_assists:'REB + AST',player_pass_rush_yds:'pass + rush yds',player_rush_reception_yds:'rush + rec yds',batter_hits_runs_rbis:'hits + runs + RBI'}[p.market]||String(propTitle(p.sport,p.market)).replace(/^Player /i,'').toLowerCase());
 const desc46=p=>p.outcome[0].toUpperCase()+p.outcome.slice(1)+' '+p.line+' '+stat(p);
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
 function date46(d){const f=day.formatToParts(d);return ['year','month','day'].map(type=>f.find(x=>x.type===type).value).join('-')}
 const deadline=(promise,ms)=>new Promise(resolve=>{
   const t=setTimeout(()=>resolve(null),ms);
   Promise.resolve(promise).then(v=>{clearTimeout(t);resolve(v)},()=>{clearTimeout(t);resolve(null)});
 });
 async function readHistory(p,token,signal){
   const params=new URLSearchParams({player:p.player,market:p.market});
   let path;
   switch(p.sport){
    case 'basketball_nba':
      path='/api/nba/player-history';
      if(Number.isFinite(p.start))params.set('before',new Date(p.start*1000).toISOString());
      break;
    case 'americanfootball_nfl':path='/api/nfl/advanced-history';break;
    case 'basketball_ncaab':
    case 'americanfootball_ncaaf':path='/api/college/research';params.set('sport',p.sport);break;
    case 'basketball_wnba':
    case 'baseball_mlb':
      path='/api/prop-report/history';params.set('sport',p.sport);
      params.set('before',Number.isFinite(p.start)?date46(new Date(p.start*1000)):p.game_date||date46(new Date()));break;
    default:return [];
   }
   if(!token)return [];
   const response=await fetch(root.API_BASE+path+'?'+params,{signal,headers:{Authorization:'Bearer '+token}});
   if(!response.ok)return [];
   const d=await response.json();
   let games=d.game_log;
   if(path==='/api/college/research'){
     const key=x=>norm(x).normalize('NFD').replace(/[^a-z0-9]/g,'');
     const ids=new Set();
     const labels=p.teams.map(key);
     for(const t of d.teams||[]){
       if([t.team,...(t.aliases||[])].some(n=>labels.includes(key(n))))ids.add(key(t.team));
     }
     games=(d.games||[]).filter(g=>ids.has(key(g.team))||labels.includes(key(g.team)));
     if(new Set(games.map(g=>g.id)).size!==1||new Set(games.map(g=>g.team)).size!==1)return [];
   }
   return (games||[]).slice(0,10).map(g=>num(g.value)).filter(Number.isFinite).reverse();
 }
 async function logo46(team){
   const url=getTeamLogoUrl(team);
   if(!url||!/^https:\/\//i.test(url))return null;
   const im=new Image();im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';im.src=url;
   await im.decode();
   return im.naturalWidth?im:null;
 }
 async function enrich(p,token,signal){
   const imgs=Promise.all(p.teams.slice(0,2).map(team=>deadline(logo46(team),1800)));
   const log=deadline(readHistory(p,token,signal),5600);
   if(p.sport==='basketball_nba'&&p.start>Date.now()/1000&&p.line>0&&!p.changed&&token){
     const q={player:p.player,market:p.market,line:p.line,event:p.event,start:new Date(p.start*1000).toISOString()};
     const r=await deadline(benEstimate(board||{},q),5600);
     if(r?.r27?.status==='ok'){
       p.model=num(r.r27[p.outcome]);p.projection=num(r.r27.projection);
     }
   }
   p.values=(await log)||[];
   p.images=(await imgs).filter(Boolean);
   return p;
 }
 function paint(picks,when,page,total){
   const n=picks.length,compact=n>3,step=compact?169:203;
   const H=900+Math.max(0,n*step-609);
   const canvas=D.createElement('canvas');canvas.width=1080;canvas.height=Math.round(H*1.5);
   const c=canvas.getContext('2d');c.scale(1.5,1.5);
   const mint='#76efc6',gray='#bed1ed',white='#ffffff',navy='#102549';
   function box(x,y,w,h,color,r=0){
     c.fillStyle=color;c.beginPath();
     if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
     c.fill();
   }
   function txt(x,y,val,size,color=white,bold=700,align='left',width=640){
     c.fillStyle=color;c.textAlign=align;
     const str=String(val);
     do{c.font=bold+' '+size+'px Arial, sans-serif';size--}while(size>15&&c.measureText(str).width>width);
     c.fillText(str,x,y,width);
   }
   const bg=c.createLinearGradient(0,0,720,H);bg.addColorStop(0,'#193d77');bg.addColorStop(.56,'#0c1e3c');bg.addColorStop(1,'#061427');box(0,0,720,H,bg);
   for(let i=0;i<3;i++)box(36+i*10,42-i*7,7,10+i*7,mint,2);
   txt(76,52,'Ben There Bet That!',23);
   const sports=[...new Set(picks.map(league))];
   txt(684,52,sports.join(' + '),20,mint,700,'right',340);
   box(36,73,648,1,'#45618b');
   txt(36,119,'The Prop Report',52,white,700,'left',460);
   txt(684,116,platformNames[picks[0].platform]||picks[0].platform,23,mint,700,'right',180);
   const stamp=when.toLocaleString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
   txt(38,151,n+' selection'+(n===1?'':'s')+(total>1?'   •   Page '+page+'/'+total:''),19,gray);
   txt(683,151,stamp+' CT',19,gray,500,'right',360);
   // R46A1 · independently color the two displayed estimates at the selected line.
   function color(v){
     if(v==null)return '#9db2ce';
     const shown=+v.toFixed(1);
     return shown>=55?'#62f2be':shown>=52?'#b5f3bf':shown>=48?white:'#ffac9c';
   }
   function graph(p,x,y,w,h){
     const a=p.values,lo=Math.min(0,p.line,...a),hi=Math.max(0,p.line,...a);
     const pos=v=>y-(v-lo)*h/Math.max(1,hi-lo);
     const gap=w/Math.max(a.length,6),size=n===1?19:16;
     c.font='700 '+size+'px Arial, sans-serif';
     const labels=!compact&&a.every(v=>c.measureText(String(v)).width<=gap-3);
     const bars=a.map((v,i)=>{
       const left=x+(w-a.length*gap)/2+i*gap;
       const hit=p.outcome==='over'?v>p.line:v<p.line;
       const top=Math.min(pos(v),pos(0)),height=Math.max(2,Math.abs(pos(0)-pos(v)));
       box(left+gap*.08,top,gap*.84,height,v===p.line?'#ffcc75':hit?mint:'#819bbc',3);
       return {v,center:left+gap/2,top};
     });
     c.save();c.strokeStyle='#fff';c.lineWidth=1.5;c.setLineDash([5,4]);c.beginPath();c.moveTo(x,pos(p.line));c.lineTo(x+w,pos(p.line));c.stroke();c.restore();
     if(labels)for(const b of bars){
       c.save();c.textAlign='center';c.lineWidth=3;c.lineJoin='round';c.strokeStyle='#16345d';
       c.strokeText(String(b.v),b.center,b.top-4);
       txt(b.center,b.top-4,b.v,size,white,700,'center',gap-2);c.restore();
     }
   }
   const extra=n<3?(609-step*n)/n:0;
   let missing=0,omitted=0,staleCount=0;
   const times=[],now=when.getTime()/1000;
   picks.forEach((p,i)=>{
     const y=166+i*(step+extra),h=step+extra-10;
     const a=p.values,hits=a.filter(v=>p.outcome==='over'?v>p.line:v<p.line).length,push=a.filter(v=>v===p.line).length;
     const live=!p.changed&&Number.isFinite(p.start)&&p.start>now;
     const quoted=live&&p.eventId&&Number.isFinite(p.stamp)&&p.stamp>0&&p.stamp<=now+5;
     const vegas=quoted?pct(p.p):null;
     const stale=vegas!=null&&(p.stale||now-p.stamp>=60);
     if(vegas!=null)times.push(p.stamp);else omitted++;
     if(stale)staleCount++;
     if(!a.length)missing++;
     const model=live&&Number.isFinite(p.model)&&p.model>=0&&p.model<=100?p.model:null;
     const projection=live&&Number.isFinite(p.projection)?Number(p.projection.toFixed(2)):null;
     const average=a.length?(a.reduce((s,v)=>s+v,0)/a.length).toFixed(1):null;
     box(36,y,648,h,'#16345d',18);
     const single=n===1,at=compact?24:26;
     const edge=single||!a.length?659:390;
     const icons=p.images;
     let titleX=55;
     if(icons.length===2){
       for(const im of icons){box(titleX,y+at-19,25,25,'#eff5ff',13);c.drawImage(im,titleX+2,y+at-17,21,21);titleX+=29}
     }
     const title=(sports.length===1?'':league(p)+' · ')+(p.event||league(p));
     const record=hits+' / '+a.length+' hits'+(push?' · '+push+'P':'');
     const topEnd=single||!a.length?663:push?488:532;
     txt(titleX,y+at,title,19,gray,600,'left',topEnd-titleX);
     txt(55,y+(compact?59:71),p.player,single?43:32,white,700,'left',edge-55);
     txt(55,y+(compact?91:109),desc46(p),single?32:26,mint,700,'left',edge-55);
     const lineY=y+h-(compact?56:65);
     if(a.length){
       if(single){
         txt(55,y+181,record,29);
         txt(661,y+181,'Last '+a.length+' games',22,gray,500,'right');
         graph(p,55,lineY-66,606,Math.max(100,lineY-310-y));
         txt(55,lineY-29,'Oldest',17,gray);txt(661,lineY-29,'Latest',17,gray,500,'right');
       }else{
         txt(662,y+at,record,21,white,700,'right',655-topEnd);
         graph(p,405,lineY-8,257,lineY-y-(compact?42:56));
       }
     }else if(single){
       txt(55,y+218,'Matchup',21,gray);
       txt(55,y+263,p.event,31,white,700,'left',592);
       txt(55,y+328,'Historical chart unavailable for this prop.',21,gray);
     }
     if(n===2)txt(55,y+154,p.game_date?'Game date · '+p.game_date:'',19,gray,500,'left',325);
     box(55,lineY,608,1,'#44638b');
     const fields=[['Ben’s Model',model],['Vegas no-vig'+(stale?'*':''),vegas],['Projection',projection],[a.length?'L'+a.length+' avg':'L10 avg',average]];
     fields.forEach(([label,v],j)=>{
       const x=[55,220,390,549][j];
       txt(x,lineY+(compact?21:23),label,18,j===1&&stale?'#ffda8a':gray,500,'left',j===3?114:150);
       txt(x,lineY+(compact?47:54),v==null?'—':j<2?fmt(v):v,j<2?28:24,v==null||j<2?color(v):white);
     });
   });
   const qtime=s=>new Date(s*1000).toLocaleString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
   const quote=times.length?(times.length===1||Math.min(...times)===Math.max(...times)?'Vegas odds ':'Oldest Vegas odds ')+qtime(Math.min(...times))+' CT':'Vegas odds unavailable';
   box(36,H-125,648,1,'#405575');
   txt(36,H-100,quote+(staleCount?'   •   * Stale odds. Refresh before use.':''),18,staleCount?'#ffda8a':gray,500,'left',648);
   txt(36,H-52,'BenThereBetThat.com',27,mint,700,'left',321);
   txt(684,H-65,'24-HOUR FREE TRIAL',21,white,700,'right',313);
   txt(684,H-42,'NO CREDIT CARD REQUIRED',16,mint,700,'right',313);
   txt(36,H-13,'Past results only. Mint = hit, blue = miss, gold = push. Verify lines.',17,gray,500,'left',648);
   return {canvas,missing,omitted,staleCount};
 }
 let active,blob,url,file,snapshot=[],page=0;
 function clean(){
   active?.abort();active=null;
   if(url)URL.revokeObjectURL(url);
   blob=url=file=null;
   image.removeAttribute('src');save.removeAttribute('href');
   for(const control of [image,share,copy,save,$('bt46prev'),$('bt46next')])control.hidden=true;
 }
 async function render46(index){
   clean();page=index;
   const job=active=new AbortController(),total=Math.ceil(snapshot.length/6);
   const part=snapshot.slice(index*6,index*6+6);
   status.textContent='Preparing '+part.length+' selection'+(part.length===1?'':'s')+'…';
   try{
     const token=await deadline((async()=> (await (root.supabaseClient||root.supabase).auth.getSession()).data?.session?.access_token)(),2200);
     if(job!==active)return;
     const picks=await Promise.all(part.map(p=>enrich({...p},token,job.signal)));
     if(job!==active)return;
     const when=new Date();
     const {canvas,missing,omitted,staleCount}=paint(picks,when,index+1,total);
     const png=await new Promise(done=>canvas.toBlob(done,'image/png'));
     if(job!==active)return;
     if(!png)throw Error('Cannot encode image');
     blob=png;url=URL.createObjectURL(blob);
     const name='The-Prop-Report-'+date46(when)+(total>1?'-'+(index+1):'')+'.png';
     image.alt=picks.map(p=>p.player+' '+desc46(p)).join(', ');
     image.src=url;image.hidden=false;save.href=url;save.download=name;save.hidden=false;
     if(typeof File==='function'&&navigator.share&&navigator.canShare){
       try{file=new File([png],name,{type:'image/png'});share.hidden=!navigator.canShare({files:[file]})}catch{}
     }
     copy.hidden=!(root.isSecureContext&&root.ClipboardItem&&navigator.clipboard?.write);
     $('bt46prev').hidden=index===0;$('bt46next').hidden=index===total-1;
     status.textContent=[total>1?'Page '+(index+1)+' of '+total+'. Save each page separately.':'',missing?'History unavailable for '+missing+' of '+part.length+'.':'',staleCount?'* Stale Vegas odds shown at the saved line. Refresh to update.':'',omitted?'Unverified Vegas estimates omitted.':'',!missing&&!omitted&&!staleCount?'Ready to share. Wager and payout are private.':''].filter(Boolean).join(' ');
     dialog.scrollTop=0;
   }catch(err){if(job===active)status.textContent='Could not create the PNG. Close and try again.'}
 }
 function open46(){
   const picks=[...root.pickTracker.selections.values()];
   if(!picks.length)return;
   if(!dialog.open)dialog.showModal();
   clean();
   if(picks.some(p=>!p.player||!p.market||!Number.isFinite(num(p.line))||!['over','under'].includes(norm(p.outcome))||p.platform!==picks[0].platform)){
    status.textContent='Choose player props with a line and side on one platform.';return;
   }
   snapshot=picks.map(p=>{
     const event=String(p.event||'').trim();
     return {player:String(p.player),sport:p.sport,platform:p.platform,event,teams:event.split(/\s+(?:vs\.?|@|at)\s+/i).filter(Boolean),
       line:num(p.line),market:p.market,outcome:norm(p.outcome),p:num(p.p),eventId:p.eventId,
       stamp:p.stamp,start:p.start,changed:p.changed,stale:p.stale,game_date:p.game_date,...snap46.get(p)};
   });
   render46(0);
 }
 $('bt46open').onclick=$('bt46review').onclick=open46;
 $('bt46prev').onclick=()=>render46(page-1);$('bt46next').onclick=()=>render46(page+1);
 $('bt46close').onclick=()=>dialog.close();
 dialog.onclose=()=>{if(!dialog.open){clean();snapshot=[]}};
 share.onclick=async()=>{
   if(!file)return;
   try{await navigator.share({files:[file],title:'The Prop Report'})}
   catch(e){if(e.name!=='AbortError')status.textContent='Use Save PNG to share this image.'}
 };
 copy.onclick=async()=>{
   if(!blob)return;
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);status.textContent='Image copied.'}
   catch{status.textContent='Clipboard access unavailable. Use Save PNG.'}
 };
})();

function trackerPick(r,k){
 const {line,side,p,s}=offer(r,k);
 if(line===null)return null;
 const offered=norm(k==='prizepicks'?r.PrizePicksOutcome:'');
 const fallback=['over','more'].includes(offered)?'over':['under','less'].includes(offered)?'under':'';
 const outcome=['over','under'].includes(side)?side:fallback;
 if(!['over','under'].includes(outcome))return null;
 const stamp=num(r.OddsFetchedAt);
 const eventId=String(r.event_id??'');
 const event=board?.starts.get(eventId)??Date.parse(r.commence_time)/1000;
 return capture46({sport:board?.sport||r.sport||(typeof selectedSport==='string'?selectedSport:''),game_date:board?.date||(typeof dateInput!=='undefined'?dateInput?.value:null),player:r.Description,event:r.Event,market:r.Market,platform:k,line,outcome,eventId,stamp,start:event,stale:r.OddsStale===true,p:s&&outcome===side?p:null},r,fields[k][0]);
}
function trackerStatus(p,now){
 if(p.changed)return 'Line or side changed';
 if(!pct(p.p))return 'No Vegas estimate for this line';
 if(Number.isFinite(p.start)&&p.start<=now)return 'Game started';
 if(p.stale)return 'Cached odds marked stale';
 if(!p.stamp||!Number.isFinite(p.stamp))return 'Odds time unknown';
 if(p.stamp>now+5)return 'Check device clock';
 if(now-p.stamp>=60)return 'Odds over 60s old';
 if(!p.eventId)return 'Game ID unknown';
 if(!Number.isFinite(p.start))return 'Game time unknown';
 return '';
}
function trackerEstimate(picks,now=Date.now()/1000){
 if(!picks.length)return '';
 const first=picks[0];
 if(picks.length===1){
   const state=trackerStatus(first,now);
   if(!pct(first.p))return state+' · % unavailable';
   if(!state)return 'Vegas win ≈ '+fmt(first.p);
   const suffix=state==='Game started'?'':' · Refresh data';
   return 'Last Vegas '+fmt(first.p)+' · '+state+suffix;
 }
 const sharedGame=new Set(picks.map(p=>p.eventId)).size!==picks.length;
 const states=picks.map(p=>trackerStatus(p,now));
 const reason=states.find(x=>x&&x!=='Odds over 60s old'&&x!=='Cached odds marked stale');
 if(reason)return reason+' · combined % unavailable · Review picks';
 if(new Set(picks.map(p=>norm(p.player))).size!==picks.length)return 'Repeated player · combined % unavailable';
 const estimate=picks.reduce((total,p)=>total*(p.p/100),1)*100;
 const display=estimate<0.01?'<0.01%':'≈ '+estimate.toFixed(2)+'%';
 return (states.some(Boolean)?'Last all-hit estimate '+display+' · Refresh odds':'All hit '+display)+(sharedGame?' · Same game · assumes independence, correlation ignored':' · assumes independence');
}
root.btTrackerPick=trackerPick;
root.btTrackerEstimate=trackerEstimate;
const trackerRows=new WeakMap();
root.btBindTrackerRow=(tr,r)=>{
 trackerRows.set(tr,r);
 syncRow(tr,r);
};
function syncRow(tr,r){
 const p=trackerPick(r,book.value);
 tr.dataset.pickKey=p?getPickTrackerKey(p):'';
 tr.classList.toggle('tracker-selected',!!p&&isPickSelected(p));
}
root.btSyncSelections=()=>{
 D.querySelectorAll('#hubBody .pickrow').forEach(row=>lineActions.get(row)?.());
 D.querySelectorAll('#results tr[data-pick-key]').forEach(tr=>{
 const r=trackerRows.get(tr);if(r)syncRow(tr,r);
 });
};
function refreshTrackerOdds(){
 const picks=root.pickTracker?.selections;
 if(!picks?.size)return;
 const platform=picks.values().next().value.platform;
 const updated=new Map(),seen=new Set();
 const identity=(id,market,player)=>JSON.stringify([id,market,player]);
 for(const row of board.rows){
   const id=String(row.event_id??'');
   seen.add(identity(id,row.Market,row.Description));
   const n=trackerPick(row,platform);
   if(!n)continue;
   const key=getPickTrackerKey(n);
   const prev=updated.get(key);
   if(!prev||(!prev.p&&n.p)||(n.p&&n.stamp>prev.stamp))updated.set(key,n);
 }
 for(const [key,p] of picks){
   if(p.sport!==board.sport||p.game_date!==board.date)continue;
   const n=updated.get(key);
   if(n&&n.eventId===p.eventId){
     Object.assign(p,{p:n.p,stamp:n.stamp,start:n.start,stale:n.stale,changed:false});
     snap46.set(p,snap46.get(n));
   }else if(p.eventId&&seen.has(identity(p.eventId,p.market,p.player))){
     p.p=null;p.changed=true;
   }
 }
 showTrackerEstimate();
}
function reviewSlip(){
 const dialog=$('manualSlip'),out=$('manualPicks');
 const picks=[...root.pickTracker.selections.values()];
 if(!picks.length){if(dialog.open)dialog.close();return}
 out.replaceChildren();
 for(const p of picks){
   const block=el('div','','manualLeg');
   const label=p.player+' · '+p.outcome.toUpperCase()+' '+p.line+' '+market(p);
   const remove=btn('Remove',()=>{togglePickTrackerSelection(p);reviewSlip()});
   remove.setAttribute('aria-label','Remove '+label);
   block.append(el('strong',label),el('small',p.event+' · '+platformNames[p.platform]),el('span',trackerEstimate([p])),remove);
   out.append(block);
 }
 $('manualTotal').textContent=trackerEstimate(picks);
 $('copyStatus').textContent='';
 if(!dialog.open)dialog.showModal();
}
$('copyManual').onclick=async()=>{
 const picks=[...root.pickTracker.selections.values()];
 if(!picks.length)return;
 const lines=[platformNames[picks[0].platform],...picks.map(p=>p.player+' · '+p.outcome.toUpperCase()+' '+p.line+' '+market(p)+' · '+p.event)];
 const text=lines.join('\n'),status=$('copyStatus');
 try{await navigator.clipboard.writeText(text);status.textContent=' Copied'}
 catch{const box=el('textarea');box.readOnly=true;box.value=text;status.replaceChildren(box);box.select()}
};
$('reviewPicks').onclick=reviewSlip;
$('manualClose').onclick=()=>$('manualSlip').close();
function showTrackerEstimate(){
 if(!root.pickTracker?.selections.size)return;
 const legs=[...root.pickTracker.selections.values()];
 const total=trackerEstimate(legs);
 if($('trackerEstimate').textContent!==total)$('trackerEstimate').textContent=total;
 if($('manualSlip').open){
   $('manualTotal').textContent=total;
   D.querySelectorAll('#manualPicks .manualLeg span').forEach((span,i)=>{if(legs[i])span.textContent=trackerEstimate([legs[i]])});
 }
}
let openQuote=null;
function notice(id,text){
 const box=$(id);
 if(box.textContent!==text)box.textContent=text;
 box.hidden=!text;
}
function updateAge(now=Date.now()/1000){
 let text='';
 if(board){
   const {oldest,unknown,stale,firstStart}=board;
   if(firstStart<=now)text='A game has started. These are pregame lines. Refresh to check availability.';
   else if(stale||now-oldest>=60)text='Odds may have changed. Showing the last update'+(Number.isFinite(oldest)?' from '+board.timeLabel:'')+'. Use Refresh Data to check again.';
   else if(unknown)text='Some odds have no verified update time. Refresh to check the latest lines.';
 }
 notice('oddsNotice',text);
 if(openQuote&&sheetDialog.open){
   const q=openQuote;
   const warning=q.start<=now?'Game started. Showing pregame data.':
    q.stale||!q.stamp||q.stamp>now+5||now-q.stamp>=60?'Odds may have changed. Refresh the board to check this line.':'';
   notice('sheetNotice',warning);
 }
}
function tickOdds(){updateAge();showTrackerEstimate();benAge(Date.now()/1000)}
setInterval(tickOdds,1000);
D.addEventListener('visibilitychange',()=>{if(!D.hidden)tickOdds()});
let reportRequest=null,returnCards=false;
function cancelReport(){
 reportRequest?.abort();reportRequest=null;
 root._ncaabProfileRequestId=(root._ncaabProfileRequestId||0)+1;
}
function recentForm(log,line,side){
 const clean=(Array.isArray(log)?log:[]).filter(g=>g&&typeof g.value!=='boolean'&&String(g.value??'').trim()!==''&&num(g.value)!==null);
 if(clean.every(g=>Number.isFinite(Date.parse(g.date))))clean.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 else if(clean.every(g=>num(g.season)!==null&&num(g.week)!==null))clean.sort((a,b)=>b.season-a.season||b.week-a.week);
 const form=summarize(clean,line,side);
 form.games.reverse();
 return form;
}
function propTitle(sport,key){
 const names={player_rush_yds:'Rushing yards',player_pass_yds:'Passing yards',player_reception_yds:'Receiving yards',player_points:'Points',player_rebounds:'Rebounds',player_assists:'Assists'};
 const label=names[key]||(typeof SPORT_MARKETS!=='undefined'&&SPORT_MARKETS[sport]?.[key]);
 return label||String(key||'Player prop').replace(/^(player|batter|pitcher)_/,'').replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
}
function prepareCard(row,k,sport,line,side,canReport){
 const title=propTitle(sport,row.Market);
 const league=String(sport).split('_').pop().toUpperCase();
 $('formLeague').textContent=[league,platformNames[k]].filter(Boolean).join('   /   ');
 const eventNode=$('formEvent');
 eventNode.textContent=row.Event||row.event_title||'';
 const teams=row.away_team&&row.home_team?[row.away_team,row.home_team]:String(row.Event||row.event_title||'').split(/\s+(?:vs\.?|@|at)\s+/i);
 const logos=el('div','','btMatchLogos');
 for(const team of teams){if(!team)continue;const url=getTeamLogoUrl(team);if(url&&/^https?:\/\//i.test(url)){const img=D.createElement('img');img.src=url;img.alt=team+' logo';img.onerror=()=>img.remove();logos.append(img)}}
 if(logos.childElementCount)eventNode.prepend(logos);
 $('formLine').textContent=line===null?'Line unavailable':(['over','under'].includes(side)?side[0].toUpperCase()+side.slice(1)+' ':'Line ')+line;
 $('formHits').textContent='';
 $('formPlot').replaceChildren();
 $('formCaption').textContent=canReport?'Loading recent games…':'';
 $('formCaption').hidden=!canReport;
 const tabs=$('formMarkets');
 tabs.replaceChildren();
 const choices=new Map();
 if(row.event_id&&row.Description)for(const r of board?.rows||[]){
   if(String(r.event_id)!==String(row.event_id)||norm(r.Description)!==norm(row.Description)||!r.Market||choices.has(r.Market))continue;
   if(r.CurveOnly||r.IsAlternateMarket||(k==='prizepicks'&&(r.PrizePicksIsAlternate||['goblin','demon'].includes(norm(r.PrizePicksVariant)))))continue;
   const next=offer(r,k);
   if(next.line===null||!['over','under'].includes(next.side))continue;
   choices.set(r.Market,r);
 }
 choices.set(row.Market,row);
 for(const [key,r] of choices){
   const b=btn(propTitle(sport,key),()=>{
    if(r===row)return;
    showDetail(r,returnCards);
    tabs.querySelector?.('[aria-pressed=true]')?.focus?.({preventScroll:true});
   });
   b.setAttribute('aria-pressed',String(r===row));
   tabs.append(b);
 }
 const active=tabs.querySelector?.('[aria-pressed=true]');
 tabs.scrollLeft=active?Math.max(0,active.offsetLeft-tabs.offsetLeft-8):0;
 $('formPlot').setAttribute('aria-label',title+' · '+$('formLine').textContent);
}
function drawForm(log,line,side,season=''){
 const form=recentForm(log,line,side),games=form.games;
 const plot=$('formPlot'),caption=$('formCaption');
 plot.replaceChildren();caption.hidden=false;
 if(!games.length){caption.textContent='No recorded games for this prop.';return}
 const hits=form.wins+' of '+games.length+' hits'+(form.pushes?' · '+form.pushes+' push'+(form.pushes===1?'':'es'):'');
 $('formHits').textContent=hits;
 const values=games.map(g=>g.value),min=Math.min(0,line,...values),max=Math.max(0,line,...values);
 const pos=v=>100*(v-min)/Math.max(1,max-min);
 const area=el('div','','formArea');
 const threshold=el('div','','formThreshold');
 threshold.style.bottom=pos(line)+'%';
 const base=pos(0);
 for(const g of games){
   const col=el('div','','formColumn '+g.result);
   const bar=el('div','','formBar'),label=el('b',String(g.value));
   const pct=pos(g.value);
   bar.style.bottom=Math.min(base,pct)+'%';
   bar.style.height=Math.abs(pct-base)+'%';
   label.style.bottom=Math.max(base,pct)+'%';
   const info=[g.label,g.opponent,g.value,g.result].filter(n=>n!==''&&n!=null).join(' · ');
   col.title=info;col.setAttribute('role','img');col.setAttribute('aria-label',info);
   col.append(bar,label);area.append(col);
 }
 area.append(threshold);
 const axis=el('div','','formAxis');
 axis.append(el('span',games.length>1?'Oldest':''),el('span','Last '+games.length+(games.length===1?' game':' games')+' · Avg '+Number(form.average.toFixed(1))),el('span','Latest'));
 plot.append(area,axis);
 caption.textContent=(season?season+' · ':'')+'Mint = hit · Slate = miss'+(form.pushes?' · Gold = push':'')+'. Dashed line = selected prop.';
}

// BTBT Ben NBA v1. Display only. Batch visible tiles, share requests per board.
const benBoards=new WeakMap();

// R46B. Limit concurrent requests and retry transient model reads only.
function lane46(limit){
 let active=0;
 const waiting=[];
 function next(){
  if(active>=limit||!waiting.length)return;
  active++;
  const {task,ok,fail}=waiting.shift();
  Promise.resolve().then(task).then(ok,fail).finally(()=>{active--;next()});
 }
 return task=>new Promise((ok,fail)=>{waiting.push({task,ok,fail});next()});
}
const nbaLane46=lane46(2),collegeLane46=lane46(2),profiles46=new WeakMap();
function check46(r){
 if(r.ok)return;
 const header=r.headers.get('Retry-After');
 const wait=header==null?0:/^\d+$/.test(header)?Number(header)*1000:Date.parse(header)-Date.now();
 throw Object.assign(Error('Model unavailable'),{retry46:[408,429,500,502,503,504].includes(r.status),wait});
}
async function read46(fn){
 try{return await fn()}
 catch(e){
  if(!(e.retry46||e.name==='TimeoutError'||e.name==='TypeError'||e.name==='AbortError')||e.wait>6000)throw e;
  await new Promise(done=>setTimeout(done,Math.max(e.wait||0,900+Math.random()*600)));
  return fn();
 }
}
const unavailable46=x=>!x||x.status==='Estimate unavailable'||x.r27_missing===true;
async function benFetch(items){
 return nbaLane46(async()=>{
  let retried=false;
  const out=await read46(async()=>{
   if(retried)return benRead35(items);
   try{return await benRead35(items)}catch(e){retried=true;throw e}
  });
  const ids=items.map((_,i)=>i).filter(i=>unavailable46(out[i]));
  if(ids.length&&!retried){
   await new Promise(done=>setTimeout(done,1100));
   try{
    const recovered=await benRead35(ids.map(i=>items[i]));
    ids.forEach((i,j)=>out[i]=recovered[j]);
   }catch{} // Retain successful estimates in this batch.
  }
  return out;
 });
}
async function college46(node,p){
 const b=board,bb=b.sport==='basketball_ncaab';
 const label=el('small','Ben’s Model','benName');
 const show=msg=>node.replaceChildren(label,el('span',msg,'unpriced'));
 show('Calculating…');
 const teams=p.event.split(/\s+(?:vs\.?|at|@)\s+/i);
 if(teams.length!==2||!teams.every(Boolean))return show('Check matchup');
 const params=new URLSearchParams({player:p.player,market:p.market,line:String(p.line),
  outcome:p.side==='over'?'Over':'Under',team_a:teams[0],team_b:teams[1]});
 if(p.team)params.set('player_team',p.team);
 if(bb)params.set('limit','10');
 else{
  if(p.home)params.set('home_team',p.home);
  if(p.away)params.set('away_team',p.away);
  params.set('no_vig',String(p.p));params.set('books_used',String(p.books));
 }
 const url=root.API_BASE+'/api/'+(bb?'ncaab':'ncaaf')+'/player-profile?'+params;
 let cache=profiles46.get(b);
 if(!cache){cache=new Map();profiles46.set(b,cache)}
 const key=p.eventId+'|'+url;
 let record=cache.get(key);
 if(!record||record.until<Date.now()){
  record={until:Date.now()+60000,job:collegeLane46(()=>read46(async()=>{
   if(b!==board||p.start<=Date.now()/1000)return null;
   const r=await fetch(url,{signal:AbortSignal.timeout(8500)});
   check46(r);
   const data=await r.json();
   if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid profile');
   return data;
  }))};
  cache.set(key,record);
 }
 try{
  const d=await record.job;
  if(board!==b||!node.isConnected)return;
  if(!d||p.start<=Date.now()/1000)return show('Pregame only');
  if(bb){
   if(!d.available)return show(({PLAYER_TEAM_NOT_CONFIRMED:'Team unconfirmed',MARKET_NOT_SUPPORTED:'Unsupported prop',NO_MATCHING_GAME_LOGS:'No game logs'})[d.reason]||'Limited history');
   const x=d.projection,v=num(x?.value);
   if(!x?.available||v===null)return show(x?.status_label||'Limited history');
   node.replaceChildren(label,el('span','Proj. '+v.toFixed(1),'benPick'),el('span','Experimental baseline','projection'));
  }else{
   if(d.model_status==='market_only'||d.identity?.match_confidence==='Unavailable')return show('Market only');
   const v=pct(d.projected_win_rate);
   if(!v||d.available===false||!(+d.season_games>0||+d.prior_2025_games>0||d.game_log?.length))return show('Limited history');
   node.replaceChildren(label,el('span',p.side.toUpperCase()+' '+fmt(v),'benPick'),el('span',d.market_available?'History + market':'History only','projection'));
  }
 }catch(e){
  if(cache.get(key)===record)cache.delete(key);
  if(board!==b||!node.isConnected)return;
  show('Estimate unavailable');
  const retry=el('button','Try again');retry.type='button';
  retry.onclick=e=>{e.preventDefault();e.stopPropagation();if(b===board)college46(node,p)};
  node.append(retry);
 }
}
async function benRead35(items){
 const client=root.supabaseClient||root.supabase;
 const session=(await client.auth.getSession())?.data?.session;
 if(!session?.access_token)throw Error('Session expired');
 const response=await fetch(root.API_BASE+'/api/nba/ben-v1',{
  method:'POST',signal:AbortSignal.timeout(8500),
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},
  body:JSON.stringify(items)
 });
 if(response.status===403)throw Object.assign(Error('NBA access not confirmed'),{retry46:true,wait:2100,access46:true});
 check46(response);
 const results=await response.json();
 if(!Array.isArray(results)||results.length!==items.length)throw Error('Unexpected NBA response');
 return results;
}
function benEstimate(b,q){
 let cache=benBoards.get(b);
 if(!cache){cache={entries:new Map(),pending:[]};benBoards.set(b,cache)}
 const key=JSON.stringify(q),prev=cache.entries.get(key);
 if(prev&&prev.until>Date.now())return prev.value;
 let resolve;
 const value=new Promise(r=>{resolve=r});
 cache.entries.set(key,{until:Date.now()+300000,value});
 cache.pending.push({q,key,resolve});
 if(cache.pending.length===1)queueMicrotask(()=>{
  const waiting=cache.pending.splice(0);
  while(waiting.length){
   const group=waiting.splice(0,10);
   benFetch(group.map(g=>g.q)).then(results=>group.forEach((g,i)=>{
     if(unavailable46(results[i])){cache.entries.delete(g.key);g.resolve({status:'Estimate unavailable'})}
     else g.resolve(results[i]);
   })).catch(e=>{
    group.forEach(g=>{cache.entries.delete(g.key);g.resolve({status:'Estimate unavailable',denied:!!e.access46})});
   });
  }
 });
 return value;
}
// BTBT-R28. Direction is based on the two sides at this platform's line.
function benDirection(m){
 const over=+m.over.toFixed(1),under=+m.under.toFixed(1);
 return over===under?'':over>under?'over':'under';
}
function benAgreement(m,p,now){
 if(p.start<=now)return ['neutral','Game started'];
 if(p.stale||!p.stamp||p.stamp>now+5||now-p.stamp>=60)return ['neutral','Refresh Vegas odds'];
 if(!['over','under'].includes(p.side)||!pct(p.p)||!(p.books>=2))return ['neutral','No comparison'];
 const vegas=+p.p.toFixed(1),fav=benDirection(m);
 if(!fav||vegas===50)return ['neutral','No clear lean'];
 const vside=vegas>50?p.side:(p.side==='over'?'under':'over');
 return fav===vside?['agree','Agrees with Vegas']:['split','Disagrees with Vegas'];
}
function benAge(now){
 if(board?.sport!=='basketball_nba')return;
 for(const chip of D.querySelectorAll('[data-ben-expiry]')){
  if(now>=Number(chip.dataset.benExpiry)){
   chip.textContent=now>=Number(chip.dataset.benTip)?'Game started':'Refresh Vegas odds';
   chip.className='benCompare neutral';
   delete chip.dataset.benExpiry;
  }
 }
}
async function benTile(node,p,detail=false){
 const b=board;
 if(b?.sport!=='basketball_nba')return;
 const label=el('small','Ben’s Model','benName');
 const show=text=>node.replaceChildren(label,el('span',text,'unpriced'));
 show('Calculating…');
 if(!Number.isFinite(p.start)||p.start<=Date.now()/1000)return show('Pregame only');
 if(!Number.isFinite(p.line)||p.line<=0)return show('No line');
 const q={player:p.player,market:p.market,line:p.line,event:p.event,start:new Date(p.start*1000).toISOString()};
 const result=await benEstimate(b,q);
 if(!node.isConnected||b!==board)return;
 if(p.start<=Date.now()/1000)return show('Pregame only');
 if(result?.status==='Estimate unavailable'){
   show(result.denied?'Check NBA access':'Estimate unavailable');
   const retry=el('button','Try again');
   retry.type='button';
   retry.style.cssText='min-height:44px;padding:8px;color:#17356c;background:white;border:1px solid #abbfdf;border-radius:8px';
   retry.onclick=e=>{e.preventDefault();e.stopPropagation();if(board===b)benTile(node,p,detail)};
   node.append(retry);return;
 }
 const m=result?.r27;
 if(m?.status!=='ok'||![m.over,m.under,m.projection].every(Number.isFinite)){
  return show(result?.status&&result.status!=='ok'?result.status:'Model unavailable');
 }
 const side=benDirection(m);
 const display=x=>x<0.1?'<0.1%':x>99.9?'>99.9%':fmt(x);
 const headline=side?side.toUpperCase()+' '+display(m[side]):'Even · '+display(m.over)+' each';
 const [state,caption]=benAgreement(m,p,Date.now()/1000);
 const chip=el('span',caption,'benCompare '+state);
 if(p.stamp){
   chip.dataset.benExpiry=String(Math.min(p.start,p.stamp+60));
   chip.dataset.benTip=String(p.start);
 }
 node.replaceChildren(label,el('span',headline,'benPick'),el('span','Proj. '+m.projection,'projection'),chip);
 if(Number.isInteger(p.line)&&Number.isFinite(m.push))node.append(el('small','Push '+fmt(m.push),'benNote'));
 if(detail){
  const signed=x=>(x>0?'+':'')+x+'%';
  const note=text=>node.append(el('small',text,'benNote'));
  if(side&&p.side&&side!==p.side)note('Listed side '+p.side.toUpperCase()+' '+display(m[p.side]));
  if(p.interpolated)note('Vegas estimate interpolated');
  note(m.minutes+' projected min · '+m.n+' games'+(m.b2b?' · Back-to-back':''));
  note('Team offense #'+m.off_rank+' · Opp. defense #'+m.def_rank+' of '+m.teams);
  note('Pace '+signed(m.pace_pct)+' · Matchup '+signed(m.def_pct));
  note('Last game '+m.last);
 }
}
function benDetails(row){
 if(board?.sport!=='basketball_nba')return;
 for(const parent of [$('quickStats'),$('sheetData')]){
  for(const node of parent.querySelectorAll('[data-ben-nba]')){
   const {line,side,p,s}=offer(row,node.dataset.benNba);
   if(line!==null)benTile(node,{player:row.Description,market:row.Market,event:row.Event,
      start:board.starts.get(String(row.event_id)),line,side,p,books:num(s?.booksUsed),
      stamp:num(row.OddsFetchedAt),stale:row.OddsStale===true,interpolated:s?.benInterpolated===true},true);
  }
 }
 $('quickStats').append(el('p','Ben’s Model assumes the player plays. Team ranks use up to 45 days. Check availability. Grades use Vegas.'));
}


async function fetch45c(sport,signal,row){
 const client=root.supabaseClient||root.supabase;
 const token=(await client.auth.getSession()).data?.session?.access_token;
 if(!token||signal.aborted)throw Error('Session required');
 const params=new URLSearchParams({sport});
 if(row){params.set('player',row.Description);params.set('market',row.Market)}
 const r=await fetch(root.API_BASE+'/api/college/research?'+params,{signal,headers:{Authorization:'Bearer '+token}});
 if(!r.ok)throw Error('Research '+r.status);
 return await r.json();
}
function compare45c(data,bb,a,b){
 const box=el('div','','match45c');
 const metrics=bb?[['Torvik','rank'],['Offense','off','ao'],['Defense','def','ad'],['Pace','pace','tempo']]:
 [['SP+','rank'],['SP+ offense','off'],['SP+ defense','def'],['Pass offense','passOff','passY'],['Pass defense','passDef','passA'],['Rush offense','rushOff','rushY'],['Rush defense','rushDef','rushA']];
 const tr=(x,y,z)=>{const row=el('div');for(const v of [x,y,z])row.append(el('span',v));box.append(row)};
 tr('Team',a.team,b.team);
 for(const [label,key,extra] of metrics){
   const show=t=>t[key]==null?'—':'#'+t[key]+(extra&&t[extra]!=null?' · '+Number(t[extra]).toFixed(1):'');
   tr(label,show(a),show(b));
 }
 box.append(el('small',(bb?'Adjusted points per 100 possessions and tempo. Faster teams rank higher for pace.':'Yards per game gained or allowed. SP+ ranks shown separately.')+' '+data.teams.length+' teams · '+data.ratings_day));
 return box;
}
for(const sport of ['basketball_ncaab','americanfootball_ncaaf']){
 const host=$(sport+'Markets');if(!host)continue;
 const bb=sport==='basketball_ncaab',drawer=el('details','','drawer45c'),body=el('div');
 drawer.append(el('summary','Compare college '+(bb?'basketball':'football')+' teams'),body);
 host.prepend(drawer);
 let request;
 drawer.ontoggle=async()=>{
  request?.abort();body.replaceChildren();if(!drawer.open)return;
  const active=request=new AbortController();
  const timer=setTimeout(()=>active.abort(),8000);
  body.textContent='Loading team ratings…';
  try{
   const data=await fetch45c(sport,active.signal);
   if(active!==request||!drawer.open)return;
   if(data.teams.length<2){body.textContent='A complete ratings update is unavailable.';return}
   const choices=el('div','','choices45c'),output=el('div');
   const pair=['Team 1','Team 2'].map(title=>{
    const s=el('select');s.setAttribute('aria-label',title);
    s.add(new Option(title,''));
    data.teams.forEach((t,i)=>s.add(new Option(t.team,String(i))));
    choices.append(s);return s;
   });
   choices.onchange=()=>{
    const [a,b]=pair.map(s=>data.teams[s.value]);
    output.replaceChildren();
    if(a&&b&&a!==b)output.append(compare45c(data,bb,a,b));
    else output.textContent='Choose two different teams.';
   };
   body.replaceChildren(choices,output);
   output.textContent='Compare ratings even when no props are listed.';
  }catch(e){if(active===request&&drawer.open)body.textContent='Ratings unavailable. Close and reopen to retry.'}
  finally{clearTimeout(timer)}
 };
}
let research45c;
function start45c(sport,row,line,side){
 if(!['basketball_ncaab','americanfootball_ncaaf'].includes(sport))return;
 research45c?.abort();
 const active=research45c=new AbortController();
 const card=el('div');card.id='research45c';
 const title=el('strong',sport==='americanfootball_ncaaf'?'College football research':'College basketball research');
 const msg=el('div','Loading matchup…');
 card.append(title,msg);$('formMarkets').after(card);
 const timer=setTimeout(()=>active.abort(),8000);
 if(!['over','under'].includes(side)||line===null)$('profileStatus').textContent='';
 fetch45c(sport,active.signal,line===null?null:row).then(data=>{
  if(active!==research45c||!card.isConnected||active.signal.aborted)return;
  college45c(data,sport,row,line,side,card,msg);
 }).catch(e=>{
  if(active!==research45c||!card.isConnected)return;
  msg.textContent=active.signal.aborted?'Research timed out.':e.message==='Research 404'?'Research endpoint missing. Check the R45C backend.':e.message==='Research 403'?'This sport requires access.':'Research unavailable. '+e.message;
  const retry=btn('Retry',()=>{card.remove();start45c(sport,row,line,side)});
  card.append(retry);
 }).finally(()=>clearTimeout(timer));
}
function college45c(data,sport,row,line,side,card,msg){
 const bb=sport==='basketball_ncaab';
 const key=x=>norm(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
 const aliases=new Map();
 for(const t of data.teams)for(const name of [t.team,...(t.aliases||[])]){
  const k=key(name);if(k)aliases.set(k,aliases.has(k)&&aliases.get(k)!==t?null:t);
 }
 function lookup(x){return aliases.get(key(x))}
 function same(a,b){return !!key(a)&&(key(a)===key(b)||!!lookup(a)&&lookup(a)===lookup(b))}
 const pair=row.away_team&&row.home_team?[row.away_team,row.home_team]:String(row.Event||row.event_title||'').split(/\s+(?:vs\.?|@|at)\s+/i);
 const explicit=row.BTBTPlayerTeam||row.Team||row.team||row.PlayerTeam||row.player_team;
 const labels=pair.length===2?pair:[explicit].filter(Boolean);
 const sides=labels.map(lookup);
 if(sides.length===2&&sides.every(Boolean)&&sides[0]!==sides[1]){
  const d=el('details');d.append(el('summary','Team matchup'),compare45c(data,bb,...sides));card.append(d);
 }
 if(line===null){msg.textContent='No platform line available for this prop.';return}
 let games=data.games.filter(g=>labels.some(t=>same(t,g.team)));
 if(explicit&&games.some(g=>same(g.team,explicit)))games=games.filter(g=>same(g.team,explicit));
 if(!games.length){
  msg.textContent=(data.games.length?'Player team could not be verified for this matchup.':'No matching player logs this season.')+' Feed through '+(data.through||'unknown')+'.';
  return;
 }
 if(new Set(games.map(g=>g.id)).size!==1||new Set(games.map(g=>g.team)).size!==1){
  msg.textContent='Multiple players or teams match. History withheld.';return;
 }
 const team=games[0].team;
 msg.textContent=games.length+' games · '+team+' · Latest '+games[0].date;
 if(!['over','under'].includes(side)){
  msg.textContent+=' · Choose a side to explore. No pick selected.';
  for(const choice of ['over','under']){
   const b=btn('Explore '+choice,()=>{
    card.replaceChildren(card.firstChild,msg);
    $('formCaption').hidden=false;
    college45c(data,sport,row,line,choice,card,msg);
    msg.textContent+=' · Research only';
   });card.append(b);
  }
  return;
 }
 const panel=el('div');panel.id='college45c';
 const tools=el('div','','tools45'),details=el('details'),summary=el('summary','Filter games'),grid=el('div','','grid45');
 const select=(parent,title,opts)=>{
  const l=el('label',title),s=el('select');
  opts.forEach(([v,t])=>s.add(new Option(t,String(v))));l.append(s);parent.append(l);return s;
 };
 const sample=select(tools,'Sample',[[3,'Last 3'],[5,'Last 5'],[10,'Last 10'],[0,'Season']]);sample.value='10';
 const slider=el('input'),wrap=el('label','Explore line'),reset=el('button','Reset');
 slider.type='range';slider.step='0.5';slider.min=Math.floor(Math.min(0,line,...games.map(g=>g.value)));slider.max=Math.ceil(Math.max(line+5,...games.map(g=>g.value))+1);slider.value=line;
 wrap.append(slider);reset.type='button';tools.append(wrap,reset);
 const fine=el('div','','fine45'),down=el('button','− 0.5'),up=el('button','+ 0.5'),readout=el('span');
 down.type=up.type='button';fine.append(down,readout,up);
 panel.append(tools,fine,details);details.append(summary,grid);
 const mode=bb?select(grid,'Minutes',[['','Any minutes'],[10,'10+'],[15,'15+'],[20,'20+'],[25,'25+'],[30,'30+']]):
 select(grid,'Location',[['','All venues'],['home','Home'],['away','Away'],['neutral','Neutral']]);
 const basis=bb?null:select(grid,'Defense type',[['passDef','Pass yards'],['rushDef','Rush yards'],['def','SP+ defense']]);
 const initial=bb?'def':row.Market.includes('kicking')?'def':row.Market.startsWith('player_rush')?'rushDef':'passDef';
 if(basis)basis.value=initial;
 const tier=select(grid,'Current defense',[['','Any rank'],[1,'Top 25'],[2,bb?'26–100':'26–75'],[3,bb?'101+':'76+']]);
 tier.disabled=!data.teams.length;
 details.append(el('div','Window first. Uses current opponent ranks, not game-day ranks. Unranked opponents are excluded from ranked splits.','note45'));
 const footer=el('div','','note45'),stats=el('div','','note45');panel.append(stats,footer);
 const mean=(a,k)=>{const vals=a.filter(g=>g[k]!=null);return vals.length?(vals.reduce((s,g)=>s+Number(g[k]),0)/vals.length).toFixed(1):'—'};
 function refresh(){
  const v=Number(slider.value),field=basis?.value||'def',rank=g=>lookup(g.opponent)?.[field];
  const base=games.slice(0,Number(sample.value)||games.length);
  const a=base.filter(g=>{
    const r=rank(g);
    return (!mode.value||(bb?g.minutes>=Number(mode.value):g.venue===mode.value))&&
      (!tier.value||(r!=null&&(r<=25?1:r<=(bb?100:75)?2:3)===Number(tier.value)));
  });
  const label=side.toUpperCase()+' '+v;
  readout.textContent=label;down.disabled=v<=Number(slider.min);up.disabled=v>=Number(slider.max);
  $('formLine').textContent=(v!==line?'Explore · ':'')+label;
  $('formPlot').setAttribute('aria-label',propTitle(sport,row.Market)+' · '+label);
  drawForm(a.slice(0,10),v,side);
  const outcomes=a.map(g=>summarize([g],v,side).games[0].result);
  const hits=outcomes.filter(x=>x==='hit').length,push=outcomes.filter(x=>x==='push').length,total=a.length-push;
  $('formHits').textContent=total?hits+'/'+total+' hits · '+(100*hits/total).toFixed(1)+'%':a.length?'Pushes only':'No matches';
  $('formCaption').textContent=a.length?a.length+' games · Avg '+mean(a,'value')+' · '+push+' pushes excluded'+(total<5?' · Small sample':''):'No games match. Widen the sample or reset.';
  summary.textContent='Filter games'+(mode.value||tier.value?' · Active':'');
  const fields=bb?[['MIN','minutes'],['PTS','points'],['REB','rebounds'],['AST','assists'],['3PM','threes']]:
   row.Market.includes('kicking')?[['Kick pts','kicking_points']]:row.Market.startsWith('player_pass')?[['Att','passing_attempts'],['Pass yd','passing_yards'],['Rush yd','rushing_yards']]:[['Carries','carries'],['Rush yd','rushing_yards'],['Rec','receptions'],['Rec yd','receiving_yards']];
  stats.textContent=a.length?'Per game · '+fields.map(([l,k])=>l+' '+mean(a,k)).join(' · '):'';
  footer.textContent=(v!==line?'Model and tracker stay at '+side.toUpperCase()+' '+line+'. ':'')+(a.length>10?'Chart shows the latest 10 matches. ':'')+team+' · Latest player game '+games[0].date+' · Feed through '+data.through+(data.ratings_day?' · Ranks as of '+data.ratings_day:'');
  $('edgeGameLogChart').textContent=propTitle(sport,row.Market)+' · '+label+' · Current defense ranks';
  const log=$('edgeGameLogTable');log.replaceChildren();
  const tr=(...cells)=>{const r=el('tr');cells.forEach(c=>r.append(el('td',String(c))));log.append(r)};
  tr('Date / opponent',bb?'Def. / min':basis.selectedOptions[0].text,'Stat','Result');
  a.forEach((g,i)=>tr(g.date+' · '+g.opponent,(rank(g)?'#'+rank(g):'—')+(bb?' / '+g.minutes:''),g.value,outcomes[i]));
 }
 panel.oninput=refresh;
 down.onclick=()=>{slider.stepDown();refresh()};up.onclick=()=>{slider.stepUp();refresh()};
 reset.onclick=()=>{sample.value='10';mode.value=tier.value='';if(basis)basis.value=initial;slider.value=line;refresh()};
 refresh();$('formCaption').after(panel);
}

async function nfl45b(row,line,side,controller){
 const client=root.supabaseClient||root.supabase;
 const token=(await client.auth.getSession()).data?.session?.access_token;
 if(!token||controller.signal.aborted)return false;
 const params=new URLSearchParams({player:row.Description,market:row.Market});
 const res=await fetch(root.API_BASE+'/api/nfl/advanced-history?'+params,{signal:controller.signal,headers:{Authorization:'Bearer '+token}});
 if(!res.ok)throw Error('NFL history '+res.status);
 const result=await res.json();
 if(controller!==reportRequest||controller.signal.aborted)return true;
 if(result.status==='ambiguous'){
   $('formCaption').textContent='Multiple players match this name. History withheld.';
   $('edgeGameLogChart').textContent='Player identity needs review.';
   $('edgeGameLogTable').replaceChildren();return true;
 }
 if(!result.game_log?.length)return false;
 const games=result.game_log,yr=result.season,prop=propTitle('americanfootball_nfl',row.Market);
 const codes='ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LV LAC LA MIA MIN NE NO NYG NYJ PHI PIT SF SEA TB TEN WAS'.split(' ');
 const names='Cardinals Falcons Ravens Bills Panthers Bears Bengals Browns Cowboys Broncos Lions Packers Texans Colts Jaguars Chiefs Raiders Chargers Rams Dolphins Vikings Patriots Saints Giants Jets Eagles Steelers 49ers Seahawks Buccaneers Titans Commanders'.split(' ');
 function code(t){
  const s=String(t||'').trim().toUpperCase();
  return s==='LAR'?'LA':codes.includes(s)?s:codes[names.findIndex(n=>s.split(' ').pop()===n.toUpperCase())];
 }
 const pair=String(row.Event||row.event_title||'').split(/\s+(?:vs\.?|@|at)\s+/i).map(code);
 const team=code(row.BTBTPlayerTeam)||code(row.Team)||code(row.team)||games[0].team;
 const opp=code(row.BTBTOpponent)||(pair.length===2&&pair.includes(team)?pair.find(t=>t!==team):null);
 const panel=el('div');panel.id='nfl45b';
 const tools=el('div','','tools45'),details=el('details'),summary=el('summary','Filter games'),grid=el('div','','grid45');
 const fine=el('div','','fine45'),down=el('button','− 0.5'),up=el('button','+ 0.5'),readout=el('span');
 down.type=up.type='button';
 down.setAttribute('aria-label','Lower research line by half a point');
 up.setAttribute('aria-label','Raise research line by half a point');
 fine.append(down,readout,up);
 panel.append(tools,fine,details);details.append(summary,grid);
 function select(parent,title,options){
   const label=el('label',title),input=el('select');
   for(const [v,text] of options)input.add(new Option(text,String(v)));
   label.append(input);parent.append(label);return input;
 }
 const window45=select(tools,'Sample',[[3,'Last 3'],[5,'Last 5'],[10,'Last 10'],[15,'Last 15'],[yr,yr+' season'],[yr-1,(yr-1)+' season'],['all','All games']]);
 window45.value='10';
 const slider=el('input'),wrap=el('label','Explore line'),reset=el('button','Reset');
 slider.type='range';slider.step='0.5';slider.min=Math.floor(Math.min(0,line,...games.map(g=>g.value)));slider.max=Math.ceil(Math.max(line+5,...games.map(g=>g.value))+1);slider.value=line;
 wrap.append(slider);reset.type='button';tools.append(wrap,reset);
 const venue=select(grid,'Location',[['','All venues'],['home','Home'],['away','Away']]);
 const rival=select(grid,'Opponent',[['','All teams'],...opp?[[opp,'vs '+opp]]:[]]);rival.disabled=!opp;
 const rest=select(grid,'Days between games',[['','All rest'],['short','Under 7'],['normal','7 days'],['long','8+ days']]);
 rest.disabled=!games.some(g=>g.rest!=null);
 const phase=select(grid,'Competition',[['','All games'],['REG','Regular season'],['POST','Playoffs']]);
 phase.options[2].disabled=!games.some(g=>g.phase==='POST');
 const kind=select(grid,'Defense type',[['pass_rank','Passing'],['rush_rank','Rushing']]);
 const initial=row.Market.startsWith('player_rush')?'rush_rank':'pass_rank';kind.value=initial;
 const def=select(grid,'Defense rank',[['','Any rank'],[1,'Top 10'],[2,'11–22'],[3,'Bottom 10']]);
 const players=new Map();
 for(const g of games)if(g.team===team)for(const [id,name] of Object.entries(g.mates||{}))players.set(id,name);
 const mate=select(grid,'Teammate',[['','Any teammate'],...[...players].sort((a,b)=>a[1].localeCompare(b[1]))]);
 const shared=select(grid,'Same game log',[[1,'Listed together'],[0,'Not listed']]);
 details.append(el('div','Sample first, then filters. Defense uses average game EPA allowed per play before each week, once all 32 teams have 3 games. Teammates use '+team+' logs between first and last shared games. Missing names do not confirm inactivity. Unknown splits are excluded.'+(rest.disabled?' No rest data for this player.':'')+(phase.options[2].disabled?' No playoff logs yet.':''),'note45'));
 const footer=el('div','','note45'),metrics=el('details'),stats=el('div','','grid45');
 metrics.append(el('summary','Position stats'),stats);panel.append(footer,metrics);
 const filters=[venue,rival,rest,def,phase,mate];
 const mean=(a,k)=>{const values=a.filter(g=>g[k]!=null);return values.length?(values.reduce((s,g)=>s+Number(g[k]),0)/values.length).toFixed(1):'—'};
 const qb=games[0].position==='QB',back=['RB','FB'].includes(games[0].position);
 function breakdown(a){
  stats.replaceChildren();
  function stat(title,value){const cell=el('div','','note45');cell.append(el('b',title+' · '+value));stats.append(cell)}
  function ratio(label,x,y,pct=false){
   const valid=a.filter(g=>g[x]!=null&&g[y]!=null);
   const sum=k=>valid.reduce((s,g)=>s+Number(g[k]),0);
   stat(label,sum(y)?(sum(x)/sum(y)*(pct?100:1)).toFixed(1)+(pct?'%':''):'—');
  }
  const avg=(label,k)=>stat(label,mean(a,k));
  if(qb){
   avg('Attempts','attempts');ratio('Completion','completions','attempts',true);
   avg('Pass yards','passing_yards');avg('Air yards','passing_air_yards');avg('Sacks','sacks_suffered');avg('Pass EPA','passing_epa');
  }
  if(qb||back||row.Market.includes('rush')){
   avg('Carries','carries');avg('Rush yards','rushing_yards');ratio('Yards / carry','rushing_yards','carries');avg('Rush EPA','rushing_epa');
  }
  if(!qb||row.Market.includes('reception')){
   avg('Targets','targets');avg('Receptions','receptions');ratio('Catch rate','receptions','targets',true);avg('Receiving yards','receiving_yards');
   ratio('Yards / catch','receiving_yards','receptions');avg('After catch','receiving_yards_after_catch');avg('Receiving EPA','receiving_epa');
  }
  stats.append(el('div','Per-game averages where recorded. Rates use totals. EPA = expected points added.','note45'));
 }
 function refresh(){
   const n=window45.value,v=Number(slider.value),id=mate.value;
   shared.disabled=!id;
   const indices=games.flatMap((g,i)=>g.team===team&&g.mates?.[id]?[i]:[]);
   const base=n==='all'?games:Number(n)>15?games.filter(g=>g.season===Number(n)):games.slice(0,Number(n));
   const sample=base.filter(g=>{
    const rank=g[kind.value],index=games.indexOf(g);
    return (!venue.value||g.venue===venue.value)&&(!rival.value||g.opponent===rival.value)&&
     (!rest.value||(g.rest!=null&&(g.rest<7?'short':g.rest===7?'normal':'long')===rest.value))&&
     (!phase.value||g.phase===phase.value)&&(!def.value||(rank!=null&&(rank<=10?1:rank<=22?2:3)===Number(def.value)))&&
     (!id||(g.team===team&&g.mates&&index>=indices[0]&&index<=indices[indices.length-1]&&Boolean(g.mates[id])===(shared.value==='1')));
   });
   const count=filters.filter(f=>f.value).length;
   summary.textContent='Filter games'+(count?' · '+count+' active':'');
   const label=side.toUpperCase()+' '+v;
   readout.textContent=label;
   down.disabled=v<=Number(slider.min);up.disabled=v>=Number(slider.max);
   $('formLine').textContent=(v!==line?'Explore · ':'')+label;
   $('formPlot').setAttribute('aria-label',prop+' · '+label);
   drawForm(sample.slice(0,10),v,side);
   const outcomes=sample.map(g=>summarize([g],v,side).games[0].result);
   const hits=outcomes.filter(x=>x==='hit').length,push=outcomes.filter(x=>x==='push').length,total=sample.length-push;
   $('formHits').textContent=total?hits+'/'+total+' hits · '+(100*hits/total).toFixed(1)+'%':sample.length?'Pushes only':'No matches';
   $('formCaption').textContent=sample.length?sample.length+' games · Avg '+mean(sample,'value')+' · '+push+' pushes excluded'+(sample.length<5?' · Small sample':''):'No games match. Widen the sample or reset.';
   footer.textContent=(v!==line?'Tracker and model stay at '+side.toUpperCase()+' '+line+'. ':'')+(sample.length>10?'Chart shows latest 10 matches. ':'')+'Historical logs · Mint = hit, slate = miss, gold = push.';
   breakdown(sample);
   $('edgeGameLogChart').textContent=prop+' · '+label+' · '+sample.length+' games';
   const log=$('edgeGameLogTable');log.replaceChildren();
   function tr(...values){const r=el('tr');for(const x of values)r.append(el('td',String(x)));log.append(r)}
   tr('Week / opponent',kind.value==='pass_rank'?'Pass D':'Rush D','Stat','Result');
   sample.forEach((g,i)=>tr(g.season+' W'+g.week+' '+(g.venue==='away'?'@ ':'vs ')+g.opponent,g[kind.value]?'#'+g[kind.value]:'—',g.value,outcomes[i]));
 }
 down.onclick=()=>{slider.stepDown();refresh()};
 up.onclick=()=>{slider.stepUp();refresh()};
 panel.oninput=refresh;
 reset.onclick=()=>{for(const f of [...filters,shared])f.selectedIndex=0;kind.value=initial;window45.value='10';slider.value=line;refresh()};
 refresh();$('formCaption').after(panel);
 return true;
}

function nba45(row,line,side,result,table,key,prop){
 const games=result.game_log,yr=result.season;
 const canonical=t=>norm(t).replace(/^los angeles clippers$/,'la clippers');
 const teams=row.away_team&&row.home_team?[row.away_team,row.home_team]:String(row.Event||row.event_title||'').split(/\s+(?:vs\.?|@|at)\s+/i);
 const team=canonical(row.player_team||games[0].team);
 const opp=teams.length===2&&teams.some(t=>canonical(t)===team)?teams.find(t=>canonical(t)!==team):null;
 const panel=el('div');panel.id='nba45';
 $('formCaption').after(panel);
 const tools=el('div','','tools45'),details=el('details'),summary=el('summary','Filter games'),grid=el('div','','grid45');
 panel.append(tools,details);details.append(summary,grid);
 function select(parent,title,options){
   const label=el('label',title),input=el('select');
   for(const [v,text] of options) input.add(new Option(text,String(v)));
   label.append(input);parent.append(label);return input;
 }
 const window45=select(tools,'Sample',[[5,'Last 5'],[10,'Last 10'],[20,'Last 20'],[30,'Last 30'],[yr,'This season'],[yr-1,'Prior season'],['all','All games']]);
 window45.value='10';
 const slider=el('input'),wrap=el('label','Explore line');
 slider.type='range';slider.min=0;slider.step='0.5';slider.max=Math.ceil(Math.max(line+5,...games.map(g=>g.value))+1);slider.value=line;
 wrap.append(slider);const reset=el('button','Reset');reset.type='button';tools.append(wrap,reset);
 const venue=select(grid,'Location',[['','Any venue'],['Home','Home'],['Away','Away']]);
 const rival=select(grid,'Opponent',[['','All opponents'],...opp?[[1,'vs '+opp]]:[]]);rival.disabled=!opp;
 const rest=select(grid,'Team rest',[['','Any rest'],[0,'Back-to-back'],[1,'1 day off'],[2,'2+ days off']]);
 const def=select(grid,'Defense rank',[['','Any defense'],[1,'Top 10'],[2,'11–20'],[3,'21–30']]);
 const mins=select(grid,'Minutes played',[['','Any minutes'],...[10,15,20,25,30,35,40].map(n=>[n,n+'+ min'])]);
 const phase=select(grid,'Competition',[['','All games'],[2,'Regular season'],[3,'Playoffs']]);
 const players=new Map();
 for(const g of games)if(canonical(g.team)===team)for(const [id,name] of Object.entries(g.mates||{}))players.set(id,name);
 const mate=select(grid,'Teammate',[['','Any teammate'],...[...players].sort((a,b)=>a[1].localeCompare(b[1]))]);
 const shared=select(grid,'Same box score',[[1,'Played together'],[0,'Not listed']]);
 const note=el('div','Window first, then filters. Teammate splits use '+(row.player_team||games[0].team)+' games between first and last shared appearances. Not listed does not confirm injury or absence. Unknown splits are excluded.','note45');
 details.append(note);
 const footer=el('div','','note45');panel.append(footer);
 const avg=(a,k)=>a.length?(a.reduce((s,g)=>s+Number(g[k]),0)/a.length).toFixed(1):'—';
 const season=games.filter(g=>g.season===yr);
 key('Last 5 avg '+avg(games.slice(0,5),'value')+' · Season avg '+avg(season,'value')+' ('+season.length+' games)');
 key('Last 5 minutes '+avg(games.slice(0,5),'minutes')+' · Season minutes '+avg(season,'minutes'));
 table('edgeMatchupTable','Opponent',opp||'Unconfirmed');
 for(const t of teams){
   const r=result.teams.find(g=>canonical(g.team)===canonical(t));
   if(r)table('edgeMatchupTable',r.team,'Offense #'+r.offense+' · Defense #'+r.defense+' · Pace #'+r.pace+' ('+r.n+' games)');
 }
 table('edgeMatchupTable','Team ranks',result.teams.length?'Regular season through prior day. Points scored and allowed per 100 possessions. Pace per 48 minutes.':'Waiting for 5 games per team.');
 table('edgeDetailsTable','History','ESPN · Games played. Defense filters use pregame regular-season team ranks, excluding the earliest partial season. Season samples include playoffs.');
 const filters=[venue,rival,rest,def,mins,phase,mate];
 function refresh(){
   const n=window45.value,v=Number(slider.value),id=mate.value;
   shared.disabled=!id;
   const dates=id?games.filter(g=>canonical(g.team)===team&&g.mates?.[id]).map(g=>g.date):[];
   const base=n==='all'?games:Number(n)>30?games.filter(g=>g.season===Number(n)):games.slice(0,Number(n));
   const sample=base.filter(g=>
    (!venue.value||g.venue===venue.value)&&(!rival.value||canonical(g.opponent)===canonical(opp))&&
    (!rest.value||(g.rest!=null&&Math.min(2,g.rest)===Number(rest.value)))&&
    (!def.value||(g.defense!=null&&Math.ceil(g.defense/10)===Number(def.value)))&&
    (!mins.value||g.minutes>=Number(mins.value))&&(!phase.value||g.phase===Number(phase.value))&&
    (!id||(canonical(g.team)===team&&g.mates&&g.date>=dates[dates.length-1]&&g.date<=dates[0]&&Boolean(g.mates[id])===(shared.value==='1'))));
   const count=filters.filter(f=>f.value).length;
   summary.textContent='Filter games'+(count?' · '+count+' active':'');
   const label=side.toUpperCase()+' '+v;
   $('formLine').textContent=(v!==line?'Explore · ':'')+label;
   drawForm(sample.slice(0,10),v,side);
   const outcomes=sample.map(g=>summarize([g],v,side).games[0].result);
   const hits=outcomes.filter(x=>x==='hit').length,push=outcomes.filter(x=>x==='push').length,decided=sample.length-push;
   $('formHits').textContent=decided?hits+'/'+decided+' hits · '+(100*hits/decided).toFixed(1)+'%':sample.length?'Pushes only':'No matches';
   $('formCaption').textContent=sample.length?sample.length+' games · Avg '+avg(sample,'value')+' · '+avg(sample,'minutes')+' min · '+push+' pushes excluded from hit rate'+(sample.length<5?' · Small sample':''):'No qualifying games. Widen the sample or reset filters.';
   footer.textContent=(v!==line?'Tracker and model stay at '+side.toUpperCase()+' '+line+'. ':'')+(sample.length>10?'Chart shows latest 10 matches. ':'')+'Historical results only. Mint = hit, slate = miss, gold = push.';
   $('edgeGameLogChart').textContent=prop+' · '+label+' · '+sample.length+' matches';
   $('edgeGameLogTable').replaceChildren();
   table('edgeGameLogTable','Date / opponent','Min','Stat','Result');
   sample.forEach((g,i)=>table('edgeGameLogTable',g.date+' · '+g.opponent,Math.round(g.minutes),g.value,outcomes[i]));
 }
 panel.oninput=refresh;
 reset.onclick=()=>{for(const f of [...filters,shared])f.selectedIndex=0;window45.value='10';slider.value=line;refresh()};
 refresh();
}

async function nbaReport(row,line,side,controller){
 const current=()=>reportRequest===controller&&!controller.signal.aborted;
 $('reportSummary').querySelectorAll('.nfl-edge-summary').forEach(n=>n.remove());
 for(const id of ['edgeKeyPoints','edgeGameLogChart','edgeGameLogTable','edgeMatchupTable','edgeDetailsTable'])$(id).replaceChildren();
 $('edgeFlag').textContent='NBA · Recent form';
 const client=root.supabaseClient||root.supabase;
 const {data:{session}}=await client.auth.getSession();
 if(!current())return;
 if(!session?.access_token)throw Error('Sign in required');
 const params=new URLSearchParams({player:row.Description,market:row.Market});
 const start=board?.starts.get(String(row.event_id));
 if(Number.isFinite(start))params.set('before',new Date(start*1000).toISOString());
 params.set('advanced','true');
 const url=root.API_BASE+'/api/nba/player-history?'+params;
 const res=await fetch(url,{signal:controller.signal,headers:{Authorization:'Bearer '+session.access_token}});
 if(!res.ok)throw Error('History unavailable');
 const result=await res.json();
 if(!current())return;
 const games=(result.game_log||[]).slice(0,10);
 const table=(id,...values)=>{
   const tr=el('tr');
   for(const v of values)tr.append(el('td',String(v)));
   $(id).append(tr);
 };
 const key=text=>$('edgeKeyPoints').append(el('li',text));
 const record=list=>{
   const f=summarize(list,line,side);
   return f.wins+' hits · '+f.losses+' misses'+(f.pushes?' · '+f.pushes+' push':'')+' · Avg '+f.average.toFixed(1);
 };
 const prop=propTitle('basketball_nba',row.Market);
 table('edgeDetailsTable','Market',prop+' · '+side.toUpperCase()+' '+line);
 table('edgeDetailsTable','Vegas no-vig',row.NoVigWinProb==null?'Unavailable':Number(row.NoVigWinProb).toFixed(1)+'%');
 table('edgeDetailsTable','Ben’s Model','Up to 20 games on the current team. See Summary for estimates.');
 if(!games.length){
   const msg=result.status==='unsupported_market'?'No game log for this stat.':result.status==='ambiguous_player'?'Player identity needs review. History is unavailable.':'No verified game history for this player yet.';
   key(msg);$('formCaption').textContent=msg;$('edgeGameLogChart').textContent=msg;
   table('edgeMatchupTable','Recent meetings',msg);return;
 }
 if(result.advanced)return nba45(row,line,side,result,table,key,prop);
 key('Advanced filters unavailable. Showing recent games.');
 row._form(games);
 key('Last '+games.length+' · '+record(games));
 if(games.length>5)key('Last 5 · '+record(games.slice(0,5)));
 key('Latest game '+games[0].date+' · Historical results at this line');
 $('edgeGameLogChart').textContent=prop+' · '+side.toUpperCase()+' '+line+' · Newest first';
 table('edgeGameLogTable','Date / opponent','Min','Stat','Result');
 for(const g of games)table('edgeGameLogTable',g.date+' · '+g.opponent,g.minutes==null?'—':Math.round(g.minutes),g.value,summarize([g],line,side).games[0].result);
 const teams=String(row.Event||'').split(/\s+(?:vs\.?|@|at)\s+/i);
 const team=norm(row.player_team||games[0].team);
 const opp=teams.length===2&&teams.some(t=>norm(t)===team)?teams.find(t=>norm(t)!==team):null;
 const meetings=opp?games.filter(g=>norm(g.opponent)===norm(opp)):[];
 table('edgeMatchupTable','Game',row.Event||'—');
 table('edgeMatchupTable','Opponent',opp||'Unconfirmed');
 table('edgeMatchupTable','Meetings in last '+games.length,meetings.length?record(meetings):opp?'No meetings in sample':'Unavailable');
 table('edgeDetailsTable','History','ESPN · completed games with minutes played');
}

function connectReport(row,k){
 cancelReport();
 $('nba45')?.remove();
 $('nfl45b')?.remove();
 $('college45c')?.remove();
 $('research45c')?.remove();research45c?.abort();research45c=null;
 const {line,side,p,s}=offer(row,k);
 const sport=board?.sport||(typeof selectedSport==='string'?selectedSport:'');
 const supported=['basketball_nba','americanfootball_nfl','americanfootball_ncaaf','basketball_ncaab','baseball_mlb'].includes(sport);
 const canReport=supported&&line!==null&&['over','under'].includes(side);
 prepareCard(row,k,sport,line,side,canReport);
 const note=$('profileStatus'),add=$('sheetAdd');
 const pick=trackerPick(row,k);
 openQuote={start:board?.starts.get(String(row.event_id)),stamp:num(row.OddsFetchedAt),stale:row.OddsStale===true};
 notice('sheetNotice','');
 const buttons=Array.from(D.querySelectorAll('#playerSheet [data-edge-tab]'));
 const panels=Array.from(D.querySelectorAll('#playerSheet .edge-tab-panel'));
 const activate=key=>{
  for(const b of buttons)b.setAttribute('aria-pressed',String(key===b.dataset.edgeTab));
  for(const panel of panels){panel.hidden=panel.id!=='edgeTab-'+key;panel.classList.toggle('active',!panel.hidden)}
  sheetDialog.scrollTop=0;
 };
 $('edgeProfileModal').hidden=true;
 $('edgeFlag').hidden=true;
 $('reportSummary').hidden=true;
 note.textContent=!supported?'Sport-specific reports are unavailable for this sport.':!canReport?'A supported platform line and side are required for this report.':'';
 const load=$('loadReport');
 load.hidden=!canReport;
 let started=false,loadLog=null;
 async function report(){
  if(started||!canReport)return;
  started=true;load.hidden=true;note.textContent='';
  $('formCaption').textContent='Loading recent games…';
  const controller=reportRequest=new AbortController();
  const timeout=setTimeout(()=>controller.abort("timeout"),10000);
  $('edgeProfileModal').hidden=false;$('edgeFlag').hidden=false;$('reportSummary').hidden=false;
  const data={...row,
   _form:(games,season)=>{if(controller===reportRequest&&!controller.signal.aborted)drawForm(games,line,side,season)},
   _formError:()=>{if(controller===reportRequest){$('formCaption').textContent='Game history unavailable.';started=false;load.hidden=false}},
   _registerLog:fn=>{loadLog=fn},_reportPlatform:k,_reportLine:line,BestNoVigSide:side,bestNoVigSide:side,Outcome:side,
   NoVigWinProb:p,NoVigProb:p,NoVigBooksUsed:s?.booksUsed,_canonicalNoVig:s,_brainPlay:s?.brain,_fireLevel:s?.fireLevel};
  try{
    if(sport==='basketball_nba')await nbaReport(data,line,side,controller);else await openEdgeProfile(data,{signal:controller.signal,sport});
    if(loadLog&&!controller.signal.aborted){
      let ready=false;
      if(sport==='americanfootball_nfl'&& !controller.signal.aborted){
        try{ready=await nfl45b(data,line,side,controller)}
        catch(e){if(!controller.signal.aborted)console.warn('NFL splits unavailable',e.message)}
      }
      if(!ready&&controller===reportRequest&&!controller.signal.aborted){
        await loadLog(controller.signal);
        if(sport==='americanfootball_nfl'&&controller===reportRequest&&!controller.signal.aborted)
          note.textContent='Advanced filters unavailable for this prop. Showing standard report.';
      }
    }
    if(controller.signal.aborted)throw Error('Stopped');
  }catch(err){
    if(controller!==reportRequest)return;
    $('formCaption').textContent='Game history unavailable.';
    note.textContent='Report unavailable. Try again or compare lines.';
    for(const id of ['edgeGameLogChart','edgeGameLogTable','edgeDetailsTable','edgeMatchupTable'])$(id).replaceChildren();
    $('reportSummary').hidden=true;$('edgeFlag').hidden=true;
    started=false;load.hidden=false;
  }finally{clearTimeout(timeout);if(controller===reportRequest)start45c(sport,row,line,side)}
 }
 for(const b of buttons){
  const tab=b.dataset.edgeTab;
  b.hidden=!canReport&&!['summary','compare'].includes(tab);
  b.onclick=()=>{activate(tab);if(tab!=='compare'&&tab!=='summary')report();
  };
 }
 activate('summary');
 load.onclick=report;
 if(canReport)report();else start45c(sport,row,line,side);
 function label(){
  add.disabled=!pick||!s||!p;
  add.textContent=add.disabled?'No supported pick for '+platformNames[k]:
   (isPickSelected(pick)?'Remove from tracker slip':'Add to tracker slip')+' · '+platformNames[k]+' '+side.toUpperCase()+' '+line;
 }
 label();
 add.onclick=()=>{if(!add.disabled){togglePickTrackerSelection(pick);label()}};
}
root.btShowDetail=showDetail;
function detailButton(row){
 const b=btn('Details',e=>{e.stopPropagation();showDetail(row)},'playerDetail');
 b.setAttribute('aria-haspopup','dialog');
 b.setAttribute('aria-label','Details for '+row.Description);
 return b;
}
root.btDetailButton=detailButton;
const sheetDialog=$('playerSheet');
function closeDetails(){cancelReport();if(sheetDialog.open)sheetDialog.close()}
sheetDialog.onclose=()=>{
 if(sheetDialog.open)return;
 cancelReport();
 if(returnCards){returnCards=false;renderCardViewModal()}
};
$('sheetClose').onclick=closeDetails;
sheetDialog.onclick=e=>{
 if(e.target!==sheetDialog)return;
 const r=sheetDialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDetails();
};
function showDetail(row,cards=false){
 returnCards=cards;
 const quick=$('quickStats');
 const out=$('sheetData');
 $('sheetName').textContent=String(row.Description||'Player details');
 out.replaceChildren();quick.replaceChildren();
 const stamp=num(row.OddsFetchedAt);
 quick.append(el('p',stamp&&!row.OddsStale?'Odds retrieved '+new Date(stamp*1000).toLocaleTimeString()+' · Verify before use.':'Freshness unverified. Refresh odds before use.'));
 const names={prizepicks:'PrizePicks',underdog:'Underdog',dabble:'Dabble'};
 for(const platform of [book.value,...Object.keys(fields).filter(k=>k!==book.value)]){
   const {col,line,s}=offer(row,platform);
   const box=el('div','','breakdown'+(platform===book.value?' featured':''));
   box.append(el('strong',names[platform]+' · '+(line===null?'No line':'Line '+line)));
   const side=norm(s?.bestSide);
   if(line!==null && (s?.sideUnavailable||s?.platformSideIsAvailable===false)){
     box.append(el('p','Preferred side unavailable.'));
   }else if(line!==null && s?.available && ['over','under'].includes(side)){
     const v=pct(s.probability),model=modelFor(row,col,line,side,board?.sport);
     const pair=el('div','','duo');
     const vegasTile=el('div'),modelTile=el('div','',model.opposite!=null?'against':'');
     vegasTile.append(el('small','Vegas no-vig'),el('span',v===null?'—':side.toUpperCase()+' '+fmt(v)));
     modelTile.append(el('small','Ben’s model'));
     modelDisplay(modelTile,{...model,side});modelTile.dataset.benNba=platform;
     pair.append(vegasTile,modelTile);
     box.append(pair,el('small','Vegas line '+(s.marketLine??'—')+' · '+(s.booksUsed??0)+' books'));
     if(model.opposite!=null)box.append(el('small','The model favors the other side.'));
     else if(model.model!=null&&v!=null){
       const gap=model.model-v;
       box.append(el('small','Model minus Vegas '+(gap>0?'+':'')+gap.toFixed(1)+' percentage points'));
     }
   }else if(line!==null){
     const side=norm(row[fields[platform][1]+'Side']);
     const m=modelFor(row,col,line,side,board?.sport);
     const info=el('div');info.append(el('small','Ben’s model'));
     modelDisplay(info,{...m,side});info.dataset.benNba=platform;box.append(info,el('small','Vegas unavailable'));
   }
   if(platform===book.value)quick.append(box.cloneNode(true));
   out.append(box);
 }
 const books=[['Fanduel','FanDuel'],['DraftKings','DraftKings'],['BetMGM','BetMGM'],['Fanatics','Fanatics'],['Caesars','Caesars'],['BetRivers','BetRivers'],['HardRock','Hard Rock']];
 let count=0;
 for(const [key,name] of books){
   const n=num(row[key+'Point']);
   if(n===null)continue;
   if(!count++)out.append(el('strong','Sportsbook lines'));
   const bar=el('div','','bookRow');bar.append(el('span',name),el('strong',String(n)));out.append(bar);
 }
 out.append(el('p','A dash means no matching estimate was available. Estimates don’t guarantee outcomes.'));
 connectReport(row,book.value);benDetails(row);
 if(!sheetDialog.open)sheetDialog.showModal();
 updateAge();
 sheetDialog.scrollTop=0;
 const strip=$('formMarkets'),active=strip.querySelector?.('[aria-pressed=true]');
 if(active&&active.offsetWidth)strip.scrollLeft=Math.max(0,active.offsetLeft-strip.offsetLeft-6);
}
const lineActions=new WeakMap();
function bindLine(row,node,p){
 const source=sourceRows.get(p);
 const pick=trackerPick(source,p.platform);
 const action=btn('',toggle,'quickSelect');
 function sync(){
  const selected=!!pick&&isPickSelected(pick);
  action.textContent=board?.sport==='basketball_nba'?(selected?'✓ Selected':('Select '+p.side.toUpperCase()+' '+p.line)):(selected?'✓ Selected':'Select line');
  action.setAttribute('aria-pressed',String(selected));
  action.setAttribute('aria-label',(selected?'Remove ':'Add ')+desc(p)+' · '+platformNames[p.platform]);
  row.classList.toggle('inDraft',selected);
 }
 function toggle(){
  if(!pick||(!isPickSelected(pick)&&(p.start<=Date.now()/1000||pick.line!==p.line||pick.outcome!==p.side||pick.platform!==book.value))){
    msg.textContent='This line is unavailable or has changed. Refresh odds before selecting.';return;
  }
  togglePickTrackerSelection(pick);
  sync();
 }
 row.onclick=e=>{
   if(e.target.closest('button,a,input,select,textarea')||root.getSelection?.()?.toString())return;
   toggle();
 };
 node.append(action,detailButton(source));
 lineActions.set(row,sync);
 sync();
}
$('toggleControls').onclick=()=>{
 const c=$('propControls'),b=$('toggleControls');
 c.hidden=!c.hidden;
 b.textContent=c.hidden?'Show filters':'Hide filters';
 b.setAttribute('aria-expanded',String(!c.hidden));
};
function modelDisplay(node,p){
 const text=modelText(p);
 if(text!=='—')node.append(el('span',text));
 if(p.projection!=null)node.append(el('span','Proj. '+p.projection,'projection'));
 if(p.pass)node.append(el('span','PASS','passFlag'));
 if(text==='—'&&!p.pass)node.append(el('span',p.projection==null?'No model data':'No line probability','unpriced'));
}
function stat(p,vegas){
 const node=el('div','','stat'+(vegas?' vg':p.opposite!=null?' diff':''));
 node.append(el('small',vegas?'Vegas no-vig':'Ben’s model'));
 if(vegas)node.append(el('span',p.side.toUpperCase()+' '+fmt(p.p)));
 else if(board?.sport==="basketball_nba")benTile(node,{...p,stale:sourceRows.get(p)?.OddsStale===true});
 else if(['basketball_ncaab','americanfootball_ncaaf'].includes(board?.sport)&&modelText(p)==='—'&&p.projection==null&&!p.pass)college46(node,p);
 else modelDisplay(node,p);
 return node;
}
const opener=$('propOpen'),phone=$('phoneProps');
opener.onclick=phone.onclick=()=>go('picks');
function markBook(){
 D.querySelectorAll('[data-book]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.book===book.value)));
 D.querySelectorAll('#results td[data-column]').forEach(td=>td.classList.toggle('btFocus',td.dataset.column===fields[book.value][0]));
 $('bookHelp').textContent=view==='props'?'Tap a row to track it on the selected platform. Use Details to see the model.':'Vegas uses no-vig odds. Proj. is the predicted stat. PASS means no model recommendation.';
}
root.btUseBook=k=>{if(book.value!==k){book.value=k;markBook();reset();root.btSyncSelections()}};
D.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{
 if(b.dataset.book===book.value)return;
 if(typeof setPickTrackerPlatform==='function')setPickTrackerPlatform(b.dataset.book);
 else root.btUseBook(b.dataset.book);
});
root.btModelCell=(r,col,signal,td)=>{
 td.classList.toggle('btFocus',col===fields[book.value][0]);
};
function drawer(open){
 $('rail').classList.toggle('reveal',open);$('veil').hidden=!open;menu.setAttribute('aria-expanded',String(open));
 if(open)$('rail').querySelector('button').focus();
}
menu.onclick=()=>drawer(true);
root.addEventListener('resize',()=>{if(root.innerWidth>920)drawer(false)});
$('veil').onclick=()=>drawer(false);
D.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('veil').hidden){drawer(false);menu.focus()}});
// Keep data changes separate from the selected navigation destination.
function showSelectedView(){
 const activePanel = view==='picks' ? 'research' : view;
 D.querySelectorAll('[data-view]').forEach(panel=>{panel.hidden=panel.dataset.view!==activePanel});
}
function go(next){
 if(next==='slip')next='picks';
 if(next==='tools')next='account';
 closeDetails();

 drawer(false);
 if(next==='lines'||next==='dk'){$(next==='lines'?'openGameLinesBtn':'openDkOptimizerBtn').click();return}
 if(next==='tracker'){$('openPickTrackerBtn').click();return}
 view=next;
 const group=['props','picks'].includes(view);
 opener.classList.toggle('current',group);
 $('propWorkspace').hidden=$('platformPanel').hidden=!group;
 phone.textContent=view==='picks'?'Quick Picks':'Player Props';
 markBook();
 showSelectedView();
 D.querySelectorAll('[data-go]').forEach(n=>n.dataset.go===next?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current'));
 render();
 root.scrollTo(0,0);
}
D.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
function eligible(p){return p.edge>=-.001&&(game.value||p.p>=52)}
function reset(){
 pool=board?candidates(board.rows,book.value,board.events,board.loadedAt,true,board.sport,true).filter(p=>!game.value||p.eventId===game.value):[];
 render();
}
book.onchange=game.onchange=reset;
sort.onchange=render;
function setBoard(rows,sport,date,events){
 const loadedAt=Date.now()/1000;
 const starts=new Map((events||[]).map(e=>[String(e.id),Date.parse(e.commence_time)/1000]));
 let oldest=Infinity,unknown=false,stale=false,firstStart=Infinity;
 for(const row of rows){
   const stamp=num(row.OddsFetchedAt),start=starts.get(String(row.event_id));
   if(!stamp||stamp<=0||stamp>loadedAt+5)unknown=true;
   else oldest=Math.min(oldest,stamp);
   if(row.OddsStale===true)stale=true;
   if(start>loadedAt)firstStart=Math.min(firstStart,start);
 }
 const timeLabel=Number.isFinite(oldest)?new Date(oldest*1000).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
 board={rows,sport,date,events,starts,loadedAt,oldest,unknown,stale,firstStart,timeLabel};
 updateAge(loadedAt);
 const ids=new Map(rows.filter(r=>r.event_id&&r.Event).map(r=>[String(r.event_id),r.Event]));
 const old=game.value;
 game.replaceChildren(new Option('All loaded games',''));
 for(const [key,label] of ids)game.add(new Option(label,key));
 game.value=ids.size===1?[...ids.keys()][0]:ids.has(old)?old:'';
 refreshTrackerOdds();
 // Publishing the shared rows must never navigate away from the selected view.
 reset();
}
function clear(){
 closeDetails();board=null;pool=[];openQuote=null;updateAge();game.replaceChildren(new Option('All loaded games',''));render();
}
$('hubRefresh').onclick=()=>{
 const b=$('refreshBtn');
 if(!board||b.disabled){go('props');return}
 b.click();
};
function field(t,h){
 const x=el('div',t);
 if(h)x.append(el('span',h,'muted'));
 return x;
}
function ranking(){
 let list=pool.filter(p=>p.p>=52&&eligible(p));
 if(sort.value==='ben')list=list.filter(p=>p.ben);
 if(sort.value==='top')list=pool;
 if(sort.value==='score')list=list.filter(p=>p.value).sort((a,b)=>b.score-a.score);
 if(sort.value==='ev')list=list.filter(p=>p.ev>0).sort((a,b)=>b.ev-a.ev);
 const note={ben:'Brain signal or estimated single-leg EV of at least +3%. Requires 52% or higher and a matching or better line.',top:'Highest no-vig estimates from 50% up. Research rows may have worse lines or fall below 52%.',score:'Line advantage and probability combined into a score. Higher is better.',ev:'Positive returns only where the platform supplies a payout estimate. This is a single-leg estimate.'};
 body.append(el('p',note[sort.value]));
 if(board.sport==='basketball_nba')body.append(el('p','Ben’s Model shows its preferred side. Badges compare direction only. Grades use Vegas.'));
 const guide=el('details','','gradeGuide');
 guide.append(el('summary','How ranks and grades work'),el('p','Rank follows your selected sort. Grades use the unrounded Vegas no-vig probability for each prop. They measure probability only. A high grade can still have a poor payout.'),el('p','A+ ≥60% · A ≥57% · A− ≥54% · B ≥53% · B− ≥52% · C below 52%. Brain and positive payout EV are shown separately.'));
 if(board.sport==='basketball_nba')guide.append(el('p','Agreement means both favor the same side of this platform line. It does not imply a profitable payout. Even estimates or fewer than two books get no directional badge. Select saves the listed side. Check Details for push probability on whole lines.'));
 body.append(guide);
 if(!pool.length){body.append(el('p','No current estimates. Check your games, platform and start times, then refresh.'));return}
 if(!list.length){
  body.append(el('p',sort.value==='ev'?'No positive payout estimates available here. Try Line value.':'No qualifying picks for this filter. Try Top 10 or another platform.'),
    btn('Show Top 10',()=>{sort.value='top';render()}));return
 }
 const sheet=el('div','','sheet'),head=el('div','','pickrow head');
 for(const name of ['Player / Game','Prop','Vegas line','Vegas no-vig','Ben’s Model','Signal'])head.append(el('div',name));
 sheet.append(head);
 list.slice(0,10).forEach((p,i)=>{
  const row=el('div','','pickrow');
  let badge=p.edge<-.001?'Worse line · research':p.p<52?'Under 52% · research':p.value?'Line value':'Matched line';
  if(sort.value==='score')badge='Score '+(p.score*100).toFixed(2);

  const actions=el('div');actions.append(el('span',badge,'lineSignal'));
  if(p.brain)actions.append(el('span','🧠 Brain','signalTag brainTag'));
  if(p.ev>0)actions.append(el('span',p.ev<.0005?'EV +<0.1%':'EV +'+fmt(p.ev*100),'signalTag evTag'));
  const name=el('div','','rankedName'),rank=el('span','#'+(i+1),'rankTag'+(i===0?' first':''));
  name.append(rank,field(p.player,p.event));
  const prob=stat(p,true),level=grade(p.p),chip=el('span',level,'gradeTag grade'+level[0]);
  chip.setAttribute('aria-label','Vegas probability grade '+level);
  prob.append(chip);
  row.append(name,field(p.side.toUpperCase()+' '+p.line,market(p)),field(String(p.vegas),p.books+' books'),prob,stat(p,false),actions);
  bindLine(row,actions,p);
  sheet.append(row);
 });
 body.append(sheet,el('p','Showing '+Math.min(10,list.length)+' of '+list.length+' supported lines. Estimates can change.') );
}
function render(){
 // Only draw pick cards when the user has requested them.
 if(view!=='picks'){body.replaceChildren();return}
 body.replaceChildren();$('hubTitle').textContent='Quick Picks';
 $('hubFilters').hidden=!board;
 if(!board){
  if(typeof currentController!=='undefined' && currentController && !currentController.signal.aborted){
   msg.textContent='Updating odds…';
   
   return;
  }
  msg.textContent='';
  const intro=el('div','','intro');
  intro.append(el('strong','Start with a matchup'),el('p','Choose a sport and a game, then tap Load Data to rank player props and build a slip.'));
  body.append(intro);return
 }
 msg.textContent=board.date+' · '+platformNames[book.value]+' · Select a line to add it to your tracker.';
 ranking();
}

function finishLoad(){
 showSelectedView();
 if(board || (view!=='picks'))return;
 msg.textContent='No new odds loaded. Check your filters and account access, then retry.';
 body.replaceChildren(btn('Retry',()=>$('loadData').click(),'primary'));
}
function resetView(){go('picks')}
root.BTBoard={setBoard,clear,go,finishLoad,resetView};
go('picks');
root.BTBoard.version='R19';
})(typeof window!=='undefined'?window:globalThis);

// Optional cash fields. Return includes stake. An actual payout always takes priority.
function bt203Money(label,spread=null,mlb=false){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');
  d.style.cssText='box-sizing:border-box;width:min(420px,94vw);padding:22px;border-radius:18px;background:white;color:#142744;border:1px solid #d6dfed;box-shadow:0 14px 70px #10204044;max-height:90dvh;overflow:auto;margin:auto';
  d.innerHTML=`<style>dialog.bt203::backdrop{background:#09173399}dialog.bt203 label,dialog.bt203 p{display:block;color:#314865!important;font:500 14px/1.5 system-ui;text-align:left;margin:10px 0}dialog.bt203 input,dialog.bt203 select{box-sizing:border-box;width:100%;font:16px system-ui;padding:10px;border:1px solid #bccde0;border-radius:8px;background:white!important;color:#142744!important;margin:4px 0}dialog.bt203 button{font:600 15px system-ui;padding:12px 15px;border-radius:10px;background:#204db6;color:white;border:0;cursor:pointer}</style>
  <form style="display:block;background:white;padding:0;margin:0"><strong style="font:700 21px system-ui;color:#142744">Save to Pick Tracker</strong>
  <p id="moneyLabel"></p>
  ${spread!==null?'<label>Selected team spread<input name="spread" type="number" step="0.01" required></label>':''}
  ${mlb===true?'<label>MLB gamePk (optional for single games)<input name="pk" type="number" min="1" max="2147483647" placeholder="Needed for doubleheaders"></label>':''}
  <label>Wager ($) · optional<input type="number" name="stake" inputmode="decimal" min="0" step=".01" max="9999999" placeholder="0.00"></label>
  <label><span class="cashCaption">Total return ($) · optional</span><input type="number" name="paid" inputmode="decimal" min="0" step=".01" max="9999999" placeholder="Total returned"></label>
  <label>Payout type<select name="kind"><option value="expected">Potential return if won</option><option value="actual">Already paid — actual return</option></select></label>
  <p class="explain"></p><div style="display:flex;gap:8px;justify-content:end"><button type="button" style="background:#e6edf9;color:#16345a">Cancel</button><button type="submit">Save slip</button></div></form>`;
  d.className='bt203';document.body.append(d);
  const f=d.querySelector('form'),el=f.elements;
  d.querySelector('#moneyLabel').textContent=label;
  // BTBT-R25D + BTBT-R25E
  const multi=Array.isArray(mlb)&&mlb.length>=2;
  if(multi){
    const group=document.createElement('section');
    group.style.cssText='background:#f1f6fe;border-radius:12px;padding:2px 12px;margin:10px 0';
    group.innerHTML=`<label>Entry type<select name="entrymode"><option value="review">Review mixed results</option><option value="power">Power · All picks must hit</option><option value="flex">Flex · Partial payouts</option></select></label>
    <div class="tiers"><p>Enter total dollars returned, including the wager. Leave unknown amounts blank for review. Enter 0 for no payout.</p>
    <label>${mlb.length-1} of ${mlb.length} hit · total return ($)<input name="one" type="number" min="0" step=".01" max="9999999" inputmode="decimal" placeholder="Optional"></label>
    <label>${mlb.length-2} of ${mlb.length} hit · total return ($)<input name="two" type="number" min="0" step=".01" max="9999999" inputmode="decimal" placeholder="Optional"></label></div>`;
    f.querySelector('.explain').before(group);
  }
  const summary=document.createElement('div');
  summary.style.cssText='background:#10284b;color:#fff;padding:12px;border-radius:10px;font:500 14px/1.5 system-ui';
  summary.setAttribute('aria-live','polite');
  f.querySelector('.explain').before(summary);
  const preview=()=>{
    const actual=el.kind.value==='actual';
    const flex=multi&&!actual&&el.entrymode.value==='flex';
    d.querySelector('.cashCaption').textContent=actual?'Actual return including wager ($)':multi?mlb.length+' of '+mlb.length+' hit · total return ($)':'Total return if won ($)';
    summary.style.display=flex?'block':'none';
    summary.replaceChildren();
    if(!flex)return;
    const cash=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
    [el.paid,el.one,el.two].forEach((input,i)=>{
      if(input.disabled)return;
      const row=document.createElement('div');
      row.style.cssText='display:flex;justify-content:space-between;gap:8px;padding:5px 0;color:white';
      row.append((mlb.length-i)+'/'+mlb.length+' hit');
      const v=document.createElement('strong');
      const delta=Math.round(+input.value*100)-Math.round(+el.stake.value*100);
      v.style.color=input.value===''||!el.stake.value?'white':delta>0?'#71efbc':delta<0?'#ffb6ad':'white';
      v.textContent=input.value===''?(i?'Review':'Return unknown'):cash(+input.value)+' back'+(el.stake.value?' · '+(delta>0?'+':'')+cash(delta/100)+' net':'');
      row.append(v);summary.append(row);
    });
  };
  const ids=[];
  if(Array.isArray(mlb))mlb.forEach((p,i)=>{
   if(!String(p.sport).toLowerCase().endsWith('mlb')||p.game_pk)return;
   const l=document.createElement('label'),input=document.createElement('input');
   l.textContent=p.player+' · '+p.event+' · MLB gamePk (only needed for doubleheaders)';
   Object.assign(input,{type:'number',min:'1',max:'2147483647',step:'1',placeholder:'Optional game ID'});
   l.append(input);f.querySelector('.explain').before(l);ids[i]=input;
  });
  if(spread!==null)el.spread.value=spread;
  const show=()=>{
   if(multi){
     const flex=el.entrymode.value==='flex'&&el.kind.value==='expected';
     f.querySelector('.tiers').style.display=flex?'block':'none';
     el.one.disabled=!flex;el.two.disabled=!flex||mlb.length<3;
     el.two.parentElement.style.display=el.two.disabled?'none':'block';
     const tiers=flex&&(el.one.value!==''||(!el.two.disabled&&el.two.value!==''));
     el.stake.required=tiers;el.stake.min=tiers?'0.01':'0';
   }
   preview();const has=el.paid.value!==''&&el.stake.value!=='';
   d.querySelector('.explain').textContent=has?(el.kind.value==='actual'?'Calendar profit now: $':'Profit if won: $')+(+el.paid.value- +el.stake.value).toFixed(2)+(el.kind.value==='actual'?'':' · Check payout terms on your platform.'):'Leave both blank to track picks only. Calendar profit requires both amounts.';};
  f.oninput=show;show();
  let answer=null;
  d.onclose=()=>{d.remove();resolve(answer)};
  f.querySelector('button').onclick=()=>d.close();
  f.onsubmit=e=>{e.preventDefault();const amount=i=>i.disabled||i.value===''?null:+i.value;
    answer={...(multi?{entry_mode:el.entrymode.value,return_one:amount(el.one),return_two:amount(el.two)}:{}),gameIds:ids.map(input=>input.value?+input.value:null),stake:el.stake.value===''?null:+el.stake.value,return_amount:el.paid.value===''?null:+el.paid.value,return_kind:el.kind.value,spread:spread===null?null:+el.spread.value,pk:el.pk?.value?+el.pk.value:null};d.close()};
  d.showModal();
 });
}
