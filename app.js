/**
 * FSE 100 Team 4 — Project 4: AUT Smart Phone-Charging Locker
 * Application Controller, UI Renderer, Web Audio Tamper Alert, & EXP-6 Local Persistence
 */

import {
  CONSTANTS,
  LockerController,
  formatMMSS,
  formatStopwatch
} from './fsm.js';
import { LockerDigitalTwin3D } from './scene3d.js';

const STORAGE_KEY_TRIALS = 'aut_team4_p4_exp6_trials_v1';

// ---------------------------------------------------------------------------
// DETERMINISTIC INLINE SVG QR GENERATOR (Zero Dependencies)
// ---------------------------------------------------------------------------
function generateSvgQr(seedStr, accentColor) {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells = [];
  const isFinder = (r, c) => {
    const inTL = r < 7 && c < 7;
    const inTR = r < 7 && c >= size - 7;
    const inBL = r >= size - 7 && c < 7;
    if (!inTL && !inTR && !inBL) return null;
    const lr = inBL ? r - (size - 7) : r;
    const lc = inTR ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const f = isFinder(r, c);
      let dark = false;
      if (f !== null) dark = f;
      else if (r === 7 || c === 7) dark = false;
      else if (r === 6 || c === 6) dark = (r + c) % 2 === 0;
      else {
        hash ^= r * 31 + c * 17;
        hash = Math.imul(hash, 16777619);
        dark = (hash >>> 0) % 100 < 47;
      }
      if (dark) {
        const fill = f === true ? accentColor : '#13294b';
        cells.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="${fill}" />`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${size + 2} ${size + 2}" width="92" height="92" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${size + 2}" height="${size + 2}" fill="#ffffff" />${cells.join('')}</svg>`;
}

// ---------------------------------------------------------------------------
// OPTIONAL WEB AUDIO TAMPER ALERT BEEPER (Respects Mute Switch)
// ---------------------------------------------------------------------------
let audioCtx = null;
function playTamperBeep(muted) {
  if (muted) return;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    const now = audioCtx.currentTime;
    for (let i = 0; i < 3; i += 1) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1480, now + i * 0.16);
      gain.gain.setValueAtTime(0.05, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.11);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.12);
    }
  } catch {
    // Headless or audio-restricted environments safely ignore beep
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// BOOTSTRAP CONTROLLER + 3D DIGITAL TWIN
// ---------------------------------------------------------------------------
const controller = new LockerController();

// Restore saved EXP-6 trials from localStorage (starts strictly at 0 if none saved!)
try {
  const saved = localStorage.getItem(STORAGE_KEY_TRIALS);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed) && parsed.length > 0) {
      controller.loadUsabilityTrials(parsed);
    }
  }
} catch {
  // Ignore storage restrictions
}

function persistUsabilityTrials() {
  try {
    localStorage.setItem(STORAGE_KEY_TRIALS, JSON.stringify(controller.state.usabilityTrials));
  } catch {
    // Ignore storage restrictions
  }
}

// Seed realistic campus bays for immediate visual interest (ZERO fake EXP-6 trials!)
controller.seedShowcaseState('default');

const canvasHost = document.getElementById('three-canvas-host');
let twin3d = null;
try {
  twin3d = new LockerDigitalTwin3D(canvasHost, {
    onBayClick: bayId => controller.selectBayFromScene(bayId)
  });
} catch (err) {
  console.error('Three.js initialization error:', err);
  canvasHost.innerHTML = `<div style="padding:24px;color:#991b1b;font-weight:600;">WebGL viewport unavailable: ${escapeHtml(err.message)}</div>`;
}

// Draft form inputs for EXP-6 tab (preserved cleanly across re-renders)
const uiDraft = {
  participantId: '',
  bayMode: 'USB-C'
};

// ---------------------------------------------------------------------------
// RENDER FUNCTIONS
// ---------------------------------------------------------------------------
function renderTopbar(state) {
  const pwr = controller.getPowerSummary();
  const pack = controller.getUpsPack();
  const therm = controller.getThermalProfile();

  const busEl = document.getElementById('tele-bus');
  const busChip = document.getElementById('chip-bus');
  if (state.gridOutage) {
    busEl.textContent = '0.0 W (AC Outage)';
    busEl.className = 'metric-value warn tabular';
    busChip.className = 'metric-chip warn';
  } else {
    busEl.textContent = `${pwr.totalAcW.toFixed(1)} W / ${pwr.acAmps.toFixed(2)} A`;
    busEl.className = 'metric-value tabular';
    busChip.className = 'metric-chip';
  }

  document.getElementById('tele-bays').textContent = `${pwr.occupiedCount} / ${pwr.totalBays} (${pwr.freeCount} free)`;

  const upsEl = document.getElementById('tele-ups');
  const upsChip = document.getElementById('chip-ups');
  const shortPack = state.upsPackId === 'ec_p4_01_9ah' ? '9Ah' : '7Ah';
  if (state.gridOutage) {
    const hrs = ((pack.runtimeH * state.upsPercent) / 100).toFixed(2);
    upsEl.textContent = `${shortPack} ${state.upsPercent.toFixed(0)}% (${hrs} h)`;
    upsEl.className = `metric-value ${pack.status === 'ROBUST' ? 'warn' : 'danger'} tabular`;
    upsChip.className = `metric-chip ${pack.status === 'ROBUST' ? 'warn' : 'danger'}`;
  } else {
    upsEl.textContent = `${shortPack} ${state.upsPercent.toFixed(0)}% Mains OK`;
    upsEl.className = 'metric-value ok tabular';
    upsChip.className = 'metric-chip';
  }

  const thermEl = document.getElementById('tele-therm');
  const thermChip = document.getElementById('chip-therm');
  const tag = therm.severity === 'danger' ? 'PLA Softens / PETG OK' : (therm.severity === 'warn' ? 'Caution' : 'PETG Safe');
  thermEl.textContent = `${therm.qiPeakPhoneC.toFixed(1)}°C (${tag})`;
  thermEl.className = `metric-value ${therm.severity === 'danger' ? 'danger' : (therm.severity === 'warn' ? 'warn' : 'ok')} tabular`;
  thermChip.className = `metric-chip ${therm.severity === 'danger' ? 'danger' : (therm.severity === 'warn' ? 'warn' : '')}`;

  document.getElementById('btn-speed-1x').classList.toggle('active', state.simSpeed === 1);
  document.getElementById('btn-speed-60x').classList.toggle('active', state.simSpeed === 60);
  document.getElementById('btn-mute').textContent = state.audioMuted ? 'Sound Muted' : 'Sound On';
}

function renderViewportChrome(state) {
  document.querySelectorAll('[data-hw-mode]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.hwMode === state.hardwareMode);
  });

  const subbar = document.getElementById('viewport-subbar');
  if (state.hardwareMode === 'v3') {
    const ada = controller.getAdaStatus();
    subbar.innerHTML = `
      <button class="pill-toggle ${state.adaPedestalOn ? 'active-green' : 'active-danger'}" data-action="toggle-pedestal">
        +200 mm ADA Pedestal: ${state.adaPedestalOn ? 'ON (450–1042 mm Pass)' : 'OFF (250 mm Violation)'}
      </button>
      <button class="pill-toggle ${state.showAdaOverlay ? 'active-blue' : ''}" data-action="toggle-ada-overlay">
        ADA Reach Band (380–1220 mm): ${state.showAdaOverlay ? 'Shown' : 'Hidden'}
      </button>
    `;
    const hud = document.getElementById('stage-hud');
    hud.className = `hud-card ${ada.pass ? '' : 'danger'}`;
    document.getElementById('stage-hud-title').textContent = `Compact v3 Pilot (10C+2W) — ${ada.label}`;
    document.getElementById('stage-hud-sub').textContent = `${ada.detail} Click any locker door to select or inspect.`;
  } else if (state.hardwareMode === 'v2') {
    subbar.innerHTML = `
      <button class="pill-toggle ${state.showAdaOverlay ? 'active-blue' : ''}" data-action="toggle-ada-overlay">
        ADA Reach Band (380–1220 mm): ${state.showAdaOverlay ? 'Shown' : 'Hidden'}
      </button>
      <span class="pill-toggle active-green" style="cursor:default;">Integrated 400 mm Plinth (414–1206 mm Pass)</span>
    `;
    const hud = document.getElementById('stage-hud');
    hud.className = 'hud-card';
    document.getElementById('stage-hud-title').textContent = 'Master v2 Scale-Up (12C+4W) — 100% ADA Pass (414–1206 mm)';
    document.getElementById('stage-hud-sub').textContent = '0.86 × 1.52 × 0.34 m steel chassis, 10.1" live screen, top 120 mm exhaust fan (use Rear Service preset).';
  } else {
    const cutBay = controller.getBay(state.cutawayBayId) || state.bays[0];
    const therm = controller.getThermalProfile();
    subbar.innerHTML = `
      <button class="pill-toggle ${state.cutawayMode === 'C' ? 'active-blue' : ''}" data-action="cutaway-type" data-val="C">
        Wired USB-C (280 mm U-Loop)
      </button>
      <button class="pill-toggle ${state.cutawayMode === 'W' ? 'active-teal' : ''}" data-action="cutaway-type" data-val="W">
        Wireless Qi (Ø72 mm Copper Coil + 9-Fin Heatsink)
      </button>
      <button class="pill-toggle" data-action="cutaway-toggle-door">
        ${cutBay && cutBay.doorOpen ? 'Close &amp; Latch Door' : 'Pulse Solenoid &amp; Pop Door'}
      </button>
      <button class="pill-toggle ${state.overrideRodActive ? 'active-danger' : ''}" data-action="cutaway-override">
        ${state.overrideRodActive ? 'Reset Ø6 mm Rod' : 'Pull Ø6 mm Override Rod'}
      </button>
    `;
    const hud = document.getElementById('stage-hud');
    hud.className = `hud-card ${!state.fanOn && state.ambientC === 32 ? 'danger' : ''}`;
    document.getElementById('stage-hud-title').textContent = `1:1 Single Bay Cutaway (220 × 250 × 84 mm, 4.62 L) — Mirroring Bay ${cutBay?.id || '1W'}`;
    document.getElementById('stage-hud-sub').textContent = `5° tray + 45 mm U-cutout | 12V brass solenoid + P12 plunger | 80 mm fan ${state.fanOn && !state.gridOutage ? 'SPINNING' : 'STOPPED'} (${therm.qiPeakPhoneC.toFixed(1)}°C modeled Qi peak).`;
  }
}

function renderTrialBanner(state) {
  const host = document.getElementById('trial-banner-host');
  const t = state.activeTrial;
  if (!t || t.phase === 'COMPLETE_FORM') {
    host.innerHTML = '';
    return;
  }
  const elapsed = (Date.now() - t.phaseStartMs) / 1000;
  const stepMsg = t.phase === 'DEPOSIT'
    ? 'Step 1: Deposit phone (stopwatch running)'
    : `Deposit ${t.depositSec.toFixed(1)} s recorded — Step 2: Retrieve phone from Bay ${t.bayId}`;

  host.innerHTML = `
    <div class="trial-banner">
      <div class="trial-banner-left">
        <div class="trial-banner-title">EXP-6 Trial ${escapeHtml(t.participantId)} (${t.bayMode}) &mdash; Errors: ${t.errors}</div>
        <div class="trial-banner-sub">${stepMsg}</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="trial-clock tabular" id="live-trial-clock">${formatStopwatch(elapsed)}</span>
        <button class="table-mini-btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.35);" data-action="cancel-trial">Cancel</button>
      </div>
    </div>
  `;
}

function renderConsoleAlerts(state) {
  const host = document.getElementById('console-alert-host');
  const alerts = [];
  if (state.tamperActive) {
    alerts.push(`
      <div class="console-alert danger">
        <span>R9 Tamper Alert on Bay ${state.tamperBayId} (${state.tamperLatencyMs} ms reed detect, 0.0 W cutoff)</span>
        <button class="table-mini-btn" data-action="goto-lab">Clear in Lab</button>
      </div>
    `);
  }
  if (state.gridOutage) {
    const pack = controller.getUpsPack();
    alerts.push(`
      <div class="console-alert warn">
        <span>AC Mains Outage — ${pack.name} active (${pack.runtimeH} h nom., charging 0.0 W, PIN retrieval live)</span>
        <button class="table-mini-btn" data-action="toggle-outage">Restore AC</button>
      </div>
    `);
  }
  host.innerHTML = alerts.join('');
}

// ---------------------------------------------------------------------------
// TAB 1: STUDENT KIOSK
// ---------------------------------------------------------------------------
function renderKioskTab(state) {
  const subTabs = `
    <div class="sub-tabs">
      <button class="sub-tab ${state.kioskSubMode === 'deposit' ? 'active' : ''}" data-action="kiosk-sub" data-val="deposit">Deposit Phone</button>
      <button class="sub-tab ${state.kioskSubMode === 'retrieve' ? 'active' : ''}" data-action="kiosk-sub" data-val="retrieve">Retrieve Phone</button>
    </div>
  `;
  return subTabs + (state.kioskSubMode === 'deposit' ? renderDepositFlow(state) : renderRetrieveFlow(state));
}

function renderDepositFlow(state) {
  const freeC = state.bays.filter(b => b.type === 'C' && b.status === 'FREE');
  const freeW = state.bays.filter(b => b.type === 'W' && b.status === 'FREE');
  const step = state.depositStep;

  const stepper = `
    <div class="stepper">
      <div class="step-item ${step === 1 ? 'active' : (step > 1 ? 'done' : '')}">1. Type</div>
      <div class="step-item ${step === 2 ? 'active' : (step > 2 ? 'done' : '')}">2. Bay</div>
      <div class="step-item ${step === 3 ? 'active' : (step > 3 ? 'done' : '')}">3. Pay</div>
      <div class="step-item ${step >= 4 ? (step === 6 ? 'done' : 'active') : ''}">4. PIN &amp; Load</div>
    </div>
  `;

  const fb = state.depositFeedback
    ? `<div class="callout ${state.depositFeedback.type === 'error' ? 'danger' : 'info'}">${escapeHtml(state.depositFeedback.text)}</div>`
    : '';

  if (step === 1) {
    return `
      ${stepper}
      ${fb}
      <div class="panel-block">
        <div class="block-head">
          <span class="block-title">Choose charging compartment type</span>
          <span class="badge cobalt">R2 / R3</span>
        </div>
        <div class="choice-grid">
          <button class="choice-card ${state.selectedType === 'C' ? 'selected-c' : ''}" data-action="select-type" data-val="C">
            <div class="choice-card-top">
              <span>USB-C PD Wired</span>
              <span class="badge free tabular">${freeC.length} free</span>
            </div>
            <div class="choice-card-desc">
              Up to 20–30 W power-only cable (no data lines). 86.4% wall-to-port efficiency. Est. ~51.5% gain in 30 min on 4,500 mAh phone.
            </div>
          </button>
          <button class="choice-card ${state.selectedType === 'W' ? 'selected-w' : ''}" data-action="select-type" data-val="W">
            <div class="choice-card-top">
              <span>Qi Wireless Pad</span>
              <span class="badge teal tabular">${freeW.length} free</span>
            </div>
            <div class="choice-card-desc">
              10 W aligned Qi charging (Ø72 mm coil, fan cooled). 66.0% aligned efficiency. Ideal for cable-free top-up.
            </div>
          </button>
        </div>
        <div class="callout warn">
          Charging expectation notice (V-03): Actual % gain depends on battery capacity, starting SoC, and CC/CV taper — not a guaranteed 0–100% full charge.
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" data-action="deposit-step" data-val="2">Continue to Bay Selection</button>
        </div>
      </div>
    `;
  }

  if (step === 2) {
    const bays = state.bays.filter(b => b.type === state.selectedType);
    const isWired = state.selectedType === 'C';
    return `
      ${stepper}
      ${fb}
      <div class="panel-block">
        <div class="block-head">
          <span class="block-title">Select available ${isWired ? 'USB-C PD' : 'Qi Wireless'} bay</span>
          <span class="badge ${isWired ? 'cobalt' : 'teal'}">Or click 3D door</span>
        </div>
        <div class="bay-picker-grid">
          ${bays.map(b => `
            <button
              class="bay-pick ${b.status === 'FREE' ? 'free' : ''} ${state.selectedBayId === b.id ? 'selected' : ''}"
              ${b.status !== 'FREE' ? 'disabled' : ''}
              data-action="pick-bay"
              data-val="${b.id}"
            >
              <span class="bay-pick-id">${b.id}</span>
              <span class="bay-pick-sub">${b.status === 'FREE' ? 'Free' : b.status.replace('_', ' ')}</span>
            </button>
          `).join('')}
        </div>
        <div class="callout info">
          Selected: <strong>Bay ${state.selectedBayId || 'None'}</strong> (${isWired ? 'USB-C PD 20–30 W, captive 280 mm U-loop' : 'Qi 10 W aligned pad, active exhaust fan'}).
        </div>
        <div class="btn-row">
          <button class="btn btn-ghost" style="flex:0.45;" data-action="deposit-step" data-val="1">Back</button>
          <button class="btn btn-primary" data-action="deposit-step" data-val="3">Proceed to Payment</button>
        </div>
      </div>
    `;
  }

  if (step === 3) {
    const pObj = CONSTANTS.PRICING[state.pricingMode];
    const bay = controller.getBay(state.selectedBayId);
    const qrColor = state.payMethod === 'Payme QR' ? '#0d8a7b' : '#1d63dc';
    const qrSvg = generateSvgQr(`${state.draftReceiptId}-${state.selectedBayId}-${pObj.amount}-${state.payMethod}`, qrColor);
    return `
      ${stepper}
      ${fb}
      <div class="panel-block">
        <div class="sim-notice">[SIMULATED — NO REAL TRANSACTION] R7 Payment Prototype</div>

        <div class="tariff-grid">
          <button class="tariff-btn ${state.pricingMode === 'benchmark' ? 'active' : ''}" data-action="set-pricing" data-val="benchmark">
            <div class="tariff-price tabular">5,000 UZS / 30 min</div>
            <div class="tariff-note">Survey Benchmark (84.35% WTP pass)</div>
          </button>
          <button class="tariff-btn ${state.pricingMode === 'unvalidated' ? 'active' : ''}" data-action="set-pricing" data-val="unvalidated">
            <div class="tariff-price tabular">8,000 UZS / 30 min</div>
            <div class="tariff-note">Unvalidated Scenario (11.41% pass)</div>
          </button>
        </div>

        <div class="pay-method-row">
          ${['Payme QR', 'Uzum QR', 'NFC Card'].map(m => `
            <button class="pay-method-btn ${state.payMethod === m ? 'active' : ''}" data-action="set-pay-method" data-val="${m}">${m}</button>
          `).join('')}
        </div>

        <div class="qr-box">
          <div class="qr-frame">
            ${state.payMethod === 'NFC Card'
              ? '<div style="text-align:center;font-size:11px;font-weight:700;color:#13294b;padding:6px;">TAP NFC CARD<div style="font-size:9.5px;color:#475870;margin-top:4px;">HUMO / UZCARD / VISA</div></div>'
              : qrSvg
            }
          </div>
          <div class="kv-list">
            <div class="kv-row"><span class="kv-k">Method</span><span class="kv-v">${state.payMethod}</span></div>
            <div class="kv-row"><span class="kv-k">Receipt</span><span class="kv-v tabular">${state.draftReceiptId}</span></div>
            <div class="kv-row"><span class="kv-k">Bay</span><span class="kv-v">Bay ${state.selectedBayId} (${bay?.type === 'C' ? 'USB-C' : 'Qi'})</span></div>
            <div class="kv-row"><span class="kv-k">Tariff</span><span class="kv-v tabular">${pObj.amount.toLocaleString()} UZS</span></div>
          </div>
        </div>

        <div class="btn-row">
          <button class="btn btn-free" data-action="confirm-payment">Confirm Simulated Payment</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-ghost" style="flex:0.4;" data-action="deposit-step" data-val="2">Back</button>
          <button class="btn btn-danger" data-action="fail-payment">Test Payment Failure (Rollback)</button>
        </div>
      </div>
    `;
  }

  if (step === 4) {
    const slots = [0, 1, 2, 3].map(i => {
      const ch = state.pinInput[i];
      return `<div class="pin-slot ${ch ? 'filled' : ''}">${ch ? (state.pinShow ? ch : '•') : ''}</div>`;
    }).join('');
    return `
      ${stepper}
      ${fb}
      <div class="panel-block">
        <div class="block-head">
          <span class="block-title">${state.pinStage === 'enter' ? 'Set 4-digit compartment PIN' : 'Confirm your 4-digit PIN'}</span>
          <span class="badge cobalt">Bay ${state.selectedBayId}</span>
        </div>
        <div class="pin-slots">${slots}</div>
        <div class="keypad">
          ${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'DEL'].map(k => `
            <button class="key-btn ${k.length > 1 ? 'util' : ''}" data-action="deposit-key" data-val="${k}">${k}</button>
          `).join('')}
        </div>
        <div class="btn-row">
          <button class="btn btn-ghost" style="flex:0.38;" data-action="toggle-pin-show">${state.pinShow ? 'Hide' : 'Peek'}</button>
          <button class="btn btn-cobalt" data-action="submit-deposit-pin">
            ${state.pinStage === 'enter' ? 'Next: Confirm PIN' : 'Confirm PIN & Open Door'}
          </button>
        </div>
      </div>
    `;
  }

  if (step === 5) {
    const bay = controller.getBay(state.selectedBayId);
    return `
      ${stepper}
      <div class="panel-block">
        <div class="block-head">
          <span class="block-title">Door open — place phone inside Bay ${state.selectedBayId}</span>
          <span class="badge cobalt">Door 65° Open</span>
        </div>
        <div class="callout info">
          12V solenoid pulsed (250 ms) and P12 spring plunger popped <strong>Bay ${state.selectedBayId}</strong> open.
          ${bay?.type === 'C'
            ? 'Connect the captive USB-C power-only cable and rest phone on the 5° sloped tray.'
            : 'Center phone squarely over the Ø72 mm teal Qi alignment pad on the 5° tray.'}
        </div>
        <div class="btn-row">
          <button class="btn btn-free" data-action="insert-and-close">Insert Phone &amp; Close Door</button>
        </div>
      </div>
    `;
  }

  // Step 6: Charging Active Receipt
  const r = state.lastReceipt || {};
  const liveBay = controller.getBay(r.bayId);
  return `
    ${stepper}
    <div class="panel-block">
      <div class="callout ok">
        <strong>Bay ${r.bayId} locked and charging started.</strong> Fail-secure latch engaged, D-11 LED set to Red (Occupied).
      </div>
      <div class="kv-list">
        <div class="kv-row"><span class="kv-k">Receipt ID (keep for R8)</span><span class="kv-v tabular">${r.receiptId}</span></div>
        <div class="kv-row"><span class="kv-k">Live Power / Timer</span><span class="kv-v tabular">${liveBay ? `${liveBay.powerW.toFixed(1)} W / ${formatMMSS(liveBay.remainingSec)}` : '—'}</span></div>
        <div class="kv-row"><span class="kv-k">Simulated Tariff</span><span class="kv-v tabular">${(r.priceUzs || 5000).toLocaleString()} UZS (${r.payMethod})</span></div>
        <div class="kv-row"><span class="kv-k">PIN Security</span><span class="kv-v">Masked in logs (PIN: ****)</span></div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary" data-action="deposit-step" data-val="1">New Deposit</button>
        <button class="btn btn-ghost" data-action="kiosk-sub" data-val="retrieve">Go to Retrieve</button>
      </div>
    </div>
  `;
}

function renderRetrieveFlow(state) {
  const occupied = controller.getRetrievableBays();
  const openBay = state.retrieveOpenBayId ? controller.getBay(state.retrieveOpenBayId) : null;
  const bay = controller.getBay(state.retrieveBayId);

  const summaryHtml = state.retrieveReceiptSummary ? `
    <div class="callout ok">
      <strong>Bay ${state.retrieveReceiptSummary.bayId} closed and returned to Free.</strong>
      Receipt ${state.retrieveReceiptSummary.receiptId}: ${state.retrieveReceiptSummary.energyWh.toFixed(2)} Wh delivered (est. +${state.retrieveReceiptSummary.socGainPct}%).
      0.0 W cutoff verified before opening; 5° sloped tray presented phone with 0 N cable tension.
    </div>
  ` : '';

  if (openBay && openBay.status === 'AWAITING_RETRIEVAL') {
    return `
      ${summaryHtml}
      <div class="panel-block">
        <div class="block-head">
          <span class="block-title">Bay ${openBay.id} unlocked — retrieve phone</span>
          <span class="badge free">0.0 W Safe Open</span>
        </div>
        <div class="callout ok">
          Solenoid retracted (250 ms) and P12 spring-pop opened Bay ${openBay.id} to 65°. Lift phone cleanly from the 5° tray (45 mm U-cutout) and close the door.
        </div>
        <div class="btn-row">
          <button class="btn btn-free" data-action="take-and-close" data-val="${openBay.id}">Take Phone &amp; Close Door</button>
        </div>
      </div>
    `;
  }

  if (occupied.length === 0) {
    return `
      ${summaryHtml}
      <div class="panel-block">
        <div class="block-head">
          <span class="block-title">Retrieve phone</span>
          <span class="badge">R4 / R6</span>
        </div>
        <div class="callout info">No compartments are currently occupied. Start a deposit session first.</div>
        <button class="btn btn-primary" data-action="kiosk-sub" data-val="deposit">Go to Deposit Phone</button>
      </div>
    `;
  }

  const slots = [0, 1, 2, 3].map(i => {
    const ch = state.retrievePin[i];
    return `<div class="pin-slot ${ch ? 'filled' : ''}">${ch ? '•' : ''}</div>`;
  }).join('');

  const fb = state.retrieveFeedback
    ? `<div class="callout ${state.retrieveFeedback.type === 'error' ? 'danger' : 'info'}">${escapeHtml(state.retrieveFeedback.text)}</div>`
    : '';

  const showDemoHint = !state.activeTrial && bay && bay.pin;

  return `
    ${summaryHtml}
    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Enter PIN to retrieve phone</span>
        <span class="badge ${state.gridOutage ? 'expired' : 'teal'}">${state.gridOutage ? 'UPS Active' : '5-Try Guard'}</span>
      </div>

      <div>
        <label class="field-label" for="retrieve-bay-select">Occupied or expired bay</label>
        <select class="select" id="retrieve-bay-select" data-action="select-retrieve-bay">
          ${occupied.map(b => `
            <option value="${b.id}" ${bay && bay.id === b.id ? 'selected' : ''}>
              Bay ${b.id} (${b.type === 'C' ? 'USB-C' : 'Qi'}) — ${b.status} (${b.receiptId || 'N/A'})
            </option>
          `).join('')}
        </select>
      </div>

      ${bay ? `
        <div class="panel-block sub" style="padding:9px 10px;gap:4px;">
          <div class="kv-list">
            <div class="kv-row"><span class="kv-k">State / Output</span><span class="kv-v tabular">${bay.status} (${bay.powerW.toFixed(1)} W)</span></div>
            <div class="kv-row"><span class="kv-k">Delivered Energy</span><span class="kv-v tabular">${bay.energyWh.toFixed(2)} Wh (+${Math.round(bay.estSocGainPct)}%)</span></div>
            <div class="kv-row"><span class="kv-k">Brute-Force Guard</span><span class="kv-v tabular" style="color:${bay.pinLockedOut ? '#dc2626' : '#13294b'}">${bay.failedPinAttempts} / 5 tries ${bay.pinLockedOut ? '(LOCKOUT_5_FAILS)' : ''}</span></div>
            ${showDemoHint ? `<div class="kv-row"><span class="kv-k">Demo PIN (hidden in EXP-6)</span><span class="kv-v tabular" style="color:#1d63dc">${bay.pin}</span></div>` : ''}
          </div>
        </div>
        ${fb}
        <div class="pin-slots">${slots}</div>
        <div class="keypad">
          ${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'DEL'].map(k => `
            <button class="key-btn ${k.length > 1 ? 'util' : ''}" data-action="retrieve-key" data-val="${k}">${k}</button>
          `).join('')}
        </div>
        <div class="btn-row">
          <button class="btn btn-free" data-action="submit-retrieve-pin" ${bay.pinLockedOut ? 'disabled' : ''}>Unlock Bay ${bay.id}</button>
          ${bay.pinLockedOut ? '<button class="btn btn-amber" style="flex:0.6;" data-action="goto-lab">Operator R8</button>' : ''}
        </div>
      ` : ''}
    </div>
  `;
}

// ---------------------------------------------------------------------------
// TAB 2: ENGINEERING FAULT LAB (R6, R8, R9, R10, EXP-2, EXP-5)
// ---------------------------------------------------------------------------
function renderFaultLabTab(state) {
  const target = controller.getBay(state.labTargetBayId) || state.bays[0];
  const pack = controller.getUpsPack();
  const therm = controller.getThermalProfile();

  const opsFb = state.opsFeedback
    ? `<div class="callout ${state.opsFeedback.type === 'error' ? 'danger' : 'ok'}">${escapeHtml(state.opsFeedback.text)}</div>`
    : '';

  const droopNote = state.lastDroopEvent
    ? `<div class="callout info">Last eFuse isolation: Bay <strong>${state.lastDroopEvent.bayId}</strong> tripped in <strong>${state.lastDroopEvent.tripMs} ms</strong> (&lt;10 ms req), neighbor droop <strong>${state.lastDroopEvent.droopPct}%</strong> (&lt;3% req), ${state.lastDroopEvent.unaffectedCount} bays unaffected.</div>`
    : '';

  return `
    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Fault injection target</span>
        <span class="badge cobalt">R6 / R9 / R10</span>
      </div>
      <div>
        <label class="field-label" for="lab-target-select">Target compartment (also click any 3D bay)</label>
        <select class="select" id="lab-target-select" data-action="lab-target">
          ${state.bays.map(b => `
            <option value="${b.id}" ${target && b.id === target.id ? 'selected' : ''}>
              Bay ${b.id} (${b.type === 'C' ? 'USB-C PD' : 'Qi Wireless'}) — ${b.status} (${b.powerW.toFixed(1)} W)
            </option>
          `).join('')}
        </select>
      </div>

      <div class="lab-grid">
        <button class="lab-btn ${target?.status === 'EXPIRED' ? 'active-warn' : ''}" data-action="lab-expiry">
          <span class="lab-btn-title">Trigger Session Expiry (R6)</span>
          <span class="lab-btn-sub">0.0 W cutoff, Amber LED, stays LOCKED</span>
        </button>
        <button class="lab-btn ${target?.status === 'FAULT_ISOLATED' ? 'active-danger' : ''}" data-action="lab-efuse">
          <span class="lab-btn-title">Inject 2.5 A eFuse Overload</span>
          <span class="lab-btn-sub">6.4 ms trip, 1.2% droop, isolates 1 bay</span>
        </button>
        <button class="lab-btn ${state.tamperActive ? 'active-danger' : ''}" data-action="lab-tamper">
          <span class="lab-btn-title">Simulate Forced Tamper (R9)</span>
          <span class="lab-btn-sub">Door forced, flashing LED, &lt;50 ms alert</span>
        </button>
        <button class="lab-btn" data-action="open-cutaway-target">
          <span class="lab-btn-title">Inspect Bay in 1:1 Cutaway</span>
          <span class="lab-btn-sub">View solenoid, plunger, rod &amp; fan up close</span>
        </button>
      </div>
      ${droopNote}
    </div>

    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Mains outage &amp; UPS backup (EXP-5 / EC-P4-01)</span>
        <span class="badge ${pack.status === 'ROBUST' ? 'free' : 'occupied'}">${pack.status} (${pack.mcPassPct}% MC)</span>
      </div>
      <div class="tariff-grid">
        <button class="tariff-btn ${state.upsPackId === 'baseline_7ah' ? 'active' : ''}" data-action="set-ups-pack" data-val="baseline_7ah">
          <div class="tariff-price">Baseline 12V 7Ah</div>
          <div class="tariff-note tabular">59.14 Wh | 4.08 h | 60.76% AT RISK</div>
        </button>
        <button class="tariff-btn ${state.upsPackId === 'ec_p4_01_9ah' ? 'active' : ''}" data-action="set-ups-pack" data-val="ec_p4_01_9ah">
          <div class="tariff-price">EC-P4-01 12V 9Ah LiFePO4</div>
          <div class="tariff-note tabular">76.03 Wh | 5.24 h | 99.99% ROBUST</div>
        </button>
      </div>
      <div class="btn-row">
        <button class="btn ${state.gridOutage ? 'btn-amber' : 'btn-primary'}" data-action="toggle-outage">
          ${state.gridOutage ? 'Restore 220V AC Mains' : 'Toggle Campus Mains Outage'}
        </button>
      </div>
    </div>

    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Qi thermal environment &amp; polymer DFM (EXP-2)</span>
        <span class="badge ${therm.severity === 'danger' ? 'occupied' : (therm.severity === 'warn' ? 'expired' : 'free')} tabular">${therm.qiPeakPhoneC.toFixed(1)}°C Peak</span>
      </div>
      <div class="tariff-grid">
        <button class="tariff-btn ${state.ambientC === 24 ? 'active' : ''}" data-action="set-ambient" data-val="24">
          <div class="tariff-price">24°C Lab Ambient</div>
          <div class="tariff-note">Nominal campus indoor test</div>
        </button>
        <button class="tariff-btn ${state.ambientC === 32 ? 'active' : ''}" data-action="set-ambient" data-val="32">
          <div class="tariff-price">32°C Tashkent Summer</div>
          <div class="tariff-note">Peak lobby heat envelope</div>
        </button>
      </div>
      <div class="tariff-grid">
        <button class="tariff-btn ${state.fanOn ? 'active' : ''}" data-action="set-fan" data-val="on">
          <div class="tariff-price">Exhaust Fan ON</div>
          <div class="tariff-note">3D blades spinning (v2/v3/cutaway)</div>
        </button>
        <button class="tariff-btn ${!state.fanOn ? 'active' : ''}" data-action="set-fan" data-val="off">
          <div class="tariff-price">Fan OFF (Sealed Failure)</div>
          <div class="tariff-note">3D fan stops (53.8°C @ 32°C!)</div>
        </button>
      </div>
      <div class="kv-list" style="background:var(--surface-sub);border:1px solid var(--border);border-radius:6px;padding:8px 10px;">
        <div class="kv-row">
          <span class="kv-k">PLA (52–55°C HDT)</span>
          <span class="kv-v" style="color:${therm.qiPeakPhoneC >= 52 ? '#dc2626' : (therm.ambientC === 32 ? '#b45309' : '#16a34a')}">${therm.plaStatus}</span>
        </div>
        <div class="kv-row">
          <span class="kv-k">PETG (68–72°C HDT)</span>
          <span class="kv-v" style="color:#16a34a">${therm.petgStatus}</span>
        </div>
      </div>
    </div>

    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Operator recovery console (R8)</span>
        <span class="badge">Master PIN: 9999</span>
      </div>
      ${opsFb}
      <div class="field-row">
        <input
          class="input tabular"
          id="ops-pin-input"
          type="password"
          maxlength="4"
          placeholder="Master PIN (9999)"
          value="${escapeHtml(state.opsPinInput)}"
        />
        <button class="btn btn-primary" style="flex:0 0 auto;" data-action="ops-recover">Unlock &amp; Clear</button>
      </div>
      <div class="btn-row">
        <button class="btn ${state.overrideRodActive ? 'btn-danger' : 'btn-ghost'}" data-action="lab-override-rod">
          ${state.overrideRodActive ? 'Release Ø6 mm Override Rod' : 'Pull Ø6 mm Manual Override Rod (0 W)'}
        </button>
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// TAB 3: LIVE EXP-6 USABILITY TEST RUNNER (n >= 15 Campus Volunteers)
// ---------------------------------------------------------------------------
function renderUsabilityTab(state) {
  const summary = controller.getUsabilitySummary();
  const nextId = uiDraft.participantId || controller.getNextParticipantId();
  const t = state.activeTrial;

  let runnerCard = '';
  if (t && t.phase === 'COMPLETE_FORM') {
    const totSec = Number((t.depositSec + t.retrievalSec).toFixed(1));
    const totMin = (totSec / 60).toFixed(2);
    runnerCard = `
      <div class="panel-block" style="border-color:var(--teal);background:var(--teal-soft);">
        <div class="block-head">
          <span class="block-title">Complete Trial ${escapeHtml(t.participantId)} (${t.bayMode})</span>
          <span class="badge free tabular">${totMin} min total</span>
        </div>
        <div class="kv-list">
          <div class="kv-row"><span class="kv-k">Deposit Time</span><span class="kv-v tabular">${t.depositSec.toFixed(1)} s</span></div>
          <div class="kv-row"><span class="kv-k">Retrieval Time</span><span class="kv-v tabular">${t.retrievalSec.toFixed(1)} s</span></div>
          <div class="kv-row"><span class="kv-k">Auto-Counted UI / PIN Errors</span><span class="kv-v tabular">${t.errors}</span></div>
        </div>
        <div class="field-row">
          <label class="field-label" style="margin:0;white-space:nowrap;">Unassisted?</label>
          <select class="select" id="trial-unassisted">
            <option value="Y" ${t.pendingUnassisted !== 'N' ? 'selected' : ''}>Y — Completed unassisted</option>
            <option value="N" ${t.pendingUnassisted === 'N' ? 'selected' : ''}>N — Moderator assistance needed</option>
          </select>
        </div>
        <div>
          <label class="field-label" for="trial-comment">UX friction or volunteer comment (optional)</label>
          <input class="input" id="trial-comment" type="text" placeholder="e.g., Confused briefly on PIN confirm" value="${escapeHtml(t.pendingComment)}" />
        </div>
        <div class="btn-row">
          <button class="btn btn-free" data-action="save-trial">Save Trial Record</button>
          <button class="btn btn-ghost" style="flex:0.4;" data-action="cancel-trial">Discard</button>
        </div>
      </div>
    `;
  } else {
    runnerCard = `
      <div class="panel-block">
        <div class="block-head">
          <span class="block-title">Start live AUT volunteer trial</span>
          <span class="badge teal">EXP-6 / R11</span>
        </div>
        <div class="callout info">
          Anonymous IDs only (no student names). Clicking Start switches to Student Kiosk and runs Deposit + Retrieval stopwatches automatically.
        </div>
        <div class="tariff-grid">
          <div>
            <label class="field-label" for="exp6-pid">Participant ID</label>
            <input class="input tabular" id="exp6-pid" type="text" value="${escapeHtml(nextId)}" placeholder="P01" />
          </div>
          <div>
            <label class="field-label" for="exp6-mode">Bay Mode</label>
            <select class="select" id="exp6-mode">
              <option value="USB-C" ${uiDraft.bayMode === 'USB-C' ? 'selected' : ''}>USB-C</option>
              <option value="Qi" ${uiDraft.bayMode === 'Qi' ? 'selected' : ''}>Qi</option>
            </select>
          </div>
        </div>
        <div class="btn-row">
          <button class="btn btn-cobalt" data-action="start-trial">Start Deposit Trial (${escapeHtml(nextId)})</button>
        </div>
      </div>
    `;
  }

  return `
    ${runnerCard}

    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Live EXP-6 KPI summary</span>
        <span class="badge ${summary.n >= 15 && summary.passRatePct >= 95 ? 'free' : 'expired'}">${summary.gateStatus}</span>
      </div>
      <div class="kpi-grid">
        <div class="kpi-box">
          <div class="kpi-label">Completed Volunteers</div>
          <div class="kpi-val tabular">${summary.n} / 15</div>
          <div class="kpi-sub">At n=15, all 15/15 must pass (&ge;95%)</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Pass Rate (&lt;5.0 min &amp; Y)</div>
          <div class="kpi-val tabular">${summary.passRatePct !== null ? `${summary.passRatePct}%` : '—'}</div>
          <div class="kpi-sub">Target &ge; 95.0% unassisted</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Mean / Median / Max (min)</div>
          <div class="kpi-val tabular" style="font-size:13.5px;">
            ${summary.n > 0 ? `${summary.meanMin} / ${summary.medianMin} / ${summary.maxMin}` : '— / — / —'}
          </div>
          <div class="kpi-sub">Target &lt; 5.00 min (300 s)</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Total Logged Errors</div>
          <div class="kpi-val tabular">${summary.totalErrors}</div>
          <div class="kpi-sub">Auto-tracked wrong PIN &amp; UI errors</div>
        </div>
      </div>

      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Mode</th>
              <th>Dep (s)</th>
              <th>Ret (s)</th>
              <th>Tot (m)</th>
              <th>Unas.</th>
              <th>Err</th>
              <th>Verdict</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${state.usabilityTrials.length === 0
              ? '<tr><td colspan="9" style="text-align:center;color:var(--ink-muted);padding:14px;">0 trials recorded — strictly zero fabricated student data. Start your first real AUT volunteer trial above.</td></tr>'
              : state.usabilityTrials.map((r, idx) => `
                <tr>
                  <td class="tabular"><strong>${escapeHtml(r.participantId)}</strong></td>
                  <td>${r.bayMode}</td>
                  <td class="tabular">${r.depositSec.toFixed(1)}</td>
                  <td class="tabular">${r.retrievalSec.toFixed(1)}</td>
                  <td class="tabular">${r.totalMin.toFixed(2)}</td>
                  <td>
                    <button class="table-mini-btn" data-action="toggle-trial-unassisted" data-idx="${idx}" title="Toggle Unassisted Y/N">${r.unassisted}</button>
                  </td>
                  <td class="tabular">${r.errors}</td>
                  <td><span class="badge ${r.verdict === 'PASS' ? 'free' : 'occupied'}">${r.verdict}</span></td>
                  <td><button class="table-mini-btn" data-action="delete-trial" data-idx="${idx}" title="Delete row">Del</button></td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>

      <div class="btn-row">
        <button class="btn btn-primary" data-action="export-csv">Export CSV for Excel Tracker</button>
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// TAB 4: PROJECT 4 SCOPE, TRACEABILITY & HONESTY (R1–R12)
// ---------------------------------------------------------------------------
function renderScopeTab() {
  return `
    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Evidence boundaries &amp; safety gate</span>
        <span class="badge occupied">R12 OPEN</span>
      </div>
      <div class="callout warn">
        <strong>Strict Honesty Notice:</strong> All Monte Carlo pass rates below are <code>[PRE-TEST SIMULATION]</code> outputs (100,000 trials, seeds 42–47), not measured lab results. Payment flows are <code>[SIMULATED — NO REAL TRANSACTION]</code>.
      </div>
      <div class="callout danger">
        <strong>R12 Electrical &amp; Thermal Safety Gate:</strong> Student bench testing is restricted to isolated low-voltage DC (5V / 12V / 24V) with inline fusing. 220V AC wiring and real student phones remain prohibited until signed qualified engineering review.
      </div>
    </div>

    <div class="panel-block">
      <div class="block-head">
        <span class="block-title">Verified Project 3 / 4 pre-test benchmarks</span>
        <span class="badge cobalt">p4_simulation_results.json</span>
      </div>
      <div class="data-table-wrap" style="max-height:none;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Exp / Req</th>
              <th>Pre-Test Model Result</th>
              <th>Physical Lab</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>EXP-1</strong> (R2/R3)</td>
              <td class="tabular"><strong>99.55%</strong> pass; 86.4% wired / 66.0% Qi eff.; ~51.5% 30-min &Delta;SoC</td>
              <td><span class="badge expired">PENDING</span></td>
            </tr>
            <tr>
              <td><strong>EXP-2</strong> (R3/R12)</td>
              <td class="tabular"><strong>99.95%</strong> &lt;45°C (83.72% &lt;42°C); 32.7°C @ 24°C, 40.7°C @ 32°C, 53.8°C fan fail</td>
              <td><span class="badge expired">PENDING</span></td>
            </tr>
            <tr>
              <td><strong>EXP-3</strong> (R6/R10)</td>
              <td class="tabular"><strong>99.94%</strong> pass; 2.5 A eFuse 6.4 ms (&lt;10 ms), 1.2% droop (&lt;3%)</td>
              <td><span class="badge expired">PENDING</span></td>
            </tr>
            <tr>
              <td><strong>EXP-4</strong> (R1/NTC-02)</td>
              <td class="tabular"><strong>100.0%</strong> 1,000-cycle narrow; retain <strong>89.66%</strong> P3 system semester est.; 0.0 N pull</td>
              <td><span class="badge expired">PENDING</span></td>
            </tr>
            <tr>
              <td><strong>EXP-5</strong> (R8)</td>
              <td class="tabular">Baseline 7Ah: <strong>60.76%</strong> (4.08 h) &rarr; <strong>EC-P4-01 9Ah: 99.99%</strong> (5.24 h)</td>
              <td><span class="badge expired">PENDING</span></td>
            </tr>
            <tr>
              <td><strong>EXP-6</strong> (R4/R5/R11)</td>
              <td>Unquantified pre-test; requires <strong>15/15</strong> at n=15 (&lt;5.0 min) + 0 USB enum</td>
              <td><span class="badge expired">LIVE RUNNER</span></td>
            </tr>
            <tr>
              <td><strong>SURVEY-1</strong> (WTP)</td>
              <td class="tabular"><strong>84.35%</strong> pass @ 5,000 UZS vs <strong>11.41%</strong> @ 8,000 UZS (n=96 Bayesian)</td>
              <td><span class="badge expired">PENDING</span></td>
            </tr>
            <tr>
              <td><strong>FDM DFM</strong></td>
              <td class="tabular">PETG 68–72°C HDT (+14.2°C fan-fail) vs PLA 52–55°C (-1.8°C fail); P11 flat FoS 2.71 vs upright 1.22</td>
              <td><span class="badge free">CAD VERIFIED</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderFooter(state) {
  const activeSel = state.activeTab === 'lab'
    ? state.labTargetBayId
    : (state.kioskSubMode === 'retrieve' ? state.retrieveBayId : state.selectedBayId);

  const bayStrip = document.getElementById('bay-strip');
  bayStrip.innerHTML = state.bays.map(b => {
    const dotClass = b.status === 'FREE' ? 'free'
      : (b.status === 'EXPIRED' ? 'expired' : (b.status === 'RESERVED' || b.status === 'AWAITING_DEPOSIT' || b.status === 'AWAITING_RETRIEVAL' ? 'setup' : 'occupied'));
    return `
      <button class="bay-pill st-${b.status} ${b.id === activeSel ? 'selected' : ''}" data-action="strip-bay" data-val="${b.id}" title="Bay ${b.id}: ${b.status} (${b.powerW.toFixed(1)} W)">
        <i class="dot ${dotClass}"></i>${b.id}
      </button>
    `;
  }).join('');

  const logStrip = document.getElementById('log-strip');
  logStrip.innerHTML = state.auditLog.slice(0, 6).map(e => `
    <div class="log-line">
      <span class="log-ts tabular">${e.ts}</span>
      <span class="log-cat ${e.cat}">[${e.cat}]</span>
      <span>${escapeHtml(e.msg)}</span>
    </div>
  `).join('');
}

function renderAll() {
  const state = controller.state;
  renderTopbar(state);
  renderViewportChrome(state);
  renderTrialBanner(state);
  renderConsoleAlerts(state);

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
  });

  const deckBody = document.getElementById('deck-body');
  if (state.activeTab === 'kiosk') deckBody.innerHTML = renderKioskTab(state);
  else if (state.activeTab === 'lab') deckBody.innerHTML = renderFaultLabTab(state);
  else if (state.activeTab === 'usability') deckBody.innerHTML = renderUsabilityTab(state);
  else deckBody.innerHTML = renderScopeTab();

  renderFooter(state);

  if (twin3d) {
    twin3d.syncFromState(state);
  }
}

// ---------------------------------------------------------------------------
// EVENT DELEGATION & SUBSCRIPTIONS
// ---------------------------------------------------------------------------
controller.subscribe((state, eventType) => {
  if (eventType === 'fault_tamper') {
    playTamperBeep(state.audioMuted);
  }
  if (eventType === 'trial_saved' || eventType === 'trials_updated') {
    persistUsabilityTrials();
  }
  renderAll();
});

// Top bar + Viewport mode/camera clicks
document.addEventListener('click', e => {
  const hwBtn = e.target.closest('[data-hw-mode]');
  if (hwBtn) {
    controller.setHardwareMode(hwBtn.dataset.hwMode);
    return;
  }
  const camBtn = e.target.closest('[data-cam]');
  if (camBtn && twin3d) {
    twin3d.setCameraPreset(camBtn.dataset.cam === 'reset' ? 'hero' : camBtn.dataset.cam, false);
    return;
  }
  const speedBtn = e.target.closest('[data-speed]');
  if (speedBtn) {
    controller.setSimSpeed(Number(speedBtn.dataset.speed));
    return;
  }
  if (e.target.closest('#btn-mute')) {
    controller.toggleMute();
    return;
  }
  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) {
    controller.setActiveTab(tabBtn.dataset.tab);
    return;
  }

  const actEl = e.target.closest('[data-action]');
  if (!actEl) return;
  const act = actEl.dataset.action;
  const val = actEl.dataset.val;

  switch (act) {
    case 'toggle-pedestal':
      controller.toggleAdaPedestal();
      break;
    case 'toggle-ada-overlay':
      controller.toggleAdaOverlay();
      break;
    case 'cutaway-type':
      controller.setCutawayType(val);
      break;
    case 'cutaway-toggle-door': {
      const cb = controller.getBay(controller.state.cutawayBayId);
      if (cb) {
        cb.doorOpen = !cb.doorOpen;
        cb.locked = !cb.doorOpen;
        if (!cb.doorOpen) controller.releaseOverrideRod();
        controller.addLog('LOCK', `1:1 Cutaway Bay ${cb.id}: Door ${cb.doorOpen ? 'solenoid pulsed -> P12 popped OPEN 65°' : 'closed & latched fail-secure'}.`);
        controller.emit('cutaway_door');
      }
      break;
    }
    case 'cutaway-override':
    case 'lab-override-rod':
      if (controller.state.overrideRodActive) {
        controller.releaseOverrideRod();
      } else {
        controller.pullManualOverrideRod();
      }
      break;
    case 'kiosk-sub':
      controller.setKioskSubMode(val);
      break;
    case 'select-type':
      controller.selectChargeType(val);
      break;
    case 'pick-bay':
      controller.pickDepositBay(val);
      break;
    case 'deposit-step':
      controller.goDepositStep(Number(val));
      break;
    case 'set-pricing':
      controller.setPricingMode(val);
      break;
    case 'set-pay-method':
      controller.setPayMethod(val);
      break;
    case 'confirm-payment':
      controller.confirmSimulatedPayment();
      break;
    case 'fail-payment':
      controller.simulatePaymentFailure();
      break;
    case 'deposit-key':
      controller.pressDepositKey(val);
      break;
    case 'toggle-pin-show':
      controller.state.pinShow = !controller.state.pinShow;
      renderAll();
      break;
    case 'submit-deposit-pin':
      controller.submitDepositPin();
      break;
    case 'insert-and-close':
      controller.insertPhoneAndCloseDoor();
      break;
    case 'retrieve-key':
      controller.pressRetrieveKey(val);
      break;
    case 'submit-retrieve-pin':
      controller.submitRetrievePin();
      break;
    case 'take-and-close':
      controller.takePhoneAndCloseDoor(val);
      break;
    case 'goto-lab':
      controller.setActiveTab('lab');
      break;
    case 'lab-expiry':
      controller.triggerSessionExpiry();
      break;
    case 'lab-efuse':
      controller.injectEfuseOverload();
      break;
    case 'lab-tamper':
      controller.simulateForcedTamper();
      break;
    case 'open-cutaway-target': {
      const tb = controller.getBay(controller.state.labTargetBayId);
      if (tb) {
        controller.state.cutawayBayId = tb.id;
        controller.state.cutawayMode = tb.type;
      }
      controller.setHardwareMode('cutaway');
      break;
    }
    case 'set-ups-pack':
      controller.setUpsPack(val);
      break;
    case 'toggle-outage':
      controller.toggleMainsOutage();
      break;
    case 'set-ambient':
      controller.setThermalEnvironment({ ambientC: Number(val) });
      break;
    case 'set-fan':
      controller.setThermalEnvironment({ fanOn: val === 'on' });
      break;
    case 'ops-recover': {
      const inp = document.getElementById('ops-pin-input');
      controller.operatorMasterRecovery(inp ? inp.value : controller.state.opsPinInput);
      break;
    }
    case 'start-trial': {
      const pidEl = document.getElementById('exp6-pid');
      const modeEl = document.getElementById('exp6-mode');
      uiDraft.participantId = '';
      uiDraft.bayMode = modeEl ? modeEl.value : 'USB-C';
      controller.startUsabilityTrial({
        participantId: pidEl ? pidEl.value : undefined,
        bayMode: uiDraft.bayMode
      });
      break;
    }
    case 'cancel-trial':
      controller.cancelUsabilityTrial();
      break;
    case 'save-trial': {
      const unEl = document.getElementById('trial-unassisted');
      const cmtEl = document.getElementById('trial-comment');
      controller.saveCompletedUsabilityTrial({
        unassisted: unEl ? unEl.value : 'Y',
        comment: cmtEl ? cmtEl.value : ''
      });
      break;
    }
    case 'toggle-trial-unassisted': {
      const idx = Number(actEl.dataset.idx);
      const cur = controller.state.usabilityTrials[idx];
      if (cur) {
        controller.updateUsabilityTrial(idx, { unassisted: cur.unassisted === 'Y' ? 'N' : 'Y' });
      }
      break;
    }
    case 'delete-trial':
      controller.deleteUsabilityTrial(Number(actEl.dataset.idx));
      break;
    case 'export-csv': {
      const csv = controller.exportUsabilityCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'EXP6_Usability_Trials.csv';
      a.click();
      URL.revokeObjectURL(url);
      controller.addLog('EXP6', `Exported ${controller.state.usabilityTrials.length} usability trial rows to EXP6_Usability_Trials.csv.`);
      renderFooter(controller.state);
      break;
    }
    case 'strip-bay':
      controller.selectBayFromScene(val);
      break;
    default:
      break;
  }
});

// Change/Input listeners for select dropdowns & controlled fields
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.action === 'select-retrieve-bay') {
    controller.selectRetrieveBay(el.value);
  } else if (el.dataset.action === 'lab-target') {
    controller.setLabTargetBay(el.value);
  } else if (el.id === 'exp6-mode') {
    uiDraft.bayMode = el.value;
  } else if (el.id === 'trial-unassisted' && controller.state.activeTrial) {
    controller.state.activeTrial.pendingUnassisted = el.value;
  }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'ops-pin-input') {
    controller.state.opsPinInput = el.value;
  } else if (el.id === 'exp6-pid') {
    uiDraft.participantId = el.value;
  } else if (el.id === 'trial-comment' && controller.state.activeTrial) {
    controller.state.activeTrial.pendingComment = el.value;
  }
});

// 1 Hz Physics & Telemetry Tick + 10 Hz Live EXP-6 Stopwatch Display Update
setInterval(() => {
  controller.tick(1);
}, 1000);

setInterval(() => {
  const t = controller.state.activeTrial;
  if (t && (t.phase === 'DEPOSIT' || t.phase === 'RETRIEVE')) {
    const clockEl = document.getElementById('live-trial-clock');
    if (clockEl) {
      clockEl.textContent = formatStopwatch((Date.now() - t.phaseStartMs) / 1000);
    }
  }
}, 100);

// Optional URL Query Initialization (?mode=v3|v2|cutaway&tab=kiosk|lab|usability|scope)
const params = new URLSearchParams(window.location.search);
if (params.get('mode')) {
  controller.setHardwareMode(params.get('mode'));
}
if (params.get('tab')) {
  controller.setActiveTab(params.get('tab'));
}

// Initial render
renderAll();

// Expose clean handle for automated verification & developer inspection
window.__AUT_APP__ = {
  controller,
  twin3d,
  renderAll
};
