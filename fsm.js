/**
 * FSE 100 Team 4 — Project 4: AUT Smart Phone-Charging Locker
 * Pure Finite-State Machine, Pre-Test Physics Telemetry, & EXP-6 Usability Engine
 *
 * Zero DOM dependencies: runnable directly in browser ES modules AND Node.js unit tests.
 * All numerical constants strictly synchronized with Project 3 & Project 4 ground truth:
 *   - 03_PROJECT_3/prototype/AUT_Locker_Interactive_Prototype.html
 *   - 04_PROJECT_4/simulation/results/p4_simulation_results.json
 *   - 04_PROJECT_4/firmware_ui/bay_bench_controller.ino
 */

export const CONSTANTS = {
  SESSION_DURATION_SEC: 1800, // 30 minutes
  MAX_PIN_ATTEMPTS: 5,        // R4 / R8 brute-force lockout threshold
  OPERATOR_MASTER_PIN: '9999', // Harmonized with bay_bench_controller.ino (masked in logs)
  SOLENOID_PULSE_MS: 250,     // Max 1 active, 250 ms staggered guard
  SOLENOID_COOLDOWN_MS: 2000, // Thermal cooldown between pulses
  EFUSE_TRIP_MS: 6.4,         // EXP-3 modeled 2.5 A eFuse trip latency (<10 ms)
  NEIGHBOR_DROOP_PCT: 1.2,    // EXP-3 modeled neighbor-bay droop (<3.0%)
  TAMPER_DETECT_MS: 28,       // R9 firmware NC reed detection (<50 ms fw / <2000 ms req)
  PSU_EFFICIENCY: 0.864,      // EXP-1 wired wall-to-port efficiency (86.4%)
  QI_ALIGNED_EFF: 0.660,      // EXP-1 Qi aligned wall-to-Rx efficiency (66.0%)
  CONTROLLER_IDLE_W: 14.5,    // Outage-mode controller + UI + reed load
  AC_MAINS_VOLTAGE: 220,      // Tashkent campus mains
  PRICING: {
    benchmark: {
      id: 'benchmark',
      amount: 5000,
      label: '5,000 UZS / 30 min',
      tag: 'Survey Benchmark',
      wtpPassPct: 84.35,
      note: 'Modal & median P1 benchmark (9/12 >= 5,000 UZS; 84.35% Bayesian predictive pass at n=96)'
    },
    unvalidated: {
      id: 'unvalidated',
      amount: 8000,
      label: '8,000 UZS / 30 min',
      tag: 'Unvalidated Scenario',
      wtpPassPct: 11.41,
      note: 'Unvalidated planning scenario (5/12 >= 8,000 UZS; 11.41% Bayesian predictive pass at n=96)'
    }
  },
  UPS_PACKS: {
    baseline_7ah: {
      id: 'baseline_7ah',
      name: 'Baseline 12V 7Ah',
      nominalWh: 84.0,
      usableWh: 59.14,
      loadW: 14.5,
      runtimeH: 4.08,
      mcPassPct: 60.76,
      ciLowH: 3.55,
      ciHighH: 4.69,
      status: 'AT RISK',
      note: 'Project 3 baseline — only 4.7 min margin above 4.0 h R8 threshold.'
    },
    ec_p4_01_9ah: {
      id: 'ec_p4_01_9ah',
      name: 'EC-P4-01 12V 9Ah LiFePO4',
      nominalWh: 108.0,
      usableWh: 76.03,
      loadW: 14.5,
      runtimeH: 5.24,
      mcPassPct: 99.99,
      ciLowH: 4.57,
      ciHighH: 6.03,
      status: 'ROBUST',
      note: 'Project 4 engineering change — +74.6 min margin above 4.0 h R8 threshold.'
    }
  },
  THERMAL_PROFILES: {
    '24_on': {
      ambientC: 24,
      fanOn: true,
      label: '24°C Lab · Exhaust Fan ON',
      qiPeakPhoneC: 32.73,
      wiredPeakPhoneC: 31.91,
      bayAirC: 28.4,
      mcPass45Pct: 100.0,
      plaStatus: 'SAFE (+19.3°C HDT margin)',
      petgStatus: 'SAFE (+35.3°C HDT margin)',
      severity: 'ok'
    },
    '32_on': {
      ambientC: 32,
      fanOn: true,
      label: '32°C Tashkent Summer · Exhaust Fan ON',
      qiPeakPhoneC: 40.73,
      wiredPeakPhoneC: 37.9,
      bayAirC: 35.8,
      mcPass45Pct: 99.95,
      strict42Pct: 83.72,
      plaStatus: 'LOW MARGIN (+11.3°C HDT; creeps under load)',
      petgStatus: 'SAFE (+27.3°C HDT margin)',
      severity: 'ok'
    },
    '24_off': {
      ambientC: 24,
      fanOn: false,
      label: '24°C Lab · Fan OFF (Sealed Failure)',
      qiPeakPhoneC: 45.84,
      wiredPeakPhoneC: 36.2,
      bayAirC: 38.9,
      mcPass45Pct: 26.0,
      plaStatus: 'CAUTION (+6.2°C HDT margin — approaches creep)',
      petgStatus: 'SAFE (+22.2°C HDT margin)',
      severity: 'warn'
    },
    '32_off': {
      ambientC: 32,
      fanOn: false,
      label: '32°C Tashkent Summer · Fan OFF (Sealed Failure)',
      qiPeakPhoneC: 53.84,
      wiredPeakPhoneC: 41.5,
      bayAirC: 45.38,
      mcPass45Pct: 0.0,
      plaStatus: 'PLA SOFTENING (-1.8°C vs 52–55°C HDT)',
      petgStatus: 'PETG SAFE (+14.2°C vs 68–72°C HDT)',
      severity: 'danger'
    }
  },
  HARDWARE_MODES: {
    v3: {
      id: 'v3',
      name: 'Compact v3 Pilot (10C+2W)',
      shortName: 'Compact v3',
      wiredCount: 10,
      wirelessCount: 2,
      widthM: 0.72,
      heightM: 1.05,
      depthM: 0.30,
      pedestalHeightM: 0.20,
      bomUsd: 755,
      score: 88.1,
      screenInches: '7"',
      adaReachWithPedestalMm: [450, 1042],
      adaReachNoPedestalMm: [250, 842]
    },
    v2: {
      id: 'v2',
      name: 'Master v2 (12C+4W)',
      shortName: 'Master v2',
      wiredCount: 12,
      wirelessCount: 4,
      widthM: 0.86,
      heightM: 1.52,
      depthM: 0.34,
      pedestalHeightM: 0.40,
      bomUsd: 965,
      score: 86.7,
      screenInches: '10.1"',
      adaReachMm: [414, 1206]
    },
    cutaway: {
      id: 'cutaway',
      name: '1:1 Single Bay Cutaway',
      shortName: '1:1 Bay Cutaway',
      interiorMm: [220, 250, 84],
      volumeL: 4.62,
      traySlopeDeg: 5,
      cutoutMm: 45,
      usbLoopMm: 280,
      qiCoilDiameterMm: 72,
      heatsinkFins: 9,
      fanMm: 80,
      overrideRodMm: 6
    }
  },
  EXP6_CSV_COLUMNS: [
    'Volunteer ID (Anonymous)',
    'Bay Mode (USB-C / Qi)',
    'Deposit Time (s)',
    'Retrieval Time (s)',
    'Unassisted? (Y/N)',
    'Errors / Help (count)',
    'Total Time (s)',
    'Total Time (min)',
    'Trial Verdict (<5m & Unassisted)',
    'UX Friction / User Comments'
  ]
};

export function maskSensitiveText(text) {
  return String(text)
    .replace(/PIN:\s*\d{4}/gi, 'PIN: ****')
    .replace(/OP:\s*\d{4}/gi, 'OP: ****')
    .replace(/\bmaster\s+pin\s+\d{4}\b/gi, 'master PIN ****');
}

export function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatStopwatch(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safe / 60);
  const rem = safe - m * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${String(m).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenths}`;
}

export function createBay(id, type, ambientC = 24) {
  return {
    id,
    type, // 'C' (USB-C PD) | 'W' (Qi Wireless)
    status: 'FREE', // FREE | RESERVED | AWAITING_DEPOSIT | CHARGING | EXPIRED | AWAITING_RETRIEVAL | FAULT_ISOLATED | TAMPER_ALERT
    doorOpen: false,
    hasPhone: false,
    locked: false,
    pin: null,
    receiptId: null,
    remainingSec: 0,
    powerW: 0.0,
    energyWh: 0.0,
    estSocGainPct: 0.0,
    tempC: ambientC,
    failedPinAttempts: 0,
    pinLockedOut: false,
    faultTripMs: null,
    neighborDroopPct: null,
    tamperFlag: false,
    overridePulled: false,
    solenoidActivating: false,
    priceUzs: 5000,
    payMethod: null
  };
}

export function buildBays(stationMode, ambientC = 24) {
  const cfg = stationMode === 'v2' ? CONSTANTS.HARDWARE_MODES.v2 : CONSTANTS.HARDWARE_MODES.v3;
  const bays = [];
  for (let i = 1; i <= cfg.wiredCount; i += 1) {
    bays.push(createBay(`${i}C`, 'C', ambientC));
  }
  for (let i = 1; i <= cfg.wirelessCount; i += 1) {
    bays.push(createBay(`${i}W`, 'W', ambientC));
  }
  return bays;
}

export class LockerController {
  constructor(options = {}) {
    this.clock = options.clock || (() => Date.now());
    this.scheduleTimer = options.scheduleTimer || ((fn, ms) => setTimeout(fn, ms));
    this.instantSolenoid = Boolean(options.instantSolenoid);
    this.listeners = new Set();

    this.state = {
      hardwareMode: 'v3', // 'v3' | 'v2' | 'cutaway'
      stationLayout: 'v3', // 'v3' (10C+2W) | 'v2' (12C+4W)
      adaPedestalOn: true,
      showAdaOverlay: true,
      cutawayMode: 'W', // 'C' (Wired) | 'W' (Qi Wireless + Heatsink)
      cutawayBayId: '1W',
      simSpeed: 1, // 1 | 60
      audioMuted: false,

      bays: buildBays('v3', 24),
      selectedBayId: '1C',
      labTargetBayId: '1W',

      // Right-hand deck navigation
      activeTab: 'kiosk', // 'kiosk' | 'lab' | 'usability' | 'scope'
      kioskSubMode: 'deposit', // 'deposit' | 'retrieve'

      // Student Kiosk Deposit Wizard
      depositStep: 1, // 1: Type, 2: Bay, 3: Pay, 4: PIN, 5: Insert & Close, 6: Active Receipt
      selectedType: 'C',
      pricingMode: 'benchmark',
      payMethod: 'Payme QR', // 'Payme QR' | 'Uzum QR' | 'NFC Card'
      paymentStatus: 'IDLE', // 'IDLE' | 'FAILED' | 'PAID'
      draftReceiptId: null,
      pinStage: 'enter', // 'enter' | 'confirm'
      pinFirst: '',
      pinInput: '',
      pinShow: false,
      depositFeedback: null,
      lastReceipt: null,

      // Student Kiosk Retrieve Flow
      retrieveBayId: null,
      retrievePin: '',
      retrieveFeedback: null,
      retrieveOpenBayId: null, // Bay currently popped open waiting for "Take Phone & Close Door"
      retrieveReceiptSummary: null,

      // Engineering Lab / Environment State
      gridOutage: false,
      upsPackId: 'ec_p4_01_9ah', // 'baseline_7ah' | 'ec_p4_01_9ah'
      upsPercent: 100.0,
      ambientC: 24, // 24 | 32
      fanOn: true,
      tamperActive: false,
      tamperBayId: null,
      tamperLatencyMs: null,
      lastDroopEvent: null,
      overrideRodActive: false,

      // Operator Recovery (R8)
      opsPinInput: '',
      opsFeedback: null,

      // Solenoid staggered queue guard
      solenoidBusy: false,
      solenoidActiveBay: null,
      solenoidQueue: [],

      // Privacy-safe Audit Log
      auditLog: [],
      receiptSeq: 8410,

      // Live EXP-6 Usability Test Runner (starts strictly at 0 records!)
      usabilityTrials: [],
      activeTrial: null
      // activeTrial shape:
      // { participantId, bayMode: 'USB-C'|'Qi', phase: 'DEPOSIT'|'RETRIEVE'|'COMPLETE_FORM',
      //   phaseStartMs, depositSec, retrievalSec, errors, bayId, pendingComment, pendingUnassisted }
    };

    this.addLog('OPS', 'Compact v3 Pilot controller ready (10C+2W, +200 mm ADA pedestal ON, EC-P4-01 9Ah UPS).');
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(eventType = 'update', payload = null) {
    for (const fn of this.listeners) {
      fn(this.state, eventType, payload);
    }
  }

  nowTimeStr() {
    const d = new Date(this.clock());
    return d.toTimeString().slice(0, 8);
  }

  genReceiptId() {
    this.state.receiptSeq += 1;
    return `REC-${this.state.receiptSeq}`;
  }

  addLog(cat, msg) {
    const safeMsg = maskSensitiveText(msg);
    this.state.auditLog.unshift({
      ts: this.nowTimeStr(),
      cat,
      msg: safeMsg
    });
    if (this.state.auditLog.length > 60) {
      this.state.auditLog.pop();
    }
  }

  getBay(id) {
    return this.state.bays.find(b => b.id === id) || null;
  }

  getThermalProfile() {
    const key = `${this.state.ambientC}_${this.state.fanOn ? 'on' : 'off'}`;
    return CONSTANTS.THERMAL_PROFILES[key];
  }

  getUpsPack() {
    return CONSTANTS.UPS_PACKS[this.state.upsPackId];
  }

  getAdaStatus() {
    if (this.state.hardwareMode === 'v2' || (this.state.hardwareMode === 'cutaway' && this.state.stationLayout === 'v2')) {
      return {
        pass: true,
        minMm: 414,
        maxMm: 1206,
        totalHeightMm: 1520,
        label: '100% ADA Pass (414–1206 mm)',
        detail: 'Integrated 400 mm plinth keeps all 16 bays inside 380–1220 mm reach envelope.'
      };
    }
    if (this.state.adaPedestalOn) {
      return {
        pass: true,
        minMm: 450,
        maxMm: 1042,
        totalHeightMm: 1250,
        label: '100% ADA Pass (450–1042 mm)',
        detail: '+200 mm pedestal lifts bottom row above 380 mm minimum reach.'
      };
    }
    return {
      pass: false,
      minMm: 250,
      maxMm: 842,
      totalHeightMm: 1050,
      label: 'ADA Violation (250 mm < 380 mm)',
      detail: 'Without +200 mm pedestal, bottom row drops 130 mm below 380 mm ADA floor limit.'
    };
  }

  getPowerSummary() {
    const dcLoadW = this.state.bays.reduce(
      (sum, b) => sum + (b.status === 'CHARGING' && !this.state.gridOutage ? b.powerW : 0),
      0
    );
    const totalAcW = this.state.gridOutage
      ? 0.0
      : CONSTANTS.CONTROLLER_IDLE_W + dcLoadW / CONSTANTS.PSU_EFFICIENCY;
    const acAmps = totalAcW / CONSTANTS.AC_MAINS_VOLTAGE;
    const occupiedCount = this.state.bays.filter(
      b => b.status === 'CHARGING' || b.status === 'EXPIRED' || b.status === 'TAMPER_ALERT' || b.status === 'AWAITING_RETRIEVAL'
    ).length;
    const freeCount = this.state.bays.filter(b => b.status === 'FREE').length;
    const faultCount = this.state.bays.filter(b => b.status === 'FAULT_ISOLATED').length;
    return {
      dcLoadW,
      totalAcW,
      acAmps,
      occupiedCount,
      freeCount,
      faultCount,
      totalBays: this.state.bays.length
    };
  }

  // ---------------------------------------------------------------------------
  // HARDWARE MODE & VIEW CONTROLS
  // ---------------------------------------------------------------------------
  setHardwareMode(mode) {
    if (!['v3', 'v2', 'cutaway'].includes(mode)) return;
    const prevLayout = this.state.stationLayout;
    this.state.hardwareMode = mode;

    if (mode === 'v3' || mode === 'v2') {
      if (mode !== prevLayout) {
        this.state.stationLayout = mode;
        this.resetStationBays(mode);
      }
    } else if (mode === 'cutaway') {
      const target = this.getBay(this.state.selectedBayId) || this.getBay(this.state.labTargetBayId);
      if (target) {
        this.state.cutawayBayId = target.id;
        this.state.cutawayMode = target.type;
      }
    }
    this.emit('mode_changed', { mode });
  }

  resetStationBays(layout) {
    this.state.bays = buildBays(layout, this.state.ambientC);
    this.state.selectedBayId = '1C';
    this.state.labTargetBayId = '1W';
    this.state.cutawayBayId = '1W';
    this.state.cutawayMode = 'W';
    this.state.depositStep = 1;
    this.state.paymentStatus = 'IDLE';
    this.state.draftReceiptId = null;
    this.state.pinStage = 'enter';
    this.state.pinFirst = '';
    this.state.pinInput = '';
    this.state.depositFeedback = null;
    this.state.retrieveBayId = null;
    this.state.retrievePin = '';
    this.state.retrieveOpenBayId = null;
    this.state.retrieveFeedback = null;
    this.state.tamperActive = false;
    this.state.tamperBayId = null;
    this.state.overrideRodActive = false;
    this.addLog('OPS', `Loaded ${layout === 'v2' ? 'Master v2 (12C+4W, 860×1520 mm)' : 'Compact v3 Pilot (10C+2W, 720×1050 mm)'}.`);
  }

  toggleAdaPedestal(forceVal = null) {
    this.state.adaPedestalOn = forceVal !== null ? Boolean(forceVal) : !this.state.adaPedestalOn;
    const ada = this.getAdaStatus();
    this.addLog('ADA', `+200 mm ADA pedestal ${this.state.adaPedestalOn ? 'INSTALLED' : 'REMOVED'} — ${ada.label}.`);
    this.emit('ada_changed');
  }

  toggleAdaOverlay(forceVal = null) {
    this.state.showAdaOverlay = forceVal !== null ? Boolean(forceVal) : !this.state.showAdaOverlay;
    this.emit('ada_changed');
  }

  setCutawayType(type) {
    if (type !== 'C' && type !== 'W') return;
    this.state.cutawayMode = type;
    const matchingBay = this.state.bays.find(b => b.type === type && b.id === this.state.selectedBayId)
      || this.state.bays.find(b => b.type === type);
    if (matchingBay) {
      this.state.cutawayBayId = matchingBay.id;
      this.state.labTargetBayId = matchingBay.id;
    }
    this.emit('cutaway_changed');
  }

  setSimSpeed(mult) {
    this.state.simSpeed = mult === 60 ? 60 : 1;
    this.emit('speed_changed');
  }

  toggleMute() {
    this.state.audioMuted = !this.state.audioMuted;
    this.emit('audio_changed');
  }

  setActiveTab(tab) {
    if (!['kiosk', 'lab', 'usability', 'scope'].includes(tab)) return;
    this.state.activeTab = tab;
    this.emit('tab_changed');
  }

  setKioskSubMode(subMode) {
    if (subMode !== 'deposit' && subMode !== 'retrieve') return;
    this.state.kioskSubMode = subMode;
    this.state.retrieveFeedback = null;
    this.state.depositFeedback = null;
    if (subMode === 'retrieve') {
      const occ = this.getRetrievableBays();
      if (!this.state.retrieveBayId || !occ.some(b => b.id === this.state.retrieveBayId)) {
        this.state.retrieveBayId = occ.length ? occ[0].id : null;
      }
    }
    this.emit('kiosk_changed');
  }

  getRetrievableBays() {
    return this.state.bays.filter(
      b => b.status === 'CHARGING' || b.status === 'EXPIRED' || b.status === 'TAMPER_ALERT' || b.status === 'AWAITING_RETRIEVAL'
    );
  }

  // Clicking a bay in 3D or in the status bar
  selectBayFromScene(bayId) {
    const bay = this.getBay(bayId);
    if (!bay) return;

    this.state.labTargetBayId = bay.id;
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;

    if (this.state.activeTab === 'lab') {
      this.state.selectedBayId = bay.id;
      this.emit('bay_selected', { bayId });
      return;
    }

    if (this.state.activeTab === 'kiosk') {
      if (bay.status === 'FREE') {
        this.releaseReservedBays(bay.id);
        this.state.kioskSubMode = 'deposit';
        this.state.selectedType = bay.type;
        this.state.selectedBayId = bay.id;
        if (this.state.depositStep === 1 || this.state.depositStep === 6) {
          this.state.depositStep = 2;
        }
        this.state.depositFeedback = null;
      } else if (bay.status === 'AWAITING_DEPOSIT') {
        this.state.kioskSubMode = 'deposit';
        this.state.selectedBayId = bay.id;
        this.state.depositStep = 5;
      } else if (bay.status === 'AWAITING_RETRIEVAL') {
        this.state.kioskSubMode = 'retrieve';
        this.state.retrieveBayId = bay.id;
        this.state.retrieveOpenBayId = bay.id;
      } else if (bay.status === 'CHARGING' || bay.status === 'EXPIRED' || bay.status === 'TAMPER_ALERT') {
        this.state.kioskSubMode = 'retrieve';
        this.state.retrieveBayId = bay.id;
        this.state.retrievePin = '';
        this.state.retrieveFeedback = null;
      } else if (bay.status === 'FAULT_ISOLATED') {
        this.state.selectedBayId = bay.id;
        this.state.depositFeedback = {
          type: 'error',
          text: `Bay ${bay.id} is isolated by its 2.5 A eFuse (R10). Select another free bay or reset in Fault Lab.`
        };
      }
    } else {
      this.state.selectedBayId = bay.id;
    }
    this.emit('bay_selected', { bayId });
  }

  releaseReservedBays(exceptId = null) {
    for (const b of this.state.bays) {
      if (b.status === 'RESERVED' && b.id !== exceptId) {
        b.status = 'FREE';
        b.doorOpen = false;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // SOLENOID STAGGERED QUEUE (Max 1 Active, 250 ms pulse)
  // ---------------------------------------------------------------------------
  enqueueSolenoidPulse(bayId, label, callback) {
    const bay = this.getBay(bayId);
    if (this.instantSolenoid) {
      this.state.solenoidActiveBay = bayId;
      if (bay) bay.solenoidActivating = true;
      if (typeof callback === 'function') callback();
      if (bay) bay.solenoidActivating = false;
      this.state.solenoidActiveBay = null;
      this.emit('solenoid_done', { bayId, label });
      return;
    }

    this.state.solenoidQueue.push({ bayId, label, callback });
    this.processSolenoidQueue();
  }

  processSolenoidQueue() {
    if (this.state.solenoidBusy || this.state.solenoidQueue.length === 0) return;
    const job = this.state.solenoidQueue.shift();
    const bay = this.getBay(job.bayId);
    this.state.solenoidBusy = true;
    this.state.solenoidActiveBay = job.bayId;
    if (bay) bay.solenoidActivating = true;
    this.emit('solenoid_start', { bayId: job.bayId, label: job.label });

    this.scheduleTimer(() => {
      this.state.solenoidBusy = false;
      this.state.solenoidActiveBay = null;
      if (bay) bay.solenoidActivating = false;
      if (typeof job.callback === 'function') job.callback();
      this.emit('solenoid_done', { bayId: job.bayId, label: job.label });
      this.processSolenoidQueue();
    }, CONSTANTS.SOLENOID_PULSE_MS);
  }

  // ---------------------------------------------------------------------------
  // STUDENT KIOSK — DEPOSIT FLOW (R1–R7, R11)
  // ---------------------------------------------------------------------------
  recordTrialErrorIfActive() {
    if (this.state.activeTrial && (this.state.activeTrial.phase === 'DEPOSIT' || this.state.activeTrial.phase === 'RETRIEVE')) {
      this.state.activeTrial.errors += 1;
    }
  }

  selectChargeType(type) {
    if (type !== 'C' && type !== 'W') return;
    this.state.selectedType = type;
    const avail = this.state.bays.filter(b => b.type === type && b.status === 'FREE');
    this.state.selectedBayId = avail.length ? avail[0].id : null;
    this.state.depositFeedback = null;
    this.emit('kiosk_changed');
  }

  pickDepositBay(bayId) {
    const bay = this.getBay(bayId);
    if (!bay || bay.status !== 'FREE') {
      this.recordTrialErrorIfActive();
      return;
    }
    this.state.selectedBayId = bay.id;
    this.state.selectedType = bay.type;
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;
    this.state.depositFeedback = null;
    this.emit('kiosk_changed');
  }

  goDepositStep(step) {
    if (step === 1) {
      this.releaseReservedBays();
      this.state.draftReceiptId = null;
      this.state.paymentStatus = 'IDLE';
      this.state.pinStage = 'enter';
      this.state.pinFirst = '';
      this.state.pinInput = '';
      this.state.depositStep = 1;
      this.state.depositFeedback = null;
      this.emit('kiosk_changed');
      return;
    }

    if (step === 2) {
      const avail = this.state.bays.filter(b => b.type === this.state.selectedType && b.status === 'FREE');
      const cur = this.getBay(this.state.selectedBayId);
      if (!cur || cur.status !== 'FREE' || cur.type !== this.state.selectedType) {
        this.state.selectedBayId = avail.length ? avail[0].id : null;
      }
      this.state.depositStep = 2;
      this.state.depositFeedback = null;
      this.emit('kiosk_changed');
      return;
    }

    if (step === 3) {
      const bay = this.getBay(this.state.selectedBayId);
      if (!bay || (bay.status !== 'FREE' && bay.status !== 'RESERVED')) {
        this.recordTrialErrorIfActive();
        this.state.depositFeedback = { type: 'error', text: 'Select an available green compartment before continuing.' };
        this.emit('kiosk_changed');
        return;
      }
      if (this.state.gridOutage) {
        this.state.depositFeedback = {
          type: 'error',
          text: 'Mains outage active — new charging sessions paused while UPS reserves power for phone retrieval.'
        };
        this.emit('kiosk_changed');
        return;
      }
      this.releaseReservedBays(bay.id);
      bay.status = 'RESERVED';
      this.state.draftReceiptId = this.state.draftReceiptId || this.genReceiptId();
      this.state.paymentStatus = 'IDLE';
      this.state.depositStep = 3;
      this.state.depositFeedback = null;
      this.emit('kiosk_changed');
    }
  }

  setPricingMode(mode) {
    if (!CONSTANTS.PRICING[mode]) return;
    this.state.pricingMode = mode;
    this.emit('kiosk_changed');
  }

  setPayMethod(method) {
    if (!['Payme QR', 'Uzum QR', 'NFC Card'].includes(method)) return;
    this.state.payMethod = method;
    this.state.paymentStatus = 'IDLE';
    this.state.depositFeedback = null;
    this.emit('kiosk_changed');
  }

  confirmSimulatedPayment() {
    if (this.state.gridOutage) {
      this.state.depositFeedback = { type: 'error', text: 'AC mains unavailable — payment cancelled with zero charge.' };
      this.emit('kiosk_changed');
      return false;
    }
    const bay = this.getBay(this.state.selectedBayId);
    if (!bay || (bay.status !== 'RESERVED' && bay.status !== 'FREE')) return false;
    bay.status = 'RESERVED';

    const price = CONSTANTS.PRICING[this.state.pricingMode].amount;
    this.state.paymentStatus = 'PAID';
    this.state.pinStage = 'enter';
    this.state.pinFirst = '';
    this.state.pinInput = '';
    this.state.depositStep = 4;
    this.state.depositFeedback = null;
    this.addLog(
      'PAY',
      `[SIMULATED] Bay ${bay.id} (${this.state.draftReceiptId}): ${price.toLocaleString()} UZS authorized via ${this.state.payMethod} (no real transaction).`
    );
    this.emit('payment_confirmed', { bayId: bay.id });
    return true;
  }

  simulatePaymentFailure() {
    const bay = this.getBay(this.state.selectedBayId);
    if (bay && bay.status === 'RESERVED') {
      bay.status = 'FREE';
      bay.powerW = 0.0;
      bay.locked = false;
      bay.doorOpen = false;
    }
    this.recordTrialErrorIfActive();
    this.state.paymentStatus = 'FAILED';
    this.state.depositFeedback = {
      type: 'error',
      text: `Payment failed or timed out (${this.state.payMethod}). Rollback enforced: Bay ${this.state.selectedBayId} stays FREE, 0.0 W, unlocked.`
    };
    this.addLog(
      'PAY',
      `[SIMULATED] Payment rollback on Bay ${this.state.selectedBayId} (${this.state.payMethod}) — bay remains FREE, 0.0 W, unlocked.`
    );
    this.emit('payment_failed');
    return true;
  }

  pressDepositKey(k) {
    if (k === 'CLR') {
      this.state.pinInput = '';
    } else if (k === 'DEL') {
      this.state.pinInput = this.state.pinInput.slice(0, -1);
    } else if (/^\d$/.test(k) && this.state.pinInput.length < 4) {
      this.state.pinInput += k;
    }
    this.state.depositFeedback = null;
    this.emit('kiosk_changed');
  }

  submitDepositPin() {
    if (this.state.pinInput.length !== 4) {
      this.recordTrialErrorIfActive();
      this.state.depositFeedback = { type: 'error', text: 'Enter all 4 numeric digits for your compartment PIN.' };
      this.emit('kiosk_changed');
      return false;
    }
    if (this.state.pinStage === 'enter') {
      this.state.pinFirst = this.state.pinInput;
      this.state.pinInput = '';
      this.state.pinStage = 'confirm';
      this.state.depositFeedback = { type: 'info', text: 'Re-enter your 4-digit PIN to confirm and open the compartment door.' };
      this.emit('kiosk_changed');
      return true;
    }
    if (this.state.pinInput !== this.state.pinFirst) {
      this.recordTrialErrorIfActive();
      this.state.pinStage = 'enter';
      this.state.pinFirst = '';
      this.state.pinInput = '';
      this.state.depositFeedback = { type: 'error', text: 'PIN entries did not match. Enter and confirm your 4-digit PIN again.' };
      this.emit('kiosk_changed');
      return false;
    }

    const bay = this.getBay(this.state.selectedBayId);
    if (!bay) return false;

    const chosenPin = this.state.pinFirst;
    const receipt = this.state.draftReceiptId || this.genReceiptId();
    const price = CONSTANTS.PRICING[this.state.pricingMode].amount;
    const method = this.state.payMethod;

    this.state.depositFeedback = { type: 'info', text: `Pulsing 12V solenoid on Bay ${bay.id} (250 ms) — door popping open...` };
    this.emit('kiosk_changed');

    this.enqueueSolenoidPulse(bay.id, 'OPEN_FOR_DEPOSIT', () => {
      bay.status = 'AWAITING_DEPOSIT';
      bay.doorOpen = true;
      bay.locked = false;
      bay.hasPhone = false;
      bay.pin = chosenPin;
      bay.receiptId = receipt;
      bay.priceUzs = price;
      bay.payMethod = method;
      bay.powerW = 0.0;

      this.state.cutawayBayId = bay.id;
      this.state.cutawayMode = bay.type;
      this.state.pinFirst = '';
      this.state.pinInput = '';
      this.state.pinStage = 'enter';
      this.state.depositStep = 5;
      this.state.depositFeedback = null;

      this.addLog('LOCK', `Bay ${bay.id} (${receipt}): PIN: ${chosenPin} confirmed; solenoid pulsed 250 ms -> door open for phone placement.`);
      this.emit('door_opened_deposit', { bayId: bay.id });
    });
    return true;
  }

  insertPhoneAndCloseDoor() {
    const bay = this.getBay(this.state.selectedBayId);
    if (!bay || bay.status !== 'AWAITING_DEPOSIT') return false;

    bay.status = 'CHARGING';
    bay.hasPhone = true;
    bay.doorOpen = false;
    bay.locked = true;
    bay.remainingSec = CONSTANTS.SESSION_DURATION_SEC;
    bay.powerW = this.state.gridOutage ? 0.0 : (bay.type === 'C' ? 24.0 : 10.0);
    bay.energyWh = 0.0;
    bay.estSocGainPct = 0.0;
    bay.tempC = this.state.ambientC + 1.0;
    bay.failedPinAttempts = 0;
    bay.pinLockedOut = false;

    this.state.lastReceipt = {
      bayId: bay.id,
      type: bay.type,
      receiptId: bay.receiptId,
      priceUzs: bay.priceUzs,
      payMethod: bay.payMethod
    };
    this.state.draftReceiptId = null;
    this.state.depositStep = 6;
    this.state.depositFeedback = null;
    this.state.labTargetBayId = bay.id;

    this.addLog(
      'LOCK',
      `Bay ${bay.id} (${bay.receiptId}): Phone inserted, door latched fail-secure -> ${bay.type === 'C' ? 'USB-C PD 24 W' : 'Qi 10 W aligned'} charging active.`
    );

    // If EXP-6 Usability Trial is in DEPOSIT phase, stop deposit stopwatch and transition to RETRIEVE!
    if (this.state.activeTrial && this.state.activeTrial.phase === 'DEPOSIT') {
      const elapsedSec = Math.max(0.1, (this.clock() - this.state.activeTrial.phaseStartMs) / 1000);
      this.state.activeTrial.depositSec = Number(elapsedSec.toFixed(1));
      this.state.activeTrial.bayId = bay.id;
      this.state.activeTrial.phase = 'RETRIEVE';
      this.state.activeTrial.phaseStartMs = this.clock();
      this.state.kioskSubMode = 'retrieve';
      this.state.retrieveBayId = bay.id;
      this.state.retrievePin = '';
      this.state.retrieveFeedback = null;
      this.state.retrieveReceiptSummary = null;
    }

    this.emit('charging_started', { bayId: bay.id });
    return true;
  }

  // ---------------------------------------------------------------------------
  // STUDENT KIOSK — RETRIEVE PHONE FLOW (R4, R6, 5-try Lockout)
  // ---------------------------------------------------------------------------
  selectRetrieveBay(bayId) {
    const bay = this.getBay(bayId);
    if (!bay) return;
    this.state.retrieveBayId = bay.id;
    this.state.retrievePin = '';
    this.state.retrieveFeedback = null;
    this.state.retrieveReceiptSummary = null;
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;
    this.emit('kiosk_changed');
  }

  pressRetrieveKey(k) {
    if (k === 'CLR') this.state.retrievePin = '';
    else if (k === 'DEL') this.state.retrievePin = this.state.retrievePin.slice(0, -1);
    else if (/^\d$/.test(k) && this.state.retrievePin.length < 4) this.state.retrievePin += k;
    this.state.retrieveFeedback = null;
    this.emit('kiosk_changed');
  }

  submitRetrievePin() {
    const bay = this.getBay(this.state.retrieveBayId);
    if (!bay) return false;

    if (bay.pinLockedOut) {
      this.recordTrialErrorIfActive();
      this.state.retrieveFeedback = {
        type: 'error',
        text: `Bay ${bay.id} is in LOCKOUT_5_FAILS (${CONSTANTS.MAX_PIN_ATTEMPTS}/5 invalid tries). Use Operator Recovery (R8) in Fault Lab.`
      };
      this.emit('kiosk_changed');
      return false;
    }

    if (this.state.retrievePin.length !== 4) {
      this.recordTrialErrorIfActive();
      this.state.retrieveFeedback = { type: 'error', text: 'Enter all 4 digits of your compartment PIN.' };
      this.emit('kiosk_changed');
      return false;
    }

    if (this.state.retrievePin !== bay.pin) {
      this.recordTrialErrorIfActive();
      bay.failedPinAttempts += 1;
      this.state.retrievePin = '';
      if (bay.failedPinAttempts >= CONSTANTS.MAX_PIN_ATTEMPTS) {
        bay.pinLockedOut = true;
        this.addLog(
          'AUTH',
          `Bay ${bay.id} (${bay.receiptId}): 5/5 invalid PIN attempts -> LOCKOUT_5_FAILS engaged; operator recovery required (R8).`
        );
        this.state.retrieveFeedback = {
          type: 'error',
          text: `5/5 wrong PIN attempts. Bay ${bay.id} entered LOCKOUT_5_FAILS. Clear with Master PIN in Fault Lab (R8).`
        };
      } else {
        this.addLog('AUTH', `Bay ${bay.id} (${bay.receiptId}): Invalid PIN attempt (${bay.failedPinAttempts}/5).`);
        this.state.retrieveFeedback = {
          type: 'error',
          text: `Incorrect PIN (${bay.failedPinAttempts}/${CONSTANTS.MAX_PIN_ATTEMPTS}). ${CONSTANTS.MAX_PIN_ATTEMPTS - bay.failedPinAttempts} attempts left.`
        };
      }
      this.emit('pin_failed', { bayId: bay.id });
      return false;
    }

    // Valid PIN! Cut power to 0.0 W -> pulse solenoid -> spring-pop door open!
    const upsNote = this.state.gridOutage ? ` via ${this.getUpsPack().name}` : '';
    bay.powerW = 0.0;
    this.state.retrievePin = '';
    this.state.retrieveFeedback = {
      type: 'info',
      text: `PIN verified. Power cut to 0.0 W -> pulsing 12V solenoid (250 ms${upsNote}) -> P12 plunger popping door open...`
    };
    this.emit('kiosk_changed');

    this.enqueueSolenoidPulse(bay.id, 'UNLOCK_RETRIEVAL', () => {
      bay.status = 'AWAITING_RETRIEVAL';
      bay.doorOpen = true;
      bay.locked = false;
      bay.tamperFlag = false;
      if (this.state.tamperBayId === bay.id) {
        this.state.tamperActive = false;
        this.state.tamperBayId = null;
      }
      this.state.retrieveOpenBayId = bay.id;
      this.state.cutawayBayId = bay.id;
      this.state.cutawayMode = bay.type;
      this.state.retrieveFeedback = null;
      this.addLog(
        'LOCK',
        `Bay ${bay.id} (${bay.receiptId}): PIN verified${upsNote} -> 0.0 W cutoff -> solenoid 250 ms -> door popped open (5° tray, 0 N cable pull).`
      );
      this.emit('door_opened_retrieve', { bayId: bay.id });
    });
    return true;
  }

  takePhoneAndCloseDoor(bayId = null) {
    const id = bayId || this.state.retrieveOpenBayId || this.state.retrieveBayId;
    const bay = this.getBay(id);
    if (!bay || bay.status !== 'AWAITING_RETRIEVAL') return false;

    const summary = {
      bayId: bay.id,
      receiptId: bay.receiptId,
      energyWh: Number(bay.energyWh.toFixed(2)),
      socGainPct: Math.round(bay.estSocGainPct),
      bayType: bay.type,
      upsUsed: this.state.gridOutage
    };

    Object.assign(bay, createBay(bay.id, bay.type, this.state.ambientC));
    this.state.retrieveOpenBayId = null;
    this.state.retrieveReceiptSummary = summary;
    const remaining = this.getRetrievableBays();
    this.state.retrieveBayId = remaining.length ? remaining[0].id : null;

    this.addLog(
      'LOCK',
      `Bay ${summary.bayId} (${summary.receiptId}): Phone retrieved (${summary.energyWh.toFixed(2)} Wh), door closed -> FREE.`
    );

    // If EXP-6 Usability Trial is in RETRIEVE phase, stop stopwatch & open completion form!
    if (this.state.activeTrial && this.state.activeTrial.phase === 'RETRIEVE') {
      const elapsedSec = Math.max(0.1, (this.clock() - this.state.activeTrial.phaseStartMs) / 1000);
      this.state.activeTrial.retrievalSec = Number(elapsedSec.toFixed(1));
      this.state.activeTrial.phase = 'COMPLETE_FORM';
      this.state.activeTrial.pendingUnassisted = 'Y';
      this.state.activeTrial.pendingComment = '';
      this.state.activeTab = 'usability';
    }

    this.emit('retrieval_complete', summary);
    return true;
  }

  // ---------------------------------------------------------------------------
  // ENGINEERING FAULT LAB (R6, R8, R9, R10, EXP-2, EXP-5)
  // ---------------------------------------------------------------------------
  setLabTargetBay(bayId) {
    const bay = this.getBay(bayId);
    if (!bay) return;
    this.state.labTargetBayId = bay.id;
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;
    this.emit('lab_changed');
  }

  triggerSessionExpiry(bayId = null) {
    const target = this.getBay(bayId || this.state.labTargetBayId);
    let bay = target && target.status === 'CHARGING'
      ? target
      : this.state.bays.find(b => b.status === 'CHARGING');

    // If no bay is currently charging, seed the selected bay first so engineer can inspect R6 immediately!
    if (!bay) {
      bay = target || this.state.bays[0];
      bay.hasPhone = true;
      bay.doorOpen = false;
      bay.locked = true;
      bay.pin = bay.pin || '2468';
      bay.receiptId = bay.receiptId || this.genReceiptId();
      bay.energyWh = bay.type === 'C' ? 9.1 : 5.4;
      bay.estSocGainPct = bay.type === 'C' ? 51.5 : 26.0;
    }

    bay.remainingSec = 0;
    bay.powerW = 0.0;
    bay.status = 'EXPIRED';
    bay.locked = true;
    bay.doorOpen = false;
    this.state.labTargetBayId = bay.id;
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;

    this.addLog(
      'PWR',
      `R6 Expiry on Bay ${bay.id} (${bay.receiptId}): Charging cut to 0.0 W, LED -> AMBER, door remains FAIL-SECURE LOCKED until PIN.`
    );
    this.emit('fault_expiry', { bayId: bay.id });
    return bay;
  }

  injectEfuseOverload(bayId = null) {
    const bay = this.getBay(bayId || this.state.labTargetBayId) || this.state.bays[0];
    if (!bay) return null;

    bay.status = 'FAULT_ISOLATED';
    bay.powerW = 0.0;
    bay.faultTripMs = CONSTANTS.EFUSE_TRIP_MS;
    bay.neighborDroopPct = CONSTANTS.NEIGHBOR_DROOP_PCT;
    this.state.labTargetBayId = bay.id;
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;

    const liveOthers = this.state.bays.filter(b => b.id !== bay.id && b.status === 'CHARGING').length;
    this.state.lastDroopEvent = {
      bayId: bay.id,
      tripMs: CONSTANTS.EFUSE_TRIP_MS,
      droopPct: CONSTANTS.NEIGHBOR_DROOP_PCT,
      unaffectedCount: this.state.bays.length - 1,
      liveOthers
    };

    this.addLog(
      'FAULT',
      `R10 / EXP-3 2.5 A eFuse tripped on Bay ${bay.id} in ${CONSTANTS.EFUSE_TRIP_MS} ms (<10 ms); neighbor droop ${CONSTANTS.NEIGHBOR_DROOP_PCT}% (<3%); ${this.state.bays.length - 1} other bays live.`
    );
    this.emit('fault_efuse', this.state.lastDroopEvent);
    return bay;
  }

  simulateForcedTamper(bayId = null) {
    const bay = this.getBay(bayId || this.state.labTargetBayId) || this.state.bays[0];
    if (!bay) return null;

    bay.tamperFlag = true;
    bay.status = 'TAMPER_ALERT';
    bay.powerW = 0.0;
    bay.doorOpen = true; // Forced open without PIN!
    bay.locked = false;
    this.state.tamperActive = true;
    this.state.tamperBayId = bay.id;
    this.state.tamperLatencyMs = CONSTANTS.TAMPER_DETECT_MS;
    this.state.labTargetBayId = bay.id;
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;

    this.addLog(
      'TAMPER',
      `R9 FORCED DOOR TAMPER on Bay ${bay.id}! NC reed triggered in ${CONSTANTS.TAMPER_DETECT_MS} ms (<50 ms fw / <2 s req); power cut to 0.0 W; operator alert dispatched.`
    );
    this.emit('fault_tamper', { bayId: bay.id, latencyMs: CONSTANTS.TAMPER_DETECT_MS });
    return bay;
  }

  setUpsPack(packId) {
    if (!CONSTANTS.UPS_PACKS[packId]) return;
    this.state.upsPackId = packId;
    const pack = this.getUpsPack();
    this.addLog('UPS', `Selected ${pack.name} (${pack.usableWh} Wh usable, ${pack.runtimeH} h @ 14.5 W, ${pack.mcPassPct}% MC pass).`);
    this.emit('ups_changed');
  }

  toggleMainsOutage(forceVal = null) {
    this.state.gridOutage = forceVal !== null ? Boolean(forceVal) : !this.state.gridOutage;
    const pack = this.getUpsPack();

    if (this.state.gridOutage) {
      this.state.upsPercent = 98.0;
      let lockedHeld = 0;
      for (const b of this.state.bays) {
        if (b.status === 'CHARGING') b.powerW = 0.0;
        if (b.locked) lockedHeld += 1;
      }
      this.addLog(
        'UPS',
        `EXP-5 AC MAINS OUTAGE: Bus shed to 0.0 W; ${pack.name} active (${pack.runtimeH} h nom., ${pack.mcPassPct}% MC pass); ${lockedHeld} doors held FAIL-SECURE; PIN retrieval live.`
      );
    } else {
      this.state.upsPercent = 100.0;
      for (const b of this.state.bays) {
        if (b.status === 'CHARGING') {
          b.powerW = b.type === 'C' ? 22.4 : 10.0;
        }
      }
      this.addLog('UPS', `220V AC mains restored — charging outputs resumed; ${pack.name} on float recharge.`);
    }
    this.emit('outage_changed');
  }

  setThermalEnvironment({ ambientC, fanOn }) {
    if (ambientC === 24 || ambientC === 32) this.state.ambientC = ambientC;
    if (typeof fanOn === 'boolean') this.state.fanOn = fanOn;

    const prof = this.getThermalProfile();
    for (const b of this.state.bays) {
      if (b.status === 'CHARGING') {
        b.tempC = b.type === 'W' ? prof.qiPeakPhoneC : prof.wiredPeakPhoneC;
      } else {
        b.tempC = this.state.ambientC;
      }
    }

    this.addLog(
      'THERM',
      `EXP-2 Environment: ${prof.label} -> Modeled Qi phone ${prof.qiPeakPhoneC.toFixed(1)}°C (${prof.plaStatus} | ${prof.petgStatus}).`
    );
    this.emit('thermal_changed', prof);
  }

  operatorMasterRecovery(enteredPin, bayId = null) {
    const clean = String(enteredPin || '').trim();
    const bay = this.getBay(bayId || this.state.labTargetBayId);

    if (clean !== CONSTANTS.OPERATOR_MASTER_PIN) {
      this.state.opsFeedback = {
        type: 'error',
        text: `Invalid Master PIN. Demo bench credential is ${CONSTANTS.OPERATOR_MASTER_PIN} (always masked in logs).`
      };
      this.addLog('AUTH', 'Operator recovery rejected — invalid Master PIN (OP: ****).');
      this.emit('ops_changed');
      return false;
    }

    if (!bay) return false;
    const oldStatus = bay.status;
    const oldReceipt = bay.receiptId || 'NO-SESSION';
    bay.powerW = 0.0;

    this.enqueueSolenoidPulse(bay.id, 'OPS_RECOVERY', () => {
      if (this.state.tamperBayId === bay.id) {
        this.state.tamperActive = false;
        this.state.tamperBayId = null;
      }
      if (bay.hasPhone) {
        bay.status = 'AWAITING_RETRIEVAL';
        bay.doorOpen = true;
        bay.locked = false;
        bay.pinLockedOut = false;
        bay.failedPinAttempts = 0;
        bay.tamperFlag = false;
        this.state.retrieveOpenBayId = bay.id;
      } else {
        Object.assign(bay, createBay(bay.id, bay.type, this.state.ambientC));
      }
      this.state.overrideRodActive = false;
      this.state.opsPinInput = '';
      this.state.opsFeedback = {
        type: 'success',
        text: `R8 Recovery complete on Bay ${bay.id} (cleared ${oldStatus}, ${oldReceipt}). Power isolated (0.0 W), OP: **** logged.`
      };
      this.addLog(
        'OPS',
        `R8 Operator Recovery OP: ${clean} on Bay ${bay.id} (${oldReceipt}, was ${oldStatus}) -> cleared alarms/lockout, power 0.0 W.`
      );
      this.emit('ops_recovered', { bayId: bay.id });
    });
    return true;
  }

  pullManualOverrideRod(bayId = null) {
    const bay = this.getBay(bayId || this.state.labTargetBayId) || this.state.bays[0];
    if (!bay) return null;

    this.state.overrideRodActive = true;
    bay.overridePulled = true;
    bay.powerW = 0.0;
    bay.locked = false;
    bay.doorOpen = true;
    bay.pinLockedOut = false;
    if (bay.hasPhone) {
      bay.status = 'AWAITING_RETRIEVAL';
      this.state.retrieveOpenBayId = bay.id;
    } else {
      bay.status = 'FREE';
    }
    this.state.cutawayBayId = bay.id;
    this.state.cutawayMode = bay.type;
    this.state.opsFeedback = {
      type: 'success',
      text: `Ø6 mm stainless override rod pulled on Bay ${bay.id} — latch mechanically retracted with 0.0 W coil power.`
    };
    this.addLog(
      'OPS',
      `R8 Mechanical Override: Ø6 mm stainless rod pulled on Bay ${bay.id} -> solenoid latch bypassed at 0.0 W.`
    );
    this.emit('override_pulled', { bayId: bay.id });
    return bay;
  }

  releaseOverrideRod() {
    this.state.overrideRodActive = false;
    for (const b of this.state.bays) b.overridePulled = false;
    this.emit('override_released');
  }

  // ---------------------------------------------------------------------------
  // SIMULATION TICK (1 Hz real tick, scaled by simSpeed = 1 or 60)
  // ---------------------------------------------------------------------------
  tick(realDeltaSec = 1) {
    const simDeltaSec = realDeltaSec * this.state.simSpeed;
    const prof = this.getThermalProfile();
    let changed = false;

    for (const bay of this.state.bays) {
      if (bay.status === 'CHARGING') {
        if (this.state.gridOutage) {
          bay.powerW = 0.0;
          bay.tempC = Number(Math.max(this.state.ambientC, bay.tempC - 0.15 * realDeltaSec).toFixed(1));
        } else {
          const prevSec = bay.remainingSec;
          bay.remainingSec = Math.max(0, bay.remainingSec - simDeltaSec);
          const actualDt = prevSec - bay.remainingSec;
          const progress = 1 - bay.remainingSec / CONSTANTS.SESSION_DURATION_SEC;

          // CC/CV taper curve matching EXP-1 (~51.5% USB-C PD 20-30W, ~26% Qi 10W aligned)
          const powerW = bay.type === 'C'
            ? (25.5 - progress * 5.8)
            : (10.4 - progress * 1.4);
          bay.powerW = Number(powerW.toFixed(1));
          bay.energyWh = Number((bay.energyWh + (bay.powerW * actualDt) / 3600).toFixed(3));
          const battEff = bay.type === 'C' ? 0.89 : 0.84;
          bay.estSocGainPct = Number(Math.min(62, ((bay.energyWh * battEff) / 17.5) * 100).toFixed(1));

          const targetTemp = bay.type === 'W' ? prof.qiPeakPhoneC : prof.wiredPeakPhoneC;
          const rate = Math.min(1, 0.06 * realDeltaSec * (this.state.simSpeed === 60 ? 3 : 1));
          bay.tempC = Number((bay.tempC + (targetTemp - bay.tempC) * rate).toFixed(1));

          if (bay.remainingSec <= 0) {
            bay.remainingSec = 0;
            bay.status = 'EXPIRED';
            bay.powerW = 0.0;
            bay.locked = true; // R6: stays locked!
            this.addLog(
              'PWR',
              `R6 Expiry: Bay ${bay.id} (${bay.receiptId}) reached 30:00 -> output cut to 0.0 W, LED AMBER, door LOCKED.`
            );
          }
        }
        changed = true;
      } else if (Math.abs(bay.tempC - this.state.ambientC) > 0.15) {
        bay.tempC = Number((bay.tempC + (this.state.ambientC - bay.tempC) * 0.08 * realDeltaSec).toFixed(1));
        changed = true;
      }
    }

    if (this.state.gridOutage && this.state.upsPercent > 2) {
      const pack = this.getUpsPack();
      const drainPctPerSec = 100 / (pack.runtimeH * 3600);
      this.state.upsPercent = Number(Math.max(2, this.state.upsPercent - drainPctPerSec * simDeltaSec).toFixed(2));
      changed = true;
    }

    if (changed) {
      this.emit('tick');
    }
  }

  // ---------------------------------------------------------------------------
  // EXP-6 LIVE USABILITY TEST RUNNER (n >= 15 Campus Volunteer Protocol)
  // ---------------------------------------------------------------------------
  getNextParticipantId() {
    const used = new Set(this.state.usabilityTrials.map(t => t.participantId));
    let n = this.state.usabilityTrials.length + 1;
    while (used.has(`P${String(n).padStart(2, '0')}`)) n += 1;
    return `P${String(n).padStart(2, '0')}`;
  }

  startUsabilityTrial({ participantId, bayMode = 'USB-C' } = {}) {
    const pid = (participantId || this.getNextParticipantId()).trim() || this.getNextParticipantId();
    const cleanMode = bayMode === 'Qi' ? 'Qi' : 'USB-C';
    const typeCode = cleanMode === 'Qi' ? 'W' : 'C';

    // Ensure at least one FREE bay of that type exists
    const freeBay = this.state.bays.find(b => b.type === typeCode && b.status === 'FREE');
    if (!freeBay) {
      const firstOfType = this.state.bays.find(b => b.type === typeCode);
      if (firstOfType) {
        Object.assign(firstOfType, createBay(firstOfType.id, firstOfType.type, this.state.ambientC));
      }
    }

    this.state.activeTrial = {
      participantId: pid,
      bayMode: cleanMode,
      phase: 'DEPOSIT',
      phaseStartMs: this.clock(),
      depositSec: 0,
      retrievalSec: 0,
      errors: 0,
      bayId: null,
      pendingUnassisted: 'Y',
      pendingComment: ''
    };

    // Switch cleanly into Student Kiosk Deposit Step 1
    this.state.activeTab = 'kiosk';
    this.state.kioskSubMode = 'deposit';
    this.state.selectedType = typeCode;
    this.state.depositStep = 1;
    this.state.depositFeedback = null;
    this.state.paymentStatus = 'IDLE';
    this.state.draftReceiptId = null;
    this.state.pinInput = '';
    this.state.pinFirst = '';
    this.state.pinStage = 'enter';

    this.addLog('EXP6', `Started timed usability trial ${pid} (${cleanMode}) — Deposit stopwatch running.`);
    this.emit('trial_started', this.state.activeTrial);
    return this.state.activeTrial;
  }

  cancelUsabilityTrial() {
    if (!this.state.activeTrial) return;
    const pid = this.state.activeTrial.participantId;
    this.state.activeTrial = null;
    this.addLog('EXP6', `Cancelled in-progress usability trial ${pid} (not recorded).`);
    this.emit('trial_cancelled');
  }

  saveCompletedUsabilityTrial({ unassisted = 'Y', comment = '' } = {}) {
    const t = this.state.activeTrial;
    if (!t || t.phase !== 'COMPLETE_FORM') return null;

    const depositSec = Number(t.depositSec.toFixed(1));
    const retrievalSec = Number(t.retrievalSec.toFixed(1));
    const totalSec = Number((depositSec + retrievalSec).toFixed(1));
    const totalMin = Number((totalSec / 60).toFixed(2));
    const unassistedFlag = String(unassisted).toUpperCase() === 'N' ? 'N' : 'Y';
    const verdict = totalSec < 300 && unassistedFlag === 'Y' ? 'PASS' : 'FAIL';

    const record = {
      id: `${t.participantId}-${this.clock()}`,
      participantId: t.participantId,
      bayMode: t.bayMode,
      depositSec,
      retrievalSec,
      unassisted: unassistedFlag,
      errors: t.errors,
      totalSec,
      totalMin,
      verdict,
      comment: String(comment || '').trim()
    };

    this.state.usabilityTrials.push(record);
    this.state.activeTrial = null;
    this.addLog(
      'EXP6',
      `Saved ${record.participantId} (${record.bayMode}): ${record.depositSec}s + ${record.retrievalSec}s = ${record.totalMin} min, Unassisted=${record.unassisted}, Errors=${record.errors} -> ${record.verdict}.`
    );
    this.emit('trial_saved', record);
    return record;
  }

  updateUsabilityTrial(index, patch) {
    const rec = this.state.usabilityTrials[index];
    if (!rec) return null;
    if (patch.participantId !== undefined) rec.participantId = String(patch.participantId).trim() || rec.participantId;
    if (patch.unassisted !== undefined) rec.unassisted = String(patch.unassisted).toUpperCase() === 'N' ? 'N' : 'Y';
    if (patch.errors !== undefined) rec.errors = Math.max(0, Number(patch.errors) || 0);
    if (patch.comment !== undefined) rec.comment = String(patch.comment);
    rec.totalSec = Number((rec.depositSec + rec.retrievalSec).toFixed(1));
    rec.totalMin = Number((rec.totalSec / 60).toFixed(2));
    rec.verdict = rec.totalSec < 300 && rec.unassisted === 'Y' ? 'PASS' : 'FAIL';
    this.emit('trials_updated');
    return rec;
  }

  deleteUsabilityTrial(index) {
    if (index < 0 || index >= this.state.usabilityTrials.length) return;
    this.state.usabilityTrials.splice(index, 1);
    this.emit('trials_updated');
  }

  loadUsabilityTrials(records) {
    if (!Array.isArray(records)) return;
    this.state.usabilityTrials = records.map(r => ({
      id: r.id || `${r.participantId}-${Math.random().toString(36).slice(2, 7)}`,
      participantId: String(r.participantId || 'P01'),
      bayMode: r.bayMode === 'Qi' ? 'Qi' : 'USB-C',
      depositSec: Number(r.depositSec) || 0,
      retrievalSec: Number(r.retrievalSec) || 0,
      unassisted: r.unassisted === 'N' ? 'N' : 'Y',
      errors: Math.max(0, Number(r.errors) || 0),
      totalSec: Number(((Number(r.depositSec) || 0) + (Number(r.retrievalSec) || 0)).toFixed(1)),
      totalMin: Number((((Number(r.depositSec) || 0) + (Number(r.retrievalSec) || 0)) / 60).toFixed(2)),
      verdict: ((Number(r.depositSec) || 0) + (Number(r.retrievalSec) || 0)) < 300 && r.unassisted !== 'N' ? 'PASS' : 'FAIL',
      comment: String(r.comment || '')
    }));
    this.emit('trials_updated');
  }

  getUsabilitySummary() {
    const list = this.state.usabilityTrials;
    const n = list.length;
    if (n === 0) {
      return {
        n: 0,
        passCount: 0,
        passRatePct: null,
        meanMin: null,
        medianMin: null,
        maxMin: null,
        totalErrors: 0,
        gateStatus: 'PENDING (0 / 15)'
      };
    }
    const passCount = list.filter(t => t.verdict === 'PASS').length;
    const passRatePct = Number(((passCount / n) * 100).toFixed(1));
    const sorted = list.map(t => t.totalMin).sort((a, b) => a - b);
    const meanMin = Number((sorted.reduce((a, b) => a + b, 0) / n).toFixed(2));
    const mid = Math.floor(n / 2);
    const medianMin = Number((n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
    const maxMin = Number(sorted[n - 1].toFixed(2));
    const totalErrors = list.reduce((s, t) => s + t.errors, 0);
    const gateStatus = n < 15
      ? `COLLECTING (${n} / 15)`
      : (passRatePct >= 95.0 ? 'PASS (>=95% & n>=15)' : 'BELOW TARGET (<95%)');

    return { n, passCount, passRatePct, meanMin, medianMin, maxMin, totalErrors, gateStatus };
  }

  exportUsabilityCsv() {
    const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = CONSTANTS.EXP6_CSV_COLUMNS.map(esc).join(',');
    const rows = this.state.usabilityTrials.map(t => [
      t.participantId,
      t.bayMode,
      t.depositSec.toFixed(1),
      t.retrievalSec.toFixed(1),
      t.unassisted,
      t.errors,
      t.totalSec.toFixed(1),
      t.totalMin.toFixed(2),
      t.verdict,
      t.comment
    ].map(esc).join(','));
    return [header, ...rows].join('\n');
  }

  // Seed a clean, realistic live demonstration state for showcasing (NEVER seeds fake EXP-6 trials!)
  seedShowcaseState(kind = 'default') {
    if (kind === 'default') {
      const b1 = this.getBay('1C');
      const b2 = this.getBay('2C');
      const bW = this.getBay('1W');
      if (b1) {
        Object.assign(b1, {
          status: 'CHARGING', hasPhone: true, locked: true, doorOpen: false,
          pin: '1482', receiptId: 'REC-8401', remainingSec: 1245,
          powerW: 23.4, energyWh: 3.42, estSocGainPct: 17.4, tempC: 30.8,
          priceUzs: 5000, payMethod: 'Payme QR'
        });
      }
      if (b2) {
        Object.assign(b2, {
          status: 'EXPIRED', hasPhone: true, locked: true, doorOpen: false,
          pin: '3905', receiptId: 'REC-8402', remainingSec: 0,
          powerW: 0.0, energyWh: 9.18, estSocGainPct: 46.7, tempC: 26.4,
          priceUzs: 5000, payMethod: 'Uzum QR'
        });
      }
      if (bW) {
        Object.assign(bW, {
          status: 'CHARGING', hasPhone: true, locked: true, doorOpen: false,
          pin: '5049', receiptId: 'REC-8403', remainingSec: 940,
          powerW: 10.0, energyWh: 2.38, estSocGainPct: 11.4, tempC: 32.7,
          priceUzs: 5000, payMethod: 'NFC Card'
        });
      }
      this.state.selectedBayId = '3C';
      this.state.labTargetBayId = '1W';
      this.state.cutawayBayId = '1W';
      this.state.cutawayMode = 'W';
      this.addLog('LOCK', 'Bay 1C (REC-8401): USB-C PD active (PIN: ****).');
      this.addLog('PWR', 'Bay 2C (REC-8402): 30-min session EXPIRED -> 0.0 W cutoff, door LOCKED (R6).');
      this.addLog('LOCK', 'Bay 1W (REC-8403): Qi 10 W aligned charging active (32.7°C @ 24°C Lab).');
    }
    this.emit('seeded');
  }
}
