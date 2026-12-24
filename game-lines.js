const SUPABASE_URL = "https://pkvkezbakcvrhygowogx.supabase.co";
const SUPABASE_KEY ="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrdmtlemJha2N2cmh5Z293b2d4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA1NjIzMDQsImV4cCI6MjA3NjEzODMwNH0.6C4WQvS8I2slGc7vfftqU7vOkIsryfY7-xwHa7uZj_g";
// Isolated Game Lines client. Only the same public anon configuration as Player Props.
if(window.supabase?.createClient) window.supabase=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
async function glAccount(path){
  const {data:{session}}=await window.supabase.auth.getSession();
  if(!session?.access_token)throw Error("Sign in required");
  const r=await fetch(window.API_BASE+path,{signal:AbortSignal.timeout(15000),headers:{Authorization:"Bearer "+session.access_token}});
  if(!r.ok)throw Error("Account check failed");
  return r.json();
}
async function checkSubscriptionStatus(id){
  window.hasPremiumAccess=false;
  const info=await glAccount('/api/subscription-details?user_id='+encodeURIComponent(id));
  window.hasPremiumAccess=['active','pending_cancel'].includes(info.subscription_status)||Date.parse(info.access_until)>Date.now();
}
async function refreshFreePassStatus(){
  window.hasActiveFreePass=false;
  const pass=(await glAccount('/api/free-pass-status')).free_pass||{};
  window.freePassSport=pass.sport;
  window.freePassExpiresAt=pass.expires_at;
  window.hasActiveFreePass=!!pass.used&&Date.parse(pass.expires_at)>Date.now();
}
function isFreePassActiveForSport(sport){
  return window.hasActiveFreePass&&window.freePassSport===sport&&Date.parse(window.freePassExpiresAt)>Date.now();
}
let glBusy=false,glLast='';
async function initGameLines(){
 if(glBusy)return;
 glBusy=true;
 const by=id=>document.getElementById(id);
 const scope=by('glScope'),status=by('glStatus'),btn=by('loadGameLinesBtn');
 scope.disabled=true;
 btn.textContent='Loading…';
 if(glLast && glLast!==by('sportSelect').value+'|'+by('gameLinesDate').value){currentGameLines=[];by('gameLinesTimestamp').textContent='';renderGameLines();}
 status.textContent='Checking access…';
 by('slate').setAttribute('aria-busy','true');
 try{
   gameLinesSubscriptionChecked=false;
   if(!await resolveGameLinesAccess()){
     status.textContent='Unable to verify access. Sign in again or retry.';
     currentGameLines=[];renderGameLines();return;
   }
   const key=by('sportSelect').value+'|'+by('gameLinesDate').value;
   if(key!==glLast){
     document.body.classList.remove('ncaab-model-mode');
     currentGameLines=[];by('gameLinesTimestamp').textContent='';
     by('gameLinesModeNote').textContent='';by('mlbAnalyticsSummary').style.display='none';
     by('sportsbookFilters').replaceChildren();
     renderGameLines();
   }
   status.textContent='Loading lines…';
   await glFetchSlate();
   glLast=key;
   status.textContent=currentGameLines.some(game=>game.odds_stale)?'Cached lines • Prices may have changed. Refresh before using.':currentGameLines.length?'':'No games for this date. Try another day.';
 }catch(err){
   status.textContent='Could not load lines. '+(currentGameLines.length?'Showing the previous snapshot. ':'')+'Tap Refresh lines to retry.';
   console.warn('Game Lines load failed',err.name);
 }finally{
   by('slate').setAttribute('aria-busy','false');scope.disabled=false;btn.textContent='Refresh lines';glBusy=false;
 }
}
let currentGameLines = [];
let visibleBooks = new Set();
let bookDisplayNames = {};
const NEWS_WARNING_THRESHOLD = 6;
let sortField = "edge";   // default sort
let sortDirection = "desc";
let searchFilter = "";
let currentViewMode="quick";
let positiveEvOnly = false; // +EV means >0% estimated EV, never point-spread edge

// User-selectable sportsbook spread filter. 50 (maximum) means OFF.
// Setting affects display/export ONLY. It never changes model or betting calculations.
const BTBT_SPREAD_CAP_KEY = "btbt_game_lines_max_spread_v1";
function btbtLoadSpreadCap() {
  try {
    const n = Number(window.localStorage.getItem(BTBT_SPREAD_CAP_KEY));
    if (Number.isFinite(n) && n >= 5 && n < 50) return Math.round(n);
  } catch (_) {}
  return 50;
}
let btbtSpreadCap = btbtLoadSpreadCap();
function btbtActiveSpreadCap() { return btbtSpreadCap >= 50 ? null : btbtSpreadCap; }
function btbtFiniteNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
// NCAAB: use the actual legacy recommended sportsbook spread, not Ben's projected spread.
// For no-recommendation games, use the supplied home-team Vegas consensus.
function btbtNcaabLineToCap(game) {
  return btbtFiniteNumber(
    game?.recommended_spread != null ? game.recommended_spread : game?.consensus_home
  );
}
// Football: only spread-market rows are capped. Moneylines/totals pass through.
function btbtMarketRowAllowed(row) {
  const limit = btbtActiveSpreadCap();
  if (limit === null || !isNcaafMarketMode()) return true;
  const market = String(row?.market || "").toLowerCase();
  if (market !== "spreads" && market !== "spread") return true;
  const point = btbtFiniteNumber(row?.point);
  return point !== null && Math.abs(point) <= limit + 1e-8;
}
function btbtRefreshSpreadCapControl() {
  const wrapper = document.getElementById("gameLinesSpreadCapControl");
  const slider = document.getElementById("gameLinesSpreadCap");
  const output = document.getElementById("gameLinesSpreadCapValue");
  const footballOrBasketball = ["basketball_ncaab", "americanfootball_ncaaf"]
    .includes(document.getElementById("sportSelect")?.value);
  if (wrapper) wrapper.hidden = !footballOrBasketball;
  if (slider) {
    slider.value = String(btbtSpreadCap);
    slider.setAttribute("aria-valuetext", btbtActiveSpreadCap() === null
      ? "No cap" : `Maximum absolute spread ${btbtSpreadCap} points`);
  }
  if (output) output.textContent = btbtActiveSpreadCap() === null
    ? "No cap" : `±${btbtSpreadCap} pts`;
}


function isNcaabGameLines() {
  return document.getElementById("sportSelect")?.value === "basketball_ncaab";
}

// All NCAAB views use the EXISTING backend spread model.
// Spread-point differences are NOT percentage expected value.
function hasLegacySpreadLean(game) {
  return Boolean(game?.recommended_team && game?.recommended_spread != null &&
    game?.model_spread != null);
}

function hasPositiveEstimatedEV(game) {
  if (game?.mode === "basketball_model" || game?.sport === "basketball_ncaab") {
    return hasLegacySpreadLean(game); // NCAAB filter is labeled Spread Leans (not +EV)
  }
  const rows = [...(game?.market_board || []), ...(game?.market_picks || [])]
    .filter(btbtMarketRowAllowed);
  return rows.some(row => row?.expected_value_pct != null &&
    Number.isFinite(Number(row.expected_value_pct)) && Number(row.expected_value_pct) > 0 &&
    !game?.is_live);
}

function gamePassesGameLinesFilters(game) {
  const searchOk = !searchFilter ||
    `${game?.event_title || ""} ${game?.home_team || ""} ${game?.away_team || ""}`
      .toLowerCase().includes(searchFilter);
  if (!searchOk) return false;
  const cap = btbtActiveSpreadCap();
  if (cap !== null && isNcaabGameLines()) {
    const vegas = btbtNcaabLineToCap(game);
    if (vegas === null || Math.abs(vegas) > cap + 1e-8) return false;
  }
  if (cap !== null && document.getElementById("sportSelect")?.value === "americanfootball_ncaaf") {
    const rows = [...(game?.market_board || []), ...(game?.market_picks || [])];
    if (!rows.some(btbtMarketRowAllowed)) return false;
  }
  return !positiveEvOnly || hasPositiveEstimatedEV(game);
}

function isPositiveModelRow(row) {
  return row?.expected_value_pct != null &&
    Number.isFinite(Number(row.expected_value_pct)) && Number(row.expected_value_pct) > 0;
}

function updatePositiveEvButton() {
  const btn = document.getElementById("gameLinesPositiveEvOnly");
  if (!btn) return;
  btn.setAttribute("aria-pressed", String(positiveEvOnly));
  btn.classList.toggle("active", positiveEvOnly);
  const ncaab = isNcaabGameLines();
  btn.textContent = ncaab
    ? (positiveEvOnly ? "✓ Spread Leans" : "Spread Leans")
    : (positiveEvOnly ? "✓ +EV Only" : "+EV Only");
  btn.title = ncaab
    ? "Show only legacy-model recommended spreads. These are point edges, not calculated +EV percentages."
    : "Show only matchups with positive estimated EV from priced markets.";
}

function applyGameLinesView() {
  if(r25Active())return r25Render();
  const selectedSport = document.getElementById("sportSelect")?.value;
  const ncaab = selectedSport === "basketball_ncaab" &&
    currentGameLines.length > 0 && !isMarketEvMode(currentGameLines?.[0]?.mode);
  const isCard = currentViewMode === "card";
  const isQuick = currentViewMode === "quick";
  document.getElementById('glMarket').hidden=isCard||isQuick||!isMarketEvMode(currentGameLines[0]?.mode);
  const tablePanel = document.getElementById("gameLinesResults");
  const cardPanel = document.getElementById("gameLinesCardView");
  const forecastPanel = document.getElementById("ncaabForecastBoard");
  const quickPanel = document.getElementById("gameLinesQuickPicks");
  const quickBtn = document.getElementById("quickPicksViewBtn");
  const tableBtn = document.getElementById("tableViewBtn");
  const cardBtn = document.getElementById("cardViewBtn");

  tableBtn?.classList.toggle("active", !isCard && !isQuick);
  cardBtn?.classList.toggle("active", isCard);
  quickBtn?.classList.toggle("active", isQuick);
  tableBtn?.setAttribute("aria-pressed", String(!isCard && !isQuick));
  cardBtn?.setAttribute("aria-pressed", String(isCard));
  quickBtn?.setAttribute("aria-pressed", String(isQuick));

  if (tablePanel) {
    tablePanel.style.display = (isCard || isQuick) ? "none" : "block";
    tablePanel.classList.toggle("btbt-hidden-panel", isCard || isQuick);
  }
  if (forecastPanel) forecastPanel.hidden = !ncaab || !isCard;
  if (cardPanel) cardPanel.style.display = isCard && !ncaab ? "grid" : "none";
  if (quickPanel) quickPanel.hidden = !isQuick;
  if(isQuick){
    document.querySelectorAll(".game-lines-horizontal-scroll").forEach(el=>el.remove());
    renderQuickPicksView();
  }

  if (isCard && !ncaab && currentGameLines.length) {
    renderGameCards();
    document.querySelectorAll(".game-lines-horizontal-scroll").forEach(el => el.remove());
  } else if (!isCard && !isQuick) {
    const scrollWrapper = tablePanel?.querySelector(".table-scroll-wrapper");
    if (scrollWrapper && typeof attachGameLinesHorizontalScrollbar === "function") {
      attachGameLinesHorizontalScrollbar(scrollWrapper);
    }
  }
  updatePositiveEvButton();
  btbtRefreshSpreadCapControl();
}

let currentMlbView = "odds"; // odds | value | live
let liveOddsRefreshTimer = null;

function isMarketEvMode(mode) {
  return mode === "mlb_market" || mode === "ncaaf_market";
}

function isMarketEvSport(sport) {
  return sport === "baseball_mlb" || sport === "americanfootball_ncaaf";
}

function isNcaafMarketMode() {
  return currentGameLines?.[0]?.mode === "ncaaf_market";
}

function marketSportLabel() {
  return isNcaafMarketMode() ? "NCAAF" : "MLB";
}

function showMarketRowBreakdown(game, pick = null) {
  if (game?.mode === "ncaaf_market" || ["NCAAF Market EV v1", "NCAAF EV+ v2"].includes(game?.model_version)) {
    window.showNcaafMarketBreakdown(game, pick);
    return;
  }

  window.showMlbModelBreakdown(game, pick);
}

// =====================================================
// 🔐 GAME LINES ACCESS
// Premium = all Game Lines
// MLB Free Pass = MLB + today only
// =====================================================

let gameLinesIsMlbTrial = false;
let gameLinesSubscriptionChecked = false;

function getGameLinesCentralTodayYMD() {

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

  const getPart = type =>
    parts.find(part => part.type === type)?.value;

  return (
    `${getPart("year")}-` +
    `${getPart("month")}-` +
    `${getPart("day")}`
  );
}


async function resolveGameLinesAccess() {

  try {

    const {
      data: { session }
    } =
      await window.supabase.auth.getSession();


    // =====================================================
    // 🚫 MUST BE SIGNED IN
    // =====================================================

    if (!session?.user) {

      alert(
        "Please sign in to access Game Lines."
      );


      window.location.href =
        "index.html";


      return false;
    }


    // =====================================================
    // 💳 LOAD SUBSCRIPTION STATE ONCE
    // =====================================================

    if (
      !gameLinesSubscriptionChecked &&
      typeof checkSubscriptionStatus ===
        "function"
    ) {

      await checkSubscriptionStatus(
        session.user.id
      );


      gameLinesSubscriptionChecked =
        true;
    }


    // =====================================================
    // 🎟️ REFRESH FREE TRIAL STATE
    //
    // Important:
    // The trial can expire while this page is open.
    // =====================================================

    if (
      !window.hasPremiumAccess &&
      typeof refreshFreePassStatus ===
        "function"
    ) {

      await refreshFreePassStatus();
    }


    // =====================================================
    // 🎟️ UNIVERSAL 24-HOUR TRIAL
    // =====================================================

    const hasUniversalTrial =
      Boolean(

        window.hasActiveFreePass &&

        String(
          window.freePassSport ||
          ""
        )
          .trim()
          .toLowerCase() ===
            "all_access" &&

        window.freePassExpiresAt &&

        new Date(
          window.freePassExpiresAt
        ) > new Date()

      );


    // =====================================================
    // ⚾ LEGACY MLB PASS
    //
    // Keep this only so an old MLB-only trial that was
    // activated before this update can finish normally.
    // =====================================================

    const hasLegacyMlbPass =
      Boolean(

        window.hasActiveFreePass &&

        String(
          window.freePassSport ||
          ""
        )
          .trim()
          .toLowerCase() ===
            "baseball_mlb" &&

        typeof isFreePassActiveForSport ===
          "function" &&

        isFreePassActiveForSport(
          "baseball_mlb"
        )

      );


    // =====================================================
    // ⚾ LEGACY MLB MODE
    //
    // Universal trials are NOT MLB trial mode.
    // =====================================================

    gameLinesIsMlbTrial =
      !window.hasPremiumAccess &&
      hasLegacyMlbPass &&
      !hasUniversalTrial;


    // =====================================================
    // 🔒 ACCESS REQUIRED
    // =====================================================

    const hasGameLinesAccess =
      Boolean(
        window.hasPremiumAccess ||
        hasUniversalTrial ||
        hasLegacyMlbPass
      );


    if (!hasGameLinesAccess) {

      alert(
        "Your 24-hour Full Access Trial has ended. " +
        "Upgrade to Premium to continue using Game Lines."
      );


      window.location.href =
        "index.html";


      return false;
    }


    // =====================================================
    // 🎛️ CONTROLS
    // =====================================================

    const sportSelect =
      document.getElementById(
        "sportSelect"
      );


    const dateInput =
      document.getElementById(
        "gameLinesDate"
      );


    const marchMadnessBtn =
      document.getElementById(
        "gameLinesMarchMadnessBtn"
      );


    // =====================================================
    // ⚾ LEGACY MLB-ONLY TRIAL
    //
    // Only old MLB passes get locked.
    // =====================================================

    if (gameLinesIsMlbTrial) {

      const today =
        getGameLinesCentralTodayYMD();


      if (sportSelect) {

        sportSelect.value =
          "baseball_mlb";


        sportSelect.disabled =
          true;


        sportSelect.title =
          "Your legacy Free Pass includes MLB only.";
      }


      if (dateInput) {

        dateInput.value =
          today;


        dateInput.min =
          today;


        dateInput.max =
          today;


        dateInput.disabled =
          true;


        dateInput.title =
          "Your legacy MLB Free Pass includes today's slate only.";
      }


      if (marchMadnessBtn) {

        marchMadnessBtn.style.display =
          "none";
      }


      console.log(
        "⚾ Game Lines running in legacy MLB Free Pass mode"
      );

    }


    // =====================================================
    // 💳 PREMIUM OR UNIVERSAL TRIAL
    //
    // Full normal Game Lines access.
    // =====================================================

    else {

      if (sportSelect) {

        sportSelect.disabled =
          false;


        sportSelect.title =
          "";
      }


      if (dateInput) {

        dateInput.disabled =
          false;


        dateInput.removeAttribute(
          "min"
        );


        dateInput.removeAttribute(
          "max"
        );


        dateInput.title =
          "";
      }


      if (marchMadnessBtn) {

        marchMadnessBtn.style.display =
          "";
      }


      console.log(
        window.hasPremiumAccess
          ? "💳 Game Lines Premium access confirmed"
          : "🎟️ Game Lines Full Access Trial confirmed"
      );

    }


    return true;


  } catch (err) {

    console.error(
      "❌ Game Lines access check failed:",
      err
    );


    return false;
  }

}

// =====================================================
// MODEL DEBUG MODE STATE
// =====================================================

window.modelDebugMode = false;


// =====================================================
// ⭐ Primary books shown by default
// =====================================================

const PRIMARY_BOOKS = new Set([
  "draftkings",
  "fanduel",
  "betmgm",
  "fanatics",
  "williamhill_us",
  "betrivers"
]);


const BOOK_PREFS_STORAGE_KEY = "bentherebetthat_game_line_books";

function loadSavedBookPreferences(availableBooks) {
  try {
    const saved = JSON.parse(localStorage.getItem(BOOK_PREFS_STORAGE_KEY) || "null");

    if (Array.isArray(saved)) {
      const valid = saved.filter(book => availableBooks.includes(book));
      if (valid.length) return new Set(valid);
    }
  } catch (err) {
    console.warn("Unable to load sportsbook preferences:", err);
  }

  return new Set(
    availableBooks.filter(book => PRIMARY_BOOKS.has(book))
  );
}

function saveBookPreferences() {
  try {
    localStorage.setItem(
      BOOK_PREFS_STORAGE_KEY,
      JSON.stringify([...visibleBooks])
    );
  } catch (err) {
    console.warn("Unable to save sportsbook preferences:", err);
  }
}

function setVisibleBooks(bookKeys) {
  visibleBooks = new Set(bookKeys);
  saveBookPreferences();
  renderSportsbookFilters();
  renderGameLines();
}


// =====================================================
// 📈 Game Lines EV — Rendering + Pick Tracker Integration
// =====================================================

// =====================================================
// 📈 Game Lines EV — Rendering + Pick Tracker Integration
// =====================================================
async function glFetchSlate(){
  if(r25Active())return r25Load();
  const container=document.getElementById('gameLinesResults');
    const dateInput =
      document.getElementById("gameLinesDate");

    // =====================================================
    // 🏟️ GET SELECTED SPORT
    // =====================================================
    let selectedSport =
      document.getElementById("sportSelect")?.value ||
      "basketball_ncaab";

    // =====================================================
// ⚾ LEGACY MLB-ONLY FREE PASS
//
// New all_access trials DO NOT enter this block.
// This exists only for users who activated the old
// MLB-specific pass before the universal trial update.
// =====================================================

if (gameLinesIsMlbTrial) {

  selectedSport =
    "baseball_mlb";


  const today =
    getGameLinesCentralTodayYMD();


  if (dateInput) {

    dateInput.value =
      today;

  }

}

    // =====================================================
    // 🌐 BUILD GAME LINES URL
    // =====================================================
    let url =
      `${window.API_BASE}/api/game-lines` +
      `?sport=${encodeURIComponent(selectedSport)}`;

    if (dateInput?.value) {
      url +=
        `&date=${encodeURIComponent(dateInput.value)}`;
    }

    // =====================================================
    // 🔐 GET AUTHENTICATED SESSION
    // =====================================================
    const {
      data: { session }
    } =
      await window.supabase.auth.getSession();

    if (!session?.access_token) {
      throw new Error(
        "No authenticated session."
      );
    }

    // =====================================================
    // 📡 LOAD GAME LINES WITH AUTH TOKEN
    // =====================================================
    const res =
      await fetch(
        url,
        {
          signal:AbortSignal.timeout(85000),
          headers: {
            Authorization:
              `Bearer ${session.access_token}`
          }
        }
      );

    if (!res.ok) {

      const body =
        await res.text();

      throw new Error(
        `Game Lines request failed ${res.status}: ${body}`
      );
    }

    const games = await res.json();
    if(!Array.isArray(games))throw Error("Invalid slate");

    // =====================================================
    // 🚫 NO GAMES
    // =====================================================
    if (
      !Array.isArray(games) ||
      games.length === 0
    ) {

      currentGameLines = [];
      for(const id of ['gameLinesTimestamp','gameLinesModeNote','sportsbookFilters'])document.getElementById(id).replaceChildren();
      document.getElementById('mlbAnalyticsSummary').style.display='none';
      renderNcaabForecastBoard();
      container.innerHTML = "No games found";
      document.getElementById("gameLinesCardView")?.replaceChildren();
      applyGameLinesView();
      return;
    }
    
currentGameLines = games;


// 📊 Update analytical market snapshot
renderMarketAnalyticsSummary();


const currentMode =
  games[0]?.mode || "";
const isMarketMode = isMarketEvMode(currentMode);
const isNcaafMode = currentMode === "ncaaf_market";

const mlbTabs =
  document.getElementById(
    "mlbViewTabs"
  );

if (mlbTabs) {
  mlbTabs.style.display = isMarketMode
    ? "flex"
    : "none";
}

const oddsTabButton =
  document.getElementById("mlbOddsScreenBtn");
const valueTabButton =
  document.getElementById("mlbValuePicksBtn");
const liveTabButton =
  document.getElementById("mlbLiveOddsBtn");

if (oddsTabButton) {
  oddsTabButton.textContent =
    isNcaafMode
      ? "📚 NCAAF Odds"
      : "📚 Pregame Odds";
}

if (valueTabButton) {
  valueTabButton.textContent =
    isNcaafMode
      ? "💰 NCAAF EV+ Picks"
      : "🧠 Value Picks";
}

if (liveTabButton) {
  liveTabButton.textContent = "🔴 Live Odds";
}

const modeNote = document.getElementById("gameLinesModeNote");
if (modeNote) {
  if (isNcaafMode) {
    modeNote.innerHTML =
      "🏈 NCAAF EV+ v2: multi-book no-vig market remains the anchor. Pregame spreads add a conservative SP+/Team Model v2 adjustment; moneylines and totals stay market-only. Lean = 1%+ EV; Value = 3%+ EV; Strong Value = 5%+ EV with book-count safeguards.";
  }
  else if (currentMode === "mlb_market") {
    modeNote.innerHTML =
      "⚾ MLB Model v3: Lean = 0.5%–1.99% EV with 3+ books; Value = 2%+ EV with 3+ books; Strong Value = 4%+ EV, High confidence, and 4+ books. Only Value and Strong Value enter the official tracked record.";
  }
  else {
    modeNote.innerHTML =
      "🏀 NCAAB uses one Torvik-based legacy spread model in both Table and Card view. Spread Leans are recommendations based on spread-point differences, not verified +EV percentages.";
  }
}


// =====================================================
// ✅ Build bookDisplayNames + visibleBooks safely
// =====================================================

// Pull display names if backend provides them
bookDisplayNames = games[0].book_names || {};

// Find a valid sample team to derive books from
const sampleGame = games[0];

let sampleTeam = null;

if (sampleGame?.home_team && sampleGame?.books?.[sampleGame.home_team]) {
  sampleTeam = sampleGame.home_team;
}
else if (sampleGame?.away_team && sampleGame?.books?.[sampleGame.away_team]) {
  sampleTeam = sampleGame.away_team;
}
else {
  // fallback: use any available team key in books
  const teamKeys = Object.keys(sampleGame?.books || {});
  if (teamKeys.length)
    sampleTeam = teamKeys[0];
}

// derive books from actual data
let derivedBooks = [];

if (sampleTeam && sampleGame?.books?.[sampleTeam]) {
  derivedBooks = Object.keys(sampleGame.books[sampleTeam]);
}

// if backend didn't send display names, use raw book keys
if (!bookDisplayNames || Object.keys(bookDisplayNames).length === 0) {

  bookDisplayNames = {};

  derivedBooks.forEach(book => {
    bookDisplayNames[book] = book;
  });

}

// final visibleBooks set
visibleBooks = new Set(
  Object.keys(bookDisplayNames).length
    ? Object.keys(bookDisplayNames)
    : derivedBooks
);

// debug (optional)
console.log("📚 visibleBooks:", [...visibleBooks]);
console.log("📚 bookDisplayNames:", bookDisplayNames);

// =====================================================
// 🕒 Show last refresh timestamp (from backend) — CST SAFE
// =====================================================

const tsEl = document.getElementById("gameLinesTimestamp");

if (tsEl && games?.length) {

  const raw =
    games[0].last_updated_iso ??   // preferred if backend sends ISO
    games[0].last_updated ??       // fallback
    null;

  let formatted = "";

  if (!raw) {

    formatted = "";

  }
  // If backend already sent CST text, just display it
  else if (typeof raw === "string" && /CST|CDT/i.test(raw)) {

    formatted = raw;

  }
  // Otherwise parse and convert to Central Time
  else {

    const d = new Date(raw);

    if (!isNaN(d.getTime())) {

      formatted = d.toLocaleString("en-US", {
        timeZone: "America/Chicago",
        month: "numeric",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }) + " CST";

    } else {

      formatted = String(raw);

    }

  }

  tsEl.innerText = formatted ? `Last refreshed: ${formatted}` : "";

}


// =====================================================
// 📚 Initialize visible books (PRIMARY only by default)
// =====================================================

visibleBooks = loadSavedBookPreferences(
  Object.keys(bookDisplayNames)
);


// =====================================================
// 🎛 Render filters and table
// =====================================================

renderSportsbookFilters();

renderGameLines();

document.getElementById("exportGameLinesCsv")
  ?.addEventListener("click", exportGameLinesCSV);

}
// =====================================================
// 🎯 EDGE CLASSIFICATION
// =====================================================

function getEdgeClass(edge) {

  if (edge == null) return "";

  if (Math.abs(edge) >= 3) return "edge-strong";

  if (Math.abs(edge) >= 2) return "edge-moderate";

  return "";
}


// =====================================================
// ⚠️ LINE DISCREPANCY DETECTOR
// =====================================================

function isLineDiscrepancy(game, team, book) {

  const spreads = Object.values(game.books?.[team] || {})
    .filter(v => v != null);

  if (spreads.length < 2) return false;

  const min = Math.min(...spreads);
  const max = Math.max(...spreads);

  return Math.abs(max - min) >= 1;
}


// =====================================================
// 💰 MODEL RECOMMENDATION
// =====================================================

function getRecommendation(game) {

  if (game.edge == null) return "-";

  // positive edge = home value
  if (game.edge >= 1)
    return game.home_team;

  // negative edge = away value
  if (game.edge <= -2)
    return game.away_team;

  return "-";
}


// =====================================================
// 📊 EDGE FORMATTER (ADD THIS HERE)
// =====================================================
function formatEdge(edge, teamSpread) {

  if (edge == null)
    return "-";

  const absEdge = Math.abs(edge).toFixed(2);

  let strength = "";

  if (Math.abs(edge) >= 5)
    strength = "Strong Value";
  else if (Math.abs(edge) >= 3)
    strength = "Moderate Value";
  else if (Math.abs(edge) >= 1.5)
    strength = "Lean Value";
  else
    strength = "Weak Value";

  const side = teamSpread > 0
    ? "Underdog"
    : "Favorite";

  return `
    <div class="edge-container">
      <div class="edge-number">${absEdge}</div>
      <div class="edge-label">${strength} (${side})</div>
    </div>
  `;
}


// =====================================================
// 📊 Render Game Lines Table
// =====================================================

function renderGameLines() {
  if(r25Active())return r25Render();
  if(!currentGameLines.length){
    for(const id of ['gameLinesCardView','gameLinesResults','ncaabForecastBoard'])document.getElementById(id).replaceChildren();
    applyGameLinesView();return;
  }
  if(currentViewMode==='quick'){applyGameLinesView();return}

  const container = document.getElementById("gameLinesResults");
  renderNcaabForecastBoard();

  if (positiveEvOnly && !currentGameLines.some(gamePassesGameLinesFilters)) {
    container.innerHTML = `<div class="btbt-ev-empty">${btbtActiveSpreadCap() !== null
      ? "No games match your maximum spread and value filters. Raise the cap or turn off the filter."
      : (isNcaabGameLines()
        ? "No legacy spread leans match the selected date and search. Turn off Spread Leans to see all games."
        : "No matchups with positive estimated EV for the selected date and search. Turn off +EV Only to see the full slate.")}</div>`;
    applyGameLinesView();
    return;
  }

  if (isMarketEvMode(currentGameLines?.[0]?.mode)) {
    renderMlbMarketPicks();
    applyGameLinesView();
    return;
  }

  container.innerHTML = "";

  const table = document.createElement("table");

  table.className = "odds-table";

  let header = `
    <thead>
      <tr>
        <th class="sortable" onclick="sortGames('game')">
      Game
      <span class="sort-arrows">
        <span class="${sortField === 'game' && sortDirection === 'asc' ? 'active' : ''}">▲</span>
        <span class="${sortField === 'game' && sortDirection === 'desc' ? 'active' : ''}">▼</span>
      </span>
    </th>
        <th class="sortable" onclick="sortGames('time')">
      Time
      <span class="sort-arrows">
        <span class="${sortField === 'time' && sortDirection === 'asc' ? 'active' : ''}">▲</span>
        <span class="${sortField === 'time' && sortDirection === 'desc' ? 'active' : ''}">▼</span>
      </span>
    </th>
        <th class="team-col">Team</th>
  `;

    // ✅ Restore sportsbook headers
  visibleBooks.forEach(book => {

    header += `
      <th>
        ${bookDisplayNames?.[book] || book}
      </th>
    `;

  });

  header += `
    
    <th class="model-col">
      Ben's Model
      <span class="info-icon"
        title="Predicted point spread using Torvik efficiency ratings, tempo, defense vs. offense allowed and blended with 6 Major books!.">
        ⓘ
      </span>
    </th>

    <th class="sortable" onclick="sortGames('edge')">
     Edge
     <span class="sort-arrows">
        <span class="${sortField === 'edge' && sortDirection === 'asc' ? 'active' : ''}">▲</span>
        <span class="${sortField === 'edge' && sortDirection === 'desc' ? 'active' : ''}">▼</span>
     </span>
      <span class="info-icon"
        title="Difference between Ben's Model and sportsbook consensus">
       ⓘ
      </span>
   
    <th class="recommend-col">
      Legacy Spread Lean
      <span class="info-icon" title="From the original point-spread model; NOT an EV percentage or backtested pick.">ⓘ</span>
    </th>

    <th class="add-col">Add to Pick Tracker</th>

      </tr>
    </thead>
    <tbody></tbody>
  `;

  table.innerHTML = header;

  const tbody = table.querySelector("tbody");


const filteredGames = currentGameLines.filter(gamePassesGameLinesFilters);

// ✅ ONLY ONE forEach
filteredGames.forEach(game => {

  const teams = [game.home_team, game.away_team];

  teams.forEach((team, index) => {

    const tr = document.createElement("tr");

    tr.style.cursor = "pointer";

 tr.addEventListener("click", () => {

  // NCAAB always has a working detail view; other legacy behavior is preserved.
  if (game?.sport !== "basketball_ncaab" && !window.modelDebugMode)
    return;

  // Remove highlight from all rows
  document.querySelectorAll(".model-row-active")
    .forEach(r => r.classList.remove("model-row-active"));

  // Highlight this row
  tr.classList.add("model-row-active");

  window.showModelBreakdown(game);

});

    // ✅ Preserve row styling
    if (index === 0)
      tr.classList.add("game-start-row");

    if (index === 1)
      tr.classList.add("game-end-row");


    let rowHTML = "";

    // =====================================================
    // ✅ Only show game + CST time on first row
    // =====================================================
    if (index === 0) {

      const displayTime =
       game.game_time_display ||
        new Date(game.game_timestamp * 1000).toLocaleString("en-US", {
          timeZone: "America/Chicago",
          month: "numeric",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true
        });

      rowHTML += `
      <td rowspan="2">${game.event_title}</td>

      <td rowspan="2"
          class="game-time-cell"
          data-timestamp="${game.game_timestamp}">
          ${displayTime}
      </td>
    `;
    }

    rowHTML += `<td class="team-col">${team}</td>`;


      // ============================================
      // Render sportsbook spreads
      // ============================================

      visibleBooks.forEach(book => {

        const spread = game.books?.[team]?.[book];

        const discrepancy = isLineDiscrepancy(game, team, book);

        if (spread == null) {

          rowHTML += `<td>-</td>`;

        }
        else if (discrepancy) {

     rowHTML += `
        <td class="line-discrepancy highlight-cell">
         ${spread}
         <div class="badge">Line discrepancy</div>
       </td>
     `;

    }
        
        else {

          rowHTML += `<td>${spread}</td>`;

        }

      });


// ============================================
// Get primary spread (first available book)
// ============================================

let primarySpread = null;

for (const book of visibleBooks) {

  const s = game.books?.[team]?.[book];

  if (s !== null && s !== undefined) {
    primarySpread = s;
    break;
  }
}



// ============================================
// ✅ EDGE display — USE BACKEND VALUE ONLY
// ============================================

// ============================================
// ✅ EDGE display — show Consensus edge + Book edge
// ============================================

let edgeCell = "-";

// 1) Consensus edge (backend)
const consensusEdge =
  (game.recommended_team &&
   team === game.recommended_team &&
   game.recommended_edge != null)
    ? Number(game.recommended_edge)
    : null;

// 2) Book edge (based on the book line shown in this row)
let bookEdge = null;

if (primarySpread != null && game.model_spread != null) {

  // model_spread = HOME margin (home − away)
  const modelHomeMargin = Number(game.model_spread);

  // convert vegas spread → HOME margin
  const vegasHomeMargin =
    (team === game.home_team)
      ? -Number(primarySpread)
      : Number(primarySpread);

  // edge = model − vegas
  const homeEdge = modelHomeMargin - vegasHomeMargin;

  // convert back to team perspective
  bookEdge =
    (team === game.home_team)
      ? homeEdge
      : -homeEdge;
}
// Edge badge formatter
function edgeBadge(edgeValue) {

  const absEdge = Math.abs(edgeValue);

  const cls =
    absEdge >= 5 ? "edge-strong" :
    absEdge >= 3 ? "edge-moderate" :
    absEdge >= 2 ? "edge-lean" :
    absEdge >= 1 ? "edge-weak" :
    "edge-minimal";

  const label =
    absEdge >= 3 ? "🔥 Strong" :
    absEdge >= 2 ? "Bet" :
    absEdge >= 1 ? "Lean" :
    "Minimal";

  return `<span class="${cls}">${absEdge.toFixed(2)} <div class="edge-label">${label}</div></span>`;
}

// Build cell: consensus on top, book edge below (if available)
if (consensusEdge != null || bookEdge != null) {

  edgeCell = `
    <div class="edge-stack">
      <div class="edge-row">
        ${consensusEdge != null ? edgeBadge(consensusEdge) : "—"}
        <div class="edge-sub">Consensus</div>
      </div>

     
  `;
}
// Recommendation display
let recommendationCell = "-";

if (
  game.recommended_team &&
  team === game.recommended_team &&
  game.recommended_spread != null
) {

  const spread =
    game.recommended_spread > 0
      ? `+${game.recommended_spread}`
      : game.recommended_spread;

  recommendationCell =
    `Take ${game.recommended_team} ${spread}`;
}

let modelCell = "-";

if (game.model_spread != null) {

  // game.model_spread = HOME margin (home − away)

  // Backend already provides Vegas-format model lines
if (team === game.home_team) {

    const v = -game.model_spread;   // home line

    modelCell = v > 0
        ? "+" + v.toFixed(2)
        : v.toFixed(2);
}

if (team === game.away_team) {

    const v = game.model_spread;    // away line

    modelCell = v > 0
        ? "+" + v.toFixed(2)
        : v.toFixed(2);
}

}



// Render
rowHTML += `
  <td class="model-col">${modelCell}<button type="button" class="ncaab-table-detail-btn" aria-label="Open Ben's model details for ${ncaabEscape(game.event_title)}">Model details</button></td>

  <td>
    ${edgeCell}
  </td>

  <td class="recommend-col">
    ${recommendationCell}
  </td>

  <td class="add-col">
    <button class="add-to-slip-btn">➕ Add</button>
  </td>
`;





tr.innerHTML = rowHTML;
tr.querySelector(".ncaab-table-detail-btn")?.addEventListener("click", e => {
  e.stopPropagation();
  window.showModelBreakdown(game);
});

// Attach Add button handler safely
const addBtn = tr.querySelector(".add-to-slip-btn");

if (addBtn) {

  addBtn.addEventListener("click", async (e) => {

  e.stopPropagation(); // prevents modal opening

  try {

      // Prevent duplicate adds
      if (addBtn.dataset.added === "true")
        return;

      const firstBook = [...visibleBooks][0];

      // =====================================================
      // Prompt user for actual spread bet
      // =====================================================

      // Default suggestion from first visible book
      const defaultSpread = game.books?.[team]?.[firstBook];

      if(!game.game_date)return alert('Refresh the game date first.');
      const cash=await bt203Money(team+' · '+game.event_title,Number.isFinite(parseFloat(defaultSpread))?parseFloat(defaultSpread):'');
      if(!cash)return;
      const spread=cash.spread;

      // ✅ FIX: ensure sport is always defined
      const selectedSport =
        document.getElementById("sportSelect")?.value ||
        window.selectedSport ||
        game?.sport ||
        "basketball_ncaab";

      // ✅ DEBUG: inspect full game object to verify available date fields
      console.log("FULL GAME OBJECT:", game);

      // ✅ FIX: use correct backend field names with safe date fallback
      const pick = {

        sport: selectedSport,

        event: game.event_title,

        event_id: game.event_id,

        game_date: game.game_date,

        player: team,

        market: "spread",

        outcome: spread < 0 ? "favorite" : "underdog",

        line: spread

      };

      // ✅ DEBUG — verify before sending
      console.log("PICK BEING SENT:", pick);
      console.log("GAME OBJECT:", game);

      // ✅ DEBUG: confirm final pick object being sent
      console.log("FINAL PICK OBJECT:", pick);

      // ✅ Ensure Supabase exists
      if (!window.supabase) {
        alert("Supabase not initialized.");
        console.error("window.supabase is missing");
        return;
      }

      const sessionResponse =
        await window.supabase.auth.getSession();

      const session = sessionResponse?.data?.session;

      

      if (!session || !session.access_token) {

        alert("Please log in first.");
        console.error("No valid Supabase session");
        return;

      }

      // ✅ Call correct manual slip endpoint
      const res = await fetch(`${window.API_BASE}/api/slips/manual`, {

        method: "POST",

        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },

        body: JSON.stringify({

          ...cash,auto_game:true,slip_type: "regular",

          platform: "sportsbook",

          // ✅ REQUIRED for backend
          sport: selectedSport,

          title: `${team} ${spread>0?"+":""}${spread} · ${game.event_title}`,

          picks: [pick]

        })

      });

      // ✅ Always log backend response
      const responseText = await res.text();

      console.log("Slip API status:", res.status);
      console.log("Slip API response:", responseText);

      if (!res.ok) {

        throw new Error(responseText);

      }

      const data = JSON.parse(responseText);

      console.log("✅ Slip created successfully:", data);

      // ✅ Visual feedback
      addBtn.dataset.added = "true";
      addBtn.innerText = "✓ Added";
      addBtn.style.backgroundColor = "#28a745";
      addBtn.style.color = "#fff";
      addBtn.style.fontWeight = "600";

    }
    catch (err) {

      console.error("❌ Failed to create slip FULL ERROR:", err);

      alert("Failed to add pick. See console.");

    }

  });

}

      tbody.appendChild(tr);

    });

  });

  // Create scroll wrapper
const wrapper = document.createElement("div");
wrapper.className = "table-scroll-wrapper";

wrapper.appendChild(table);

container.appendChild(wrapper);

// ↔️ Persistent horizontal scrollbar
attachGameLinesHorizontalScrollbar(
  wrapper
);
applyGameLinesView();

}



function renderSportsbookFilters() {

  const container = document.getElementById("sportsbookFilters");

  if (!container)
    return;

  container.innerHTML = "";

  Object.entries(bookDisplayNames).forEach(([key, name]) => {

    const label = document.createElement("label");

    const isChecked = visibleBooks.has(key);

    const check=document.createElement("input");
    check.type="checkbox";check.value=key;check.checked=isChecked;
    label.append(check," "+name);

    label.querySelector("input").addEventListener("change", e => {

      if (e.target.checked)
        visibleBooks.add(key);
      else
        visibleBooks.delete(key);

      saveBookPreferences();
      renderGameLines();

    });

    container.appendChild(label);

  });

  const popularBtn = document.getElementById("popularBooksBtn");
  const allBtn = document.getElementById("selectAllBooksBtn");
  const clearBtn = document.getElementById("clearAllBooksBtn");

  const available = Object.keys(bookDisplayNames);
  const popular = available.filter(book => PRIMARY_BOOKS.has(book));

  popularBtn?.classList.toggle(
    "active",
    popular.length > 0 &&
    popular.every(book => visibleBooks.has(book)) &&
    visibleBooks.size === popular.length
  );

  allBtn?.classList.toggle(
    "active",
    available.length > 0 &&
    available.every(book => visibleBooks.has(book))
  );

  clearBtn?.classList.toggle("active", visibleBooks.size === 0);

}

// =====================================================
// 📅 Date picker handler + initialization — CST SAFE FINAL
// =====================================================
document.addEventListener("DOMContentLoaded", () => {

  initializeFloatingTooltips();
  initializeOddsConverter();
// =====================================================
// 🎯 PROJECTED LINES — VIEW + MODAL CONTROLS
// =====================================================

const projectedLinesQualifiedOnly =
  document.getElementById(
    "projectedLinesQualifiedOnly"
  );


projectedLinesQualifiedOnly
  ?.addEventListener(
    "change",
    () => {

      renderProjectedLinesSummary();

    }
  );

// Main-page Projected Lines button
const projectedLinesRailOpenBtn =
  document.getElementById(
    "projectedLinesRailOpenBtn"
  );


// Modal
const projectedLinesModal =
  document.getElementById(
    "projectedLinesModal"
  );

const projectedLinesCloseBtn =
  document.getElementById(
    "projectedLinesCloseBtn"
  );






// =====================================================
// 🎯 MAIN PAGE — OPEN PROJECTED LINES
//
// Desktop = Rail
// Mobile = Card View
// =====================================================

projectedLinesRailOpenBtn
  ?.addEventListener(
    "click",
    () => {

      projectedLinesView =
        "card";

      renderProjectedLinesSummary();

      openProjectedLinesModal();

    }
  );

// =====================================================
// ✕ CLOSE WITH X
// =====================================================

projectedLinesCloseBtn
  ?.addEventListener(
    "click",
    () => {

      closeProjectedLinesModal();

    }
  );


// =====================================================
// CLICK BACKDROP TO CLOSE
// =====================================================

projectedLinesModal
  ?.addEventListener(
    "click",
    event => {

      if (
        event.target ===
        projectedLinesModal
      ) {

        closeProjectedLinesModal();

      }

    }
  );


// =====================================================
// ESCAPE TO CLOSE
// =====================================================

window.addEventListener(
  "keydown",
  event => {

    if (
      event.key === "Escape"
    ) {

      closeProjectedLinesModal();

    }

  }
);

// =====================================================
// 🔎 PROJECTED LINES — GAME DETAILS
// =====================================================

document.addEventListener(
  "click",
  event => {

    const detailBtn =
      event.target.closest(
        ".projected-line-detail-btn"
      );


    if (!detailBtn)
      return;


    event.preventDefault();
    event.stopPropagation();


    const eventId =
      detailBtn.dataset
        .projectedDetailEvent;


    const game =
      currentGameLines.find(
        item =>
          String(item?.event_id || "") ===
          String(eventId || "")
      );


    if (!game) {

      console.warn(
        "Projected Lines game not found:",
        eventId
      );

      return;

    }


    const rows =
      Array.isArray(game.market_board)
        ? game.market_board
        : [];


    let detailRow =
      null;


    // =====================================================
    // 🏈 NCAAF — prefer spread detail
    // =====================================================

    if (
      game.mode ===
      "ncaaf_market"
    ) {

      const spreadRows =
        rows.filter(
          row =>
            String(
              row?.market || ""
            ).toLowerCase() ===
            "spreads"
        );


      detailRow =
        projectedLineBestMarketRow(
          spreadRows
        );

    }


    // =====================================================
    // ⚾ MLB — strongest available market
    // =====================================================

    else if (
      game.mode ===
      "mlb_market"
    ) {

      detailRow =
        projectedLineBestMarketRow(
          rows
        );

    }


    returnToProjectedLinesAfterDetail = true;


// Temporarily close Projected Lines.
closeProjectedLinesModal();


// Open the existing detailed game modal.
showMarketRowBreakdown(
  game,
  detailRow
);
  }
);

const modelBtn =
  document.getElementById(
    "toggleModelDebug"
  );

if (modelBtn) {

  

  modelBtn.addEventListener("click", () => {

    const selectedSport =
      document.getElementById("sportSelect")?.value;

    if (selectedSport === "basketball_ncaab") {
      const visible = currentGameLines.filter(gamePassesGameLinesFilters);
      if (visible.length) window.showModelBreakdown(visible[0]);
      else alert("No NCAAB games match the current filters. Select a date with games or clear +EV Only.");
      return;
    }

    window.modelDebugMode = !window.modelDebugMode;

    if (window.modelDebugMode) {
      modelBtn.classList.add("active");
      modelBtn.style.background = "#4ade80";
      modelBtn.style.color = "#000";
      modelBtn.style.borderColor = "#4ade80";
    } else {
      modelBtn.classList.remove("active");
      modelBtn.style.background = "#f8fafc";
      modelBtn.style.color = "#334155";
      modelBtn.style.borderColor = "rgba(148,163,184,0.4)";
    }

    console.log("Model debug mode:", window.modelDebugMode);

  });

}
  console.log("📅 Initializing Game Lines controls");

  const dateInput = document.getElementById("gameLinesDate");
  const loadBtn = document.getElementById("loadGameLinesBtn");
  const refreshBtn = document.getElementById("refreshGameLinesBtn");
  const searchInput = document.getElementById("gameSearchInput");
  const sportSelect = document.getElementById("sportSelect");
  const spreadSlider = document.getElementById("gameLinesSpreadCap");
  let spreadCapRefreshTimer = null;
  if (spreadSlider) {
    spreadSlider.value = String(btbtSpreadCap);
    btbtRefreshSpreadCapControl();
    const updateSpreadCap = () => {
      btbtSpreadCap = Number(spreadSlider.value);
      try { window.localStorage.setItem(BTBT_SPREAD_CAP_KEY, String(btbtSpreadCap)); } catch (_) {}
      btbtRefreshSpreadCapControl();
      clearTimeout(spreadCapRefreshTimer);
      spreadCapRefreshTimer = setTimeout(() => {
        if (currentGameLines.length) renderGameLines();
      }, 125);
    };
    spreadSlider.addEventListener("input", updateSpreadCap);
    spreadSlider.addEventListener("change", updateSpreadCap);
  }

  const marchMadnessBtn =
  document.getElementById(
    "gameLinesMarchMadnessBtn"
  );


marchMadnessBtn
  ?.addEventListener(
    "click",
    () => {

      if (!window.hasPremiumAccess) {

        alert(
          "🏀 March Madness is a Premium feature."
        );

        return;
      }


      window.location.href =
        "march-madness.html";

    }
  );

  updateModelDetailButtonLabel();
  sportSelect?.addEventListener("change", updateModelDetailButtonLabel);

  const popularBooksBtn = document.getElementById("popularBooksBtn");
  const selectAllBooksBtn = document.getElementById("selectAllBooksBtn");
  const clearAllBooksBtn = document.getElementById("clearAllBooksBtn");

  popularBooksBtn?.addEventListener("click", () => {
    const popular = Object.keys(bookDisplayNames)
      .filter(book => PRIMARY_BOOKS.has(book));
    setVisibleBooks(popular);
  });

  selectAllBooksBtn?.addEventListener("click", () => {
    setVisibleBooks(Object.keys(bookDisplayNames));
  });

  clearAllBooksBtn?.addEventListener("click", () => {
    setVisibleBooks([]);
  });

  sportSelect?.addEventListener("change", () => {
    window.modelDebugMode = false;
    const modalTitle = document.querySelector("#modelBreakdownModal .analytics-header h2");
    if (modalTitle) modalTitle.textContent = "Model Breakdown";

    stopLiveOddsRefresh();
    currentMlbView = "odds";

    const mlbOddsScreenBtn =
      document.getElementById("mlbOddsScreenBtn");
    const mlbValuePicksBtn =
      document.getElementById("mlbValuePicksBtn");
    const mlbLiveOddsBtn =
      document.getElementById("mlbLiveOddsBtn");

    mlbOddsScreenBtn?.classList.add("active");
    mlbValuePicksBtn?.classList.remove("active");
    mlbLiveOddsBtn?.classList.remove("active");

    initGameLines();
  });

  // =====================================================
  // ✅ Set default date using CENTRAL TIME (FIXES SPILLOVER)
  // =====================================================

// =====================================================
// ✅ Set default date using CENTRAL TIME (FIXES SPILLOVER)
// =====================================================
if (dateInput && !dateInput.value) {

  const now = new Date();

  const central = new Date(
    now.toLocaleString("en-US", { timeZone: "America/Chicago" })
  );

  const yyyy = central.getFullYear();
  const mm = String(central.getMonth() + 1).padStart(2, "0");
  const dd = String(central.getDate()).padStart(2, "0");

  dateInput.value = `${yyyy}-${mm}-${dd}`;

  console.log("📅 Default date set (CST):", dateInput.value);

}

  // =====================================================
  dateInput?.addEventListener("change",()=>{if(!dateInput.value)dateInput.value=getGameLinesCentralTodayYMD();initGameLines()});
  // Load Games button
  // =====================================================

  if (loadBtn) {

    loadBtn.addEventListener("click", () => {

      console.log("🔄 Load Games clicked");

      initGameLines();

    });

  }

  // =====================================================
  // Refresh button
  // =====================================================

  if (refreshBtn) {

    refreshBtn.addEventListener("click", () => {

      console.log("🔄 Refresh clicked");

      initGameLines(true);

    });

  }



  // =====================================================
  // Search filter
  // =====================================================

 

  if (searchInput) {
    searchInput.addEventListener("input", e => {
      searchFilter = e.target.value.toLowerCase().trim();
      renderGameLines();
    });
  }

  document.getElementById("gameLinesPositiveEvOnly")?.addEventListener("click", () => {
    positiveEvOnly = !positiveEvOnly;
    if (positiveEvOnly && currentMlbView === "live") {
      currentMlbView = "odds";
      document.getElementById("mlbOddsScreenBtn")?.classList.add("active");
      document.getElementById("mlbLiveOddsBtn")?.classList.remove("active");
    }
    renderGameLines();
  });


// =====================================================
// 📱 Toggle Table / Card View
// =====================================================

const tableBtn = document.getElementById("tableViewBtn");
const cardBtn = document.getElementById("cardViewBtn");
const quickPicksBtn = document.getElementById("quickPicksViewBtn");
const cardView = document.getElementById("gameLinesCardView");

const mlbOddsScreenBtn = document.getElementById("mlbOddsScreenBtn");
const mlbValuePicksBtn = document.getElementById("mlbValuePicksBtn");
const mlbLiveOddsBtn = document.getElementById("mlbLiveOddsBtn");

mlbOddsScreenBtn?.addEventListener("click", () => {
  currentMlbView = "odds";
  mlbOddsScreenBtn.classList.add("active");
  mlbValuePicksBtn?.classList.remove("active");
  mlbLiveOddsBtn?.classList.remove("active");
  renderGameLines();
});

mlbValuePicksBtn?.addEventListener("click", () => {
  currentMlbView = "value";
  mlbValuePicksBtn.classList.add("active");
  mlbOddsScreenBtn?.classList.remove("active");
  mlbLiveOddsBtn?.classList.remove("active");
  renderGameLines();
});

mlbLiveOddsBtn?.addEventListener("click", () => {
  currentMlbView = "live";
  mlbLiveOddsBtn.classList.add("active");
  mlbOddsScreenBtn?.classList.remove("active");
  mlbValuePicksBtn?.classList.remove("active");
  renderGameLines();
});

tableBtn?.addEventListener("click", () => {
  currentViewMode = "table";
  renderGameLines();
});

cardBtn?.addEventListener("click", () => {
  currentViewMode = "card";
  renderGameLines();
});

quickPicksBtn?.addEventListener("click", () => {
  currentViewMode = "quick";
  renderGameLines();
});

applyGameLinesView();

// =====================================================
// Initial load after controls are initialized
// =====================================================

  initGameLines();

});

window.showModelBreakdown = function(game)
{
  if (game?.sport === "basketball_ncaab" || game?.mode === "basketball_model") {
    window.showNcaabGameBreakdown(game);
    return;
  }
  if (
    game?.mode === "ncaaf_market"
    || ["NCAAF Market EV v1", "NCAAF EV+ v2"].includes(game?.model_version)
    || document.getElementById("sportSelect")?.value === "americanfootball_ncaaf"
  ) {
    window.showNcaafMarketBreakdown(game);
    return;
  }

  if (
    game?.mode === "mlb_market"
    || game?.model_version === "MLB Model v3"
    || document.getElementById("sportSelect")?.value === "baseball_mlb"
  ) {
    window.showMlbModelBreakdown(game);
    return;
  }

  const modal = document.getElementById("modelBreakdownModal");
  const content = document.getElementById("modelBreakdownContent");

  const d = game.debug || {};

  const val = (v, digits=2) =>
    v !== undefined && v !== null && !isNaN(v)
      ? Number(v).toFixed(digits)
      : `<span class="na">N/A</span>`;

  const signed = (n, digits=2) =>
  {
    if(n === null || n === undefined || isNaN(n))
      return `<span class="na">N/A</span>`;

    const num = Number(n);
    return `${num > 0 ? "+" : ""}${num.toFixed(digits)}`;
  };

  const yesNo = (v) =>
    v === true
      ? `<span class="yes">YES</span>`
      : `<span class="no">NO</span>`;


  // MODEL INTERPRETATION updated

 
  const modelMargin = game.model_spread ?? null;

  const modelHomeLine =
    modelMargin !== null ? -Number(modelMargin) : null;

  const modelAwayLine =
    modelMargin !== null ? Number(modelMargin) : null;

  let modelFavTeam = "N/A";
  let modelFavLine = `<span class="na">N/A</span>`;

  if(modelMargin !== null)
  {
    if(modelMargin > 0)
    {
      modelFavTeam = game.home_team;
      modelFavLine = signed(modelHomeLine);
    }
    else if(modelMargin < 0)
    {
      modelFavTeam = game.away_team;
      modelFavLine = signed(modelAwayLine);
    }
    else
    {
      modelFavTeam = "Pick'em";
      modelFavLine = "0.00";
    }
  }


  const effHome =
    d.home_adj_off != null && d.home_adj_def != null
      ? d.home_adj_off - d.home_adj_def
      : null;

  const effAway =
    d.away_adj_off != null && d.away_adj_def != null
      ? d.away_adj_off - d.away_adj_def
      : null;


  const vegasHomeLine = game.consensus_home ?? null;

  const edgeHome =
    vegasHomeLine != null && modelHomeLine != null
      ? vegasHomeLine - modelHomeLine
      : null;

  const edgeAway =
    edgeHome != null ? -edgeHome : null;


  const modelError =
    vegasHomeLine != null && modelHomeLine != null
      ? modelHomeLine - vegasHomeLine
      : null;


  const raw = d.raw_spread ?? null;

  const idealScaling =
    raw != null && vegasHomeLine != null && raw !== 0
      ? -vegasHomeLine / raw
      : null;



  content.innerHTML =
  `
  <div class="model-panel">

  <div class="model-header">

    <div>

      <div class="teams">
        ${game.away_team} @ ${game.home_team}
      </div>

      ${
        modelMargin !== null
        ? `
        <div class="favorite-team" style="
          margin-top:4px;
          font-size:14px;
          color:#94a3b8;
        ">
          Model Favorite:
          <span style="
            color:#ffffff;
            font-weight:600;
            margin-left:4px;
          ">
            ${
              modelMargin > 0
                ? game.home_team
                : modelMargin < 0
                ? game.away_team
                : "Pick'em"
            }
          </span>
        </div>

        <div class="model-spread ${
          modelMargin < 0 ? "negative" : "positive"
        }" style="margin-top:2px;">
          ${
            modelMargin > 0
              ? signed(-modelMargin)
              : modelMargin < 0
              ? signed(modelMargin)
              : "0.00"
          }
        </div>
        `

        : `
        <div class="model-spread na">
          No model data available
        </div>
        `
      }

    </div>

  </div>

    <!-- TORVIK -->
    <div class="model-section">

      <div class="section-title">
        Torvik Mapping
      </div>

      <div class="grid">

        <div>Home Found</div>
        <div>${yesNo(d.home_found)}</div>

        <div>Away Found</div>
        <div>${yesNo(d.away_found)}</div>

        <div>Home Mapping</div>
        <div>${d.home_mapping ?? "NONE"}</div>

        <div>Away Mapping</div>
        <div>${d.away_mapping ?? "NONE"}</div>

      </div>

    </div>


    <!-- TEAM TABLE -->
    <div class="model-section">

      <div class="section-title">
        Team Efficiency Comparison
      </div>

      <table class="model-table">

        <thead>
          <tr>
            <th></th>
            <th>${game.away_team}</th>
            <th>${game.home_team}</th>
          </tr>
        </thead>

        <tbody>

          <tr>
            <td>Adj Off</td>
            <td>${val(d.away_adj_off,1)}</td>
            <td>${val(d.home_adj_off,1)}</td>
          </tr>

          <tr>
            <td>Adj Def</td>
            <td>${val(d.away_adj_def,1)}</td>
            <td>${val(d.home_adj_def,1)}</td>
          </tr>

          <tr>
            <td>Efficiency Rating</td>
            <td>${val(effAway)}</td>
            <td>${val(effHome)}</td>
          </tr>

          <tr>
            <td>Tempo</td>
            <td>${val(d.away_tempo,1)}</td>
            <td>${val(d.home_tempo,1)}</td>
          </tr>

          <tr>
            <td>Barthag Rating</td>
            <td>${d.away_barthag?.toFixed(4) ?? "N/A"}</td>
            <td>${d.home_barthag?.toFixed(4) ?? "N/A"}</td>
          </tr>

        </tbody>

      </table>

    </div>


    <!-- SPREAD -->
    <div class="model-section">

      <div class="section-title">
        Spread Comparison
      </div>

      <div class="grid">

        <div>Model Line (${game.home_team})</div>
        <div>${signed(modelHomeLine)}</div>

        <div>Vegas Line (${game.home_team})</div>
        <div>${signed(vegasHomeLine)}</div>

        <div>Edge (${game.home_team})</div>
        <div class="highlight">${signed(edgeHome)}</div>

        <div>Edge (${game.away_team})</div>
        <div class="highlight">${signed(edgeAway)}</div>

      </div>

    </div>


    <!-- REGRESSION DIAGNOSTICS -->
<div class="model-section">

  <div class="section-title">
    Regression Diagnostics
  </div>

  <div class="grid">

    <div>Efficiency Margin</div>
    <div>${val(d.eff_margin)}</div>

    <div>Tempo Offset</div>
    <div>${val(d.tempo_offset,2)}</div>

    <div>Intercept Contribution</div>
    <div>${signed(d.intercept)}</div>

    <div>Efficiency Contribution</div>
    <div>${signed(d.eff_contrib)}</div>

    <div>Tempo Contribution</div>
    <div>${signed(d.tempo_contrib)}</div>

    <div class="divider"></div>
    <div class="divider"></div>

    <div>Model Spread</div>
    <div class="highlight">${signed(d.model_spread)}</div>

    <div>Model Error</div>
    <div class="${Math.abs(d.model_error) <= 1 ? "good" : "bad"}">
      ${signed(d.model_error)}
    </div>

  </div>

</div>
  `;


  modal.classList.remove("hidden");

};

// =====================================================
// 🔽 SORT FUNCTION (GLOBAL)
// =====================================================



function sortGames(field) {

  if (sortField === field)
    sortDirection =
      sortDirection === "asc" ? "desc" : "asc";
  else {
    sortField = field;
    sortDirection = "desc";
  }

  currentGameLines.sort((a, b) => {

    let valA, valB;

    if (field === "game") {

      valA = (a.event_title || "").toLowerCase();
      valB = (b.event_title || "").toLowerCase();

    }
    else if (field === "edge") {

      valA = Math.abs(a.recommended_edge || 0);
      valB = Math.abs(b.recommended_edge || 0);

    }
    else if (field === "time") {

      // ✅ Correct numeric timestamp sorting
      valA = a.game_timestamp || 0;
      valB = b.game_timestamp || 0;

    }

    if (valA < valB)
      return sortDirection === "asc" ? -1 : 1;

    if (valA > valB)
      return sortDirection === "asc" ? 1 : -1;

    return 0;

  });

  renderGameLines();

}

// =====================================================
// Export Game Lines EV to CSV
// =====================================================
function exportGameLinesCSV() {
  if (!currentGameLines.length) {
    alert("Load games before exporting.");
    return;
  }
  const ncaab = isNcaabGameLines() && !isMarketEvMode(currentGameLines?.[0]?.mode);
  const sport = document.getElementById("sportSelect")?.value || "";
  const games = currentGameLines.filter(gamePassesGameLinesFilters);
  const rows = [[
    "Date", "Sport", "Game", "Team / Selection to Pick", "Market",
    "Estimated Win % (approximate for NCAAB)", "Ben's Prediction",
    "Vegas Consensus / Fair Chance", "Edge", "Edge Unit",
    "Best Available Line", "Sportsbook", "Offered Odds", "Model Version", "Notes"
  ]];
  games.forEach(game => {
    const common = [game.game_date || "", sport, game.event_title ||
      `${game.away_team || ""} @ ${game.home_team || ""}`];
    if (ncaab) {
      // Export one row per ACTUAL legacy recommended pick, not both sides of every game.
      if (!hasLegacySpreadLean(game)) return;
      const info = btbtQuickNcaabModel(game);
      const picked = game.recommended_team;
      const bookLines = game.books?.[picked] || {};
      const available = Object.entries(bookLines)
        .filter(([key,value]) => visibleBooks.has(key) && btbtFiniteNumber(value) !== null)
        .sort((a,b) => Number(b[1]) - Number(a[1])); // higher ATS spread is better
      const best = available[0] || null;
      rows.push([...common, picked, "Spread (ATS)",
        info.win === null ? "" : (info.win * 100).toFixed(1),
        info.modelRaw === null ? "" : info.modelRaw,
        info.vegasRaw === null ? "" : info.vegasRaw,
        info.edgeRaw === null ? "" : Math.abs(info.edgeRaw).toFixed(2), "points",
        best ? Number(best[1]) : "", best ? (bookDisplayNames[best[0]] || best[0]) : "",
        "", game.model_version || "Legacy Torvik spread model",
        "NCAAB straight-up win chance is uncalibrated; pick is against spread"
      ]);
      return;
    }
    // Market sports: export best positive-EV selection per game, same as Quick Picks.
    const info = btbtQuickMarketModel(game);
    const row = info.rawRow;
    if (!row) return;
    rows.push([...common, info.selection, info.market,
      info.win === null ? "" : (info.win * 100).toFixed(1),
      info.modelRaw === null ? "" : (info.modelRaw * 100).toFixed(1),
      info.vegasRaw === null ? "" : (info.vegasRaw * 100).toFixed(1),
      info.edgeRaw === null ? "" : Number(info.edgeRaw).toFixed(2), "% EV",
      row.point ?? "", row.best_book_name || row.best_book || "",
      row.best_price ?? "", game.model_version || "",
      "Model/Vegas columns are percentages for selected market; win % only for moneyline"
    ]);
  });
  if (rows.length <= 1) {
    alert("No recommended picks match the current sport, search, value and spread-cap filters.");
    return;
  }
  // Excel-compatible UTF-8 BOM and proper quoted cells (commas, accents, quotes).
  // Protect spreadsheet users from formula injection in untrusted team/market labels.
  const quoteCell = cell => {
    const value = cell == null ? "" : String(cell);
    const safe = /^[=+@\t\r\n]/.test(value) ||
      (/^-/.test(value) && !/^-\d+(\.\d+)?$/.test(value)) ? "'" + value : value;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  const content = "\ufeff" + rows.map(row => row.map(quoteCell).join(",")).join("\r\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `btbt-quick-picks-${sport}-${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}



function stopLiveOddsRefresh() {
  if (liveOddsRefreshTimer) {
    clearInterval(liveOddsRefreshTimer);
    liveOddsRefreshTimer = null;
  }
}

function formatAmericanOdds(value) {
  if (value === null || value === undefined || value === "") return "-";
  const n = Number(value);
  if (Number.isNaN(n)) return "-";
  return n > 0 ? `+${n}` : `${n}`;
}

function mlbEvBadge(ev, recommendation = "PASS") {
  if (ev == null || Number.isNaN(Number(ev))) return "-";

  const n = Number(ev);

  if (recommendation === "STRONG_VALUE")
    return `<span class="edge-strong">🔥 ${n.toFixed(2)}% EV</span>`;

  if (recommendation === "VALUE")
    return `<span class="edge-moderate">🧠 ${n.toFixed(2)}% EV</span>`;

  if (recommendation === "LEAN")
    return `<span class="edge-weak">Lean ${n.toFixed(2)}% EV</span>`;

  if (n >= 0)
    return `<span>${n.toFixed(2)}% EV</span>`;

  return `<span style="color:#9ca3af;">${n.toFixed(2)}% EV</span>`;
}

function recommendationLabel(value) {
  if (value === "STRONG_VALUE") return "🔥 Strong";
  if (value === "VALUE") return "🧠 Value";
  if (value === "LEAN") return "Lean";
  return "Pass";
}

function americanImpliedProbability(value) {
  const odds = Number(value);

  if (!Number.isFinite(odds) || odds === 0)
    return null;

  return odds > 0
    ? 100 / (odds + 100)
    : Math.abs(odds) / (Math.abs(odds) + 100);
}

function probabilityDistancePct(price, bestPrice) {
  const p = americanImpliedProbability(price);
  const bestP = americanImpliedProbability(bestPrice);

  if (p == null || bestP == null)
    return null;

  return Math.abs(p - bestP) * 100;
}

function oddsCellClass(price, bestPrice) {

  if (price == null)
    return "odds-cell-missing";


  const distance =
    probabilityDistancePct(
      price,
      bestPrice
    );


  if (distance == null)
    return "";


  // Exact best price
  if (distance < 0.001)
    return "odds-cell-best";


  // Essentially same price
  if (distance <= 0.50)
    return "odds-cell-near";


  // Small difference — leave neutral
  if (distance < 1.50)
    return "";


  // Clearly worse
  return "odds-cell-worse";
}

function evCellClass(edge) {
  const n = Number(edge);

  if (!Number.isFinite(n))
    return "";

  if (n < 0)
    return "price-edge-negative";

  if (n < 0.15)
    return "price-edge-neutral";

  if (n < 0.5)
    return "price-edge-shop";

  if (n < 1.0)
    return "price-edge-value";

  return "price-edge-strong";
}

// =====================================================
// ↔️ PERSISTENT HORIZONTAL TABLE SCROLLBAR
// =====================================================

// =====================================================
// ↔️ PERSISTENT HORIZONTAL TABLE SCROLLBAR
// =====================================================

function attachGameLinesHorizontalScrollbar(wrapper) {

  if (!wrapper)
    return;


  // =====================================================
  // 🧹 REMOVE PREVIOUS BAR
  // =====================================================

  document
    .querySelectorAll(
      ".game-lines-horizontal-scroll"
    )
    .forEach(el => el.remove());


  // =====================================================
  // 🧱 BUILD FIXED BOTTOM BAR
  // =====================================================

  const scrollbar =
    document.createElement("div");


  scrollbar.className =
    "game-lines-horizontal-scroll";


  const inner =
    document.createElement("div");


  inner.className =
    "game-lines-horizontal-scroll-inner";


  scrollbar.appendChild(inner);

  document.body.appendChild(scrollbar);


  // Prevent bar/table from fighting each other
  let syncingScrollbar = false;
  let syncingTable = false;


  // =====================================================
  // 📏 SIZE BAR USING ACTUAL WRAPPER SCROLL WIDTH
  // =====================================================

  function updateScrollbar() {

    if (!document.body.contains(wrapper)) {

      scrollbar.remove();

      return;

    }


    const rect =
      wrapper.getBoundingClientRect();


    const totalWidth =
      wrapper.scrollWidth;


    const visibleWidth =
      wrapper.clientWidth;


    // Nothing to horizontally scroll
    if (totalWidth <= visibleWidth + 2) {

      scrollbar.style.display =
        "none";

      return;

    }


    // Only show while table is in viewport
    const isVisible =
      rect.bottom > 0 &&
      rect.top < window.innerHeight;


    if (!isVisible) {

      scrollbar.style.display =
        "none";

      return;

    }


    scrollbar.style.display =
      "block";


    const left =
      Math.max(
        rect.left,
        0
      );


    const right =
      Math.min(
        rect.right,
        window.innerWidth
      );


    scrollbar.style.left =
      `${left}px`;


    scrollbar.style.width =
      `${Math.max(
        right - left,
        100
      )}px`;


    // KEY FIX:
    // use WRAPPER scrollWidth,
    // not table.scrollWidth
    inner.style.width =
      `${totalWidth}px`;

  }


  // =====================================================
  // ↔️ BOTTOM BAR → TABLE
  // =====================================================

  scrollbar.addEventListener(
    "scroll",
    () => {

      if (syncingTable)
        return;


      const barMax =
        scrollbar.scrollWidth -
        scrollbar.clientWidth;


      const tableMax =
        wrapper.scrollWidth -
        wrapper.clientWidth;


      if (
        barMax <= 0 ||
        tableMax <= 0
      ) {
        return;
      }


      const ratio =
        scrollbar.scrollLeft /
        barMax;


      syncingScrollbar =
        true;


      wrapper.scrollLeft =
        ratio * tableMax;


      requestAnimationFrame(
        () => {

          syncingScrollbar =
            false;

        }
      );

    }
  );


  // =====================================================
  // ↔️ TABLE → BOTTOM BAR
  // =====================================================

  wrapper.addEventListener(
    "scroll",
    () => {

      if (syncingScrollbar)
        return;


      const tableMax =
        wrapper.scrollWidth -
        wrapper.clientWidth;


      const barMax =
        scrollbar.scrollWidth -
        scrollbar.clientWidth;


      if (
        tableMax <= 0 ||
        barMax <= 0
      ) {
        return;
      }


      const ratio =
        wrapper.scrollLeft /
        tableMax;


      syncingTable =
        true;


      scrollbar.scrollLeft =
        ratio * barMax;


      requestAnimationFrame(
        () => {

          syncingTable =
            false;

        }
      );

    }
  );


  // =====================================================
  // 📐 UPDATE WHEN WINDOW/TABLE CHANGES
  // =====================================================

  window.addEventListener(
    "resize",
    updateScrollbar
  );


  window.addEventListener(
    "scroll",
    updateScrollbar,
    true
  );


  // Initial sizing
  requestAnimationFrame(
    updateScrollbar
  );


  setTimeout(
    updateScrollbar,
    100
  );


  setTimeout(
    updateScrollbar,
    500
  );

}

function tableHeaderWithTooltip(label, tooltip) {
  return `
    <span class="table-header-label">
      <span>${label}</span>
      <button
        type="button"
        class="header-info-button"
        aria-label="${label}: ${tooltip}"
        data-tooltip="${tooltip}"
      >ⓘ</button>
    </span>
  `;
}

function multiplierToAmerican(multiplier) {
  const decimalOdds = Number(multiplier);
  if (!Number.isFinite(decimalOdds) || decimalOdds <= 1) return null;
  return decimalOdds >= 2
    ? Math.round((decimalOdds - 1) * 100)
    : Math.round(-100 / (decimalOdds - 1));
}

function americanToMultiplier(americanOdds) {
  const odds = Number(americanOdds);
  if (!Number.isFinite(odds) || odds === 0) return null;
  return odds > 0
    ? 1 + odds / 100
    : 1 + 100 / Math.abs(odds);
}

function initializeOddsConverter() {
  const multiplierInput = document.getElementById("multiplierInput");
  const americanInput = document.getElementById("americanOddsInput");
  const probabilityOutput = document.getElementById("oddsConverterProbability");
  const summaryOutput = document.getElementById("oddsConverterSummary");
  const resetButton = document.getElementById("oddsConverterReset");

  if (!multiplierInput || !americanInput || !probabilityOutput || !summaryOutput) return;

  let updating = false;

  const showResult = (multiplier, americanOdds) => {
    if (!Number.isFinite(multiplier) || multiplier <= 1) {
      probabilityOutput.textContent = "—";
      summaryOutput.textContent = "Enter either value";
      return;
    }

    probabilityOutput.textContent = `${(100 / multiplier).toFixed(1)}%`;
    summaryOutput.textContent =
      `${multiplier.toFixed(2)}x payout ≈ ${americanOdds > 0 ? "+" : ""}${americanOdds}`;
  };

  multiplierInput.addEventListener("input", () => {
    if (updating) return;
    const multiplier = Number(multiplierInput.value);
    const americanOdds = multiplierToAmerican(multiplier);

    if (americanOdds == null) {
      americanInput.value = "";
      showResult(NaN, 0);
      return;
    }

    updating = true;
    americanInput.value = americanOdds;
    updating = false;
    showResult(multiplier, americanOdds);
  });

  americanInput.addEventListener("input", () => {
    if (updating) return;
    const americanOdds = Number(americanInput.value);
    const multiplier = americanToMultiplier(americanOdds);

    if (multiplier == null) {
      multiplierInput.value = "";
      showResult(NaN, 0);
      return;
    }

    updating = true;
    multiplierInput.value = multiplier.toFixed(2);
    updating = false;
    showResult(multiplier, Math.round(americanOdds));
  });

  resetButton?.addEventListener("click", () => {
    multiplierInput.value = "";
    americanInput.value = "";
    probabilityOutput.textContent = "—";
    summaryOutput.textContent = "Enter either value";
    multiplierInput.focus();
  });
}


function initializeFloatingTooltips() {
  let tooltip = document.getElementById("floatingHeaderTooltip");

  if (!tooltip) {
    tooltip = document.createElement("div");
    tooltip.id = "floatingHeaderTooltip";
    tooltip.className = "floating-header-tooltip";
    tooltip.setAttribute("role", "tooltip");
    document.body.appendChild(tooltip);
  }

  let activeButton = null;

  const hideTooltip = () => {
    tooltip.classList.remove("is-visible");
    tooltip.textContent = "";
    activeButton = null;
  };

  const positionTooltip = (button) => {
    const text = button?.dataset?.tooltip;
    if (!text) return;

    tooltip.textContent = text;
    tooltip.classList.add("is-visible");

    const buttonRect = button.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const margin = 10;
    const viewportPadding = 12;

    let left =
      buttonRect.left
      + buttonRect.width / 2
      - tooltipRect.width / 2;

    left = Math.max(
      viewportPadding,
      Math.min(
        left,
        window.innerWidth
          - tooltipRect.width
          - viewportPadding
      )
    );

    let top = buttonRect.top - tooltipRect.height - margin;

    if (top < viewportPadding) {
      top = buttonRect.bottom + margin;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    activeButton = button;
  };

  document.addEventListener("pointerover", (event) => {
    const button =
      event.target.closest(".header-info-button");

    if (!button) return;
    positionTooltip(button);
  });

  document.addEventListener("pointerout", (event) => {
    const button =
      event.target.closest(".header-info-button");

    if (!button) return;

    const nextTarget = event.relatedTarget;
    if (nextTarget && button.contains(nextTarget)) return;

    hideTooltip();
  });

  document.addEventListener("focusin", (event) => {
    const button =
      event.target.closest(".header-info-button");

    if (!button) return;
    positionTooltip(button);
  });

  document.addEventListener("focusout", (event) => {
    const button =
      event.target.closest(".header-info-button");

    if (!button) return;
    hideTooltip();
  });

  document.addEventListener("click", (event) => {
    const button =
      event.target.closest(".header-info-button");

    if (!button) {
      hideTooltip();
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (
      activeButton === button
      && tooltip.classList.contains("is-visible")
    ) {
      hideTooltip();
    } else {
      positionTooltip(button);
    }
  });

  window.addEventListener("scroll", hideTooltip, true);
  window.addEventListener("resize", () => {
    if (activeButton) {
      positionTooltip(activeButton);
    }
  });
}

function updateModelDetailButtonLabel() {
  const button = document.getElementById("toggleModelDebug");
  const sport = document.getElementById("sportSelect")?.value;
  if (!button) return;

  const isMarketSport = isMarketEvSport(sport);

  // Market-EV detail is available by clicking a specific market row.
  // The global button remains only for the NCAAB model-debug workflow.
  button.hidden = isMarketSport;
  button.style.display = isMarketSport ? "none" : "";

  if (!isMarketSport) {
    button.innerHTML = "🧠 Ben's Model Detail";
    button.title = "Open Ben's model breakdown for the first visible NCAAB game. Each game also has its own detail button.";
  }
}

function percentText(value, digits = 1) {
  const n = Number(value);
  return Number.isFinite(n) ? `${(n * 100).toFixed(digits)}%` : "N/A";
}

function statText(value, digits = 2) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(digits) : "N/A";
}

window.showMlbModelBreakdown = function(game, pick = null) {
  const modal = document.getElementById("modelBreakdownModal");
  const content = document.getElementById("modelBreakdownContent");
  const title = modal?.querySelector(".analytics-header h2");

  if (!modal || !content) return;

  if (title) title.textContent = "⚾ MLB Model Breakdown";

  const context = game?.model_context || {};
  const selectedPick = pick || game?.market_picks?.[0] || game?.market_board?.[0] || {};
  const awayPitcher = context.away_pitcher || {};
  const homePitcher = context.home_pitcher || {};
  const factors = selectedPick.model_factors || {};
  const isTotal = selectedPick.market === "totals";
  const isUnder = selectedPick.selection === "Under";
  const isOver = selectedPick.selection === "Over";

  const bullpenText = (available, value) =>
    available === false || value == null ? "N/A" : signedNumber(value);

  const reasons = [];

  const awayOffense =
    Number(factors.away_offense_runs ?? context.away_offense_runs);
  const homeOffense =
    Number(factors.home_offense_runs ?? context.home_offense_runs);
  const awayStarter =
    Number(factors.away_pitcher_quality_runs ?? context.away_pitcher_quality_runs);
  const homeStarter =
    Number(factors.home_pitcher_quality_runs ?? context.home_pitcher_quality_runs);
  const totalSignal =
    Number(factors.total_run_signal ?? context.total_run_signal);
  const modelEdge =
    Number(selectedPick.blended_probability)
    - Number(selectedPick.market_probability);

  if (isTotal) {
    if (isUnder && awayOffense < 0 && homeOffense < 0) {
      reasons.push(
        "Both offenses rate below league average in the model, reducing the expected scoring environment."
      );
    }

    if (isUnder && awayStarter > 0 && homeStarter > 0) {
      reasons.push(
        "Both probable starters grade as run suppressors, with recent form supporting the under."
      );
    }

    if (isOver && awayOffense > 0 && homeOffense > 0) {
      reasons.push(
        "Both offenses rate above league average, increasing the projected scoring environment."
      );
    }

    if (isOver && awayStarter < 0 && homeStarter < 0) {
      reasons.push(
        "Both starters grade below average, creating additional upside for the over."
      );
    }

    if (Number.isFinite(totalSignal)) {
      reasons.push(
        `The final total-run signal is ${signedNumber(totalSignal)} runs relative to a neutral matchup.`
      );
    }
  } else {
    const homeEdge =
      Number(factors.home_run_edge ?? context.home_run_edge);

    if (Number.isFinite(homeEdge)) {
      reasons.push(
        `The model projects a ${signedNumber(homeEdge)}-run home-team edge after offense, starters, bullpen, and home field.`
      );
    }
  }

  if (Number.isFinite(modelEdge) && modelEdge > 0) {
    reasons.push(
      `The blended probability is ${(modelEdge * 100).toFixed(1)} percentage points above the market no-vig probability.`
    );
  }

  if (selectedPick.expected_value_pct != null) {
    reasons.push(
      `At ${formatAmericanOdds(selectedPick.best_price)}, the estimated return is ${signedNumber(selectedPick.expected_value_pct)}% EV.`
    );
  }

  if (!reasons.length) {
    reasons.push(
      "The selection qualifies because the model probability exceeds the price-implied probability after removing sportsbook vig."
    );
  }

  content.innerHTML = `
    <div class="model-panel mlb-model-panel">
      <div class="model-header mlb-detail-hero">
        <div>
          <div class="teams">${game.away_team} @ ${game.home_team}</div>
          <div class="mlb-detail-subtitle">
            ${selectedPick.market_label || selectedPick.market || "Game model"}
            ${selectedPick.pick_label ? ` · ${selectedPick.pick_label}` : ""}
          </div>
        </div>
        <div class="mlb-confidence-badge">
          ${selectedPick.model_confidence || context.confidence_label || "N/A"} Confidence
        </div>
      </div>

      <div class="mlb-probability-grid">
        <div class="mlb-probability-card">
          <span>Market No-Vig</span>
          <strong>${percentText(selectedPick.market_probability)}</strong>
        </div>
        <div class="mlb-probability-card">
          <span>Stats-Adjusted</span>
          <strong>${percentText(selectedPick.baseball_probability)}</strong>
        </div>
        <div class="mlb-probability-card featured">
          <span>Final Model</span>
          <strong>${percentText(selectedPick.blended_probability)}</strong>
        </div>
        <div class="mlb-probability-card">
          <span>Estimated EV</span>
          <strong>${selectedPick.expected_value_pct != null
            ? signedNumber(selectedPick.expected_value_pct) + "%"
            : "N/A"}</strong>
        </div>
      </div>

      <div class="model-section">
        <div class="section-title">Probable Starters</div>
        <div class="mlb-matchup-grid">
          <div class="mlb-team-detail">
            <h3>${game.away_team}</h3>
            <strong>${context.away_pitcher_name || "TBD"}</strong>
            <div>Season ERA: ${statText(awayPitcher.season_era)}</div>
            <div>Last 5 ERA: ${statText(awayPitcher.last5_era)}</div>
            <div>K/9: ${statText(awayPitcher.season_k9)}</div>
            <div>BB/9: ${statText(awayPitcher.season_bb9)}</div>
            <div>Starts: ${awayPitcher.qualifying_starts ?? 0}</div>
          </div>
          <div class="mlb-team-detail">
            <h3>${game.home_team}</h3>
            <strong>${context.home_pitcher_name || "TBD"}</strong>
            <div>Season ERA: ${statText(homePitcher.season_era)}</div>
            <div>Last 5 ERA: ${statText(homePitcher.last5_era)}</div>
            <div>K/9: ${statText(homePitcher.season_k9)}</div>
            <div>BB/9: ${statText(homePitcher.season_bb9)}</div>
            <div>Starts: ${homePitcher.qualifying_starts ?? 0}</div>
          </div>
        </div>
      </div>

      <div class="model-section">
        <div class="section-title">Model Factors</div>
        <div class="grid">
          <div>Away offense</div>
          <div>${signedNumber(factors.away_offense_runs ?? context.away_offense_runs)} runs</div>
          <div>Home offense</div>
          <div>${signedNumber(factors.home_offense_runs ?? context.home_offense_runs)} runs</div>
          <div>Away starter quality</div>
          <div>${signedNumber(factors.away_pitcher_quality_runs ?? context.away_pitcher_quality_runs)} runs</div>
          <div>Home starter quality</div>
          <div>${signedNumber(factors.home_pitcher_quality_runs ?? context.home_pitcher_quality_runs)} runs</div>
          <div>Away bullpen</div>
          <div>${bullpenText(
            factors.away_bullpen_available ?? context.away_bullpen_available,
            factors.away_bullpen_quality_runs ?? context.away_bullpen_quality_runs
          )}</div>
          <div>Home bullpen</div>
          <div>${bullpenText(
            factors.home_bullpen_available ?? context.home_bullpen_available,
            factors.home_bullpen_quality_runs ?? context.home_bullpen_quality_runs
          )}</div>
          <div>Home-field adjustment</div>
          <div>${signedNumber(factors.home_field_runs ?? context.home_field_runs)} runs</div>
          <div>${isTotal ? "Final total signal" : "Final home edge"}</div>
          <div class="highlight">${signedNumber(
            isTotal
              ? (factors.total_run_signal ?? context.total_run_signal)
              : (factors.home_run_edge ?? context.home_run_edge)
          )} runs</div>
        </div>
      </div>

      <div class="model-section mlb-why-section">
        <div class="section-title">Why the Model Likes This Pick</div>
        <ul class="mlb-reason-list">
          ${reasons.map(reason => `<li>${reason}</li>`).join("")}
        </ul>
      </div>

      <div class="model-section">
        <div class="section-title">Price and Recommendation</div>
        <div class="grid">
          <div>Best sportsbook</div>
          <div>${selectedPick.best_book_name || selectedPick.best_book || "N/A"}</div>
          <div>Best price</div>
          <div>${formatAmericanOdds(selectedPick.best_price)}</div>
          <div>Fair line</div>
          <div>${formatAmericanOdds(selectedPick.fair_price)}</div>
          <div>Recommendation</div>
          <div class="highlight">${recommendationLabel(selectedPick.recommendation)}</div>
        </div>
      </div>
    </div>
  `;

  mountGlVisual(content,game,selectedPick,'MLB');
  modal.classList.remove("hidden");
  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
};


window.showNcaafMarketBreakdown = function(game, pick = null) {
  if (!document.getElementById("ncaafModalReadStyles")) {
    const style = document.createElement("style");
    style.id = "ncaafModalReadStyles";
    style.textContent = `
      .ncaaf-market-read-grid {
        display: grid;
        gap: 10px;
        margin-top: 10px;
      }

      .ncaaf-market-read-item {
        display: grid;
        grid-template-columns: 34px 1fr;
        gap: 10px;
        align-items: start;
        padding: 12px 14px;
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 10px;
        background: rgba(15, 23, 42, 0.34);
      }

      .ncaaf-market-read-icon {
        font-size: 18px;
        line-height: 1.35;
        text-align: center;
      }

      .ncaaf-market-read-text {
        line-height: 1.45;
      }

      .ncaaf-detail-subheading {
        margin: 14px 0 6px;
        padding-bottom: 5px;
        font-size: 0.78rem;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        opacity: 0.72;
        border-bottom: 1px solid rgba(148, 163, 184, 0.18);
      }

      .ncaaf-detail-subheading:first-of-type {
        margin-top: 4px;
      }


      .ncaaf-friendly-projection-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin-top: 10px;
      }

      .ncaaf-friendly-projection-grid > div {
        min-width: 0;
        padding: 12px;
        border: 1px solid rgba(148,163,184,.18);
        border-radius: 10px;
        background: rgba(8,18,34,.48);
      }

      .ncaaf-friendly-projection-grid > div.featured {
        border-color: rgba(45,212,122,.35);
        background: rgba(45,212,122,.08);
      }

      .ncaaf-friendly-projection-grid span,
      .ncaaf-friendly-projection-grid strong {
        display: block;
      }

      .ncaaf-friendly-projection-grid span {
        color: #8ea2bd;
        font-size: .76rem;
      }

      .ncaaf-friendly-projection-grid strong {
        margin-top: 5px;
        color: #fff;
        font-size: .98rem;
        line-height: 1.25;
        overflow-wrap: anywhere;
      }

      .ncaaf-driver-heading {
        margin-top: 16px;
      }

      .ncaaf-friendly-driver-list {
        display: grid;
        gap: 8px;
        margin-top: 10px;
      }

      .ncaaf-friendly-driver {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 10px 12px;
        border: 1px solid rgba(148,163,184,.14);
        border-radius: 9px;
        background: rgba(8,18,34,.42);
      }

      .ncaaf-friendly-driver > div:first-child {
        min-width: 0;
      }

      .ncaaf-friendly-driver strong,
      .ncaaf-friendly-driver small,
      .ncaaf-friendly-driver-value b,
      .ncaaf-friendly-driver-value small {
        display: block;
      }

      .ncaaf-friendly-driver small,
      .ncaaf-friendly-driver-value small {
        margin-top: 3px;
        color: #7f93ae;
        font-size: .72rem;
      }

      .ncaaf-friendly-driver-value {
        min-width: 105px;
        text-align: right;
      }

      .ncaaf-friendly-driver-value b {
        color: #fff;
      }

      @media (max-width: 700px) {
        .ncaaf-friendly-projection-grid {
          grid-template-columns: 1fr;
        }

        .ncaaf-advanced-toggle .ncaaf-detail-grid {
          grid-template-columns: 1fr !important;
        }

        .ncaaf-friendly-driver {
          align-items: flex-start;
        }
      }

      .ncaaf-user-summary {
        display: grid;
        grid-template-columns: minmax(0, 1.45fr) minmax(220px, .55fr);
        gap: 12px;
        margin: 14px 0;
      }

      .ncaaf-user-card {
        padding: 15px 16px;
        border: 1px solid rgba(148, 163, 184, .22);
        border-radius: 12px;
        background: rgba(15, 23, 42, .34);
      }

      .ncaaf-user-card h3 {
        margin: 0 0 7px;
        font-size: 15px;
      }

      .ncaaf-user-card p {
        margin: 0;
        line-height: 1.5;
        color: #cbd5e1;
      }

      .ncaaf-simple-kpis {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin: 12px 0 16px;
      }

      .ncaaf-simple-kpi {
        padding: 13px 14px;
        border: 1px solid rgba(148, 163, 184, .2);
        border-radius: 11px;
        background: rgba(15, 23, 42, .34);
      }

      .ncaaf-simple-kpi span,
      .ncaaf-simple-kpi small {
        display: block;
      }

      .ncaaf-simple-kpi span {
        color: #94a3b8;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: .04em;
      }

      .ncaaf-simple-kpi strong {
        display: block;
        margin: 5px 0 3px;
        font-size: 23px;
      }

      .ncaaf-simple-kpi small {
        color: #94a3b8;
        font-size: 11px;
      }

      .ncaaf-driver-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 9px;
        margin-top: 10px;
      }

      .ncaaf-driver {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 12px;
        border-radius: 9px;
        background: rgba(15, 23, 42, .3);
        border: 1px solid rgba(148, 163, 184, .16);
      }

      .ncaaf-driver span { color: #aab8ca; }
      .ncaaf-driver strong { text-align: right; }

      .ncaaf-matchup-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin-top: 10px;
      }

      .ncaaf-matchup-team {
        padding: 13px 14px;
        border: 1px solid rgba(148, 163, 184, .18);
        border-radius: 10px;
        background: rgba(15, 23, 42, .3);
      }

      .ncaaf-matchup-team h4 {
        margin: 0 0 9px;
        font-size: 14px;
      }

      .ncaaf-strength-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 7px 0;
        border-top: 1px solid rgba(148, 163, 184, .10);
      }

      .ncaaf-strength-row:first-of-type { border-top: 0; }
      .ncaaf-strength-row span { color: #9fb0c7; font-size: 12px; }
      .ncaaf-strength-row strong { font-size: 12px; text-align: right; }

      .ncaaf-matchup-edge {
        margin-top: 10px;
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid rgba(59, 130, 246, .22);
        background: rgba(59, 130, 246, .08);
        line-height: 1.5;
      }

      .ncaaf-advanced-toggle {
        margin-top: 12px;
        border: 1px solid rgba(148, 163, 184, .2);
        border-radius: 10px;
        overflow: hidden;
        background: rgba(15, 23, 42, .22);
      }

      .ncaaf-advanced-toggle > summary {
        cursor: pointer;
        padding: 12px 14px;
        font-weight: 800;
        color: #dbeafe;
        list-style: none;
      }

      .ncaaf-advanced-toggle > summary::-webkit-details-marker { display: none; }
      .ncaaf-advanced-toggle[open] > summary {
        border-bottom: 1px solid rgba(148, 163, 184, .16);
      }

      .ncaaf-advanced-body { padding: 12px; }

      @media (max-width: 720px) {
        .ncaaf-user-summary,
        .ncaaf-simple-kpis,
        .ncaaf-driver-grid,
        .ncaaf-matchup-grid {
          grid-template-columns: 1fr;
        }
      }
    `;
    document.head.appendChild(style);
  }

  const modal = document.getElementById("modelBreakdownModal");
  const content = document.getElementById("modelBreakdownContent");
  const title = modal?.querySelector(".analytics-header h2");

  if (!modal || !content) return;

  if (title) {
    title.textContent = "🏈 College Football Pick Breakdown";
  }

  const selectedPick =
    pick || (game?.market_picks || [])[0] || (game?.market_board || [])[0] || {};

  const context = game?.model_context || {};
  const factors = selectedPick?.model_factors || {};
  const advanced = context?.advanced_ratings || {};
  const homeRating = advanced?.home || {};
  const awayRating = advanced?.away || {};
  const components = context?.components || {};

  const formatRank = value => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? `#${Math.round(n)}` : "N/A";
  };

  const formatRating = (value, digits = 1) => {
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(digits) : "N/A";
  };

  const ratingRow = (label, value, digits = 1, rank = null) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return "";

    const rankNum = Number(rank);
    const rankText =
      Number.isFinite(rankNum) && rankNum > 0
        ? ` · #${Math.round(rankNum)}`
        : "";

    return `
      <div class="ncaaf-detail-row">
        <span>${label}</span>
        <strong>${n.toFixed(digits)}${rankText}</strong>
      </div>
    `;
  };

  const formatSignedPts = (value, digits = 2) => {
    const n = Number(value);
    return Number.isFinite(n)
      ? `${n > 0 ? "+" : ""}${n.toFixed(digits)}`
      : "N/A";
  };

  const marketProbability =
    selectedPick.market_probability != null
      ? Number(selectedPick.market_probability)
      : null;

  const modelProbability =
    selectedPick.model_probability != null
      ? Number(selectedPick.model_probability)
      : marketProbability;

  const teamModelProbability =
    selectedPick.team_model_probability != null
      ? Number(selectedPick.team_model_probability)
      : null;

  // =====================================================
// 🏈 DETECT WHETHER TEAM MODEL ACTUALLY INFLUENCED SPREAD
//
// Primary signal = backend ev_plus_active.
// The additional checks make the UI resilient to cached
// or older payloads that contain the model adjustment but
// not the boolean flag.
// =====================================================

const selectedMarket =
  String(
    selectedPick?.market || ""
  )
    .trim()
    .toLowerCase();


const returnedTeamModelProbability =
  Number(
    selectedPick
      ?.team_model_probability
  );


const returnedTeamModelWeight =
  Number(
    selectedPick
      ?.team_model_weight
  );


const returnedModelAdjustment =
  Number(
    selectedPick
      ?.team_model_adjustment_pp
  );


const evPlusActive =
  selectedMarket === "spreads" &&
  (
    selectedPick
      ?.ev_plus_active === true
    ||
    String(
      selectedPick
        ?.model_status || ""
    ).toLowerCase() === "ev_plus"
    ||
    (
      Number.isFinite(
        returnedTeamModelProbability
      )
      &&
      Number.isFinite(
        returnedTeamModelWeight
      )
      &&
      returnedTeamModelWeight > 0
    )
    ||
    (
      Number.isFinite(
        returnedModelAdjustment
      )
      &&
      Math.abs(
        returnedModelAdjustment
      ) > 0.0001
    )
  );

  const modelEdgePoints =
    selectedPick.model_edge_points != null
      ? Number(selectedPick.model_edge_points)
      : null;

  const teamModelWeight =
    selectedPick.team_model_weight != null
      ? Number(selectedPick.team_model_weight)
      : 0;

  const bestImplied =
    selectedPick.best_implied_probability != null
      ? Number(selectedPick.best_implied_probability)
      : americanImpliedProbability(selectedPick.best_price);

  const ev =
    selectedPick.expected_value_pct != null
      ? Number(selectedPick.expected_value_pct)
      : null;

  const priceEdge =
    selectedPick.price_edge_pct != null
      ? Number(selectedPick.price_edge_pct)
      : (
          Number.isFinite(marketProbability)
          && Number.isFinite(bestImplied)
            ? (modelProbability - bestImplied) * 100
            : null
        );

  const recommendation =
    String(selectedPick.recommendation || "PASS")
      .trim()
      .toUpperCase();

  const confidence =
    String(selectedPick.model_confidence || "Low")
      .trim();

  const validBooks =
    Number(selectedPick.valid_books_compared ?? 0);

  const totalBooks =
    Number(selectedPick.books_compared ?? 0);

  const bestBook =
    selectedPick.best_book_name ||
    selectedPick.best_book ||
    "N/A";

  const marketKey =
    String(selectedPick.market || "").toLowerCase();

  const point =
    selectedPick.point != null
      ? Number(selectedPick.point)
      : null;

  let selectionText =
    selectedPick.pick_label ||
    selectedPick.selection ||
    "N/A";

  // Totals read more naturally as "Over 46.5" than "Over +46.5".
  if (
    marketKey === "totals" &&
    Number.isFinite(point)
  ) {
  }

  if (
    marketKey === "totals" &&
    Number.isFinite(point)
  ) {
    selectionText =
      `${selectedPick.selection || "Total"} ${Number(point).toString()}`;
  }

  const marketLabel =
    selectedPick.market_label ||
    (
      marketKey === "h2h"
        ? "Moneyline"
        : marketKey === "spreads"
        ? "Spread"
        : marketKey === "totals"
        ? "Game Total"
        : "Market"
    );

  const signalMeta = {
    STRONG_VALUE: {
      label: "🔥 Strong Value",
      className: "ncaaf-signal-strong",
      message: "BTBT sees one of the strongest current pricing edges on this selection."
    },
    VALUE: {
      label: "✅ Value",
      className: "ncaaf-signal-value",
      message: "The current price gives this pick a meaningful positive edge."
    },
    LEAN: {
      label: "👀 Lean",
      className: "ncaaf-signal-lean",
      message: "BTBT sees a smaller positive edge here — worth a look, but not a top-tier signal."
    },
    PASS: {
      label: "⛔ Pass",
      className: "ncaaf-signal-pass",
      message: "BTBT does not see enough value at the current price."
    }
  }[recommendation] || {
    label: recommendation || "Pass",
    className: "ncaaf-signal-pass",
    message: "No qualified market-value signal is available."
  };

  const evClass =
    Number.isFinite(ev) && ev > 0
      ? "positive"
      : Number.isFinite(ev) && ev < 0
      ? "negative"
      : "neutral";

  const edgeClass =
    Number.isFinite(priceEdge) && priceEdge > 0
      ? "positive"
      : Number.isFinite(priceEdge) && priceEdge < 0
      ? "negative"
      : "neutral";

  const marketFairPct =
    Number.isFinite(marketProbability)
      ? (marketProbability * 100).toFixed(1) + "%"
      : "N/A";

  const modelFairPct =
    Number.isFinite(modelProbability)
      ? (modelProbability * 100).toFixed(1) + "%"
      : "N/A";

  const teamModelPct =
    Number.isFinite(teamModelProbability)
      ? (teamModelProbability * 100).toFixed(1) + "%"
      : "N/A";

  const fairPct = modelFairPct;

  const breakEvenPct =
    Number.isFinite(bestImplied)
      ? (bestImplied * 100).toFixed(1) + "%"
      : "N/A";

  const edgeText =
    Number.isFinite(priceEdge)
      ? `${priceEdge >= 0 ? "+" : ""}${priceEdge.toFixed(2)} pp`
      : "N/A";

  const evText =
    Number.isFinite(ev)
      ? `${ev >= 0 ? "+" : ""}${ev.toFixed(2)}%`
      : "N/A";

  const prices =
    Object.entries(selectedPick.prices || {})
      .sort((a, b) => {
        const priceA = Number(a?.[1]?.price);
        const priceB = Number(b?.[1]?.price);

        if (!Number.isFinite(priceA)) return 1;
        if (!Number.isFinite(priceB)) return -1;

        return priceB - priceA;
      });

  const readItems = [];

  if (
    Number.isFinite(modelProbability) &&
    Number.isFinite(bestImplied)
  ) {
    if (evPlusActive && Number.isFinite(teamModelProbability)) {
      readItems.push(
        `Sportsbooks price this side at ${marketFairPct}. BTBT’s independent team model is at ${teamModelPct}, and the final conservative BTBT probability is ${modelFairPct}.`
      );

      if (Number.isFinite(modelEdgePoints)) {
        readItems.push(
          `BTBT’s projected spread is ${Math.abs(modelEdgePoints).toFixed(2)} points better for this selection than the current market line.`
        );
      }
    } else {
      readItems.push(
        `This ${marketLabel.toLowerCase()} is currently market-driven. The sportsbook consensus is ${marketFairPct}.`
      );
    }

    if (priceEdge > 0) {
      readItems.push(
        `At ${bestBook}, the current price needs ${breakEvenPct} to break even versus BTBT’s ${modelFairPct} estimate.`
      );
    } else if (priceEdge < 0) {
      readItems.push(
        `The best price requires ${breakEvenPct} to break even, which is ${Math.abs(priceEdge).toFixed(2)} percentage points above the current EV+ fair probability.`
      );
    } else {
      readItems.push(
        `The best price is essentially aligned with the current EV+ fair probability.`
      );
    }
  }

  if (validBooks > 0) {
    readItems.push(
      `${validBooks} sportsbooks are contributing clean prices to the consensus${totalBooks ? ` out of ${totalBooks} comparable prices` : ""}.`
    );
  }

  if (
    context?.model_status === "ready"
    && Number.isFinite(Number(context?.projected_home_spread))
  ) {
    const projectedSpread = Number(context.projected_home_spread);
    const projectedFavorite = context.projected_favorite || "N/A";

    readItems.push(
      `BTBT projects ${projectedFavorite} ${formatSignedPts(context.projected_favorite_spread)} using opponent-adjusted team-strength ratings${context.neutral_site ? " at a neutral site" : ""}.`
    );

    if (Number.isFinite(Number(context?.model_vs_market_points))) {
      readItems.push(
        `The projected spread differs from the market by ${formatSignedPts(context.model_vs_market_points)} points toward the home-team side.`
      );
    }
  }

  if (
    marketKey === "h2h"
    && !evPlusActive
    && Number.isFinite(marketProbability)
    && marketProbability < 0.10
  ) {
    readItems.push(
      "Low-probability moneylines remain market-only and are capped at Lean until a separate football win-probability model validates the side."
    );
  }

  if (recommendation === "PASS") {
    readItems.push(
      "No bet is recommended at the current price. A better number or market move could change the signal."
    );
  }

  const bestBookKey =
    String(selectedPick.best_book || "");

  const priceRows =
    prices.length
      ? prices.map(([bookKey, info], index) => {
          const implied =
            info?.implied_probability != null
              ? Number(info.implied_probability)
              : americanImpliedProbability(info?.price);

          const bookNoVig =
            info?.book_no_vig_probability != null
              ? Number(info.book_no_vig_probability)
              : null;

          const rowEdge =
            Number.isFinite(marketProbability) && Number.isFinite(implied)
              ? (modelProbability - implied) * 100
              : null;

          const isBest =
            bookKey === bestBookKey ||
            (
              !bestBookKey &&
              index === 0
            );

          return `
            <tr class="${isBest ? "ncaaf-best-book-row" : ""}">
              <td>
                <div class="ncaaf-book-name">
                  ${info?.book_name || bookDisplayNames?.[bookKey] || bookKey}
                  ${isBest ? `<span class="ncaaf-best-tag">BEST</span>` : ""}
                </div>
              </td>
              <td class="ncaaf-price-cell">${formatAmericanOdds(info?.price)}</td>
              <td>${Number.isFinite(implied)
                ? (implied * 100).toFixed(1) + "%"
                : "N/A"}</td>
              <td>${Number.isFinite(bookNoVig)
                ? (bookNoVig * 100).toFixed(1) + "%"
                : "N/A"}</td>
              <td class="${
                Number.isFinite(rowEdge) && rowEdge > 0
                  ? "ncaaf-positive-text"
                  : Number.isFinite(rowEdge) && rowEdge < 0
                  ? "ncaaf-negative-text"
                  : ""
              }">
                ${Number.isFinite(rowEdge)
                  ? `${rowEdge >= 0 ? "+" : ""}${rowEdge.toFixed(2)} pp`
                  : "N/A"}
              </td>
              <td>
                <span class="ncaaf-book-status ${
                  info?.is_outlier
                    ? "outlier"
                    : "included"
                }">
                  ${info?.is_outlier ? "Outlier" : "Included"}
                </span>
              </td>
            </tr>
          `;
        }).join("")
      : `
          <tr>
            <td colspan="6" class="ncaaf-empty-row">
              No individual sportsbook price detail was returned.
            </td>
          </tr>
        `;

  const projectedFavorite = context?.projected_favorite || "N/A";
  const projectedFavoriteSpread = Number(context?.projected_favorite_spread);
  const projectionText =
    projectedFavorite !== "N/A" && Number.isFinite(projectedFavoriteSpread)
      ? `${projectedFavorite} ${formatSignedPts(projectedFavoriteSpread, 1)}`
      : "N/A";

  const marketHomeSpread = Number(context?.market_home_spread);
  const modelVsMarket = Number(context?.model_vs_market_points);

  const friendlyModelDirection = value => {
    const n = Number(value);
    if (!Number.isFinite(n) || Math.abs(n) < 0.05) return "Essentially aligned";

    const side = n > 0
      ? (game?.home_team || "home team")
      : (game?.away_team || "away team");

    return `${Math.abs(n).toFixed(1)} pts toward ${side}`;
  };

  const driverRow = (label, value, note) => {
    const n = Number(value);
    if (!Number.isFinite(n) || Math.abs(n) < 0.05) return "";

    const side = n > 0
      ? (game?.home_team || "Home")
      : (game?.away_team || "Away");

    return `
      <div class="ncaaf-friendly-driver">
        <div>
          <strong>${label}</strong>
          <small>${note}</small>
        </div>
        <div class="ncaaf-friendly-driver-value">
          <b>${Math.abs(n).toFixed(1)} pts</b>
          <small>toward ${side}</small>
        </div>
      </div>
    `;
  };

  const driverDirection = value => {
    const n = Number(value);
    if (!Number.isFinite(n) || Math.abs(n) < 0.05) return "Neutral";
    return n > 0
      ? `${game?.home_team || "Home"} +${Math.abs(n).toFixed(2)} pts`
      : `${game?.away_team || "Away"} +${Math.abs(n).toFixed(2)} pts`;
  };

  const strengthLabel = (homeValue, awayValue, side, lowerIsBetter = false) => {
    const home = Number(homeValue);
    const away = Number(awayValue);
    if (!Number.isFinite(home) || !Number.isFinite(away)) return "N/A";

    const rawDiff = lowerIsBetter ? (away - home) : (home - away);
    const teamDiff = side === "home" ? rawDiff : -rawDiff;
    const abs = Math.abs(teamDiff);

    if (abs < 1) return "Even";
    if (teamDiff > 0) {
      if (abs >= 7) return "🟢 Clear advantage";
      if (abs >= 3) return "🟢 Advantage";
      return "🟡 Slight advantage";
    }

    if (abs >= 7) return "🔴 Clear disadvantage";
    if (abs >= 3) return "🔴 Disadvantage";
    return "🟡 Slight disadvantage";
  };

  const overallDiff = Number(homeRating.sp) - Number(awayRating.sp);
  const offenseDiff = Number(homeRating.sp_offense) - Number(awayRating.sp_offense);
  const defenseDiff = Number(awayRating.sp_defense) - Number(homeRating.sp_defense);

  const matchupLeader = (() => {
    if (!Number.isFinite(overallDiff) || Math.abs(overallDiff) < 1) return "Overall team strength is close.";
    const leader = overallDiff > 0 ? (game?.home_team || "Home") : (game?.away_team || "Away");
    return `${leader} has the stronger overall SP+ team profile in this matchup.`;
  })();

  const matchupDetail = (() => {
    const pieces = [];
    if (Number.isFinite(offenseDiff) && Math.abs(offenseDiff) >= 1) {
      pieces.push(`${offenseDiff > 0 ? (game?.home_team || "Home") : (game?.away_team || "Away")} has the stronger offense`);
    }
    if (Number.isFinite(defenseDiff) && Math.abs(defenseDiff) >= 1) {
      pieces.push(`${defenseDiff > 0 ? (game?.home_team || "Home") : (game?.away_team || "Away")} has the stronger defense`);
    }
    return pieces.length ? pieces.join("; ") + "." : "The offense and defense profiles are relatively close.";
  })();

  const whyItems = readItems.slice(0, 4);

  content.innerHTML = `
    <div class="ncaaf-ev-panel">

      <div class="ncaaf-ev-hero">
        <div class="ncaaf-ev-matchup">
          <div class="ncaaf-ev-teams">
            ${game?.away_team || ""} @ ${game?.home_team || ""}
          </div>
          <div class="ncaaf-ev-market">
            ${marketLabel} <span>•</span> <strong>${selectionText}</strong>
          </div>
        </div>

        <div class="ncaaf-confidence-pill">
          ${confidence} Confidence
        </div>
      </div>

      <div class="ncaaf-signal-banner ${signalMeta.className}">
        <div>
          <div class="ncaaf-signal-label">${signalMeta.label}</div>
          <div class="ncaaf-signal-message">${signalMeta.message}</div>
        </div>

        <div class="ncaaf-best-price-block">
          <span>Best line</span>
          <strong>${formatAmericanOdds(selectedPick.best_price)}</strong>
          <small>${bestBook}</small>
        </div>
      </div>

      <div class="ncaaf-simple-kpis">
        <div class="ncaaf-simple-kpi">
          <span>Sportsbook Consensus</span>
          <strong>${marketFairPct}</strong>
          <small>${validBooks || totalBooks || 0} clean book${(validBooks || totalBooks) === 1 ? "" : "s"} in the market read</small>
        </div>

        <div class="ncaaf-simple-kpi featured">
          <span>BTBT Win Probability</span>
          <strong>${modelFairPct}</strong>
          <small>${evPlusActive ? "Conservative market + team-model blend" : "Market-driven for this bet type"}</small>
        </div>

        <div class="ncaaf-simple-kpi ${evClass}">
          <span>Estimated EV</span>
          <strong>${evText}</strong>
          <small>At ${formatAmericanOdds(selectedPick.best_price)} on ${bestBook}</small>
        </div>
      </div>

      ${evPlusActive ? `
        <div class="ncaaf-user-summary">
          <div class="ncaaf-user-card">
            <h3>🏈 BTBT projects ${projectionText}</h3>
            <p>
              The current market has ${game?.home_team || "the home team"}
              ${Number.isFinite(marketHomeSpread) ? formatSignedPts(marketHomeSpread, 1) : "N/A"}.
              ${Number.isFinite(modelEdgePoints)
                ? `For this exact pick, BTBT sees about <strong>${Math.abs(modelEdgePoints).toFixed(2)} points</strong> of spread value.`
                : "The team model supports this spread, but a direct point edge was not returned."}
            </p>
          </div>

          <div class="ncaaf-user-card">
            <h3>Price to beat</h3>
            <p>
              This price needs <strong>${breakEvenPct}</strong> to break even.
              BTBT is at <strong>${modelFairPct}</strong>.
            </p>
          </div>
        </div>
      ` : `
        <div class="ncaaf-user-summary">
          <div class="ncaaf-user-card">
            <h3>📊 Market signal + independent model context</h3>
            <p>
              This ${recommendationLabel(recommendation)} signal qualifies from sportsbook pricing.
              The independent college-football team model is <strong>not included in this EV calculation</strong>,
              ${projectionText !== "N/A"
                ? `but it currently projects <strong>${projectionText}</strong> as additional matchup context.`
                : "so the recommendation remains based on the broader no-vig market and current price."}
            </p>
          </div>

          <div class="ncaaf-user-card">
            <h3>Price to beat</h3>
            <p>
              This price needs <strong>${breakEvenPct}</strong> to break even versus a
              <strong>${marketFairPct}</strong> sportsbook consensus.
            </p>
          </div>
        </div>
      `}

      <div class="ncaaf-detail-card">
        <div class="ncaaf-section-heading">Why BTBT Likes This Pick</div>
        <div class="ncaaf-market-read-grid">
          ${whyItems.map((item, index) => `
            <div class="ncaaf-market-read-item">
              <div class="ncaaf-market-read-icon">${["🎯", "💵", "📚", "🏈"][index] || "✓"}</div>
              <div class="ncaaf-market-read-text">${item}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="ncaaf-detail-card" style="margin-top:12px;">
        <div class="ncaaf-section-heading">🏈 Team Matchup</div>
        <div class="ncaaf-matchup-grid">
          <div class="ncaaf-matchup-team">
            <h4>${game?.away_team || "Away"}</h4>
            <div class="ncaaf-strength-row"><span>Overall</span><strong>${strengthLabel(homeRating.sp, awayRating.sp, "away")}</strong></div>
            <div class="ncaaf-strength-row"><span>Offense</span><strong>${strengthLabel(homeRating.sp_offense, awayRating.sp_offense, "away")}</strong></div>
            <div class="ncaaf-strength-row"><span>Defense</span><strong>${strengthLabel(homeRating.sp_defense, awayRating.sp_defense, "away", true)}</strong></div>
          </div>

          <div class="ncaaf-matchup-team">
            <h4>${game?.home_team || "Home"}</h4>
            <div class="ncaaf-strength-row"><span>Overall</span><strong>${strengthLabel(homeRating.sp, awayRating.sp, "home")}</strong></div>
            <div class="ncaaf-strength-row"><span>Offense</span><strong>${strengthLabel(homeRating.sp_offense, awayRating.sp_offense, "home")}</strong></div>
            <div class="ncaaf-strength-row"><span>Defense</span><strong>${strengthLabel(homeRating.sp_defense, awayRating.sp_defense, "home", true)}</strong></div>
          </div>
        </div>
        <div class="ncaaf-matchup-edge">
          <strong>Matchup edge:</strong> ${matchupLeader} ${matchupDetail}
          ${projectionText !== "N/A"
            ? ` BTBT's independent team model projects <strong>${projectionText}</strong>${Number.isFinite(marketHomeSpread) ? ` versus a market home spread of <strong>${formatSignedPts(marketHomeSpread, 1)}</strong>` : ""}.`
            : ""}
        </div>
      </div>

      ${evPlusActive ? `
        <div class="ncaaf-detail-card ncaaf-friendly-card" style="margin-top:12px;">
          <div class="ncaaf-section-heading">📈 BTBT Projection</div>

          <div class="ncaaf-friendly-projection-grid">
            <div>
              <span>Market Line</span>
              <strong>
                ${Number.isFinite(marketHomeSpread)
                  ? `${game?.home_team || "Home"} ${formatSignedPts(marketHomeSpread, 1)}`
                  : "N/A"}
              </strong>
            </div>

            <div class="featured">
              <span>BTBT Projected Line</span>
              <strong>${projectionText}</strong>
            </div>

            <div>
              <span>Difference</span>
              <strong>${friendlyModelDirection(modelVsMarket)}</strong>
            </div>

            <div>
              <span>Model Confidence</span>
              <strong>
                ${context.confidence_label || confidence}
                ${context.data_confidence != null
                  ? ` · ${(Number(context.data_confidence) * 100).toFixed(0)}%`
                  : ""}
              </strong>
            </div>
          </div>

          <div class="ncaaf-section-heading ncaaf-driver-heading">
            What moved the projection?
          </div>

          <div class="ncaaf-friendly-driver-list">
            ${driverRow(
              "Team Strength",
              components.base_power_margin_home,
              "Primary opponent-adjusted team-strength edge"
            )}

            ${driverRow(
              "Passing Matchup",
              components.pass_matchup_adjustment_home,
              "Passing matchup adjustment"
            )}

            ${driverRow(
              "Rushing Matchup",
              components.rush_matchup_adjustment_home,
              "Rushing matchup adjustment"
            )}

            ${driverRow(
              "Home Field",
              components.home_field_adjustment,
              context.neutral_site ? "Neutral site" : "Home-field adjustment"
            )}
          </div>
        </div>
      ` : ""}

      <details class="ncaaf-advanced-toggle">
        <summary>View raw model inputs</summary>
        <div class="ncaaf-advanced-body">
          <div class="ncaaf-detail-grid">
            <div class="ncaaf-detail-card">
              <div class="ncaaf-section-heading">🏈 ${game?.away_team || "Away"} Team Profile</div>
              ${ratingRow("SP+ Rating", awayRating.sp, 1, awayRating.sp_rank)}
              ${ratingRow("SP+ Offense", awayRating.sp_offense, 1, awayRating.sp_offense_rank)}
              ${ratingRow("SP+ Defense", awayRating.sp_defense, 1, awayRating.sp_defense_rank)}
              ${ratingRow("Pass Offense", awayRating.sp_offense_passing, 2)}
              ${ratingRow("Rush Offense", awayRating.sp_offense_rushing, 2)}
              ${ratingRow("Pass Defense", awayRating.sp_defense_passing, 2)}
              ${ratingRow("Rush Defense", awayRating.sp_defense_rushing, 2)}
              ${ratingRow("Defensive Havoc", awayRating.sp_defense_havoc, 3)}
            </div>

            <div class="ncaaf-detail-card">
              <div class="ncaaf-section-heading">🏠 ${game?.home_team || "Home"} Team Profile</div>
              ${ratingRow("SP+ Rating", homeRating.sp, 1, homeRating.sp_rank)}
              ${ratingRow("SP+ Offense", homeRating.sp_offense, 1, homeRating.sp_offense_rank)}
              ${ratingRow("SP+ Defense", homeRating.sp_defense, 1, homeRating.sp_defense_rank)}
              ${ratingRow("Pass Offense", homeRating.sp_offense_passing, 2)}
              ${ratingRow("Rush Offense", homeRating.sp_offense_rushing, 2)}
              ${ratingRow("Pass Defense", homeRating.sp_defense_passing, 2)}
              ${ratingRow("Rush Defense", homeRating.sp_defense_rushing, 2)}
              ${ratingRow("Defensive Havoc", homeRating.sp_defense_havoc, 3)}
            </div>
          </div>

          <div class="ncaaf-detail-grid" style="margin-top:12px;">
            <div class="ncaaf-detail-card">
              <div class="ncaaf-section-heading">Team Model Details</div>
              <div class="ncaaf-detail-row"><span>BTBT Projection</span><strong>${projectionText}</strong></div>
              <div class="ncaaf-detail-row"><span>Market Home Spread</span><strong>${Number.isFinite(marketHomeSpread) ? formatSignedPts(marketHomeSpread) : "N/A"}</strong></div>
              <div class="ncaaf-detail-row"><span>Model vs Market</span><strong>${Number.isFinite(modelVsMarket) ? `${formatSignedPts(modelVsMarket)} pts` : "N/A"}</strong></div>
              <div class="ncaaf-detail-row"><span>Power Rating Source</span><strong>${String(context.power_source || "").toUpperCase() === "SP" ? "SP+ team ratings" : (context.power_source || "N/A")}</strong></div>
              <div class="ncaaf-detail-row"><span>Model Confidence</span><strong>${context.confidence_label || "N/A"}${context.data_confidence != null ? ` · ${(Number(context.data_confidence) * 100).toFixed(0)}%` : ""}</strong></div>
              <div class="ncaaf-detail-row"><span>Neutral Site</span><strong>${context.neutral_site ? "Yes" : "No"}${context?.neutral_site_meta?.venue ? ` · ${context.neutral_site_meta.venue}` : ""}</strong></div>
            </div>

            <div class="ncaaf-detail-card">
              <div class="ncaaf-section-heading">Projection Components</div>
              <div class="ncaaf-detail-row"><span>Base Power Margin</span><strong>${formatSignedPts(components.base_power_margin_home)} pts</strong></div>
              <div class="ncaaf-detail-row"><span>SP+ Margin</span><strong>${components.sp_plus_margin_home != null ? `${formatSignedPts(components.sp_plus_margin_home)} pts` : "N/A"}</strong></div>
              <div class="ncaaf-detail-row"><span>Current Form</span><strong>${formatSignedPts(components.current_form_adjustment_home)} pts</strong></div>
              <div class="ncaaf-detail-row"><span>Pass Matchup</span><strong>${formatSignedPts(components.pass_matchup_adjustment_home)} pts</strong></div>
              <div class="ncaaf-detail-row"><span>Rush Matchup</span><strong>${formatSignedPts(components.rush_matchup_adjustment_home)} pts</strong></div>
              <div class="ncaaf-detail-row"><span>Home Field</span><strong>${formatSignedPts(components.home_field_adjustment)} pts</strong></div>
              <div class="ncaaf-detail-row"><span>2026 Games in Profile</span><strong>${context?.profile_snapshot?.away_2026_games ?? 0} away · ${context?.profile_snapshot?.home_2026_games ?? 0} home</strong></div>
            </div>
          </div>
        </div>
      </details>

      <details class="ncaaf-advanced-toggle">
        <summary>Sportsbook Comparison · ${validBooks || totalBooks || 0} Books</summary>
        <div class="ncaaf-advanced-body">
          <div class="ncaaf-book-wrap">
            <table class="ncaaf-book-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Price</th>
                  <th>Break-Even</th>
                  <th>No-Vig</th>
                  <th>Probability Edge</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>${priceRows}</tbody>
            </table>
          </div>
        </div>
      </details>

      <div class="ncaaf-market-only-note">
        <span>${evPlusActive ? "How this spread is built" : "How this market is built"}</span>
        ${evPlusActive
          ? `Sportsbook consensus stays the anchor. BTBT adds a conservative team-strength adjustment rather than replacing the market.`
          : `Moneylines and totals stay market-driven until BTBT separately validates those football conversions.`}
      </div>
    </div>
  `;

  mountGlVisual(content,game,selectedPick,'NCAAF',evPlusActive);
  modal.classList.remove("hidden");
  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
};

function signedNumber(value, digits = 2) {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  const n = Number(value);
  if (!Number.isFinite(n)) return "N/A";
  return `${n > 0 ? "+" : ""}${n.toFixed(digits)}`;
}

if (!document.getElementById("ncaafTableProjectionStyles")) {
  const style = document.createElement("style");
  style.id = "ncaafTableProjectionStyles";
  style.textContent = `
    .ncaaf-table-projection {
      min-width: 135px;
      line-height: 1.25;
    }
    .ncaaf-table-projection strong {
      white-space: nowrap;
    }
    .ncaaf-table-projection .edge-sub {
      margin-top: 3px;
    }
  `;
  document.head.appendChild(style);
}

function ncaafTableProjectionHtml(game, row) {
  const context = game?.model_context || {};
  const projectedFavorite = context?.projected_favorite;
  const projectedFavoriteSpread = Number(context?.projected_favorite_spread);
  const edgePoints = Number(row?.model_edge_points);

  const projectionText =
    projectedFavorite && Number.isFinite(projectedFavoriteSpread)
      ? `${projectedFavorite} ${projectedFavoriteSpread > 0 ? "+" : ""}${projectedFavoriteSpread.toFixed(2)}`
      : "N/A";

  const edgeText =
    row?.ev_plus_active && Number.isFinite(edgePoints)
      ? `${edgePoints > 0 ? "+" : ""}${edgePoints.toFixed(2)} pts`
      : "Market-only";

  return `
    <div class="ncaaf-table-projection">
      <strong>${projectionText}</strong>
      <div class="edge-sub">${edgeText}</div>
    </div>
  `;
}

function mlbModelFactorsHtml(row) {
  const factors = row?.model_factors || {};

  if (row?.model_name === "NCAAF EV+ v2") {
    if (row?.ev_plus_active) {
      return `
        <div class="edge-sub">
          EV+ spread · ${signedNumber(row?.model_edge_points)} pts model edge
          <br>
          ${(Number(row?.team_model_weight || 0) * 100).toFixed(1)}% Team Model weight · ${row?.valid_books_compared ?? 0}/${row?.books_compared ?? 0} books
          <br>
          <button type="button" class="mlb-detail-inline-btn">View Detail</button>
        </div>`;
    }

    return `
      <div class="edge-sub">
        Market-only ${row?.market_label || "market"} · ${row?.valid_books_compared ?? 0}/${row?.books_compared ?? 0} books
        <br>
        <button type="button" class="mlb-detail-inline-btn">View Detail</button>
      </div>`;
  }

  if (
    row?.model_status === "market_only"
    || row?.model_name === "NCAAF Market EV v1"
  ) {
    return `
      <div class="edge-sub">
        Market-only · ${row?.valid_books_compared ?? 0}/${row?.books_compared ?? 0} books
        <br>
        <button type="button" class="mlb-detail-inline-btn">View Detail</button>
      </div>`;
  }

  const awayStarter = factors.away_pitcher_name || "TBD";
  const homeStarter = factors.home_pitcher_name || "TBD";
  const awayBullpen = factors.away_bullpen_available === false
    ? "N/A"
    : signedNumber(factors.away_bullpen_quality_runs);
  const homeBullpen = factors.home_bullpen_available === false
    ? "N/A"
    : signedNumber(factors.home_bullpen_quality_runs);

  if (row?.model_status !== "ready") {
    return `
      <div class="edge-sub">
        Market fallback — starter/model data incomplete
      </div>`;
  }

  const sideFactor = row.market === "totals"
    ? `Total signal ${signedNumber(factors.total_run_signal)} runs`
    : `Home edge ${signedNumber(factors.home_run_edge)} runs`;

  return `
    <div class="edge-sub" title="
      Away starter: ${awayStarter}
      Home starter: ${homeStarter}
      Away offense: ${signedNumber(factors.away_offense_runs)}
      Home offense: ${signedNumber(factors.home_offense_runs)}
      Away pitcher: ${signedNumber(factors.away_pitcher_quality_runs)}
      Home pitcher: ${signedNumber(factors.home_pitcher_quality_runs)}
      Away bullpen: ${awayBullpen}
      Home bullpen: ${homeBullpen}
    ">
      ${awayStarter} vs ${homeStarter}<br>
      ${sideFactor}<br>
      Bullpens ${awayBullpen} / ${homeBullpen}<br>
      <button type="button" class="mlb-detail-inline-btn">View Detail</button>
    </div>`;
}
// =====================================================
// 🎯 PROJECTED LINES SUMMARY
//
// NCAAF:
//   Market Spread
//   BTBT Projected Spread
//   Away/Home Moneyline
//
// MLB:
//   Market Total
//   Best Over Price
//   Best Under Price
//   BTBT Model Lean
// =====================================================


function projectedLineSigned(value) {

  const n = Number(value);

  if (!Number.isFinite(n))
    return "N/A";


  if (n === 0)
    return "PK";


  return n > 0
    ? `+${n.toFixed(1)}`
    : n.toFixed(1);

}



function projectedLineAmerican(value) {

  const n = Number(value);

  if (!Number.isFinite(n))
    return "—";


  return n > 0
    ? `+${Math.round(n)}`
    : `${Math.round(n)}`;

}



function projectedLineRecommendationMeta(row) {

  const tier =
    String(
      row?.recommendation || "PASS"
    )
      .trim()
      .toUpperCase();


  const ev =
    Number(
      row?.expected_value_pct
    );


  if (tier === "STRONG_VALUE") {

    return {
      className: "strong",
      text:
        `🔥 Strong ${
          Number.isFinite(ev)
            ? `${ev.toFixed(1)}% EV`
            : ""
        }`
    };

  }


  if (tier === "VALUE") {

    return {
      className: "value",
      text:
        `✅ Value ${
          Number.isFinite(ev)
            ? `${ev.toFixed(1)}% EV`
            : ""
        }`
    };

  }


  if (tier === "LEAN") {

    return {
      className: "lean",
      text:
        `👀 Lean ${
          Number.isFinite(ev)
            ? `${ev.toFixed(1)}% EV`
            : ""
        }`
    };

  }


  if (
    Number.isFinite(ev) &&
    ev < 0
  ) {

    return {
      className: "negative",
      text: `${ev.toFixed(1)}% EV`
    };

  }


  return {
    className: "",
    text: "Market aligned"
  };

}



function projectedLineBestMarketRow(rows = []) {

  const rank = {
    STRONG_VALUE: 4,
    VALUE: 3,
    LEAN: 2,
    PASS: 1
  };


  return [...rows]
    .sort((a, b) => {

      const aTier =
        String(
          a?.recommendation || "PASS"
        )
          .trim()
          .toUpperCase();


      const bTier =
        String(
          b?.recommendation || "PASS"
        )
          .trim()
          .toUpperCase();


      return (
        (rank[bTier] || 0)
        -
        (rank[aTier] || 0)
        ||
        Number(
          b?.expected_value_pct ?? -999
        )
        -
        Number(
          a?.expected_value_pct ?? -999
        )
      );

    })[0] || null;

}

// =====================================================
// 🏆 PROJECTED CARDS — BEST GAME SIGNAL
//
// NCAAF:
//   Rank the game using spread EV+.
//
// MLB:
//   Rank using the best ML / Run Line / Total signal.
// =====================================================

function projectedLineGameSignalMeta(game) {

  const rows =
    Array.isArray(game?.market_board)
      ? game.market_board
      : [];


  let relevantRows =
    rows;


  // NCAAF projected card is primarily
  // a spread-model card.
  if (
    game?.mode ===
    "ncaaf_market"
  ) {

    relevantRows =
      rows.filter(
        row =>
          String(
            row?.market || ""
          )
            .trim()
            .toLowerCase() ===
          "spreads"
      );

  }


  const bestRow =
    projectedLineBestMarketRow(
      relevantRows
    );


  const tier =
    String(
      bestRow?.recommendation ||
      "PASS"
    )
      .trim()
      .toUpperCase();


  const tierRank = {

    STRONG_VALUE: 3,
    VALUE: 2,
    LEAN: 1,
    PASS: 0

  }[tier] ?? 0;


  const ev =
    Number(
      bestRow?.expected_value_pct
    );


  return {

    row: bestRow,

    tier,

    tierRank,

    ev:
      Number.isFinite(ev)
        ? ev
        : -999

  };

}

function projectedLineFindTeamRow(
  rows,
  team
) {

  if (!team)
    return null;


  const teamLower =
    String(team)
      .trim()
      .toLowerCase();


  return rows.find(row => {

    const selection =
      String(
        row?.selection || ""
      )
        .trim()
        .toLowerCase();


    const label =
      String(
        row?.pick_label || ""
      )
        .trim()
        .toLowerCase();


    return (
      selection === teamLower ||
      label === teamLower ||
      label.startsWith(
        `${teamLower} `
      )
    );

  }) || null;

}


// =====================================================
// 🎯 FIND EXACT TEAM + SPREAD POINT
//
// Prevent projected cards from displaying a different
// alternate spread than the market spread shown above.
// =====================================================

function projectedLineFindSpreadRow(
  rows,
  team,
  targetPoint
) {

  if (
    !Array.isArray(rows) ||
    !team
  ) {
    return null;
  }


  const teamLower =
    String(team)
      .trim()
      .toLowerCase();


  const target =
    Number(targetPoint);


  // =====================================================
  // 1. EXACT TEAM + POINT MATCH
  // =====================================================

  if (Number.isFinite(target)) {

    const exact =
      rows.find(row => {

        const selection =
          String(
            row?.selection || ""
          )
            .trim()
            .toLowerCase();


        const point =
          Number(row?.point);


        return (
          selection === teamLower &&
          Number.isFinite(point) &&
          Math.abs(point - target) < 0.001
        );

      });


    if (exact) {
      return exact;
    }

  }


  // =====================================================
  // 2. FALLBACK — CLOSEST AVAILABLE LINE
  // =====================================================

  const teamRows =
    rows.filter(row => {

      const selection =
        String(
          row?.selection || ""
        )
          .trim()
          .toLowerCase();


      return selection === teamLower;

    });


  if (!teamRows.length) {
    return null;
  }


  if (!Number.isFinite(target)) {
    return teamRows[0];
  }


  return [...teamRows]
    .sort(
      (a, b) =>
        Math.abs(
          Number(a?.point) - target
        )
        -
        Math.abs(
          Number(b?.point) - target
        )
    )[0] || null;

}
function projectedLineMarketSpread(
  game,
  spreadRows
) {

  const context =
    game?.model_context || {};


  let homeSpread =
    Number(
      context?.market_home_spread
    );


  // Backend context unavailable:
  // fall back to home-team spread row.
  if (!Number.isFinite(homeSpread)) {

    const homeRow =
      projectedLineFindTeamRow(
        spreadRows,
        game?.home_team
      );


    homeSpread =
      Number(
        homeRow?.point
      );

  }


  if (!Number.isFinite(homeSpread))
    return "N/A";


  if (homeSpread === 0)
    return "Pick'em";


  if (homeSpread < 0) {

    return (
      `${game.home_team} ` +
      projectedLineSigned(
        homeSpread
      )
    );

  }


  // Positive HOME spread means the away
  // team is the favorite.
  return (
    `${game.away_team} ` +
    projectedLineSigned(
      -homeSpread
    )
  );

}

function projectedLineNcaafCard(game) {

  const context =
    game?.model_context || {};


  const rows =
    Array.isArray(game?.market_board)
      ? game.market_board
      : [];


  const spreadRows =
    rows.filter(
      row =>
        String(
          row?.market || ""
        ).toLowerCase() ===
        "spreads"
    );


  const moneylineRows =
    rows.filter(
      row =>
        String(
          row?.market || ""
        ).toLowerCase() ===
        "h2h"
    );


  // =====================================================
  // 🎯 EXACT MARKET SPREAD
  // =====================================================

  const marketHomePoint =
    Number(
      context?.market_home_spread
    );


  const marketAwayPoint =
    Number.isFinite(
      marketHomePoint
    )
      ? -marketHomePoint
      : null;


  const homeSpread =
    projectedLineFindSpreadRow(
      spreadRows,
      game?.home_team,
      marketHomePoint
    );


  const awaySpread =
    projectedLineFindSpreadRow(
      spreadRows,
      game?.away_team,
      marketAwayPoint
    );


  // =====================================================
  // 💰 MONEYLINE
  // =====================================================

  const awayMl =
    projectedLineFindTeamRow(
      moneylineRows,
      game?.away_team
    );


  const homeMl =
    projectedLineFindTeamRow(
      moneylineRows,
      game?.home_team
    );


  // =====================================================
  // 📊 MARKET / MODEL
  // =====================================================

  const marketSpread =
    projectedLineMarketSpread(
      game,
      spreadRows
    );


  const projectedFavorite =
    context?.projected_favorite;


  const projectedFavoriteSpread =
    Number(
      context?.projected_favorite_spread
    );


  const modelReady =
    context?.model_status === "ready" &&
    projectedFavorite &&
    Number.isFinite(
      projectedFavoriteSpread
    );


  const projectedSpread =
    modelReady
      ? (
          `${projectedFavorite} ` +
          projectedLineSigned(
            projectedFavoriteSpread
          )
        )
      : "N/A";


  const modelGap =
    Number(
      context?.model_vs_market_points
    );


  // =====================================================
  // 🎯 ONLY USE THE EXACT DISPLAYED SPREADS
  // =====================================================

  const exactSpreadRows =
    [
      awaySpread,
      homeSpread
    ].filter(Boolean);


  const strongestSpread =
    projectedLineBestMarketRow(
      exactSpreadRows
    );


  const recommendation =
    String(
      strongestSpread
        ?.recommendation || "PASS"
    )
      .trim()
      .toUpperCase();


  const ev =
    Number(
      strongestSpread
        ?.expected_value_pct
    );


  const confidence =
    context?.confidence_label ||
    strongestSpread?.model_confidence ||
    "N/A";


  // =====================================================
  // 🧠 WHICH SIDE DOES THE MODEL LIKE?
  // =====================================================

  let modelSide =
    null;


  if (
    modelReady &&
    Number.isFinite(modelGap)
  ) {

    if (modelGap > 0) {

      modelSide =
        game.home_team;

    }

    else if (modelGap < 0) {

      modelSide =
        game.away_team;

    }

  }


  const modelEdge =
    Number.isFinite(modelGap)
      ? Math.abs(modelGap)
      : null;


  const modelEdgeText =
    modelSide &&
    modelEdge != null
      ? `${modelSide} +${modelEdge.toFixed(1)} pts`
      : "N/A";


  // =====================================================
  // 💵 BEST EXACT SPREAD PRICE
  // =====================================================

  const bestSelection =
    strongestSpread?.selection ||
    strongestSpread?.pick_label ||
    null;


  const bestPoint =
    Number(
      strongestSpread?.point
    );


  const bestPrice =
    strongestSpread?.best_price;


  const bestBook =
    strongestSpread
      ?.best_book_name ||
    strongestSpread
      ?.best_book ||
    "—";


  const bestPriceText =
    bestSelection &&
    Number.isFinite(bestPoint)
      ? (
          `${bestSelection} ` +
          `${projectedLineSigned(bestPoint)} ` +
          `${projectedLineAmerican(bestPrice)}`
        )
      : "N/A";


  // =====================================================
  // 📣 PLAIN-ENGLISH BTBT CALL
  // =====================================================

  let callClass =
    "pass";


  let callTitle =
    "⛔ PASS";


  let callCopy =
    "BTBT does not see enough betting value at the current price.";


  if (!modelReady) {

    callClass =
      "market-only";


    callTitle =
      "⚠ MARKET ONLY";


    callCopy =
      "BTBT does not have enough team data for an independent spread projection yet. Current sportsbook pricing is still shown.";

  }

  else if (
    recommendation ===
    "STRONG_VALUE"
  ) {

    callClass =
      "strong";


    callTitle =
      `🔥 STRONG VALUE — ${bestSelection || modelSide || ""}`;


    callCopy =
      modelSide &&
      modelEdge != null
        ? (
            `BTBT makes ${modelSide} about ` +
            `${modelEdge.toFixed(1)} points stronger than the market. ` +
            `${bestBook} is currently offering the best price` +
            `${Number.isFinite(ev) ? `, creating +${ev.toFixed(1)}% EV.` : "."}`
          )
        : "This price creates one of the strongest betting edges on the slate.";

  }

  else if (
    recommendation ===
    "VALUE"
  ) {

    callClass =
      "value";


    callTitle =
      `✅ VALUE — ${bestSelection || modelSide || ""}`;


    callCopy =
      modelSide &&
      modelEdge != null
        ? (
            `BTBT makes ${modelSide} about ` +
            `${modelEdge.toFixed(1)} points stronger than the market, ` +
            `and the current price provides positive betting value` +
            `${Number.isFinite(ev) ? ` at +${ev.toFixed(1)}% EV.` : "."}`
          )
        : "BTBT sees a meaningful pricing advantage at the current line.";

  }

  else if (
    recommendation ===
    "LEAN"
  ) {

    callClass =
      "lean";


    callTitle =
      `👀 LEAN — ${bestSelection || modelSide || ""}`;


    callCopy =
      modelSide &&
      modelEdge != null
        ? (
            `The model slightly favors ${modelSide} versus the market, ` +
            `but the advantage is not large enough to qualify as a stronger play.`
          )
        : "There is a small positive edge, but not enough for a stronger recommendation.";

  }

  else if (
    modelReady &&
    modelSide &&
    modelEdge != null &&
    modelEdge >= 0.5
  ) {

    callClass =
      "pass";


    callTitle =
      `⛔ PASS — Model likes ${modelSide}, price doesn't`;


    callCopy =
      (
        `BTBT thinks ${modelSide} is about ` +
        `${modelEdge.toFixed(1)} points stronger than the current market line, ` +
        `but the available price does not provide enough value to bet.`
      );

  }

  else if (modelReady) {

    callClass =
      "pass";


    callTitle =
      "⛔ PASS — Market and BTBT are close";


    callCopy =
      "BTBT does not see enough separation from the sportsbook market to justify a bet.";

  }


  // =====================================================
  // 🎨 CARD
  // =====================================================

  return `
    <article class="projected-line-card">

      <div class="projected-line-card-header">

        <div>

          <div class="projected-line-matchup">
            ${game.away_team}
            @
            ${game.home_team}
          </div>

          <div class="projected-line-time">
            ${game.game_time_display || ""}
          </div>

        </div>


        <div class="projected-line-confidence">
          ${confidence}
        </div>

      </div>


      <!-- =================================================
           📣 BETTING CALL
           ================================================= -->

      <div class="projected-line-call ${callClass}">

        <div class="projected-line-call-title">
          ${callTitle}
        </div>

        <div class="projected-line-call-copy">
          ${callCopy}
        </div>

      </div>


      <!-- =================================================
           📊 WHAT MARKET SAYS VS WHAT BTBT SAYS
           ================================================= -->

      <div class="projected-line-main">

        <div class="projected-line-metric">

          <span>Market Line</span>

          <strong>
            ${marketSpread}
          </strong>

        </div>


        <div class="projected-line-metric model">

          <span>BTBT Line</span>

          <strong>
            ${projectedSpread}
          </strong>

        </div>


        <div class="projected-line-metric">

          <span>Model Edge</span>

          <strong>
            ${modelEdgeText}
          </strong>

        </div>


        <div class="projected-line-metric">

          <span>Best Price</span>

          <strong>
            ${bestPriceText}
          </strong>

          <small>
            ${bestBook}
          </small>

        </div>

      </div>


      <!-- =================================================
           🧠 PLAIN ENGLISH READ
           ================================================= -->

      ${
        modelReady
          ? `
            <div class="projected-line-read">

              <div class="projected-line-read-label">
                🧠 BTBT READ
              </div>

              <div class="projected-line-read-copy">

                ${
                  modelSide &&
                  modelEdge != null
                    ? (
                        `The sportsbook market has this game at ` +
                        `<strong>${marketSpread}</strong>. ` +
                        `BTBT projects <strong>${projectedSpread}</strong>, ` +
                        `a ${modelEdge.toFixed(1)}-point difference toward ` +
                        `<strong>${modelSide}</strong>.`
                      )
                    : (
                        `BTBT's projection is currently close to the sportsbook market.`
                      )
                }

              </div>

            </div>
          `
          : ""
      }


      <!-- =================================================
           💵 SPREAD SHOPPING
           ================================================= -->

      <div class="projected-line-secondary">

        <div class="projected-line-section-label">
          Best Spread Prices
        </div>


        <div class="projected-line-price-grid">

          <div class="projected-line-price">

            <span>
              ${game.away_team}
            </span>

            <strong>
              ${projectedLineSigned(
                awaySpread?.point
              )}
              ·
              ${projectedLineAmerican(
                awaySpread?.best_price
              )}
            </strong>

            <small>
              ${
                awaySpread?.best_book_name ||
                awaySpread?.best_book ||
                "—"
              }
            </small>

          </div>


          <div class="projected-line-price">

            <span>
              ${game.home_team}
            </span>

            <strong>
              ${projectedLineSigned(
                homeSpread?.point
              )}
              ·
              ${projectedLineAmerican(
                homeSpread?.best_price
              )}
            </strong>

            <small>
              ${
                homeSpread?.best_book_name ||
                homeSpread?.best_book ||
                "—"
              }
            </small>

          </div>

        </div>

      </div>


      <!-- =================================================
           💰 MONEYLINE SHOPPING
           ================================================= -->

      <div class="projected-line-secondary">

        <div class="projected-line-section-label">
          Best Moneyline
        </div>


        <div class="projected-line-price-grid">

          <div class="projected-line-price">

            <span>
              ${game.away_team}
            </span>

            <strong>
              ${projectedLineAmerican(
                awayMl?.best_price
              )}
            </strong>

            <small>
              ${
                awayMl?.best_book_name ||
                awayMl?.best_book ||
                "—"
              }
            </small>

          </div>


          <div class="projected-line-price">

            <span>
              ${game.home_team}
            </span>

            <strong>
              ${projectedLineAmerican(
                homeMl?.best_price
              )}
            </strong>

            <small>
              ${
                homeMl?.best_book_name ||
                homeMl?.best_book ||
                "—"
              }
            </small>

          </div>

        </div>

      </div>


      <!-- =================================================
           FOOTER
           ================================================= -->

      <div class="projected-line-footer">

        <div class="projected-line-model-meta">
          BTBT College Football Model
        </div>


        <button
          type="button"
          class="projected-line-detail-btn"
          data-projected-detail-event="${game.event_id || ""}"
        >
          🔎 Why? / Game Details
        </button>

      </div>

    </article>
  `;

}


function projectedLineMlbCard(game) {

  const rows =
    Array.isArray(game?.market_board)
      ? game.market_board
      : [];


  // =====================================================
  // 📚 MARKET GROUPS
  // =====================================================

  const moneylineRows =
    rows.filter(
      row =>
        String(
          row?.market || ""
        ).toLowerCase() ===
        "h2h"
    );


  const runLineRows =
    rows.filter(
      row =>
        String(
          row?.market || ""
        ).toLowerCase() ===
        "spreads"
    );


  const totalRows =
    rows.filter(
      row =>
        String(
          row?.market || ""
        ).toLowerCase() ===
        "totals"
    );


  // =====================================================
  // 💰 BEST AVAILABLE PRICES
  // =====================================================

  const awayMl =
    projectedLineFindTeamRow(
      moneylineRows,
      game?.away_team
    );


  const homeMl =
    projectedLineFindTeamRow(
      moneylineRows,
      game?.home_team
    );


  const awayRunLine =
    projectedLineFindTeamRow(
      runLineRows,
      game?.away_team
    );


  const homeRunLine =
    projectedLineFindTeamRow(
      runLineRows,
      game?.home_team
    );


  const overRow =
    totalRows.find(
      row =>
        String(
          row?.selection || ""
        )
          .trim()
          .toLowerCase() ===
        "over"
    ) || null;


  const underRow =
    totalRows.find(
      row =>
        String(
          row?.selection || ""
        )
          .trim()
          .toLowerCase() ===
        "under"
    ) || null;


  const totalPoint =
    Number(
      overRow?.point ??
      underRow?.point
    );


  // =====================================================
  // 🧠 BEST BTBT OPPORTUNITY IN EACH MARKET
  // =====================================================

  const moneylineCall =
    projectedLineBestMarketRow(
      moneylineRows
    );


  const runLineCall =
    projectedLineBestMarketRow(
      runLineRows
    );


  const totalCall =
    projectedLineBestMarketRow(
      totalRows
    );


  // =====================================================
  // 🧠 FINAL MODEL PROBABILITY
  // =====================================================

  const finalProbability =
    row => {

      if (!row)
        return null;


      const value =
        Number(
          row?.blended_probability ??
          row?.model_probability ??
          row?.fair_probability
        );


      return Number.isFinite(value)
        ? value
        : null;

    };


  // =====================================================
  // 🎯 DISPLAY SELECTION
  // =====================================================

  const selectionText =
    row => {

      if (!row)
        return "No data";


      if (row?.pick_label) {
        return row.pick_label;
      }


      const selection =
        row?.selection || "";


      const point =
        Number(row?.point);


      if (
        Number.isFinite(point) &&
        String(row?.market || "")
          .toLowerCase() !== "h2h"
      ) {

        return (
          `${selection} ` +
          `${projectedLineSigned(point)}`
        );

      }


      return selection || "No data";

    };


  // =====================================================
  // 📣 RECOMMENDATION META
  // =====================================================

  const marketCallMeta =
    row => {

      if (!row) {

        return {
          className: "pass",
          label: "No Data"
        };

      }


      const tier =
        String(
          row?.recommendation || "PASS"
        )
          .trim()
          .toUpperCase();


      if (
        tier === "STRONG_VALUE"
      ) {

        return {
          className: "strong",
          label: "🔥 Strong Value"
        };

      }


      if (
        tier === "VALUE"
      ) {

        return {
          className: "value",
          label: "✅ Value"
        };

      }


      if (
        tier === "LEAN"
      ) {

        return {
          className: "lean",
          label: "👀 Lean"
        };

      }


      return {
        className: "pass",
        label: "⛔ Pass"
      };

    };


  // =====================================================
  // 🧱 ONE MODEL OUTLOOK BOX
  // =====================================================

  const modelOutlookBox =
    (
      label,
      row
    ) => {

      const probability =
        finalProbability(row);


      const meta =
        marketCallMeta(row);


      return `
        <div class="projected-market-outlook-card">

          <span class="projected-market-outlook-label">
            ${label}
          </span>


          <strong class="projected-market-outlook-pick">
            ${selectionText(row)}
          </strong>


          <div class="projected-market-outlook-probability">

            ${
              probability != null
                ? (
                    `BTBT ` +
                    `${(
                      probability * 100
                    ).toFixed(1)}%`
                  )
                : "BTBT N/A"
            }

          </div>


          <div class="
            projected-market-outlook-call
            ${meta.className}
          ">
            ${meta.label}
          </div>

        </div>
      `;

    };


  // =====================================================
  // 🥇 STRONGEST MARKET FOR CARD FOOTER
  // =====================================================

  const strongestMarket =
    projectedLineBestMarketRow(
      rows
    );


  const strongestSignal =
    projectedLineRecommendationMeta(
      strongestMarket
    );


  const confidence =
    strongestMarket?.model_confidence ||
    game?.model_context?.confidence_label ||
    "N/A";


  // =====================================================
  // 🎨 CARD
  // =====================================================

  return `
    <article class="projected-line-card">


      <!-- =================================================
           HEADER
           ================================================= -->

      <div class="projected-line-card-header">

        <div>

          <div class="projected-line-matchup">
            ${game.away_team}
            @
            ${game.home_team}
          </div>

          <div class="projected-line-time">
            ${game.game_time_display || ""}
          </div>

        </div>


        <div class="projected-line-confidence">
          ${confidence}
        </div>

      </div>


      <!-- =================================================
           🧠 BTBT THREE-MARKET OUTLOOK
           ================================================= -->

      <div class="projected-market-outlook-heading">

        <div>
          BTBT GAME OUTLOOK
        </div>

        <small>
          What the model likes at the current market lines
        </small>

      </div>


      <div class="projected-market-outlook-grid">

        ${modelOutlookBox(
          "Moneyline",
          moneylineCall
        )}


        ${modelOutlookBox(
          "Run Line",
          runLineCall
        )}


        ${modelOutlookBox(
          "Game Total",
          totalCall
        )}

      </div>


      <div class="projected-market-outlook-note">

        <strong>BTBT %</strong>
        is the model's estimated chance that this exact bet wins.
        The Value / Lean / Pass signal also considers the sportsbook price.

      </div>


      <!-- =================================================
           💰 BEST MONEYLINE
           ================================================= -->

      <div class="projected-line-secondary">

        <div class="projected-line-section-label">
          Best Moneyline
        </div>


        <div class="projected-line-price-grid">

          <div class="projected-line-price">

            <span>
              ${game.away_team}
            </span>

            <strong>
              ${projectedLineAmerican(
                awayMl?.best_price
              )}
            </strong>

            <small>
              ${
                awayMl?.best_book_name ||
                awayMl?.best_book ||
                "—"
              }
            </small>

          </div>


          <div class="projected-line-price">

            <span>
              ${game.home_team}
            </span>

            <strong>
              ${projectedLineAmerican(
                homeMl?.best_price
              )}
            </strong>

            <small>
              ${
                homeMl?.best_book_name ||
                homeMl?.best_book ||
                "—"
              }
            </small>

          </div>

        </div>

      </div>


      <!-- =================================================
           ⚾ BEST RUN LINE
           ================================================= -->

      <div class="projected-line-secondary">

        <div class="projected-line-section-label">
          Best Run Line
        </div>


        <div class="projected-line-price-grid">

          <div class="projected-line-price">

            <span>
              ${game.away_team}
            </span>

            <strong>
              ${projectedLineSigned(
                awayRunLine?.point
              )}
              ·
              ${projectedLineAmerican(
                awayRunLine?.best_price
              )}
            </strong>

            <small>
              ${
                awayRunLine?.best_book_name ||
                awayRunLine?.best_book ||
                "—"
              }
            </small>

          </div>


          <div class="projected-line-price">

            <span>
              ${game.home_team}
            </span>

            <strong>
              ${projectedLineSigned(
                homeRunLine?.point
              )}
              ·
              ${projectedLineAmerican(
                homeRunLine?.best_price
              )}
            </strong>

            <small>
              ${
                homeRunLine?.best_book_name ||
                homeRunLine?.best_book ||
                "—"
              }
            </small>

          </div>

        </div>

      </div>


      <!-- =================================================
           📊 BEST TOTAL
           ================================================= -->

      <div class="projected-line-secondary">

        <div class="projected-line-section-label">
          Best Over / Under Prices
        </div>


        <div class="projected-line-price-grid">

          <div class="projected-line-price">

            <span>
              Over ${
                Number.isFinite(totalPoint)
                  ? totalPoint
                  : ""
              }
            </span>

            <strong>
              ${projectedLineAmerican(
                overRow?.best_price
              )}
            </strong>

            <small>
              ${
                overRow?.best_book_name ||
                overRow?.best_book ||
                "—"
              }
            </small>

          </div>


          <div class="projected-line-price">

            <span>
              Under ${
                Number.isFinite(totalPoint)
                  ? totalPoint
                  : ""
              }
            </span>

            <strong>
              ${projectedLineAmerican(
                underRow?.best_price
              )}
            </strong>

            <small>
              ${
                underRow?.best_book_name ||
                underRow?.best_book ||
                "—"
              }
            </small>

          </div>

        </div>

      </div>


      <!-- =================================================
           FOOTER
           ================================================= -->

      <div class="projected-line-footer">

        <div class="projected-line-model-meta">
          BTBT MLB Model
        </div>


        <div style="
          display:flex;
          align-items:center;
          gap:7px;
        ">

          <button
            type="button"
            class="projected-line-detail-btn"
            data-projected-detail-event="${game.event_id || ""}"
          >
            🔎 Why? / Game Details
          </button>


          <div class="
            projected-line-signal
            ${strongestSignal.className}
          ">
            ${strongestSignal.text}
          </div>

        </div>

      </div>

    </article>
  `;

}



function renderProjectedLinesSummary() {

  const container =
    document.getElementById(
      "projectedLinesSummary"
    );

  const launcher =
  document.getElementById(
    "projectedLinesLauncher"
  );


const openTitle =
  document.getElementById(
    "projectedLinesOpenTitle"
  );


const openSubtitle =
  document.getElementById(
    "projectedLinesOpenSubtitle"
  );


const openCount =
  document.getElementById(
    "projectedLinesOpenCount"
  );


const openIcon =
  document.getElementById(
    "projectedLinesOpenIcon"
  );
  const grid =
    document.getElementById(
      "projectedLinesGrid"
    );


  const title =
    document.getElementById(
      "projectedLinesTitle"
    );


  const subtitle =
    document.getElementById(
      "projectedLinesSubtitle"
    );


  if (
    !container ||
    !grid
  ) {
    return;
  }


  const mode =
    currentGameLines?.[0]?.mode || "";


  // Basketball stays hidden for now.
  if (
  mode !== "ncaaf_market" &&
  mode !== "mlb_market"
) {

  if (launcher) {
    launcher.style.display =
      "none";
  }


  grid.innerHTML =
    "";


  return;

}


  // =====================================================
// 🏆 PROJECTED CARDS — FILTER + BEST-FIRST SORT
// =====================================================

const qualifiedOnly =
  document.getElementById(
    "projectedLinesQualifiedOnly"
  )?.checked === true;


let games =
  currentGameLines
    .filter(
      game =>
        !game?.is_live
    );


// =====================================================
// ☑ LEAN+ ONLY
// =====================================================

if (qualifiedOnly) {

  games =
    games.filter(
      game => {

        const meta =
          projectedLineGameSignalMeta(
            game
          );


        return (
          meta.tierRank >= 1
        );

      }
    );

}


// =====================================================
// 🔥 SORT BEST PICKS FIRST
//
// Strong Value
// Value
// Lean
// Pass
//
// Then highest EV inside each tier.
// =====================================================

games.sort(
  (a, b) => {

    const aMeta =
      projectedLineGameSignalMeta(a);


    const bMeta =
      projectedLineGameSignalMeta(b);


    return (

      bMeta.tierRank -
      aMeta.tierRank

      ||

      bMeta.ev -
      aMeta.ev

      ||

      Number(
        a?.game_timestamp || 0
      )
      -
      Number(
        b?.game_timestamp || 0
      )

    );

  }
);


  if (!games.length) {

  grid.innerHTML = qualifiedOnly
    ? `
      <div class="projected-lines-filter-empty">
        <strong>No Lean+ plays right now.</strong>
        <span>
          BTBT is not finding enough value at the current prices.
        </span>
      </div>
    `
    : `
      <div class="projected-lines-filter-empty">
        No projected games available.
      </div>
    `;


  return;

}
if (launcher) {

  launcher.style.display =
    "block";

}


if (openCount) {

  openCount.textContent =
    `${games.length} ${
      games.length === 1
        ? "Game"
        : "Games"
    }`;

}



  container.style.display =
    "block";


  // =====================================================
  // 🏈 NCAAF
  // =====================================================

  if (mode === "ncaaf_market") {

    if (openIcon) {
  openIcon.textContent =
    "🏈";
}


if (openTitle) {
  openTitle.textContent =
    "Tap to View Projected Lines";
}


if (openSubtitle) {
  openSubtitle.textContent =
    "Spread projections + best moneylines";
}

    if (title) {
      title.textContent =
        "🏈 College Football Projected Lines";
    }


    if (subtitle) {
      subtitle.textContent =
        "Market spread vs BTBT Team Model v2, plus the best available moneyline for each team.";
    }


    grid.innerHTML =
  games
    .map(
      projectedLineNcaafCard
    )
    .join("");


applyProjectedLinesView();

return;

  }


// =====================================================
// ⚾ MLB
// =====================================================

if (openIcon) {
  openIcon.textContent =
    "⚾";
}


if (openTitle) {
  openTitle.textContent =
    "Tap to View MLB Game Outlook";
}

if (openSubtitle) {
  openSubtitle.textContent =
    "Moneyline + run line + total";
}

if (title) {
  title.textContent =
    "⚾ MLB Game Outlook";
}


if (subtitle) {
  subtitle.textContent =
    "BTBT model outlook for moneyline, run line and game total, with the best available sportsbook prices.";
}


grid.innerHTML =
  games
    .map(
      projectedLineMlbCard
    )
    .join("");


applyProjectedLinesView();

}

// =====================================================
// 🎯 PROJECTED LINES — TAP TO CARD MODAL
// =====================================================

function openProjectedLinesModal() {

  const modal =
    document.getElementById(
      "projectedLinesModal"
    );


  if (!modal)
    return;





  // Apply current Rail / Card preference
  applyProjectedLinesView();


  // Open modal
  modal.classList.remove(
    "hidden"
  );


  modal.setAttribute(
    "aria-hidden",
    "false"
  );


  // Stop background page from scrolling
  document.body.style.overflow =
    "hidden";

}


function closeProjectedLinesModal() {

  const modal =
    document.getElementById(
      "projectedLinesModal"
    );


  if (!modal)
    return;


  modal.classList.add(
    "hidden"
  );


  modal.setAttribute(
    "aria-hidden",
    "true"
  );


  // Restore page scrolling
  document.body.style.overflow =
    "";

}

// =====================================================
// 🎯 PROJECTED LINES — RAIL / CARD VIEW
// =====================================================

let projectedLinesView =
  "card";
let returnToProjectedLinesAfterDetail = false;

function applyProjectedLinesView() {

  const grid =
    document.getElementById(
      "projectedLinesGrid"
    );

  if (!grid)
    return;

  grid.classList.add(
    "card-view"
  );

}

// =====================================================
// 📊 MLB MARKET INTELLIGENCE SUMMARY
// =====================================================
function renderMarketAnalyticsSummary() {

  const container =
    document.getElementById(
      "mlbAnalyticsSummary"
    );

  if (!container) {
    return;
  }


  const currentMode =
    currentGameLines?.[0]?.mode || "";

  const isMlb =
    currentMode === "mlb_market";

  const isNcaaf =
    currentMode === "ncaaf_market";

  // NCAAB does not use this market-EV dashboard.
  if (!isMarketEvMode(currentMode)) {
    container.style.display = "none";
    return;
  }

  container.style.display = "block";

  const title =
    container.querySelector(".mlb-summary-title");
  const pipeline =
    container.querySelector(".mlb-model-pipeline");

  if (title) {
    title.textContent =
      isNcaaf
        ? "NCAAF Market EV Snapshot"
        : "MLB Model Snapshot";
  }

  if (pipeline) {
    pipeline.innerHTML =
      isNcaaf
        ? `Market No-Vig <span>→</span> Best Price <span>→</span> EV`
        : `Market No-Vig <span>→</span> Stats Adjusted <span>→</span> Final Model <span>→</span> EV`;
  }

  const summaryCards =
    container.querySelectorAll(".mlb-summary-card");

  if (summaryCards?.[2]) {
    const small = summaryCards[2].querySelector("small");
    if (small) {
      small.textContent =
        isNcaaf
          ? "3%+ EV with 4+ books"
          : "2%+ estimated EV";
    }
  }

  if (summaryCards?.[5]) {
    const label = summaryCards[5].querySelector("span");
    const small = summaryCards[5].querySelector("small");

    if (label) {
      label.textContent =
        isNcaaf
          ? "Market Coverage"
          : "Model Coverage";
    }

    if (small) {
      small.textContent =
        isNcaaf
          ? "Rows with 3+ valid books"
          : "Markets with model data";
    }
  }


  // =====================================================
  // ⚾ GAMES
  // =====================================================

  const pregameGames =
    currentGameLines.filter(
      game => !game.is_live
    );


  // =====================================================
  // 📚 ALL MARKET ROWS
  // =====================================================

  const marketRows =
    pregameGames.flatMap(
      game =>
        Array.isArray(game.market_board)
          ? game.market_board
          : []
    );


  // =====================================================
  // 🧠 MODEL PICKS
  // =====================================================

  const picks =
    pregameGames.flatMap(
      game =>
        Array.isArray(game.market_picks)
          ? game.market_picks
          : []
    );


  const valuePicks =
    picks.filter(pick => {

      const tier =
        String(
          pick.recommendation || ""
        )
          .trim()
          .toUpperCase();

      return (
        tier === "VALUE" ||
        tier === "STRONG_VALUE"
      );

    });


  const strongPicks =
    picks.filter(
      pick =>
        String(
          pick.recommendation || ""
        )
          .trim()
          .toUpperCase() ===
        "STRONG_VALUE"
    );


  // =====================================================
  // 💰 BEST EV
  // =====================================================

  const evValues =
    picks
      .map(
        pick =>
          Number(
            pick.expected_value_pct
          )
      )
      .filter(
        Number.isFinite
      );


  const bestEv =
    evValues.length
      ? Math.max(...evValues)
      : null;


  // =====================================================
  // 🧬 MODEL COVERAGE
  // =====================================================

  const readyRows =
    marketRows.filter(row => {
      if (isNcaaf) {
        return Number(row.valid_books_compared || 0) >= 3;
      }

      return row.model_status === "ready";
    });


  const coverage =
    marketRows.length
      ? (
          readyRows.length /
          marketRows.length *
          100
        )
      : 0;


  // =====================================================
  // 🖥️ UPDATE UI
  // =====================================================

  const setText =
    (id, value) => {

      const el =
        document.getElementById(
          id
        );

      if (el) {
        el.textContent =
          value;
      }

    };


  setText(
    "summaryGames",
    pregameGames.length
  );


  setText(
    "summaryMarkets",
    marketRows.length
  );


  setText(
    "summaryValue",
    valuePicks.length
  );


  setText(
    "summaryStrong",
    strongPicks.length
  );


  setText(
    "summaryBestEv",
    bestEv !== null
      ? `${bestEv.toFixed(2)}%`
      : "—"
  );


  setText(
    "summaryCoverage",
    `${coverage.toFixed(0)}%`
  );

}
function mlbFilteredGames() {
  return currentGameLines.filter(gamePassesGameLinesFilters);
}

function renderMlbMarketPicks() {
  if (currentMlbView === "value") {
    stopLiveOddsRefresh();
    renderMlbValuePicks();
  }
  else if (currentMlbView === "live") {
    stopLiveOddsRefresh();
    renderMlbLiveOdds();
  }
  else {
    stopLiveOddsRefresh();
    renderMlbOddsScreen();
  }
}

function renderMlbOddsScreen() {
  const container = document.getElementById("gameLinesResults");
  if (!container) return;

  container.innerHTML = "";

  const isNcaaf = isNcaafMarketMode();
  const sportLabel = marketSportLabel();
  const selectedBooks = [...visibleBooks];
  const filteredGames = mlbFilteredGames().filter(game => !game.is_live);

  const wrapper = document.createElement("div");
  wrapper.className = "table-scroll-wrapper";

  const table = document.createElement("table");
  table.className = "odds-table";

  let header = `
    <thead>
      <tr>
        <th class="sticky-game">Game</th>
        <th>Time</th>
        <th class="sticky-market">Market</th>
        <th class="sticky-selection">Selection</th>`;

  selectedBooks.forEach(book => {
    header += `<th>${bookDisplayNames?.[book] || book}</th>`;
  });

  if (isNcaaf) {
    header += `
        <th>Best</th>
        <th>${tableHeaderWithTooltip(
          "Market Fair %",
          "Multi-book no-vig consensus probability before any Team Model adjustment."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Team Model %",
          "Independent Team Model v2 probability for this exact spread side. Moneylines and totals remain market-only."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "EV+ Fair %",
          "Final probability used by NCAAF EV+. Spreads conservatively blend the market with Team Model v2."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Model Projection",
          "Team Model v2 projected game favorite/spread, plus the model edge for this exact selection when applicable."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Fair Odds",
          "American odds corresponding to the final EV+ fair probability."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Estimated EV",
          "Estimated return at the best available price using the final EV+ fair probability."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Confidence",
          "Combined market/model confidence for EV+ spreads; market confidence for moneylines and totals."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Model Basis",
          "Spreads use Market + Team Model v2. Moneylines and totals remain market-only."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Signal",
          "Lean: 1%+ EV with 3+ books. Value: 3%+ EV with 4+ books. Strong Value: 5%+ EV with 5+ books."
        )}</th>
        <th>Add</th>
      </tr>
    </thead>
    <tbody></tbody>`;
  }
  else {
    header += `
        <th>Best</th>
        <th>${tableHeaderWithTooltip(
          "Market No-Vig %",
          "Sportsbook consensus probability after removing the bookmaker margin."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Stats-Adjusted %",
          "Market probability after applying the full adjustment from starting pitchers, offense, bullpens, recent form, and home field."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Final Model %",
          "The conservative probability used for betting decisions. It blends the market consensus with the stats-adjusted estimate."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Model Fair Odds",
          "American odds corresponding to the Final Model probability."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Estimated EV",
          "Estimated return at the best available price. Positive EV means the offered odds are better than the model fair odds."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Confidence",
          "Data-quality rating based on starter history, recency, offense coverage, bullpen data, and available sportsbooks."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Model Factors",
          "Summary of the matchup inputs that moved the prediction. Click the row for the full explanation."
        )}</th>
        <th>${tableHeaderWithTooltip(
          "Signal",
          "Lean: 0.5%–1.99% EV. Value: 2%+ EV. Strong Value: 4%+ EV with high confidence."
        )}</th>
        <th>Add</th>
      </tr>
    </thead>
    <tbody></tbody>`;
  }

  table.innerHTML = header;
  const tbody = table.querySelector("tbody");

  filteredGames.forEach(game => {
    const rows = positiveEvOnly
      ? (game.market_board || []).filter(isPositiveModelRow).filter(btbtMarketRowAllowed)
      : (game.market_board || []).filter(btbtMarketRowAllowed);

    if (!rows.length) {
      const tr = document.createElement("tr");
      const extraColumns = isNcaaf ? 11 : 10;

      tr.innerHTML = `
        <td class="sticky-game">${game.event_title}</td>
        <td>${game.game_time_display || "-"}</td>
        <td colspan="${selectedBooks.length + extraColumns}">
          No ${sportLabel} odds comparison rows were returned by the API.
        </td>`;

      tbody.appendChild(tr);
      return;
    }

    rows.forEach((row, index) => {
      const tr = document.createElement("tr");

      if (index === 0) tr.classList.add("game-start-row");
      if (index === rows.length - 1) tr.classList.add("game-end-row");

      let rowHtml = `
        <td class="sticky-game">${index === 0 ? game.event_title : ""}</td>
        <td>${index === 0 ? (game.game_time_display || "-") : ""}</td>
        <td class="sticky-market">${row.market_label || row.market}</td>
        <td class="sticky-selection"><strong>${row.pick_label}</strong></td>`;

      selectedBooks.forEach(book => {
        const priceInfo = row.prices?.[book];
        const bookPrice = priceInfo?.price;
        const isOutlier = priceInfo?.is_outlier === true;
        const isBest =
          !isOutlier
          && bookPrice != null
          && Number(bookPrice) === Number(row.best_price);

        const cellClass = isOutlier
          ? "odds-cell-worse"
          : oddsCellClass(bookPrice, row.best_price);

        rowHtml += `
          <td class="${cellClass}"
              title="${isOutlier
                ? `Outlier: ${Number(priceInfo.deviation_pp).toFixed(1)} points from consensus`
                : ""}">
            ${bookPrice != null ? formatAmericanOdds(bookPrice) : "-"}
            ${isBest ? '<div class="badge">Best</div>' : ""}
            ${isOutlier ? '<div class="badge">Outlier</div>' : ""}
          </td>`;
      });

      if (isNcaaf) {
        rowHtml += `
          <td>
            <strong>${formatAmericanOdds(row.best_price)}</strong>
            <div class="edge-sub">${row.best_book_name || row.best_book || "-"}</div>
          </td>
          <td>${row.market_probability != null
            ? (Number(row.market_probability) * 100).toFixed(1) + "%"
            : "-"}</td>
          <td>${row.team_model_probability != null
            ? (Number(row.team_model_probability) * 100).toFixed(1) + "%"
            : '<span class="edge-sub">Market-only</span>'}</td>
          <td><strong>${row.model_probability != null
            ? (Number(row.model_probability) * 100).toFixed(1) + "%"
            : "-"}</strong></td>
          <td>${ncaafTableProjectionHtml(game, row)}</td>
          <td>${formatAmericanOdds(row.fair_price)}</td>
          <td class="${evCellClass(row.expected_value_pct)}">
            ${mlbEvBadge(row.expected_value_pct, row.recommendation)}
          </td>
          <td>${row.model_confidence || "-"}</td>
          <td>${mlbModelFactorsHtml(row)}</td>
          <td>${recommendationLabel(row.recommendation)}</td>
          <td><button class="add-mlb-pick-btn">➕ Add</button></td>`;
      }
      else {
        rowHtml += `
          <td>
            <strong>${formatAmericanOdds(row.best_price)}</strong>
            <div class="edge-sub">${row.best_book_name || row.best_book || "-"}</div>
          </td>
          <td>${row.market_probability != null
            ? (Number(row.market_probability) * 100).toFixed(1) + "%"
            : "-"}</td>
          <td>${row.baseball_probability != null
            ? (Number(row.baseball_probability) * 100).toFixed(1) + "%"
            : "-"}</td>
          <td><strong>${row.blended_probability != null
            ? (Number(row.blended_probability) * 100).toFixed(1) + "%"
            : "-"}</strong></td>
          <td>${formatAmericanOdds(row.fair_price)}</td>
          <td class="${evCellClass(row.expected_value_pct)}">
            ${mlbEvBadge(row.expected_value_pct, row.recommendation)}
          </td>
          <td>${row.model_confidence || "-"}</td>
          <td>${mlbModelFactorsHtml(row)}</td>
          <td>${recommendationLabel(row.recommendation)}</td>
          <td><button class="add-mlb-pick-btn">➕ Add</button></td>`;
      }

      tr.innerHTML = rowHtml;
      tr.classList.add("mlb-model-clickable-row");
      tr.title = `Click to view the ${sportLabel} market detail`;

      tr.addEventListener("click", event => {
        if (
          event.target.closest("button")
          || event.target.closest("a")
          || event.target.closest("input")
        ) {
          return;
        }

        showMarketRowBreakdown(game, row);
      });

      tr.querySelector(".mlb-detail-inline-btn")?.addEventListener(
        "click",
        event => {
          event.stopPropagation();
          showMarketRowBreakdown(game, row);
        }
      );

      attachMlbAddHandler(tr, game, row);
      tbody.appendChild(tr);
    });
  });

  wrapper.appendChild(table);

container.appendChild(wrapper);

// ↔️ Persistent horizontal scrollbar
attachGameLinesHorizontalScrollbar(
  wrapper
);

}

function renderMlbValuePicks() {
  const container = document.getElementById("gameLinesResults");
  if (!container) return;

  container.innerHTML = "";

  const isNcaaf = isNcaafMarketMode();
  const sportLabel = marketSportLabel();

  const tierNote = document.createElement("div");
  tierNote.className = "mlb-value-tier-note";

  tierNote.innerHTML = isNcaaf
    ? `
      <strong>NCAAF EV+ opportunities:</strong>
      👀 Lean 1.0%+ EV with 3+ valid books ·
      ✅ Value 3.0%+ EV with 4+ books ·
      🔥 Strong Value 5.0%+ EV with 5+ books.
      Pregame spreads show Market Fair, Team Model v2, EV+ Fair, and the projected game spread.
      Moneylines and totals remain market-only.
    `
    : `
      <strong>Model opportunities:</strong>
      👀 Lean 0.5%–1.99% EV ·
      ✅ Value 2.0%+ EV ·
      🔥 Strong Value 4.0%+ EV.
      Only Value and Strong Value are included in the official tracked record.
      Click any opportunity row or View Detail to see the model breakdown.
    `;

  container.appendChild(tierNote);

  const filteredGames =
    mlbFilteredGames().filter(game => !game.is_live);

  const table = document.createElement("table");
  table.className = "odds-table";

  table.innerHTML = isNcaaf
    ? `
      <thead>
        <tr>
          <th>Game</th>
          <th>Time</th>
          <th>Market</th>
          <th>Pick</th>
          <th>Best Book</th>
          <th>Best Price</th>
          <th>${tableHeaderWithTooltip(
            "Market Fair %",
            "Multi-book no-vig consensus probability before Team Model adjustment."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Team Model %",
            "Independent Team Model v2 probability for the exact spread selection. Moneylines and totals remain market-only."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "EV+ Fair %",
            "Final probability used for the EV calculation."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Model Projection",
            "Projected game favorite/spread and the model edge for this selection."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Fair Odds",
            "American odds corresponding to the final EV+ fair probability."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Estimated EV",
            "Estimated return at the best available price using EV+ fair probability."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Confidence",
            "Combined market/model confidence for spreads; market confidence for moneyline and totals."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Model Basis",
            "Spreads use Market + Team Model v2. Moneylines and totals remain market-only."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Signal",
            "Lean: 1%+ EV with 3+ books. Value: 3%+ EV with 4+ books. Strong Value: 5%+ EV with 5+ books."
          )}</th>
          <th>Add</th>
        </tr>
      </thead>
      <tbody></tbody>
    `
    : `
      <thead>
        <tr>
          <th>Game</th>
          <th>Time</th>
          <th>Market</th>
          <th>Pick</th>
          <th>Best Book</th>
          <th>Best Price</th>
          <th>${tableHeaderWithTooltip(
            "Market No-Vig %",
            "Sportsbook consensus probability after removing the bookmaker margin."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Stats-Adjusted %",
            "Market probability after applying the full adjustment from starting pitchers, offense, bullpens, recent form, and home field."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Final Model %",
            "The conservative probability used for betting decisions. It blends the market consensus with the stats-adjusted estimate."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Model Fair Odds",
            "American odds corresponding to the Final Model probability."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Estimated EV",
            "Estimated return at the best available price. Positive EV means the offered odds are better than the model fair odds."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Confidence",
            "Data-quality rating based on starter history, recency, offense coverage, bullpen data, and available sportsbooks."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Model Factors",
            "Summary of the matchup inputs that moved the prediction. Click the row for the full explanation."
          )}</th>
          <th>${tableHeaderWithTooltip(
            "Signal",
            "Lean: 0.5%–1.99% EV. Value: 2%+ EV. Strong Value: 4%+ EV with high confidence."
          )}</th>
          <th>Add</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;

  const tbody = table.querySelector("tbody");

  filteredGames.forEach(game => {
    const picks = (game.market_picks || [])
      .filter(btbtMarketRowAllowed)
      .filter(pick => !positiveEvOnly || isPositiveModelRow(pick))
      .filter(pick => {
        const tier = String(
          pick.recommendation || ""
        ).trim().toUpperCase();

        return [
          "LEAN",
          "VALUE",
          "STRONG_VALUE",
        ].includes(tier);
      })
      .sort((a, b) => {
        const rank = {
          STRONG_VALUE: 3,
          VALUE: 2,
          LEAN: 1,
        };

        const aTier = String(
          a.recommendation || ""
        ).trim().toUpperCase();

        const bTier = String(
          b.recommendation || ""
        ).trim().toUpperCase();

        return (
          (rank[bTier] || 0)
          - (rank[aTier] || 0)
          || Number(b.expected_value_pct || 0)
          - Number(a.expected_value_pct || 0)
        );
      });

    if (!picks.length) {
      return;
    }

    picks.forEach((pick, index) => {
      const tr = document.createElement("tr");

      if (index === 0) tr.classList.add("game-start-row");
      if (index === picks.length - 1) tr.classList.add("game-end-row");

      tr.innerHTML = isNcaaf
        ? `
          <td>${index === 0 ? game.event_title : ""}</td>
          <td>${index === 0 ? (game.game_time_display || "-") : ""}</td>
          <td>${pick.market_label || pick.market}</td>
          <td><strong>${pick.pick_label}</strong></td>
          <td>${pick.best_book_name || pick.best_book || "-"}</td>
          <td>${formatAmericanOdds(pick.best_price)}</td>
          <td>${pick.market_probability != null
            ? (Number(pick.market_probability) * 100).toFixed(1) + "%"
            : "-"}</td>
          <td>${pick.team_model_probability != null
            ? (Number(pick.team_model_probability) * 100).toFixed(1) + "%"
            : '<span class="edge-sub">Market-only</span>'}</td>
          <td><strong>${pick.model_probability != null
            ? (Number(pick.model_probability) * 100).toFixed(1) + "%"
            : "-"}</strong></td>
          <td>${ncaafTableProjectionHtml(game, pick)}</td>
          <td>${formatAmericanOdds(pick.fair_price)}</td>
          <td class="${evCellClass(pick.expected_value_pct)}">
            ${mlbEvBadge(pick.expected_value_pct, pick.recommendation)}
          </td>
          <td>${pick.model_confidence || "-"}</td>
          <td>${mlbModelFactorsHtml(pick)}</td>
          <td>${recommendationLabel(pick.recommendation)}</td>
          <td><button class="add-mlb-pick-btn">➕ Add</button></td>
        `
        : `
          <td>${index === 0 ? game.event_title : ""}</td>
          <td>${index === 0 ? (game.game_time_display || "-") : ""}</td>
          <td>${pick.market_label || pick.market}</td>
          <td><strong>${pick.pick_label}</strong></td>
          <td>${pick.best_book_name || pick.best_book || "-"}</td>
          <td>${formatAmericanOdds(pick.best_price)}</td>
          <td>${pick.market_probability != null
            ? (Number(pick.market_probability) * 100).toFixed(1) + "%"
            : "-"}</td>
          <td>${pick.baseball_probability != null
            ? (Number(pick.baseball_probability) * 100).toFixed(1) + "%"
            : "-"}</td>
          <td><strong>${pick.blended_probability != null
            ? (Number(pick.blended_probability) * 100).toFixed(1) + "%"
            : "-"}</strong></td>
          <td>${formatAmericanOdds(pick.fair_price)}</td>
          <td class="${evCellClass(pick.expected_value_pct)}">
            ${mlbEvBadge(pick.expected_value_pct, pick.recommendation)}
          </td>
          <td>${pick.model_confidence || "-"}</td>
          <td>${mlbModelFactorsHtml(pick)}</td>
          <td>${recommendationLabel(pick.recommendation)}</td>
          <td><button class="add-mlb-pick-btn">➕ Add</button></td>
        `;

      tr.classList.add("mlb-model-clickable-row");
      tr.title = `Click to view the ${sportLabel} market detail`;

      tr.addEventListener("click", event => {
        if (
          event.target.closest("button")
          || event.target.closest("a")
          || event.target.closest("input")
        ) {
          return;
        }

        showMarketRowBreakdown(game, pick);
      });

      tr.querySelector(".mlb-detail-inline-btn")?.addEventListener(
        "click",
        event => {
          event.stopPropagation();
          showMarketRowBreakdown(game, pick);
        }
      );

      attachMlbAddHandler(tr, game, pick);
      tbody.appendChild(tr);
    });
  });

 const wrapper = document.createElement("div");

wrapper.className =
  "table-scroll-wrapper ev-plus-scroll-wrapper";

  if (!tbody.children.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td colspan="${isNcaaf ? 16 : 15}" class="mlb-empty-opportunities">
        No Lean, Value, or Strong Value ${sportLabel} selections currently qualify.
      </td>`;
    tbody.appendChild(tr);
  }

  wrapper.appendChild(table);

container.appendChild(wrapper);

// ↔️ Persistent horizontal scrollbar
attachGameLinesHorizontalScrollbar(
  wrapper
);

}

function renderMlbLiveOdds() {
  const container = document.getElementById("gameLinesResults");
  if (!container) return;

  const sportLabel = marketSportLabel();

  container.innerHTML = `
    <div class="live-refresh-note">
      🔴 Live ${sportLabel} odds are a snapshot. Tap Refresh lines to update.
    </div>
  `;

  const selectedBooks = [...visibleBooks];
  const liveGames = mlbFilteredGames().filter(game => game.is_live);

  if (!liveGames.length) {
    container.innerHTML += `
      <div style="padding:18px;">
        No ${sportLabel} games are currently live for the selected date.
      </div>`;
    return;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "table-scroll-wrapper";

  const table = document.createElement("table");
  table.className = "odds-table";

  let header = `
    <thead>
      <tr>
        <th class="sticky-game">Game</th>
        <th>Started</th>
        <th class="sticky-market">Market</th>
        <th class="sticky-selection">Selection</th>`;

  selectedBooks.forEach(book => {
    header += `<th>${bookDisplayNames?.[book] || book}</th>`;
  });

  header += `
        <th>Best Live Price</th>
        <th>Live Market %</th>
        <th>Live Price Edge</th>
        <th>Add</th>
      </tr>
    </thead>
    <tbody></tbody>`;

  table.innerHTML = header;
  const tbody = table.querySelector("tbody");

  liveGames.forEach(game => {
    const rows = positiveEvOnly
      ? (game.market_board || []).filter(isPositiveModelRow).filter(btbtMarketRowAllowed)
      : (game.market_board || []).filter(btbtMarketRowAllowed);

    if (!rows.length) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="sticky-game">
          ${game.event_title}
          <span class="live-game-badge">LIVE</span>
        </td>
        <td>${game.game_time_display || "-"}</td>
        <td colspan="${selectedBooks.length + 7}">
          No live odds are currently available.
        </td>`;
      tbody.appendChild(tr);
      return;
    }

    rows.forEach((row, index) => {
      const tr = document.createElement("tr");

      if (index === 0) tr.classList.add("game-start-row");
      if (index === rows.length - 1) tr.classList.add("game-end-row");

      let rowHtml = `
        <td class="sticky-game">
          ${index === 0 ? game.event_title : ""}
          ${index === 0 ? '<span class="live-game-badge">LIVE</span>' : ""}
        </td>
        <td>${index === 0 ? (game.game_time_display || "-") : ""}</td>
        <td class="sticky-market">${row.market_label || row.market}</td>
        <td class="sticky-selection"><strong>${row.pick_label}</strong></td>`;

      selectedBooks.forEach(book => {
        const bookPrice = row.prices?.[book]?.price;
        const isBest =
          bookPrice != null
          && Number(bookPrice) === Number(row.best_price);

        const cellClass =
          oddsCellClass(bookPrice, row.best_price);

        rowHtml += `
          <td class="${cellClass}">
            ${bookPrice != null ? formatAmericanOdds(bookPrice) : "-"}
            ${isBest ? '<div class="badge">Best</div>' : ""}
          </td>`;
      });

      rowHtml += `
        <td>
          <strong>${formatAmericanOdds(row.best_price)}</strong>
          <div class="edge-sub">${row.best_book_name || row.best_book || "-"}</div>
        </td>
        <td>${row.fair_probability != null
          ? (Number(row.fair_probability) * 100).toFixed(1) + "%"
          : "-"}</td>
        <td class="${evCellClass(row.price_edge_pct)}">
          ${row.price_edge_pct != null
            ? Number(row.price_edge_pct).toFixed(2) + "% price edge"
            : "-"}
        </td>
        <td><button class="add-mlb-pick-btn">➕ Add</button></td>`;

      tr.innerHTML = rowHtml;
      attachMlbAddHandler(tr, game, row);
      tbody.appendChild(tr);
    });
  });

 wrapper.appendChild(table);

container.appendChild(wrapper);

// ↔️ Persistent horizontal scrollbar
attachGameLinesHorizontalScrollbar(
  wrapper
);

}
function attachMlbAddHandler(rowElement, game, pick) {
  rowElement
    .querySelector(".add-mlb-pick-btn")
    ?.addEventListener("click", async e => {
      e.stopPropagation();

      const btn = e.currentTarget;

      if (!window.supabase) {
        return alert("Supabase not initialized.");
      }

      const sessionResponse =
        await window.supabase.auth.getSession();

      const session =
        sessionResponse?.data?.session;

      if (!session?.access_token) {
        return alert("Please log in first.");
      }

      const selectedSport =
        game?.sport
        || document.getElementById("sportSelect")?.value
        || "baseball_mlb";

      if(!game.game_date)return alert('Refresh the game date first.');
      const spreadMarket=['spread','spreads'].includes(pick.market);
      const cash=await bt203Money(pick.pick_label+' · '+game.event_title,spreadMarket?(pick.point??''):null,
        selectedSport==='baseball_mlb'&&!game.game_pk&&!game.model_context?.probable_game_pk,pick.best_price);
      if(!cash)return;
      const trackerPick = {
        sport: selectedSport,
        event: game.event_title,
        event_id: game.event_id,
        game_pk:
          selectedSport === "baseball_mlb"
            ? (
                game.model_context?.probable_game_pk
                ?? game.game_pk
                ?? cash.pk ?? null
              )
            : null,
        game_date: game.game_date,
        commence_time:
          game.game_timestamp ? new Date(game.game_timestamp*1000).toISOString() : game.commence_time??null,
        home_team: game.home_team,
        away_team: game.away_team,
        player: pick.selection,
        market: pick.market,
        outcome: pick.selection,
        line: spreadMarket?cash.spread:pick.point??null,
        odds: pick.best_price,
        sportsbook:
          pick.best_book_name
          || pick.best_book
      };

      const res = await fetch(
        `${window.API_BASE}/api/slips/manual`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization":
              `Bearer ${session.access_token}`
          },
          body: JSON.stringify({
            ...cash,auto_game:true,slip_type: "regular",
            platform: "sportsbook",
            sport: selectedSport,
            title:
              `${spreadMarket?pick.selection+" "+cash.spread:pick.pick_label} — ${game.event_title}`,
            picks: [trackerPick]
          })
        }
      );

      if (res.ok) {
        btn.innerText = "✅ Added";
        btn.disabled = true;
      }
      else {
        const body = await res.text();

        console.error(
          `Failed to add ${selectedSport} pick:`,
          body
        );

        alert("Failed to add pick.");
      }
    });
}

function renderGameCards() {

  const container = document.getElementById("gameLinesCardView");
  if (!container) return;

  container.innerHTML = "";

  const filteredGames = currentGameLines.filter(gamePassesGameLinesFilters);

  if (!filteredGames.length) {
    container.innerHTML = `<div class="btbt-ev-empty">${positiveEvOnly
      ? "No modeled +EV game opportunities for this date. Try another date or turn off +EV Only."
      : "No games match your search."}</div>`;
    return;
  }

  filteredGames.forEach(game => {

    // =====================================================
    // ⚾ / 🏈 MARKET MODE — MODERN PROJECTED LINES CARD
    // =====================================================
    if (isMarketEvMode(game?.mode)) {

      const context = game?.model_context || {};
      const board = Array.isArray(game?.market_board)
        ? game.market_board
        : [];

      const isNcaaf = game?.mode === "ncaaf_market";
      const sportIcon = isNcaaf ? "🏈" : "⚾";

      const projectedRows = board
        .filter(btbtMarketRowAllowed)
        .filter(row => !positiveEvOnly || isPositiveModelRow(row))
        .filter(row =>
          row &&
          row.pick_label &&
          row.best_price != null
        )
        .sort((a, b) => {
          const aEv = Number(a?.expected_value_pct);
          const bEv = Number(b?.expected_value_pct);

          if (Number.isFinite(aEv) || Number.isFinite(bEv)) {
            return (Number.isFinite(bEv) ? bEv : -999)
              - (Number.isFinite(aEv) ? aEv : -999);
          }

          const marketOrder = { spreads: 0, h2h: 1, totals: 2 };
          return (
            (marketOrder[a.market] ?? 9)
            - (marketOrder[b.market] ?? 9)
          );
        })
        .slice(0, 6);

      const projectedFavorite = context?.projected_favorite;
      const projectedFavoriteSpread = Number(
        context?.projected_favorite_spread
      );

      const ncaafProjection =
        isNcaaf &&
        projectedFavorite &&
        Number.isFinite(projectedFavoriteSpread)
          ? `${projectedFavorite} ${projectedFavoriteSpread > 0 ? "+" : ""}${projectedFavoriteSpread.toFixed(2)}`
          : null;

      const marketSpread = Number(context?.market_home_spread);
      const modelGap = Number(context?.model_vs_market_points);

      const bestOpportunity = projectedRows
        .filter(row => Number.isFinite(Number(row?.expected_value_pct)))
        .sort(
          (a, b) =>
            Number(b.expected_value_pct)
            - Number(a.expected_value_pct)
        )[0];

      const bestEv = Number(bestOpportunity?.expected_value_pct);
      const bestTier = String(
        bestOpportunity?.recommendation || ""
      ).toUpperCase();

      const cardSignalClass =
        bestTier === "STRONG_VALUE"
          ? "strong"
          : bestTier === "VALUE"
          ? "value"
          : bestTier === "LEAN"
          ? "lean"
          : "neutral";

      const cardSignalLabel =
        bestTier === "STRONG_VALUE"
          ? "🔥 Strong Value"
          : bestTier === "VALUE"
          ? "✅ Value"
          : bestTier === "LEAN"
          ? "👀 Lean"
          : "Market Board";

      const rowsHtml = projectedRows.length
        ? projectedRows.map((row, rowIndex) => {
            const marketProb = Number(row?.market_probability);
            const modelProb = Number(row?.model_probability);
            const teamModelProb = Number(row?.team_model_probability);
            const ev = Number(row?.expected_value_pct);
            const edgePts = Number(row?.model_edge_points);

            const marketPct = Number.isFinite(marketProb)
              ? `${(marketProb * 100).toFixed(1)}%`
              : "-";

            const modelPct = Number.isFinite(modelProb)
              ? `${(modelProb * 100).toFixed(1)}%`
              : "-";

            const teamModelPct = Number.isFinite(teamModelProb)
              ? `${(teamModelProb * 100).toFixed(1)}%`
              : null;

            const evText = Number.isFinite(ev)
              ? `${ev >= 0 ? "+" : ""}${ev.toFixed(2)}%`
              : "-";

            const fairOdds =
              row?.fair_price != null
                ? formatAmericanOdds(row.fair_price)
                : "-";

            const bestPrice =
              row?.best_price != null
                ? formatAmericanOdds(row.best_price)
                : "-";

            const bestBook =
              row?.best_book_name ||
              row?.best_book ||
              "-";

            const tier = String(
              row?.recommendation || ""
            ).toUpperCase();

            const signalClass =
              tier === "STRONG_VALUE"
                ? "strong"
                : tier === "VALUE"
                ? "value"
                : tier === "LEAN"
                ? "lean"
                : Number.isFinite(ev) && ev > 0
                ? "positive"
                : "neutral";

            const signalText =
              tier === "STRONG_VALUE"
                ? "STRONG"
                : tier === "VALUE"
                ? "VALUE"
                : tier === "LEAN"
                ? "LEAN"
                : Number.isFinite(ev) && ev > 0
                ? "+EV"
                : "PASS";

            const modelDetail =
              isNcaaf && row?.ev_plus_active && Number.isFinite(edgePts)
                ? `${edgePts >= 0 ? "+" : ""}${edgePts.toFixed(2)} pts model edge`
                : isNcaaf
                ? "Market-only"
                : row?.model_status === "ready"
                ? "Stats-adjusted"
                : "Market fallback";

            return `
              <button
                type="button"
                class="market-card-line market-card-line-btn"
                data-market-row="${rowIndex}"
                aria-label="Open ${row.pick_label} detail"
              >
                <div class="market-card-line-top">
                  <div class="market-card-line-main">
                    <span>${row.market_label || row.market || "Market"}</span>
                    <strong>${row.pick_label}</strong>
                    <small>${modelDetail}</small>
                  </div>

                  <div class="market-card-signal ${signalClass}">
                    ${signalText}
                  </div>
                </div>

                <div class="market-card-metrics">
                  <div class="market-card-metric">
                    <span>Best Price</span>
                    <strong>${bestPrice}</strong>
                    <small>${bestBook}</small>
                  </div>

                  <div class="market-card-metric">
                    <span>Fair Odds</span>
                    <strong>${fairOdds}</strong>
                    <small>${modelPct} fair</small>
                  </div>

                  <div class="market-card-metric">
                    <span>${isNcaaf ? "Market / EV+" : "Market / Model"}</span>
                    <strong>${marketPct} → ${modelPct}</strong>
                    <small>${teamModelPct ? `Team ${teamModelPct}` : row?.model_confidence || ""}</small>
                  </div>

                  <div class="market-card-metric ${Number.isFinite(ev) && ev > 0 ? "positive" : Number.isFinite(ev) && ev < 0 ? "negative" : ""}">
                    <span>Expected EV</span>
                    <strong>${evText}</strong>
                    <small>${row?.model_confidence || "—"} confidence</small>
                  </div>
                </div>

                <div class="market-card-detail-link">
                  Line detail <span>›</span>
                </div>
              </button>
            `;
          }).join("")
        : `
          <div class="market-card-empty">
            No current projected lines available.
          </div>
        `;

      const card = document.createElement("article");
      card.className = `game-card market-projection-card ${cardSignalClass}`;

      card.innerHTML = `
        <div class="market-card-header">
          <div class="market-card-title-wrap">
            <div class="market-card-sport-icon">${sportIcon}</div>
            <div>
              <h3>${game.event_title}</h3>
              <div class="market-card-time">${game.game_time_display || ""}</div>
            </div>
          </div>

          <div class="market-card-best-signal ${cardSignalClass}">
            <span>${cardSignalLabel}</span>
            <strong>
              ${Number.isFinite(bestEv)
                ? `${bestEv >= 0 ? "+" : ""}${bestEv.toFixed(2)}% EV`
                : "Pregame"}
            </strong>
          </div>
        </div>

        ${
          ncaafProjection
            ? `
              <div class="market-card-projection-strip">
                <div>
                  <span>BTBT Projection</span>
                  <strong>${ncaafProjection}</strong>
                </div>

                <div>
                  <span>Market Spread</span>
                  <strong>
                    ${Number.isFinite(marketSpread)
                      ? `${game.home_team} ${marketSpread > 0 ? "+" : ""}${marketSpread.toFixed(2)}`
                      : "—"}
                  </strong>
                </div>

                <div>
                  <span>Model Gap</span>
                  <strong>
                    ${Number.isFinite(modelGap)
                      ? `${modelGap >= 0 ? "+" : ""}${modelGap.toFixed(2)} pts`
                      : "—"}
                  </strong>
                </div>
              </div>
            `
            : ""
        }

        <div class="market-card-section-heading">
          <span>Projected Lines</span>
          <small>${projectedRows.length} markets</small>
        </div>

        <div class="market-card-lines">
          ${rowsHtml}
        </div>
      `;

      card.querySelectorAll("[data-market-row]").forEach(btn => {
        btn.addEventListener("click", event => {
          event.stopPropagation();
          const rowIndex = Number(btn.dataset.marketRow);
          showMarketRowBreakdown(
            game,
            projectedRows[rowIndex] || null
          );
        });
      });

      container.appendChild(card);
      return;
    }

    // =====================================================
    // 🏀 EXISTING NCAAB CARD MODE
    // =====================================================
    const recommendation =
      game.recommended_team
        ? `Take ${game.recommended_team} ${game.recommended_spread ?? ""}`
        : "No Strong Edge";

    const card = document.createElement("div");
    card.className = "game-card";

    let vegasLinesHTML = "";

    const booksToShow = [...visibleBooks].slice(0, 3);

    booksToShow.forEach(book => {
      const homeLine = game.books?.[game.home_team]?.[book];
      const awayLine = game.books?.[game.away_team]?.[book];

      if (homeLine != null || awayLine != null) {
        vegasLinesHTML += `
          <div class="card-line-row">
            <div class="card-book-name">
              ${bookDisplayNames?.[book] || book}
            </div>
            <div class="card-line-values">
              ${game.away_team}: ${awayLine ?? "-"} |
              ${game.home_team}: ${homeLine ?? "-"}
            </div>
          </div>
        `;
      }
    });

    card.innerHTML = `
      <h3>${game.event_title}</h3>

      <div class="card-row">
        ${game.away_team} @ ${game.home_team}
      </div>

      <div class="card-row">
        <strong>Model:</strong> ${game.model_spread ?? "-"}
      </div>

      <div class="card-row">
        <strong>Edge:</strong> ${game.recommended_edge ?? "-"}
      </div>

      ${vegasLinesHTML}

      <div class="card-recommend">
        ${recommendation}
      </div>

      <button class="card-add-btn">
        ➕ Add to Pick Tracker
      </button>
    `;

    container.appendChild(card);
  });
}

// =====================================================
// Close breakdown modal
// =====================================================

document.addEventListener(
  "click",
  function(e) {

    if (
      e.target?.id ===
      "closeModelBreakdownBtn"
    ) {

      const modal =
        document.getElementById(
          "modelBreakdownModal"
        );


      modal?.classList.add(
        "hidden"
      );


      if (modal) {

        modal.style.display =
          "";

        modal.setAttribute(
          "aria-hidden",
          "true"
        );

      }


      // =====================================================
      // 🔙 RETURN TO PROJECTED LINES
      // Only if Game Details was opened from there.
      // =====================================================

      if (
        returnToProjectedLinesAfterDetail
      ) {

        returnToProjectedLinesAfterDetail =
          false;


        // Rebuild in case data changed.
        renderProjectedLinesSummary();


        // Restore the same Rail/Card layout.
        applyProjectedLinesView();


        // Reopen Projected Lines.
        openProjectedLinesModal();

      }

    }

  }
);


// ==========================================================
// NCAAB experimental game forecasts — responsive, slate-wide
// Server supplies real sportsbook prices and calculated model values.
// Never fabricate missing lines or call APIs from the browser.
// ==========================================================
function ncaabEscape(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, chr => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[chr]);
}
function ncaabSigned(value, digits=1) {
  const n = Number(value);
  return Number.isFinite(n) ? `${n > 0 ? "+" : ""}${n.toFixed(digits)}` : "—";
}
function ncaabOdds(value) {
  return value == null ? "—" : ncaabSigned(value, 0);
}
function ncaabMarketRows(preview, market, home, away) {
  const rows = (preview?.markets?.[market] || []).filter(row =>
    !positiveEvOnly || (row?.model_ev_pct != null && Number.isFinite(Number(row.model_ev_pct)) && Number(row.model_ev_pct) > 0)
  );
  if (!rows.length) return `<div class="ncaab-market-empty">No ${market === "h2h" ? "moneyline" : market} prices available from the connected sportsbooks.</div>`;
  return rows.map(r => {
    const n = Number(r.model_ev_pct);
    const evClass = Number.isFinite(n) ? (n >= 2 ? "positive" : n < 0 ? "negative" : "neutral") : "neutral";
    const line = r.line == null ? "" : ` ${ncaabSigned(r.line)}`;
    const marketNoVig = r.book_novig_pct == null ? "" : ` · Book no-vig ${ncaabEscape(r.book_novig_pct)}%`;
    return `<div class="ncaab-market-option">
      <div class="ncaab-option-pick"><strong>${ncaabEscape(r.selection)}${line}</strong><small>${ncaabEscape(r.book_name)} · ${ncaabOdds(r.price)}${marketNoVig}</small></div>
      <div class="ncaab-option-est"><strong>${(Number(r.model_probability)*100).toFixed(1)}%</strong><small>Model chance</small></div>
      <div class="ncaab-option-ev ${evClass}"><strong>${ncaabSigned(r.model_ev_pct,2)}%</strong><small>Est. EV*</small></div>
    </div>`;
  }).join("");
}
// NCAAB card layout of the SAME legacy data already used by the table.
// No independent forecast or probabilities; identical spread and recommendation.

// =====================================================
// ⚡ QUICK PICKS: one shared slate, third presentation mode
// =====================================================
// NCAAB: ATS selection and spreads come directly from the legacy backend model.
// Win % is ONLY an uncalibrated approximation from its predicted point margin;
// no probability feeds recommendations, EV, or pick-tracker decisions.
function btbtQuickNum(value) {
  if (value === null || value === undefined || value === "") return null;
  const v = Number(value);
  return Number.isFinite(v) ? v : null;
}
function btbtQuickSigned(value) {
  const v = btbtQuickNum(value);
  return v === null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(2)}`;
}
function btbtQuickPercent(value) {
  const v = btbtQuickNum(value);
  return v !== null && v >= 0 && v <= 1 ? `${(100 * v).toFixed(1)}%` : "—";
}
// Smooth standard-normal approximation, not a historically fitted NCAAB model.
function btbtQuickNormalCdf(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.2316419 * z);
  const density = 0.3989422804 * Math.exp(-z*z / 2);
  const tail = density * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + 1.330274429 * t))));
  return x >= 0 ? 1 - tail : tail;
}
function btbtQuickNcaabModel(game) {
  const pick = hasLegacySpreadLean(game) ? game.recommended_team : null;
  const homeMargin = btbtQuickNum(game.model_spread); // backend HOME minus AWAY projected margin
  const homeSpread = btbtQuickNum(game.consensus_home);
  const isHome = pick === game.home_team;
  const isAway = pick === game.away_team;
  // No selection is a valid outcome; never label a favorite a betting pick by default.
  const pickMargin = homeMargin === null || !pick ? null : (isHome ? homeMargin : -homeMargin);
  // Example display only: assumes a 12-point margin standard deviation.
  const approximateWin = pickMargin === null ? null : btbtQuickNormalCdf(pickMargin / 12);
  const vegasSpread = homeSpread === null || !pick ? null : (isHome ? homeSpread : -homeSpread);
  const modelSpread = homeMargin === null || !pick ? null : (isHome ? -homeMargin : homeMargin);
  return {
    selection: pick ? `${pick}` : "No spread lean",
    market: "Spread · ATS",
    win: approximateWin,
    model: modelSpread === null ? "—" : btbtQuickSigned(modelSpread),
    vegas: vegasSpread === null ? "—" : btbtQuickSigned(vegasSpread),
    modelRaw: modelSpread, vegasRaw: vegasSpread,
    edgeRaw: pick && btbtQuickNum(game.recommended_edge)!==null ? Math.abs(Number(game.recommended_edge)) : null,
    edge: pick && btbtQuickNum(game.recommended_edge) !== null
      ? `${Math.abs(Number(game.recommended_edge)).toFixed(2)} pts` : "—",
    detail: "NCAAB model spread vs sportsbook consensus; straight-up win % is only a rough, uncalibrated conversion.",
    rawRow: null
  };
}
function btbtQuickMarketModel(game) {
  const choices = [...(game.market_picks||[]),...(game.market_board||[])];
  const qualifying = choices.filter(r => btbtMarketRowAllowed(r) &&
    !game.is_live && btbtQuickNum(r?.expected_value_pct) > 0);
  // Prefer the strongest offered +EV selection. This is the same row data as
  // the regular market table, not a second prediction engine.
  const row = qualifying.slice().sort((a,b) => Number(b.expected_value_pct)-Number(a.expected_value_pct))[0] || null;
  if (!row) return {
    selection: "No positive-EV pick", market: "—", win: null,
    model: "—", vegas: "—", edge: "—", modelRaw:null, vegasRaw:null, edgeRaw:null, rawRow:null
  };
  const kind = String(row.market || "").toLowerCase();
  const isMoneyline = ["h2h", "moneyline", "ml"].includes(kind) || /moneyline/i.test(String(row.market_label || ""));
  const model = btbtQuickNum(game.mode==="mlb_market" ? row.blended_probability ?? row.model_probability : row.model_probability ?? row.blended_probability);
  const vegas = btbtQuickNum(row.market_probability);
  return {
    selection: String(row.pick_label || "Unnamed selection"),
    market: String(row.market_label || row.market || "Market"),
    win: isMoneyline ? model : null, // spread/total hit chance != team win chance
    model: btbtQuickPercent(model),
    vegas: btbtQuickPercent(vegas),
    modelRaw: model, vegasRaw: vegas, edgeRaw: Number(row.expected_value_pct),
    edge: `${Number(row.expected_value_pct).toFixed(2)}% EV`,
    detail: "Model and Vegas numbers are outcome probabilities for this market (not predicted final scores).",
    rawRow: row
  };
}
// Quick Picks sorting is separate from the legacy odds-table sorting.
// Preserve it when filters rerender the page; reset per sport automatically.
let btbtQuickSort = { field: "edge", direction: "desc", sport: null };
function btbtQuickSortValue(item, field) {
  const { game, value } = item;
  if (field === "time") return btbtQuickNum(game.game_timestamp);
  if (field === "game") return `${game.away_team || ""} @ ${game.home_team || ""}`;
  if (field === "selection") return value.selection || "";
  if (field === "win") return btbtQuickNum(value.win);
  if (field === "model") return btbtQuickNum(value.modelRaw);
  if (field === "vegas") return btbtQuickNum(value.vegasRaw);
  if (field === "edge") return btbtQuickNum(value.edgeRaw);
  return null;
}
function btbtQuickCompare(a, b, field, direction) {
  const av = btbtQuickSortValue(a, field);
  const bv = btbtQuickSortValue(b, field);
  // Unavailable numbers never sort ahead of real predictions.
  const missingA = av == null || av === "";
  const missingB = bv == null || bv === "";
  if (missingA !== missingB) return missingA ? 1 : -1;
  if (missingA && missingB) return a.originalIndex - b.originalIndex;
  let difference = 0;
  if (typeof av === "number" && typeof bv === "number") difference = av - bv;
  else difference = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" });
  return (direction === "asc" ? difference : -difference) || (a.originalIndex - b.originalIndex);
}
function bt30Research(game) {
  return !game.is_live && (game.mode==='ncaaf_market'||game.sport==='americanfootball_ncaaf'||document.getElementById('sportSelect')?.value==='americanfootball_ncaaf');
}
function renderQuickPicksView() {
  const panel = document.getElementById("gameLinesQuickPicks");
  if (!panel) return;
  const ncaab = isNcaabGameLines() && !isMarketEvMode(currentGameLines?.[0]?.mode);
  const sport = document.getElementById("sportSelect")?.value || "";
  if (btbtQuickSort.sport !== sport) btbtQuickSort = { field: "edge", direction: "desc", sport };
  const games = currentGameLines.filter(gamePassesGameLinesFilters);
  const esc = ncaabEscape;
  const items = games.map((game, originalIndex) => ({
    game,
    originalIndex,
    value: ncaab ? btbtQuickNcaabModel(game) : btbtQuickMarketModel(game)
  }));
  if (btbtQuickSort.field) items.sort((a,b) => btbtQuickCompare(a,b,btbtQuickSort.field,btbtQuickSort.direction));
  const bt32EV=r=>{
    const n=btbtQuickNum(r?.expected_value_pct);
    return n===null?'—':(n>0?'+':'')+n.toFixed(n!==0&&Math.abs(n)<0.05?3:1)+'%';
  };
  const bt31Lines = game => {
    const seen=new Set();
    return [...(game.market_board||[]),...(game.market_picks||[])].filter(r=>{
      if(!r?.selection||!btbtMarketRowAllowed(r)||!game.game_date)return false;
      const ml=['moneyline','ml','h2h'].includes(r.market);
      if(!ml&&(!['spreads','spread','total','totals'].includes(r.market)||btbtQuickNum(r.point)==null))return false;
      const key=JSON.stringify([r.market,r.selection,r.point,r.best_book,r.best_price]);
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
  };
  const describe=r=>{
    const ev=btbtQuickNum(r.expected_value_pct);
    return [r.pick_label||[r.selection,r.point].join(' '),formatAmericanOdds(r.best_price),r.best_book_name||r.best_book,ev==null?'EV unavailable':ev.toFixed(2)+'% EV'].filter(Boolean).join(' · ');
  };
  const actions=items.slice();
  const ev33=r=>btbtQuickNum(r.expected_value_pct);
  const summary33=r=>{
    const e=ev33(r);
    const note=e===null?'EV unavailable':e<=0?'Pass · No value at this price':'Positive estimated EV';
    const side=String(r.pick_label||[r.selection,r.point].join(' ')).replace(/^(Over|Under)\s+\+(?=\d)/i,'$1 ');
    return `<div class="b34line"><strong>${esc(side)}</strong><b>${esc(formatAmericanOdds(r.best_price))}</b></div>
      <div class="b34book">${esc(r.best_book_name||r.best_book||'Book unavailable')}</div>
      <div class="b34stats"><div>Model<b>${btbtQuickPercent(r.model_probability??r.blended_probability)}</b></div><div>Vegas fair<b>${btbtQuickPercent(r.market_probability)}</b></div><div>Est. EV<b class="${e===null?'':e<0?'b34neg':e>0?'b34pos':''}">${bt32EV(r)}</b></div></div>
      <div class="b34note ${e>0?'b34pos':''}">${note}</div>`;
  };
  const bt33Card=(game,matchup,rows)=>{
    const groups=[['Moneyline',['h2h','ml','moneyline']],['Spread',['spread','spreads']],['Total',['total','totals']]];
    const sections=groups.map(([name,keys])=>{
      const lines=rows.filter(r=>keys.includes(r.market)).sort((a,b)=>(ev33(b)??-Infinity)-(ev33(a)??-Infinity));
      if(!lines.length)return `<div style="padding:12px 0;color:#556581;border-top:1px solid #dae3f0">${name} · No matching line</div>`;
      const k=actions.push({game,lines,value:{rawRow:null}})-1;
      return `<section class="b34market">
      <div class="b34row"><strong>${name}</strong>
       <label class="b34change"${lines.length===1?' hidden':''}><span aria-hidden="true">Change line ▾</span>
         <select aria-label="Change ${name} line for ${matchup}" data-research="${k}">${lines.map((r,j)=>`<option value="${j}">${esc(describe(r))}</option>`).join('')}</select>
       </label></div>
      <div data-summary="${k}" aria-live="polite">${summary33(lines[0])}</div>
      <div class="b34actions">
        <button type="button" data-quick-detail="${k}" aria-label="${name} details for ${matchup}">Details</button>
        <button type="button" data-save-quick="${k}" aria-label="Track ${name} for ${matchup}">Add to Tracker</button>
      </div></section>`;
    }).join('');
    return `<article class="b34card"><header><div><span>${esc(game.game_time_display||'Time TBD')}</span><b>Pregame</b></div><h2>${matchup}</h2></header>${sections}</article>`;
  };
  const cards=items.map(({game,value:v},i)=>{
    const lines=items[i].lines=!ncaab&&bt30Research(game)?bt31Lines(game):[];
    const r=v.rawRow;
    const matchup=esc(game.away_team||'Away')+' @ '+esc(game.home_team||'Home');
    if(lines.length)return bt33Card(game,matchup,lines);
    const available=ncaab?hasLegacySpreadLean(game):!!r;
    const price=ncaab?btbtQuickSigned(game.recommended_spread):formatAmericanOdds(r?.best_price);
    const book=ncaab?'Recommended spread':r?.best_book_name||r?.best_book||'Book unavailable';
    return `<article class="glPick">
     <div class="glMeta"><span>${esc(game.game_time_display||'Time TBD')}</span><b>${esc(ncaab?'Spread':r?v.market:game.is_live?'Live':'Pregame')}</b></div>
     <h2>${matchup}</h2>
     ${available?`<div class="glPlay"><strong>${esc(v.selection)} ${esc(price)}</strong><small>${esc(book)}</small></div>
     <div class="glMetrics"><div>Model<b>${esc(v.model)}</b></div><div>${ncaab?'Consensus':'Vegas fair'}<b>${esc(v.vegas)}</b></div><div>${ncaab?'Gap':'Est. EV'}<b>${esc(v.edge.replace(' EV',''))}</b></div></div>`:`<p>${game.is_live?'Pregame picks closed':esc(v.selection)}</p>`}
     ${(available||lines.length)&&!game.is_live?`<button type="button" data-save-quick="${i}" style="background:#214cb8;color:white;border-radius:9px;width:100%;padding:11px;min-height:44px;margin-top:8px">＋ Add to Pick Tracker</button>`:''}
     ${ncaab||r||bt30Research(game)?`<button type="button" data-quick-detail="${i}" aria-label="View model details for ${matchup}">View details <span aria-hidden="true">→</span></button>`:''}
    </article>`;
  }).join('');
  panel.innerHTML=`<div class="glIntro"><div><strong>${games.length} of ${currentGameLines.length} games</strong><small>${ncaab?'Spreads for the selected team. Gap is measured in points.':sport==='americanfootball_ncaaf'?'Highest estimated EV shown first in each market. Change a line to compare sides.': 'Best positive estimated EV per game. Percentages apply to the selected outcome.'}</small></div>
    <select aria-label="Sort games" id="glSort"><option value="edge">${ncaab?'Largest gap':'Highest EV'}</option><option value="time">Start time</option><option value="game">Away team A–Z</option></select></div>
    <div class="glGrid">${cards||(currentGameLines.length?'<p>No matches. Clear the search or adjust your filters.</p>':'')}</div>`;
  const sort=panel.querySelector('#glSort');
  sort.value=btbtQuickSort.field;
  sort.onchange=()=>{
    btbtQuickSort={field:sort.value,direction:sort.value==='edge'?'desc':'asc',sport};
    renderQuickPicksView();panel.querySelector('#glSort').focus();
  };
  panel.querySelectorAll('select[data-research]').forEach(sel=>{
    sel.onchange=()=>{
      const i=sel.dataset.research;
      const r=actions[i].lines[sel.value];
      panel.querySelector('[data-summary="'+i+'"]').innerHTML=r?summary33(r):'';
    };
  });
  const showRow = index => {
    const item = actions[index];
    if (!item) return;
    if (ncaab) window.showModelBreakdown(item.game);
    else if (item.value.rawRow) showMarketRowBreakdown(item.game, item.value.rawRow);
    else if (bt30Research(item.game)) {
      const sel=panel.querySelector('[data-research="'+index+'"]');
      const picked=item.lines?.[sel?.value]||(item.game.market_board||[]).find(r=>r&&btbtMarketRowAllowed(r))||{};
      window.showNcaafMarketBreakdown(item.game,ev33(picked)>0?picked:{...picked,recommendation:'PASS'});
    }
  };
  panel.querySelectorAll('[data-save-quick]').forEach(btn=>btn.addEventListener('click',async e=>{
    e.stopPropagation();if(btn.disabled)return;
    const {game,value,lines}=actions[Number(btn.dataset.saveQuick)];
    const select=panel.querySelector('[data-research="'+btn.dataset.saveQuick+'"]');
    const chosen=select?lines[select.value]:null;
    const row=chosen||value.rawRow, market=ncaab?'spread':row?.market;
    const team=ncaab?game.recommended_team:row?.selection;
    const isSpread=['spread','spreads'].includes(market);
    const line=ncaab?game.recommended_spread:row?.point;
    const league=game.sport||sport;
    if(!team||!market||!game.game_date||(!['moneyline','h2h','ml'].includes(market)&&(line==null||line===''||!Number.isFinite(Number(line)))))return alert('Incomplete selection. Refresh the game first.');
    btn.disabled=true;let saved=false;
    try{
      const mlb=['baseball_mlb','mlb'].includes(league);
      const evNote=bt30Research(game)&&bt32EV(row)!=='—'?{text:' · Estimated EV '+bt32EV(row)+' at '+formatAmericanOdds(row.best_price),valid:true}:null;
      const m=await bt203Money((chosen?(chosen.pick_label||[team,line].join(' ')):value.selection)+' · '+game.event_title,isSpread?Number(line):null,mlb&&!game.game_pk&&!game.model_context?.probable_game_pk,row?.best_price,evNote);
      if(!m)return;
      const session=(await window.supabase.auth.getSession())?.data?.session;
      if(!session?.access_token)return alert('Sign in before saving.');
      const selected=isSpread?m.spread:line??null;
      const pick={sport:league,event:game.event_title,event_id:game.event_id,game_date:game.game_date,player:team,market,outcome:team,line:selected,
       game_pk:mlb?(game.game_pk||game.model_context?.probable_game_pk||m.pk||null):null,home_team:game.home_team,away_team:game.away_team,
       commence_time:game.game_timestamp?new Date(game.game_timestamp*1000).toISOString():null};
      const title=team+' '+(selected==null?'ML':(isSpread&&selected>0?'+':'')+selected)+' · '+game.event_title+(evNote?.valid&&(!isSpread||Number(selected)===Number(line))?evNote.text:'');
      const res=await fetch(window.API_BASE+'/api/slips/manual',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({...m,slip_type:'regular',auto_game:true,platform:'regular',title,picks:[pick]})});
      if(!res.ok)throw Error('Unable to save. Check your tracker before retrying.');
      saved=true;btn.textContent='Saved to tracker';
      if(select)select.disabled=true;
      localStorage.setItem('bt203Refresh',String(Date.now()));
    }catch(err){if(!saved)alert(err.message)}finally{btn.disabled=saved}
  }));
  panel.querySelectorAll("[data-quick-detail]").forEach(btn => {
    btn.addEventListener("click", e => {e.stopPropagation(); showRow(Number(btn.dataset.quickDetail));});
  });
  panel.querySelectorAll("[data-quick-row]").forEach(row => {
    row.addEventListener("click", () => showRow(Number(row.dataset.quickRow)));
  });
}

function renderNcaabForecastBoard() {
  const board = document.getElementById("ncaabForecastBoard");
  if (!board) return;
  if (!isNcaabGameLines() || !Array.isArray(currentGameLines) || !currentGameLines.length) {
    board.hidden = true;
    board.innerHTML = "";
    document.body.classList.remove("ncaab-model-mode");
    return;
  }
  document.body.classList.add("ncaab-model-mode");
  const matching = currentGameLines.filter(gamePassesGameLinesFilters);
  const withModel = matching.filter(g => g.model_spread != null);
  const withLean = matching.filter(hasLegacySpreadLean);
  const signed = v => v != null && Number.isFinite(Number(v)) ? ncaabSigned(v,2) : "—";
  const gamesHtml = matching.map((game, i) => {
    const homeModelLine = game.model_spread == null ? "—" : signed(-Number(game.model_spread));
    const awayModelLine = game.model_spread == null ? "—" : signed(game.model_spread);
    const recommended = hasLegacySpreadLean(game)
      ? `Take ${ncaabEscape(game.recommended_team)} ${signed(game.recommended_spread)}`
      : "No spread lean";
    const bookRows = [...visibleBooks].map(book => {
      const h = game.books?.[game.home_team]?.[book];
      const a = game.books?.[game.away_team]?.[book];
      if (h == null && a == null) return "";
      return `<div class="btbt-unified-book-row"><strong>${ncaabEscape(bookDisplayNames?.[book] || book)}</strong>
        <span>${ncaabEscape(game.away_team)} ${signed(a)}</span>
        <span>${ncaabEscape(game.home_team)} ${signed(h)}</span></div>`;
    }).filter(Boolean).join("");
    return `<article class="ncaab-forecast-card" ${i >= 8 ? 'data-ncaab-extra="1" hidden' : ""}>
      <div class="ncaab-match-head"><div><div class="ncaab-mini-label">${ncaabEscape(game.game_time_display || "Time TBA")}</div>
      <h3>${ncaabEscape(game.away_team)} <span>@</span> ${ncaabEscape(game.home_team)}</h3></div>
      <span class="ncaab-status">Legacy spread model</span></div>
      <div class="ncaab-prediction btbt-unified-prediction">
        <div><span>Ben's Model · Away</span><strong>${awayModelLine}</strong><small>${ncaabEscape(game.away_team)}</small></div>
        <div><span>Ben's Model · Home</span><strong>${homeModelLine}</strong><small>${ncaabEscape(game.home_team)}</small></div>
        <div><span>Consensus · Home</span><strong>${signed(game.consensus_home)}</strong><small>Sportsbook spread</small></div>
      </div>
      <div class="btbt-unified-recommendation ${hasLegacySpreadLean(game) ? "has-lean" : ""}">
        <div><span>Legacy Spread Lean</span><strong>${recommended}</strong></div>
        <div><span>Consensus edge</span><strong>${game.recommended_edge != null && hasLegacySpreadLean(game) ? `${Math.abs(Number(game.recommended_edge)).toFixed(2)} pts` : "—"}</strong></div>
      </div>
      <div class="btbt-unified-actions">
        <button type="button" class="ncaab-detail-btn" data-ncaab-detail="${i}">🧠 Ben's Model Details</button>
        <button type="button" class="btbt-unified-add" data-ncaab-add="${i}">＋ Add to Pick Tracker</button>
      </div>
      <details class="btbt-unified-books"><summary>Sportsbook spreads (${bookRows ? "tap to compare" : "unavailable"})</summary>
        ${bookRows || '<p>There are no sportsbook spreads to compare.</p>'}</details>
    </article>`;
  }).join("");
  board.innerHTML = `<div class="ncaab-forecast-head"><div><div class="ncaab-kicker">BTBT · NCAAB SPREAD MODEL</div>
    <h2>Ben's Model · Spread Leans</h2><p>Same model, sportsbook lines and recommendations in Table and Card views.</p></div>
    <div class="ncaab-metrics"><span><strong>${matching.length}</strong> games</span>
    <span><strong>${withModel.length}</strong> modeled</span><span><strong>${withLean.length}</strong> spread leans</span></div></div>
    <p class="ncaab-disclaimer">Spread edge is measured in <strong>points</strong>, not expected-value percent. No separate moneyline or totals prediction is used in this view.</p>
    <div class="ncaab-forecast-grid">${gamesHtml || `<p class="btbt-ev-empty">${positiveEvOnly ? "No legacy-model spread leans match your filters." : "No games match your search."}</p>`}</div>
    ${matching.length > 8 ? `<button type="button" id="ncaabMoreForecasts" class="ncaab-show-more" aria-expanded="false">Show all ${matching.length} games</button>` : ""}`;
  board.querySelectorAll("[data-ncaab-detail]").forEach(btn => {
    btn.addEventListener("click", () => {
      const game = matching[Number(btn.dataset.ncaabDetail)];
      if (game) window.showModelBreakdown(game);
    });
  });
  // Reuse the table's existing tracker handler, so both views have identical behavior.
  board.querySelectorAll("[data-ncaab-add]").forEach(btn => {
    btn.addEventListener("click", () => {
      const index = Number(btn.dataset.ncaabAdd);
      const game = matching[index];
      if (!game) return;
      const teamIndex = game.recommended_team === game.away_team ? 1 : 0;
      const tableButtons = document.querySelectorAll("#gameLinesResults tbody .add-to-slip-btn");
      const tableButton = tableButtons[index * 2 + teamIndex];
      if (tableButton) tableButton.click();
    });
  });
  const more = board.querySelector("#ncaabMoreForecasts");
  more?.addEventListener("click", () => {
    const expanded = more.getAttribute("aria-expanded") !== "true";
    board.querySelectorAll('[data-ncaab-extra="1"]').forEach(el => el.hidden = !expanded);
    more.setAttribute("aria-expanded", String(expanded));
    more.textContent = expanded ? "Show fewer games" : `Show all ${matching.length} games`;
  });
}

// =====================================================
// NCAAB Game Lines: actionable transparent per-game detail
// =====================================================
// Details use the SAME original Torvik spread outputs as table and cards.
window.showNcaabGameBreakdown = function(game) {
  const modal = document.getElementById("modelBreakdownModal");
  const content = document.getElementById("modelBreakdownContent");
  if (!modal || !content || !game) return;
  const d = game.debug || {};
  const esc = ncaabEscape;
  const value = (v, digits=2) => v != null && Number.isFinite(Number(v)) ? Number(v).toFixed(digits) : "—";
  const signed = v => v != null && Number.isFinite(Number(v)) ? ncaabSigned(v,2) : "—";
  const homeLine = game.model_spread == null ? null : -Number(game.model_spread);
  const awayLine = game.model_spread == null ? null : Number(game.model_spread);
  const bookRows = [...visibleBooks].map(book => {
    const home = game.books?.[game.home_team]?.[book];
    const away = game.books?.[game.away_team]?.[book];
    if (home == null && away == null) return "";
    return `<tr><td>${esc(bookDisplayNames?.[book] || book)}</td><td>${signed(away)}</td><td>${signed(home)}</td></tr>`;
  }).join("");
  content.innerHTML = `<div class="btbt-ncaab-detail">
    <div class="btbt-ncaab-detail-hero"><p>BEN'S MODEL · COLLEGE BASKETBALL</p>
      <h2>${esc(game.away_team)} @ ${esc(game.home_team)}</h2>
      <small>Original Torvik-based spread model · identical to Table and Card</small></div>
    <div class="btbt-ncaab-detail-stats">
      <div><span>Ben's Model · Away spread</span><strong>${signed(awayLine)}</strong></div>
      <div><span>Ben's Model · Home spread</span><strong>${signed(homeLine)}</strong></div>
      <div><span>Consensus · Home spread</span><strong>${signed(game.consensus_home)}</strong></div>
      <div><span>Legacy Spread Lean</span><strong>${hasLegacySpreadLean(game) ? `Take ${esc(game.recommended_team)} ${signed(game.recommended_spread)}` : "No lean"}</strong></div>
      <div><span>Recommended edge in points</span><strong>${hasLegacySpreadLean(game) ? value(game.recommended_edge) + " pts" : "—"}</strong></div>
    </div>
    <section class="btbt-ncaab-detail-section"><h3>Torvik efficiency and tempo</h3>
      <div class="btbt-ncaab-detail-scroll"><table><thead><tr><th>Input</th><th>${esc(game.away_team)}</th><th>${esc(game.home_team)}</th></tr></thead><tbody>
      <tr><td>Team mapped</td><td>${esc(d.away_mapping ?? "Not provided")}</td><td>${esc(d.home_mapping ?? "Not provided")}</td></tr>
      <tr><td>Adjusted offense</td><td>${value(d.away_adj_off,1)}</td><td>${value(d.home_adj_off,1)}</td></tr>
      <tr><td>Adjusted defense</td><td>${value(d.away_adj_def,1)}</td><td>${value(d.home_adj_def,1)}</td></tr>
      <tr><td>Tempo</td><td>${value(d.away_tempo,1)}</td><td>${value(d.home_tempo,1)}</td></tr>
      <tr><td>Barthag</td><td>${value(d.away_barthag,4)}</td><td>${value(d.home_barthag,4)}</td></tr>
      </tbody></table></div></section>
    <section class="btbt-ncaab-detail-section"><h3>Existing model calculation</h3>
      <div class="btbt-ncaab-detail-scroll"><table><tbody>
        <tr><td>Efficiency margin</td><td>${value(d.eff_margin)}</td></tr>
        <tr><td>Tempo offset</td><td>${value(d.tempo_offset)}</td></tr>
        <tr><td>Intercept contribution</td><td>${signed(d.intercept)}</td></tr>
        <tr><td>Efficiency contribution</td><td>${signed(d.eff_contrib)}</td></tr>
        <tr><td>Tempo contribution</td><td>${signed(d.tempo_contrib)}</td></tr>
        <tr><td>Backend model spread</td><td>${signed(d.model_spread)}</td></tr>
        <tr><td>Model error</td><td>${signed(d.model_error)}</td></tr>
      </tbody></table></div></section>
    <section class="btbt-ncaab-detail-section"><h3>Available sportsbook spreads</h3>
      <div class="btbt-ncaab-detail-scroll"><table><thead><tr><th>Sportsbook</th><th>Away</th><th>Home</th></tr></thead><tbody>
      ${bookRows || '<tr><td colspan="3">No available sportsbook spreads</td></tr>'}
      </tbody></table></div></section>
    <section class="btbt-ncaab-detail-section"><h3>CollegeBasketballData (CBBD)</h3>
      <p>Your CBBD player-game history is stored for analytics and the player-prop model. The existing Game Lines legacy spread projection is based on its Torvik/market inputs; CBBD scoring is <strong>not represented as a separate adjustment here</strong> because the backend has not confirmed that integration for this model.</p>
    </section>
    <div class="btbt-ncaab-detail-warning">A spread-point difference is not a calculated probability or +EV percentage. Table and Card display the same prediction; neither is a backtested guarantee.</div>
  </div>`;
  mountGlVisual(content,game,null,'NCAAB');
  modal.classList.remove("hidden");
  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  document.querySelector("#modelBreakdownModal .analytics-header h2")?.replaceChildren(
    document.createTextNode("Ben's NCAAB Model Details")
  );
};


// R17. Read only the active game and selected market. No network requests.
function glVisual(game,pick,league,adjusted=false) {
 const esc=ncaabEscape;
 const n=v=>typeof v==='number'||(typeof v==='string'&&v.trim())?btbtQuickNum(v):null;
 const prob=v=>n(v)!==null&&n(v)>=0&&n(v)<=1?n(v)*100:null;
 const signed=v=>(v>0?'+':'')+Number(v.toFixed(2));
 const odds=v=>n(v)!==null&&Math.abs(n(v))>=100?n(v):null;
 const books=game.book_names||bookDisplayNames||{};
 const away=game.away_team||'Away', home=game.home_team||'Home';
 const pages=[];
 let title='',big='',caption='',sub='',negative=false;
 // Signed scales have a shared zero. Probability bars always span 0 to 100.
 function plot(series,kind='signed',marker=null){
   const rows=series.filter(r=>n(r[1])!==null);
   if(!rows.length)return '';
   const pct=kind==='pct', positive=kind==='positive';
   const max=pct?100:Math.max(0.01,...rows.map(r=>Math.abs(r[1])),Math.abs(marker||0));
   const x=v=>pct||positive?100*v/max:50+50*v/max;
   const origin=x(0);
   return rows.map(([label,value,color,extra])=>{
     const end=x(value);
     const display=pct?value.toFixed(1)+'%':positive?value.toFixed(1):signed(value);
     return `<div class="gvLine"><div class="gvLabel"><span>${esc(label)}</span><strong>${esc(extra?extra+'  ·  ':'')}${esc(display)}</strong></div>
     <div class="gvTrack" aria-hidden="true"><i class="${color||''}" style="left:${Math.min(origin,end)}%;width:${Math.abs(end-origin)}%"></i>
     ${origin?'<b style="left:50%"></b>':''}${marker===null?'':'<em style="left:'+x(marker)+'%"></em>'}</div></div>`;
   }).join('');
 }
 function page(label,heading,body,help){
   if(body)pages.push([label,'<h4>'+esc(heading)+'</h4>'+body+'<p>'+esc(help)+'</p>']);
 }
 if(league==='NCAAB'){
   const team=game.recommended_team===away?away:home, isHome=team===home;
   const margin=n(game.model_spread),base=n(game.consensus_home);
   const model=margin===null?null:margin*(isHome?-1:1);
   const consensus=base===null?null:base*(isHome?1:-1);
   const line=n(game.recommended_spread);
   title=team+' spread';
   if(model!==null&&consensus!==null){
     big=Math.abs(consensus-model).toFixed(2)+' pts';
     caption='Model vs consensus';
   }
   sub=hasLegacySpreadLean(game)&&line!==null?'Lean · '+game.recommended_team+' '+signed(line):'No spread lean';
   const quotes=Object.entries(game.books?.[team]||{}).filter(([,v])=>n(v)!==null).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[books[k]||k,n(v),'gvBlue']);
   const pair=[["Ben’s model",model,'gvMint'],['Vegas consensus',consensus,'gvBlue']];
   if(line!==null&&hasLegacySpreadLean(game))pair.push(['Recommended line',line,'gvGold']);
   page('Spread','Spread comparison',plot(pair),'Center is pick’em. Negative spreads are left of zero. The gap is measured in points.');
   const d=game.debug||{};
   let match='';
   for(const [key,label] of [['adj_off','Adjusted offense · higher is better'],['adj_def','Adjusted defense · lower is better'],['tempo','Tempo · possessions per 40 minutes']]){
     const a=n(d['away_'+key]),h=n(d['home_'+key]);
     if(a!==null&&h!==null&&a>0&&h>0)match+='<div class="gvPair">'+esc(label)+'</div>'+plot([[away,a,'gvBlue'],[home,h,'gvMint']],'positive');
   }
   page('Matchup','Team comparison',match,'Efficiency is points per 100 possessions. Each pair uses its own scale from zero.');
   page('Books',team+' · all posted spreads',plot(quotes,'signed',model),'Higher spreads favor this side. '+(model!==null?'The dotted marker shows the model line.':''));
 }else{
   const mlb=league==='MLB', p=pick||{},ctx=game.model_context||{};
   const market=prob(p.market_probability),price=odds(p.best_price);
   const needed=price===null?null:100*americanImpliedProbability(price);
   const final=prob(mlb?p.blended_probability??p.model_probability:p.model_probability??p.blended_probability);
   const ev=n(p.expected_value_pct);
   title=p.pick_label||p.selection||p.market_label||'Market comparison';
   if(ev!==null){negative=ev<0;big=signed(ev)+'%';caption='Estimated EV'}
   sub=[p.market_label||p.market,p.best_book_name||p.best_book,price===null?'':formatAmericanOdds(price)].filter(Boolean).join(' · ');
   const series=[['Vegas no-vig',market,'gvBlue']];
   if(mlb)series.push(['Stats-adjusted',prob(p.baseball_probability),'gvLilac']);
   else if(adjusted)series.push(['Team model',prob(p.team_model_probability),'gvLilac']);
   if(final!==null)series.push([!mlb&&!adjusted?'Final estimate':'Final model',final,'gvMint']);
   series.push(['Break-even at best price',needed,'gvGold']);
   const gap=final!==null&&needed!==null?final-needed:null;
   page('Chance',gap===null?'Outcome probability':Math.abs(gap).toFixed(2)+' percentage points '+(Math.abs(gap)<.005?'from':gap>0?'above':'below')+' break-even',
    plot(series,'pct',needed),(!mlb&&!adjusted?'Market-based estimate. ':'')+'Bars run from 0 to 100%. '+(needed===null?'':'Break-even assumes a win or loss, excluding pushes.'));
   const prices=Object.entries(p.prices||{}).filter(([,v])=>odds(v?.price)!==null).map(([k,v])=>
     [v.book_name||books[k]||k,100*americanImpliedProbability(v.price),k===p.best_book?'gvMint':'gvBlue',formatAmericanOdds(odds(v.price))]).sort((a,b)=>a[1]-b[1]);
   page('Books','Break-even by sportsbook',plot(prices,'pct',final),'Lower is better for this selection. '+(final===null?'':'The dotted marker shows the final estimate.'));
   if(mlb){
     const f=p.model_factors||{},val=k=>n(f[k]??ctx[k]);
     page('Matchup','Run adjustments',plot([[away+' offense',val('away_offense_runs'),'gvBlue'],[home+' offense',val('home_offense_runs'),'gvMint'],[away+' starter quality',val('away_pitcher_quality_runs'),'gvBlue'],[home+' starter quality',val('home_pitcher_quality_runs'),'gvMint']]),'Center is zero runs. Positive starter quality favors the pitcher. Positive offense favors the hitters.');
   }else if(adjusted){
     const c=ctx.components||{};
     page('Factors','What moves the home margin?',plot([['Team strength',n(c.base_power_margin_home),'gvMint'],['Passing',n(c.pass_matchup_adjustment_home),'gvBlue'],['Rushing',n(c.rush_matchup_adjustment_home),'gvBlue'],['Home field',n(c.home_field_adjustment),'gvGold']]),'Points to the right favor '+home+'. Points to the left favor '+away+'.');
   }
 }
 if(!pages.length)return '';
 return `<section class="gv" aria-label="Game line charts">
 <div class="gvTop"><div><small>${league} &nbsp; / &nbsp; ${esc(game.is_live?'LIVE SNAPSHOT':'GAME LINES')}</small><h3>${esc(title)}</h3></div>
 ${big?'<div class="gvHero'+(negative?' gvNegative':'')+'"><strong>'+esc(big)+'</strong><small>'+esc(caption)+'</small></div>':''}</div>
 ${sub?'<div class="gvSub">'+esc(sub)+'</div>':''}
 ${game.odds_stale?'<p>Cached lines · Refresh to check prices.</p>':''}
 ${pages.length>1?'<div class="gvSwitch" role="group" aria-label="Chart view">'+pages.map(([label],i)=>'<button type="button" aria-pressed="'+(i===0)+'" data-gv="'+i+'">'+label+'</button>').join('')+'</div>':''}
 ${pages.map(([,body],i)=>'<div class="gvPage" '+(i?'hidden':'')+'>'+body+'</div>').join('')}</section>`;
}
function mountGlVisual(content,game,pick,league,adjusted){
 const output=glVisual(game,pick,league,adjusted);
 if(output){
   content.insertAdjacentHTML('afterbegin',output);
   const root=content.querySelector('.gv');
   glAddLogos(root,game);
   root.querySelectorAll('[data-gv]').forEach(btn=>btn.onclick=()=>{
     root.querySelectorAll('[data-gv]').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
     root.querySelectorAll('.gvPage').forEach((panel,i)=>panel.hidden=i!==Number(btn.dataset.gv));
   });
 }
 content.scrollTop=0;
 const box=content.closest('.analytics-modal-content');
 if(box)box.scrollTop=0;
}

let TEAM_LOGO_MAP = {};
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



let glLogoPromise;
function glAddLogos(root,game){
 if(!root)return;
 glLogoPromise ||= fetch('team_logos.json').then(r=>{if(!r.ok)throw Error('Logo map unavailable');return r.json()}).then(m=>{TEAM_LOGO_MAP=m||{}}).catch(()=>{});
 glLogoPromise.then(()=>{if(!root.isConnected)return;const box=document.createElement('div');box.className='btMatchLogos';for(const team of [game.away_team,game.home_team]){if(!team)continue;const item=document.createElement('span');const url=getTeamLogoUrl(team);if(url&&/^https?:\/\//i.test(url)){const img=document.createElement('img');img.src=url;img.alt='';img.onerror=()=>img.remove();item.append(img)}item.append(document.createTextNode(team));box.append(item)}if(box.childElementCount)root.prepend(box)});
}

// Optional cash fields. Return includes stake. An actual payout always takes priority.
// BTBT-R25E
function bt203Money(label,spread=null,mlb=false,american=null,evNote=null){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');
  d.style.cssText='box-sizing:border-box;width:min(420px,94vw);padding:22px;border-radius:18px;background:white;color:#142744;border:1px solid #d6dfed;box-shadow:0 14px 70px #10204044;max-height:90dvh;overflow:auto;margin:auto';
  d.innerHTML=`<style>dialog.bt203::backdrop{background:#09173399}dialog.bt203 label,dialog.bt203 p{display:block;color:#314865!important;font:500 14px/1.5 system-ui;text-align:left;margin:10px 0}dialog.bt203 input,dialog.bt203 select{box-sizing:border-box;width:100%;font:16px system-ui;padding:10px;border:1px solid #bccde0;border-radius:8px;background:white!important;color:#142744!important;margin:4px 0}dialog.bt203 button{font:600 15px system-ui;padding:12px 15px;border-radius:10px;background:#204db6;color:white;border:0;cursor:pointer}</style>
  <form style="display:block;background:white;padding:0;margin:0"><strong style="font:700 21px system-ui;color:#142744">Save to Pick Tracker</strong>
  <p id="moneyLabel"></p>
  ${spread!==null?'<label>Selected team spread<input name="spread" type="number" step="0.01" required></label>':''}
  ${mlb?'<label>MLB gamePk (optional for single games)<input name="pk" type="number" min="1" max="2147483647" placeholder="Needed for doubleheaders"></label>':''}
  <label>Wager ($) · optional<input type="number" name="stake" inputmode="decimal" min="0" step=".01" max="9999999" placeholder="0.00"></label>
  <label>Payout including wager ($) · optional<input type="number" name="paid" inputmode="decimal" min="0" step=".01" max="9999999" placeholder="Total returned"></label>
  <label>Payout type<select name="kind"><option value="expected">Potential return if won</option><option value="actual">Already paid — actual return</option></select></label>
  <p class="explain"></p><div style="display:flex;gap:8px;justify-content:end"><button type="button" style="background:#e6edf9;color:#16345a">Cancel</button><button type="submit">Save slip</button></div></form>`;
  d.className='bt203';document.body.append(d);
  const f=d.querySelector('form'),el=f.elements;
  d.querySelector('#moneyLabel').textContent=label;
  if(spread!==null)el.spread.value=spread;
  const show=()=>{
   if(evNote){
     evNote.valid=(spread===null||el.spread.valueAsNumber===spread) && odds.value.trim()!=='' && Number(odds.value.trim().replace('−','-'))===Number(american);
     d.querySelector('#moneyLabel').textContent=label+(evNote.valid?evNote.text:' · Estimated EV unavailable for this line or price');
   }
   const has=el.paid.value!==''&&el.stake.value!=='';
   d.querySelector('.explain').textContent=has?(el.kind.value==='actual'?'Calendar profit now: $':'Profit if won: $')+(+el.paid.value- +el.stake.value).toFixed(2)+(el.kind.value==='actual'?'':' · A loss returns $0. A push refunds the wager.'):'Leave both blank to track picks only. Calendar profit requires both amounts.';};
  const price=document.createElement('label');
  price.textContent='American odds · optional';
  const odds=document.createElement('input');
  odds.type='text';odds.placeholder='Example −110 or +150';odds.maxLength=10;
  if(Number.isFinite(+american)&&Math.abs(+american)>=100)odds.value=String(american);
  price.append(odds);el.stake.parentElement.after(price);
  const hint=document.createElement('small');
  hint.textContent='Check the price on your ticket. Total return includes the wager. You can edit it directly.';
  price.append(hint);
  let calculated=false;
  const recalc=e=>{
    const field=e?.target;
    if(field===el.paid)calculated=false;
    if(field===el.kind||(field&&field===el.spread)){
      if(calculated||field===el.kind)el.paid.value='';
      if((field&&field===el.spread))odds.value='';
      calculated=false;
    }
    odds.disabled=el.kind.value==='actual';
    const raw=odds.value.trim().replace('−','-'),a=Number(raw);
    const ok=/^[+-]?[0-9]+$/.test(raw)&&Math.abs(a)>=100;
    odds.setCustomValidity(!odds.disabled&&raw&&!ok?'Use American odds such as -110 or +150.':'');
    if(!odds.disabled&&(field===odds||field===el.stake||field===el.kind)){
      if(calculated)el.paid.value='';
      if(ok&&el.stake.value&&+el.stake.value>0&&(!el.paid.value||field===odds)){
        const cents=Math.round(+el.stake.value*100);
        el.paid.value=((cents+Math.round(cents*(a>0?a/100:100/-a)))/100).toFixed(2);
        calculated=true;
      }
    }
    show();
  };
  f.oninput=recalc;recalc();
  let answer=null;
  d.onclose=()=>{d.remove();resolve(answer)};
  f.querySelector('button').onclick=()=>d.close();
  f.onsubmit=e=>{e.preventDefault();answer={stake:el.stake.value===''?null:+el.stake.value,return_amount:el.paid.value===''?null:+el.paid.value,return_kind:el.kind.value,spread:spread===null?null:+el.spread.value,pk:el.pk?.value?+el.pk.value:null};d.close()};
  d.showModal();
 });
}


// R25C NBA
function r25Active(){
 const active=document.getElementById('sportSelect')?.value==='basketball_nba';
 document.getElementById('slate')?.classList.toggle('r25nba',active);
 if(!active) document.getElementById('r25board')?.replaceChildren();
 return active;
}
async function r25Load(){
 const day=document.getElementById('gameLinesDate').value;
 currentGameLines=[];
 r25Render();

 const today=getGameLinesCentralTodayYMD();
 const until=new Date(today+'T12:00:00Z');
 until.setUTCDate(until.getUTCDate()+1);
 if(day!==today&&day!==until.toISOString().slice(0,10)){
   document.getElementById('r25board').textContent='NBA pregame lines cover today and tomorrow (Central).';
   return;
 }
 const result=await glAccountR25(day);
 if(!Array.isArray(result))throw Error('Invalid NBA data');
 if(!r25Active()||document.getElementById('gameLinesDate').value!==day)return;
 currentGameLines=result;
 r25Render();
}
async function glAccountR25(day){
 const {data:{session}}=await window.supabase.auth.getSession();
 if(!session?.access_token)throw Error('Sign in required');
 const res=await fetch(window.API_BASE+'/api/nba-game-lines?date='+encodeURIComponent(day),{
   cache:'no-store',signal:AbortSignal.timeout(55000),headers:{Authorization:'Bearer '+session.access_token}});
 if(!res.ok){
   document.getElementById('r25board').textContent='NBA request '+res.status+' · '+(res.status===403?'Check membership.':'Check the API logs and refresh.');
   throw Error('NBA '+res.status);
 }
 return res.json();
}
let r25Kind='all',r25Timer;
const r25Expired=g=>!g.fetched||g.odds_stale||Date.now()>=g.game_timestamp*1000||Date.now()>=g.fetched*1000+60000;
const r25Label=r=>r.selection+(r.point==null?' ML':' '+(r.market==='spreads'&&r.point>0?'+':'')+r.point);
async function r25Save(g,r,btn){
 if(r25Expired(g))return alert('Refresh lines before saving.');
 btn.disabled=true;
 let saved=false;
 try{
  const spread=r.market==='spreads';
  const money=await bt203Money(r25Label(r)+' · '+g.event_title,spread?r.point:null,false,r.price);
  if(!money)return;
  if(r25Expired(g))return alert('Lines aged while the dialog was open. Refresh and check again.');
  const {data:{session}}=await window.supabase.auth.getSession();
  if(!session?.access_token)throw Error('Sign in first.');
  const line=spread?money.spread:r.point;
  const pick={sport:'basketball_nba',event:g.event_title,event_id:g.event_id,game_date:g.game_date,
   player:r.selection,market:r.market,outcome:r.selection,line,home_team:g.home_team,away_team:g.away_team,
   commence_time:new Date(g.game_timestamp*1000).toISOString()};
  const title=r25Label({...r,point:line})+' · '+g.event_title;
  const res=await fetch(window.API_BASE+'/api/slips/manual',{method:'POST',signal:AbortSignal.timeout(20000),
   headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
   body:JSON.stringify({...money,slip_type:'regular',auto_game:true,platform:'regular',title,picks:[pick]})});
  if(!res.ok)throw Error('Save failed');
  saved=true;r.saved=true;btn.textContent='Saved to tracker';
  try{localStorage.setItem('bt203Refresh',String(Date.now()))}catch{}
 }catch{alert('Save unconfirmed. Check your Pick Tracker before retrying.')}
 finally{btn.disabled=saved||r25Expired(g)}
}
function r25Render(){
 const id=s=>document.getElementById(s), board=id('r25board');
 if(!board)return;
 clearTimeout(r25Timer);
 board.replaceChildren();
 updatePositiveEvButton();
 const quick=currentViewMode!=='table';
 for(const [name,on] of [['quickPicksViewBtn',quick],['tableViewBtn',!quick]]){
  id(name).classList.toggle('active',on);
  id(name).setAttribute('aria-pressed',String(on));
 }
 const add=(par,tag,label='',cls='')=>{const x=document.createElement(tag);x.textContent=label;x.className=cls;par.append(x);return x};
 const pct=n=>n==null?'—':(n*100).toFixed(1)+'%';
 const games=currentGameLines.filter(g=>g.rows&&g.game_date===id('gameLinesDate').value);
 if(!games.length)return;
 const nav=add(board,'div','','rnNav');
 for(const [v,label] of [['all','All markets'],['h2h','Moneyline'],['spreads','Spreads'],['totals','Totals']]){
  const b=add(nav,'button',label);b.type='button';b.setAttribute('aria-pressed',String(r25Kind===v));
  b.onclick=()=>{r25Kind=v;r25Render()};
 }
 const warn=add(board,'p','','rnWarning');
 add(board,'p','Experimental · '+(quick?'Highest estimated EV per game. Expand for other lines.':'All matching lines per game.')+' Vegas is the average no-vig probability at the same line. EV requires two books and excludes whole-number spreads and totals. Scores assume the listed home court unless marked neutral by the feed.');
 const grid=add(board,'div','','rnGrid');
 const all=games.filter(g=>g.event_title.toLowerCase().includes(searchFilter)).map(g=>({
   g,rows:g.rows.filter(r=>(r25Kind==='all'||r.market===r25Kind)&&(!positiveEvOnly||(!r25Expired(g)&&r.ev>0)))
 })).filter(v=>!positiveEvOnly||v.rows.length);
 const best=v=>v.rows.find(r=>r.ev!=null)?.ev??-Infinity;
 all.sort((a,b)=>best(b)-best(a)||a.g.game_timestamp-b.g.game_timestamp);
 if(!all.length)add(grid,'p','No matches. Try clearing the search or +EV filter.');
 const items=[];
 for(const {g,rows} of all){
   const card=add(grid,'article','','rnCard'), p=g.projection;
   const top=add(card,'div','','rnTop');
   add(top,'small',new Date(g.game_timestamp*1000).toLocaleTimeString('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit'})+' CT · '+g.version);
   for(const [t,pts,pr] of [[g.away_team,p?.away_score,p?.away_win_prob],[g.home_team,p?.home_score,p?.home_win_prob]]){
    const row=add(top,'div','','rnTeam');add(row,'b',t);add(row,'strong',p?pts.toFixed(1)+' · '+pct(pr):'—');
   }
   if(p){
    const bar=add(top,'div','','rnBar');add(bar,'i').style.width=p.away_win_prob*100+'%';
    add(top,'small','Home spread '+(p.home_spread>0?'+':'')+p.home_spread.toFixed(1)+' · Total '+p.total.toFixed(1)+' · Pace '+p.pace.toFixed(1));
   }else add(top,'small',g.status);
   const notice=add(card,'p','','rnWarning');
   const details=add(card,'details');
   add(details,'summary','Model details'+(quick?' & other lines':''));
   add(details,'p','Team data through '+(g.through||'unknown')+'. '+(p?'Home / away games: '+p.home_games+' / '+p.away_games+'. Rest days: '+p.home_rest+' / '+p.away_rest+'. ':'')+'No lineup or injury adjustments. Spread and total chances use historical error estimates. Playoff totals are less reliable.');
   if(!rows.length)add(card,'p','No matching prices.');
   if(quick&&rows.length&&!(rows[0].ev>0))add(card,'p','Research only · No positive EV estimate.');
   rows.forEach((r,i)=>{
    const box=add(quick&&i?details:card,'div','','rnOffer');
    add(box,'b',r25Label(r)+'  ('+(r.price>0?'+':'')+r.price+')');
    add(box,'small',r.book+' · '+r.books+' matched book'+(r.books===1?'':'s'));
    add(box,'div','Model '+pct(r.prob)+' · Vegas '+pct(r.vegas)+' · EV '+(r.ev==null?'—':r.ev.toFixed(1)+'%'));
    const b=add(box,'button',r.saved?'Saved to tracker':'Add to Pick Tracker');
    b.type='button';b.disabled=!!r.saved;b.onclick=()=>r25Save(g,r,b);
   });
   items.push({g,card,notice});
 }
 function expire(){
   if(!r25Active()||!board.contains(grid))return;
   let fresh=false,expired=false;
   for(const {g,card,notice} of items){
     if(!r25Expired(g)){fresh=true;continue}
     expired=true;
     notice.textContent=Date.now()>=g.game_timestamp*1000?'Pregame closed':'Previous prices · Refresh to check';
     card.querySelectorAll('button').forEach(b=>b.disabled=true);
   }
   warn.textContent=expired?'Some prices have expired. Use Refresh lines for current estimates.':'';
   if(fresh)r25Timer=setTimeout(expire,1000);
 }
 expire();
}

