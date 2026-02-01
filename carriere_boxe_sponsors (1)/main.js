
/* -------------------------------------------
   Carrière de Boxe — Jeu 100% front (SPA)
   Sauvegarde via localStorage
   Ajout : Sponsors & Contrats
   ----------------------------------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const fmt = new Intl.NumberFormat('fr-FR');
const money = v => `$${fmt.format(Math.round(v))}`;

// ---------- ÉTAT GLOBAL ----------
const state = {
  boxer: null,
  ranking: [],
  hof: [],
  coachBoost: 0,
  opponent: null,

  // Sponsors
  sponsorOffers: [],
  activeContract: null, // { brand, tier, durationFights, remainingFights, signingBonus, perFightPay, winBonus, koBonus, minWinRate, completionBonus, buyoutCost, exclusivity, progress: { fights, wins, kos } }
};

const DEFAULTS = {
  baseStatsByStyle: {
    Puncheur:   { power: 65, speed: 45, stamina: 55, defense: 45, chin: 60, heart: 55 },
    Technicien: { power: 55, speed: 60, stamina: 60, defense: 62, chin: 55, heart: 55 },
    Contreur:   { power: 52, speed: 58, stamina: 58, defense: 65, chin: 55, heart: 56 },
    Brawler:    { power: 60, speed: 52, stamina: 60, defense: 45, chin: 62, heart: 60 },
  },
  weightOrder: ["Légers","Welters","Moyens","Lourds"],
  roundCountByRank: (rating) => rating > 1600 ? 12 : rating > 1400 ? 10 : rating > 1200 ? 8 : 6,
};

const SPONSOR_BRANDS = {
  local: ["Hydra Gym", "Box'N'Fit", "Uppercut Café", "Gants Lupo", "Nutrition Alto"],
  regional: ["Nordik Sports", "Azur Equipement", "Hexa Drinks", "Tempo Wear", "Octagon Lab"],
  national: ["Galaxia Energy", "Titan Gear", "Nova Telecom", "Monarch Bank", "Vélocity Auto"],
  international: ["Orion Global", "Vertex Tech", "Apex Pharma", "Cosmo Airlines", "Atlas Beverages"]
};

// ---------- UI Tabs ----------
function setupTabs() {
  $$(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      $$(".tab").forEach(b => b.classList.remove("active"));
      $$(".panel").forEach(p => { p.classList.remove("active"); p.setAttribute("aria-hidden", "true"); });
      btn.classList.add("active");
      const id = btn.dataset.tab;
      const panel = document.getElementById(id);
      panel.classList.add("active");
      panel.setAttribute("aria-hidden", "false");
      if (id === "carriere") renderSummary();
      if (id === "classements") { renderRanking(); renderHOF(); }
      if (id === "sponsors") { renderSponsors(); }
    });
  });
}

// ---------- Création ----------
function createBoxer({ name, weightClass, style }) {
  const base = DEFAULTS.baseStatsByStyle[style];
  const boxer = {
    name, weightClass, style,
    age: 20,
    rating: 1200,
    fans: 0,
    money: 3000,
    energy: 80,
    health: 90,
    record: { w: 0, l: 0, d: 0, ko: 0 },
    stats: { ...base },
    history: [],
    belts: [],
  };
  return boxer;
}

function onCreateSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const payload = {
    name: (fd.get("name") || "").toString().trim(),
    weightClass: fd.get("weightClass"),
    style: fd.get("style"),
  };
  if (!payload.name) { alert("Veuillez entrer un nom."); return; }
  state.boxer = createBoxer(payload);
  state.ranking = bootstrapRanking(payload.weightClass);
  state.hof = [];
  state.sponsorOffers = [];
  state.activeContract = null;

  logCareer(`Début de carrière de ${state.boxer.name} en ${state.boxer.weightClass}. Style: ${state.boxer.style}.`);
  switchTo("carriere");
  renderSummary();
  refreshSponsorOffers(); // premières offres
  saveGame();
}

function bootstrapRanking(weightClass) {
  const names = [
    "Ivan Petrov","Luis Ortega","Marco Rossi","Samir Haddad","John Miller","Mehdi Benali","Oscar Silva",
    "Takeshi Aoki","Carlos Mendes","Hans Weber","Ali Rahman","Jamal Carter","Éric Dubois","Luca Marino",
    "Noah Jensen","Yuri Volkov","Leo Anders","Arman Petrosyan","Pavel Novak","Sasha Ivanenko"
  ];
  const arr = names.map(n => ({
    name: n,
    weightClass,
    rating: 1150 + Math.floor(Math.random()*300),
    stats: randomStats(50, 70),
    record: { w: Math.floor(Math.random()*10), l: Math.floor(Math.random()*6), d: 0, ko: Math.floor(Math.random()*8) }
  }));
  return arr.sort((a,b)=>b.rating-a.rating);
}

function randomStats(min, max) {
  const r = () => Math.floor(min + Math.random()*(max-min+1));
  return { power: r(), speed: r(), stamina: r(), defense: r(), chin: r(), heart: r() };
}

// ---------- Rendu carrière ----------
function renderSummary() {
  if (!state.boxer) return;
  const b = state.boxer;
  const root = document.querySelector("#summary");
  root.innerHTML = "";

  const items = [
    ["Nom", b.name],
    ["Âge", `${b.age} ans`],
    ["Poids", b.weightClass],
    ["Style", b.style],
    ["Bilan", `${b.record.w}-${b.record.l}-${b.record.d} (${b.record.ko} KO)`],
    ["Cote (Elo)", Math.round(b.rating)],
    ["Fans", fmt.format(b.fans)],
    ["Argent", money(b.money)],
    ["Énergie", `${b.energy}/100`],
    ["Santé", `${b.health}/100`],
    ["Puissance", b.stats.power],
    ["Vitesse", b.stats.speed],
    ["Endurance", b.stats.stamina],
    ["Défense", b.stats.defense],
    ["Menton", b.stats.chin],
    ["Cœur", b.stats.heart],
    ["Sponsor", state.activeContract ? `${state.activeContract.brand} (${state.activeContract.remainingFights} combat${state.activeContract.remainingFights>1?'s':''} restants)` : "Aucun"]
  ];

  items.forEach(([k,v]) => {
    const div = document.createElement("div");
    div.className = "tile";
    div.innerHTML = `<h4>${k}</h4><p>${v}</p>`;
    root.appendChild(div);
  });

  renderCareerLog();
}

// ---------- Log carrière ----------
function logCareer(msg) {
  if (!state.boxer) return;
  const stamp = new Date().toLocaleDateString('fr-FR', { year:'numeric', month:'short', day:'numeric' });
  state.boxer.history.unshift(`${stamp} — ${msg}`);
  renderCareerLog();
}
function renderCareerLog() {
  const ul = document.querySelector("#careerLog");
  if (!ul || !state.boxer) return;
  ul.innerHTML = "";
  state.boxer.history.slice(0,100).forEach(line => {
    const li = document.createElement("li");
    li.className = "line";
    li.textContent = line;
    ul.appendChild(li);
  });
}

// ---------- Entraînement ----------
function train(which) {
  const b = state.boxer;
  if (!b) return;
  const cost = 200;
  if (b.energy < 10) return alert("Plus assez d'énergie. Reposez-vous !");
  if (b.money < cost) return alert("Pas assez d'argent.");
  b.energy -= 10;
  b.money -= cost;

  const delta = 1 + (Math.random() < 0.35 ? 1 : 0) + (state.coachBoost ? 1 : 0);
  b.stats[which] = Math.min(99, b.stats[which] + delta);
  b.rating += 2 + Math.random()*3;
  logCareer(`Entraînement ${labelStat(which)} : +${delta}.`);
  renderSummary();
  saveGame();
}
function labelStat(k) {
  return ({
    power: "Puissance",
    speed: "Vitesse",
    stamina: "Endurance",
    defense: "Défense",
    chin: "Menton",
    heart: "Cœur",
  })[k] || k;
}
function rest() {
  const b = state.boxer;
  if (!b) return;
  b.energy = Math.min(100, b.energy + 25);
  b.health = Math.min(100, b.health + 10);
  logCareer("Repos : énergie et santé récupérées.");
  renderSummary();
  saveGame();
}
function hireCoach() {
  const b = state.boxer;
  if (!b) return;
  const fee = 1500;
  if (b.money < fee) return alert("Pas assez d'argent.");
  b.money -= fee;
  state.coachBoost = 3;
  logCareer("Coach engagé pour 3 sessions (bonus d'entraînement).");
  renderSummary();
  saveGame();
}

// ---------- Matchmaking & Combat ----------
function proposeOpponent() {
  const b = state.boxer; if (!b) return;

  const pool = state.ranking.filter(r => r.weightClass === b.weightClass);
  const candidates = pool
    .map(op => ({ op, diff: Math.abs(op.rating - b.rating) }))
    .sort((a,b)=>a.diff-b.diff)
    .slice(0, 5)
    .map(x => x.op);

  const op = candidates.length
    ? candidates[Math.floor(Math.random()*candidates.length)]
    : {
        name: "Adversaire Mystère",
        weightClass: b.weightClass,
        rating: Math.max(1000, Math.round(b.rating + (Math.random()*200-100))),
        stats: randomStats(45, 70),
        record: { w: 0, l: 0, d: 0, ko: 0 }
      };

  state.opponent = JSON.parse(JSON.stringify(op));
  const purse = Math.max(1500, Math.round((b.rating + op.rating) / 2)) + Math.floor(Math.random()*500);
  const rounds = DEFAULTS.roundCountByRank(Math.max(b.rating, op.rating));

  document.querySelector("#opponentCard").innerHTML = `
    <div class="grid">
      <div class="tile"><h4>Adversaire</h4><p>${op.name}</p></div>
      <div class="tile"><h4>Cote</h4><p>${Math.round(op.rating)}</p></div>
      <div class="tile"><h4>Stats</h4><p>Pow ${op.stats.power} • Vit ${op.stats.speed} • End ${op.stats.stamina} • Déf ${op.stats.defense}</p></div>
      <div class="tile"><h4>Bourse</h4><p>${money(purse)}</p></div>
      <div class="tile"><h4>Rounds</h4><p>${rounds}</p></div>
    </div>
  `;
  document.querySelector("#startFightBtn").disabled = false;
  document.querySelector("#fightArea").hidden = true;
  document.querySelector("#fightLog").innerHTML = "";
  document.querySelector("#fightResult").textContent = "";
  document.querySelector("#fightMeta").innerHTML = "";
  document.querySelector("#fightArea").scrollIntoView({ behavior: "smooth", block: "nearest" });
  document.querySelector("#startFightBtn").dataset.purse = purse.toString();
  document.querySelector("#startFightBtn").dataset.rounds = rounds.toString();
}

function startFight() {
  const b = state.boxer; const op = state.opponent; if (!b || !op) return;

  const purse = Number(document.querySelector("#startFightBtn").dataset.purse || "0");
  const rounds = Number(document.querySelector("#startFightBtn").dataset.rounds || "6");

  document.querySelector("#fightArea").hidden = false;
  document.querySelector("#fightLog").innerHTML = "";
  document.querySelector("#fightResult").textContent = "";
  document.querySelector("#fightMeta").innerHTML = `<p><strong>${b.name}</strong> vs <strong>${op.name}</strong> — ${rounds} Rounds (${b.weightClass})</p>`;

  let bPoints = 0, oPoints = 0;
  let bKD = 0, oKD = 0;
  let bHP = hpFromStats(b), oHP = hpFromStats(op);

  for (let r = 1; r <= rounds; r++) {
    const round = simulateRound(b, op, bHP, oHP, r, rounds);
    bHP = round.bHP; oHP = round.oHP;
    bKD += round.oKnockdown ? 1 : 0;
    oKD += round.bKnockdown ? 1 : 0;
    bPoints += round.bScore; oPoints += round.oScore;
    pushFightLog(`R${r}: ${round.text}`);
    if (round.ended) break;
  }

  // Résultat
  let resultText = "", winner = null, method = "Décision";
  if (oHP <= 0 && bHP > 0) { resultText = `${b.name} gagne par KO !`; winner = "boxer"; method = "KO"; }
  else if (bHP <= 0 && oHP > 0) { resultText = `${op.name} gagne par KO !`; winner = "opponent"; method = "KO"; }
  else {
    if (bPoints > oPoints) { winner = "boxer"; resultText = `${b.name} gagne à la décision (${bPoints}-${oPoints}).`; }
    else if (oPoints > bPoints) { winner = "opponent"; resultText = `${op.name} gagne à la décision (${oPoints}-${bPoints}).`; }
    else { resultText = `Match nul (${bPoints}-${oPoints}).`; method = "Draw"; }
  }
  document.querySelector("#fightResult").textContent = resultText;

  applyFightOutcome({ winner, method, purse, bPoints, oPoints, bKD, oKD });

  document.querySelector("#startFightBtn").disabled = true;
  state.opponent = null;
  renderSummary();
  saveGame();
}

function hpFromStats(x) {
  const base = 60 + (x.stats.stamina*0.2 + x.stats.chin*0.3 + x.stats.defense*0.2);
  return Math.round(base);
}
function simulateRound(b, o, bHP, oHP, r, rounds) {
  const fatigueFactor = (rounds <= 6 ? 0.98 : 0.97);
  const bf = Math.pow(fatigueFactor, r-1) * (1 + (b.stats.stamina - 55)/300);
  const of = Math.pow(fatigueFactor, r-1) * (1 + (o.stats.stamina - 55)/300);

  const bAtk = sample(b.stats.power, b.stats.speed, b.stats.heart, ofBoost(state.coachBoost));
  const oAtk = sample(o.stats.power, o.stats.speed, o.stats.heart, 1);

  const bDef = defSample(b.stats.defense, b.stats.chin, bf);
  const oDef = defSample(o.stats.defense, o.stats.chin, of);

  let bDamage = Math.max(0, bAtk - oDef) * (0.6 + Math.random()*0.6);
  let oDamage = Math.max(0, oAtk - bDef) * (0.6 + Math.random()*0.6);

  if (state.boxer.style === "Puncheur") bDamage *= 1.05;
  if (state.boxer.style === "Technicien") oDamage *= 0.97;
  if (state.boxer.style === "Contreur") { bDamage *= 0.98; oDamage *= 0.98; }
  if (state.boxer.style === "Brawler") { bDamage *= 1.03; oDamage *= 1.03; }

  oHP -= Math.round(bDamage);
  bHP -= Math.round(oDamage);

  const bKDchance = kdChance(oDamage, b.stats.chin);
  const oKDchance = kdChance(bDamage, o.stats.chin);
  const bKnockdown = Math.random() < bKDchance;
  const oKnockdown = Math.random() < oKDchance;
  if (bKnockdown) bHP -= 10;
  if (oKnockdown) oHP -= 10;

  let bScore = 10, oScore = 9;
  if (bDamage > oDamage + 5) { bScore = 10; oScore = 9; }
  else if (oDamage > bDamage + 5) { bScore = 9; oScore = 10; }
  else { bScore = 10; oScore = 10; }

  if (bKnockdown && !oKnockdown) { bScore = Math.max(7, bScore-1); oScore = Math.min(10, oScore+1); }
  if (oKnockdown && !bKnockdown) { oScore = Math.max(7, oScore-1); bScore = Math.min(10, bScore+1); }

  const text = [
    `Échanges soutenus. ${oKnockdown ? "Adversaire au tapis ! " : ""}${bKnockdown ? "Vous allez au tapis ! " : ""}`,
    `Dégâts infligés: Vous ${Math.round(bDamage)} / Lui ${Math.round(oDamage)}.`,
    `Score: Vous ${bScore} - Lui ${oScore}.`,
  ].join(" ");

  const ended = (oHP <= 0 || bHP <= 0);
  return { bHP, oHP, bScore, oScore, bKnockdown, oKnockdown, text, ended };
}
function sample(power, speed, heart, boost=1) {
  const base = power*0.52 + speed*0.32 + heart*0.16;
  const rand = (Math.random()*0.8 + 0.6);
  return base * rand * boost;
}
function defSample(defense, chin, factor) {
  const base = defense*0.6 + chin*0.4;
  return base * (0.8 + Math.random()*0.5) * factor;
}
function ofBoost(boost) { return 1 + (boost>0 ? 0.08 : 0); }
function kdChance(dmg, chin) {
  const base = Math.max(0, (dmg - 12) / 50);
  const chinMod = Math.max(0.02, (80 - chin) / 400);
  return Math.min(0.45, base * chinMod);
}
function pushFightLog(text) {
  const div = document.createElement("div");
  div.className = "line";
  div.textContent = text;
  document.querySelector("#fightLog").appendChild(div);
  document.querySelector("#fightLog").scrollTop = document.querySelector("#fightLog").scrollHeight;
}

// ---------- Sponsors : Génération d'offres ----------
function tierFor(fans, rating) {
  if (fans >= 6000 && rating >= 1500) return "international";
  if (fans >= 2000 || rating >= 1450) return "national";
  if (fans >= 600 || rating >= 1350) return "regional";
  return "local";
}
function randomFrom(arr) { return arr[Math.floor(Math.random()*arr.length)]; }

function genOfferFor(boxer) {
  const t = tierFor(boxer.fans, boxer.rating);

  const base = {
    local:        { sign: [300, 800],   fight: [300, 600],   win: [100, 250],  ko: [80, 200],   fights: [2, 3],   minWR: 0.2,  bonusEnd: [150, 300],  buyout: [400, 800] },
    regional:     { sign: [800, 1500],  fight: [600, 1200],  win: [250, 400],  ko: [150, 300],  fights: [3, 4],   minWR: 0.35, bonusEnd: [300, 600],  buyout: [700, 1200] },
    national:     { sign: [1500, 3500], fight: [1200, 2500], win: [400, 700],  ko: [250, 500],  fights: [4, 5],   minWR: 0.5,  bonusEnd: [700, 1500], buyout: [1200, 2500] },
    international:{ sign: [4000, 9000], fight: [2500, 6000], win: [700, 1600], ko: [500, 1200], fights: [5, 6],   minWR: 0.6,  bonusEnd: [1500, 4000],buyout: [3000, 7000] },
  }[t];

  const randRange = ([min,max]) => Math.round(min + Math.random()*(max-min));
  const durationFights = randRange(base.fights);
  const brand = randomFrom(SPONSOR_BRANDS[t]);

  return {
    brand,
    tier: t,
    durationFights,
    remainingFights: durationFights,
    signingBonus: randRange(base.sign),
    perFightPay: randRange(base.fight),
    winBonus: randRange(base.win),
    koBonus: randRange(base.ko),
    minWinRate: base.minWR,
    completionBonus: randRange(base.bonusEnd),
    buyoutCost: randRange(base.buyout),
    exclusivity: true,
    progress: { fights: 0, wins: 0, kos: 0 },
  };
}

function refreshSponsorOffers() {
  if (!state.boxer) return;
  const offers = [];
  const seen = new Set();
  while (offers.length < 3) {
    const off = genOfferFor(state.boxer);
    const key = `${off.tier}-${off.brand}`;
    if (seen.has(key)) continue;
    seen.add(key);
    offers.push(off);
  }
  state.sponsorOffers = offers;
  renderSponsors();
  saveGame();
}

// ---------- Sponsors : Rendu & Actions ----------
function renderSponsors() {
  const box = document.querySelector("#activeContractBox");
  const btnCancel = document.querySelector("#cancelContractBtn");
  if (!box) return;

  if (!state.activeContract) {
    box.innerHTML = `<p>Aucun contrat en cours.</p>
      <p class="contract-meta">Signez un contrat pour recevoir une prime à la signature, un paiement par combat et des bonus selon les performances.</p>`;
    if (btnCancel) btnCancel.disabled = true;
  } else {
    const c = state.activeContract;
    const wr = c.progress.fights ? (c.progress.wins / c.progress.fights) : 0;
    box.innerHTML = `
      <div class="tile">
        <h4>${c.brand} <span class="badge tier-${c.tier}">${c.tier[0].toUpperCase()+c.tier.slice(1)}</span></h4>
        <div class="contract-grid">
          <div><strong>Durée</strong><br/>${c.remainingFights}/${c.durationFights} combats restants</div>
          <div><strong>Paie / combat</strong><br/>${money(c.perFightPay)} + Victoire ${money(c.winBonus)} + KO ${money(c.koBonus)}</div>
          <div><strong>Prime fin de contrat</strong><br/>${money(c.completionBonus)} (si WR ≥ ${(c.minWinRate*100)|0}%)</div>
          <div><strong>Buyout</strong><br/>${money(c.buyoutCost)}</div>
        </div>
        <p class="contract-meta">Progression: ${c.progress.wins}V / ${c.progress.fights}C • KOs: ${c.progress.kos} • Winrate: ${(wr*100).toFixed(0)}%</p>
      </div>
    `;
    if (btnCancel) btnCancel.disabled = false;
  }

  const list = document.querySelector("#offersList");
  if (list) {
    list.innerHTML = "";
    if (!state.sponsorOffers.length) {
      list.innerHTML = `<div class="offer">Aucune offre pour l'instant. Cliquez sur “Rafraîchir les offres”.</div>`;
    } else {
      state.sponsorOffers.forEach((o, i) => {
        const el = document.createElement("div");
        el.className = "offer";
        el.innerHTML = `
          <h4>${o.brand} <span class="badge tier-${o.tier}">${o.tier[0].toUpperCase()+o.tier.slice(1)}</span></h4>
          <p class="contract-meta">Exclusif • ${o.durationFights} combat(s) • WR min ${(o.minWinRate*100)|0}%</p>
          <div class="contract-grid">
            <div><strong>Signature</strong><br/>${money(o.signingBonus)}</div>
            <div><strong>Par combat</strong><br/>${money(o.perFightPay)}</div>
            <div><strong>Bonus victoire</strong><br/>${money(o.winBonus)}</div>
            <div><strong>Bonus KO</strong><br/>${money(o.koBonus)}</div>
            <div><strong>Prime fin</strong><br/>${money(o.completionBonus)}</div>
            <div><strong>Buyout</strong><br/>${money(o.buyoutCost)}</div>
          </div>
          <div class="actions">
            <button class="primary" data-sign="${i}" ${state.activeContract ? "disabled" : ""}>Signer</button>
          </div>
        `;
        list.appendChild(el);
      });
    }
  }
}

function signContract(index) {
  if (!state.boxer) return;
  if (state.activeContract) { alert("Vous avez déjà un contrat actif (exclusivité)."); return; }
  const offer = state.sponsorOffers[index];
  if (!offer) return;

  state.activeContract = JSON.parse(JSON.stringify(offer));
  state.boxer.money += offer.signingBonus;
  logCareer(`Contrat signé avec ${offer.brand} (${offer.tier}). Prime de signature ${money(offer.signingBonus)}.`);
  state.sponsorOffers = state.sponsorOffers.filter((_, i) => i !== index);

  renderSummary();
  renderSponsors();
  saveGame();
}

function cancelContract() {
  const c = state.activeContract; if (!c) return;
  if (!confirm(`Résilier le contrat avec ${c.brand} contre un buyout de ${money(c.buyoutCost)} ?`)) return;
  if (state.boxer.money < c.buyoutCost) { alert("Pas assez d'argent pour payer le buyout."); return; }

  state.boxer.money -= c.buyoutCost;
  logCareer(`Contrat ${c.brand} résilié. Buyout payé: ${money(c.buyoutCost)}.`);
  state.activeContract = null;
  renderSummary();
  renderSponsors();
  saveGame();
}

// ---------- Sponsors : Payout & progression ----------
function sponsorPayoutAfterFight({ winner, method }) {
  const b = state.boxer;
  const c = state.activeContract;
  if (!b || !c) return;

  let paid = c.perFightPay;
  const isWin = (winner === "boxer");
  const isKO = (method === "KO" && isWin);
  if (isWin) paid += c.winBonus;
  if (isKO) paid += c.koBonus;

  b.money += paid;

  c.progress.fights += 1;
  if (isWin) c.progress.wins += 1;
  if (isKO) c.progress.kos += 1;
  c.remainingFights = Math.max(0, c.remainingFights - 1);

  logCareer(`Sponsor ${c.brand} paie ${money(paid)} (${money(c.perFightPay)} + ${isWin?`Victoire ${money(c.winBonus)}`:"0"} + ${isKO?`KO ${money(c.koBonus)}`:"0"}).`);

  if (c.remainingFights === 0) {
    const wr = c.progress.fights ? c.progress.wins / c.progress.fights : 0;
    if (wr >= c.minWinRate) {
      b.money += c.completionBonus;
      logCareer(`Contrat ${c.brand} terminé ✅ Bonus de fin: ${money(c.completionBonus)} (WR ${(wr*100).toFixed(0)}%).`);
    } else {
      const penalty = Math.min(c.buyoutCost, 2000);
      b.money = Math.max(0, b.money - penalty);
      logCareer(`Contrat ${c.brand} terminé ❌ Objectif non atteint (WR ${(wr*100).toFixed(0)}%). Pénalité ${money(penalty)}.`);
    }
    state.activeContract = null;
    refreshSponsorOffers();
  }

  renderSummary();
  renderSponsors();
}

function applyFightOutcome({ winner, method, purse, bPoints, oPoints, bKD, oKD }) {
  const b = state.boxer; const op = state.opponent;
  if (!b || !op) return;

  b.money += Math.round(purse);

  const fatigue = 25 + Math.floor(Math.random()*10);
  b.energy = Math.max(0, b.energy - fatigue);
  const dmg = Math.max(0, Math.round((oPoints - bPoints)/2) + bKD*5 - oKD*3);
  b.health = Math.max(10, b.health - Math.max(0, dmg));

  if (winner === "boxer") {
    b.record.w++; if (method === "KO") b.record.ko++;
    const delta = eloDelta(b.rating, op.rating, 1);
    b.rating += delta;
    b.fans += 150 + Math.floor(Math.random()*150);
    logCareer(`Victoire (${method}). Gains combat: ${money(purse)}. +${Math.round(delta)} Elo.`);
  } else if (winner === "opponent") {
    b.record.l++;
    const delta = eloDelta(b.rating, op.rating, 0);
    b.rating += delta;
    b.fans = Math.max(0, b.fans - (50 + Math.floor(Math.random()*60)));
    logCareer(`Défaite (${method}). Gains combat: ${money(purse)}. ${Math.round(delta)} Elo.`);
  } else {
    b.record.d++;
    const delta = eloDelta(b.rating, op.rating, 0.5);
    b.rating += delta;
    b.fans += 20;
    logCareer(`Match nul. Gains combat: ${money(purse)}. ${Math.round(delta)} Elo.`);
  }

  if (state.activeContract) sponsorPayoutAfterFight({ winner, method });

  if (state.coachBoost > 0) state.coachBoost--;

  if ((bPoints + oPoints) > 100) b.age += Math.random() < 0.25 ? 1 : 0;

  checkBelts();

  if (b.record.w >= 25 && b.rating > 1700) {
    if (!state.hof.some(h => h.name === b.name)) {
      state.hof.push({ name: b.name, w: b.record.w, ko: b.record.ko, rating: Math.round(b.rating) });
      logCareer("Félicitations ! Ajouté au Hall of Fame.");
    }
  }
}

function eloDelta(rA, rB, score) {
  const K = 24;
  const EA = 1 / (1 + Math.pow(10, (rB - rA)/400));
  return K * (score - EA);
}
function checkBelts() {
  const b = state.boxer; if (!b) return;
  const belts = [
    { name: "Titre National", thresh: 1400 },
    { name: "Titre Intercontinental", thresh: 1550 },
    { name: "Titre Mondial", thresh: 1700 },
  ];
  belts.forEach(bt => {
    if (b.rating >= bt.thresh && !b.belts.includes(bt.name)) {
      b.belts.push(bt.name);
      logCareer(`Vous décrochez le ${bt.name} !`);
    }
  });
}

// ---------- Classements ----------
function renderRanking() {
  const list = document.querySelector("#rankingList"); if (!list) return;
  list.innerHTML = "";
  const all = [...state.ranking];
  if (state.boxer) {
    all.push({ name: state.boxer.name, rating: state.boxer.rating, stats: state.boxer.stats, record: state.boxer.record, weightClass: state.boxer.weightClass });
  }
  const top = all.sort((a,b)=>b.rating-a.rating).slice(0, 15);
  top.forEach((p, i) => {
    const li = document.createElement("li");
    const me = state.boxer && p.name === state.boxer.name;
    li.innerHTML = `<strong>${i+1}.</strong> ${p.name}${me ? " (vous)" : ""} — Elo ${Math.round(p.rating)} — Bilan ${p.record.w}-${p.record.l}-${p.record.d}`;
    list.appendChild(li);
  });
}
function renderHOF() {
  const list = document.querySelector("#hofList"); if (!list) return;
  list.innerHTML = "";
  if (!state.hof.length) {
    list.innerHTML = `<li>Personne encore au Hall of Fame. Continuez à gagner !</li>`;
    return;
  }
  state.hof
    .sort((a,b)=> b.rating - a.rating)
    .forEach(h => {
      const li = document.createElement("li");
      li.textContent = `${h.name} — ${h.w} victoires (${h.ko} KO) — Elo ${h.rating}`;
      list.appendChild(li);
    });
}

// ---------- Sauvegarde ----------
const SAVE_KEY = "boxing-career-save-v2-sponsors";
function saveGame() {
  const data = {
    boxer: state.boxer,
    ranking: state.ranking,
    hof: state.hof,
    coachBoost: state.coachBoost,
    sponsorOffers: state.sponsorOffers,
    activeContract: state.activeContract
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}
function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return alert("Aucune sauvegarde trouvée.");
  try {
    const data = JSON.parse(raw);
    state.boxer = data.boxer || null;
    state.ranking = data.ranking || [];
    state.hof = data.hof || [];
    state.coachBoost = data.coachBoost || 0;
    state.sponsorOffers = data.sponsorOffers || [];
    state.activeContract = data.activeContract || null;
    if (!state.boxer) throw new Error("Données invalides");
    logCareer("Sauvegarde chargée.");
    switchTo("carriere");
    renderSummary();
  } catch (e) {
    alert("Impossible de charger la sauvegarde.");
  }
}
function resetGame() {
  if (!confirm("Réinitialiser la carrière ?")) return;
  localStorage.removeItem(SAVE_KEY);
  state.boxer = null;
  state.ranking = [];
  state.hof = [];
  state.opponent = null;
  state.coachBoost = 0;
  state.sponsorOffers = [];
  state.activeContract = null;
  location.reload();
}

// ---------- Helpers ----------
function switchTo(tabId) {
  const btn = document.querySelector(`.tab[data-tab="${tabId}"]`);
  if (btn) btn.click();
}
function bindUI() {
  document.querySelector("#createForm")?.addEventListener("submit", onCreateSubmit);
  document.querySelector("#loadBtn")?.addEventListener("click", loadGame);
  document.querySelector("#saveBtn")?.addEventListener("click", saveGame);
  document.querySelector("#resetBtn")?.addEventListener("click", resetGame);

  document.querySelectorAll("#entrainement [data-train]").forEach(b => b.addEventListener("click", () => train(b.dataset.train)));
  document.querySelector("#restBtn")?.addEventListener("click", rest);
  document.querySelector("#coachBtn")?.addEventListener("click", hireCoach);

  document.querySelector("#genOpponentBtn")?.addEventListener("click", proposeOpponent);
  document.querySelector("#startFightBtn")?.addEventListener("click", startFight);

  document.querySelector("#refreshOffersBtn")?.addEventListener("click", refreshSponsorOffers);
  document.querySelector("#cancelContractBtn")?.addEventListener("click", cancelContract);
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sign]");
    if (btn) {
      const idx = parseInt(btn.getAttribute("data-sign"), 10);
      signContract(idx);
    }
  });

  document.querySelector("#year").textContent = new Date().getFullYear().toString();
}

// ---------- Init ----------
setupTabs();
bindUI();
