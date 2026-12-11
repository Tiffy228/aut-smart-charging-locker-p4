/**
 * FSE 100 Team 4 — Project 4: AUT Smart Phone-Charging Locker
 * Live Interactive Three.js r186 Digital Twin Engine (scene3d.js)
 *
 * Implements 3 switchable hardware assemblies on a sunlit architectural studio canvas:
 *   1. Compact v3 Pilot (10C+2W, 0.72 x 1.05 x 0.30 m + toggleable +0.20 m ADA pedestal)
 *   2. Master v2 (12C+4W, 0.86 x 1.52 x 0.34 m, integrated 0.40 m plinth, top 120 mm exhaust fan)
 *   3. 1:1 Single Bay Cutaway (220 x 250 x 84 mm, 4.62 L) with animated 12V brass solenoid,
 *      P12 spring-pop plunger, Ø6 mm stainless override rod, spinning 80 mm fan, 5° sloped tray,
 *      swappable 280 mm USB-C U-loop cable vs multi-turn copper Ø72 mm Qi coil + 9-fin heatsink.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { formatMMSS } from './fsm.js';

const PALETTE = {
  bg: 0xedf1f5,
  floor: 0xe3e9f0,
  navy: 0x1c3d6e,
  navyDark: 0x112545,
  navyTrim: 0x264e89,
  doorWhite: 0xf7f9fc,
  aluminum: 0xcbd5e1,
  steel: 0x94a3b8,
  darkInterior: 0x24344d,
  cobalt: 0x1d63dc,
  teal: 0x0d8a7b,
  orange: 0xea580c,
  brass: 0xe0ae38,
  copper: 0xd4763c,
  pcbGreen: 0x15734e,
  phoneBody: 0x1e293b,
  ledFree: 0x16a34a,
  ledOccupied: 0xdc2626,
  ledExpired: 0xd97706,
  ledSetup: 0x2563eb,
  ledFault: 0xef4444
};

function makeLabelTexture(text, subtext, {
  width = 256,
  height = 128,
  bg = '#f7f9fc',
  fg = '#13294b',
  accent = '#1d63dc',
  align = 'left'
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top or left architectural accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 12, height);

  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  const tx = align === 'center' ? width / 2 : 28;
  ctx.font = '700 44px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(text, tx, subtext ? height * 0.39 : height * 0.52);

  if (subtext) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(subtext, tx, height * 0.74);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeHeaderTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#13294b';
  ctx.fillRect(0, 0, 1024, 220);

  // Crisp Swiss accent divider bar
  const grad = ctx.createLinearGradient(44, 0, 980, 0);
  grad.addColorStop(0, '#1d63dc');
  grad.addColorStop(0.65, '#0d8a7b');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(44, 178, 936, 8);

  // AUT Emblem box
  ctx.fillStyle = '#1d63dc';
  ctx.fillRect(44, 42, 108, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AUT', 98, 98);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 46px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(title, 178, 76);

  ctx.fillStyle = '#bfdbfe';
  ctx.font = '500 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(subtitle, 178, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeAdaTagTexture(text, color = '#16a34a') {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 360, 72);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 354, 66);

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 14, 72);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 25px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 28, 37);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class LockerDigitalTwin3D {
  constructor(containerEl, { onBayClick } = {}) {
    this.container = containerEl;
    this.onBayClick = onBayClick || (() => {});
    this.disposed = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.bg);
    this.scene.fog = new THREE.Fog(PALETTE.bg, 8, 22);

    const w = Math.max(containerEl.clientWidth, 320);
    const h = Math.max(containerEl.clientHeight, 320);

    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.02, 50);
    this.camera.position.set(1.25, 1.05, 2.05);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    containerEl.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 0.65;
    this.controls.maxDistance = 6.2;
    this.controls.target.set(0, 0.68, 0);

    // Camera transition state
    this.camAnim = null;
    this.controls.addEventListener('start', () => {
      this.camAnim = null; // Immediately yield camera to user drag!
    });

    // Raycasting
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.hoveredBayId = null;
    this.clickableMeshes = [];

    // Live 3D Touchscreen CanvasTexture (shared between v3 and v2)
    this.screenCanvas = document.createElement('canvas');
    this.screenCanvas.width = 512;
    this.screenCanvas.height = 340;
    this.screenCtx = this.screenCanvas.getContext('2d');
    this.screenTexture = new THREE.CanvasTexture(this.screenCanvas);
    this.screenTexture.colorSpace = THREE.SRGBColorSpace;
    this.screenTexture.anisotropy = 4;

    // Materials cache (for clean disposal)
    this.materials = this.createSharedMaterials();

    // Build studio environment & lighting
    this.setupLightingAndStudio();

    // Build all 3 assemblies and manage visibility cleanly
    this.v3Rig = this.buildStationRig('v3');
    this.v2Rig = this.buildStationRig('v2');
    this.cutawayRig = this.buildCutawayRig();

    this.scene.add(this.v3Rig.root);
    this.scene.add(this.v2Rig.root);
    this.scene.add(this.cutawayRig.root);

    // ADA Reach Envelope Overlay (380-1220 mm)
    this.adaRig = this.buildAdaOverlay();
    this.scene.add(this.adaRig.root);

    this.currentMode = 'v3';
    this.lastState = null;
    this.fanSpinSpeed = 9.0;

    // Timer & animation loop
    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.bindEvents();
    this.setVisibleMode('v3', true);

    this.renderer.setAnimationLoop(() => this.animate());
  }

  createSharedMaterials() {
    return {
      navyBody: new THREE.MeshStandardMaterial({ color: PALETTE.navy, roughness: 0.42, metalness: 0.25 }),
      navyDark: new THREE.MeshStandardMaterial({ color: PALETTE.navyDark, roughness: 0.55, metalness: 0.2 }),
      navyTrim: new THREE.MeshStandardMaterial({ color: PALETTE.navyTrim, roughness: 0.38, metalness: 0.3 }),
      doorPanel: new THREE.MeshStandardMaterial({ color: PALETTE.doorWhite, roughness: 0.34, metalness: 0.08 }),
      pedestalWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.06 }),
      aluminum: new THREE.MeshStandardMaterial({ color: PALETTE.aluminum, roughness: 0.28, metalness: 0.72 }),
      brushedAl: new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.24, metalness: 0.82 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 }),
      darkInterior: new THREE.MeshStandardMaterial({ color: PALETTE.darkInterior, roughness: 0.72, metalness: 0.12 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.02 }),
      cobalt: new THREE.MeshStandardMaterial({ color: PALETTE.cobalt, roughness: 0.35, metalness: 0.18 }),
      teal: new THREE.MeshStandardMaterial({ color: PALETTE.teal, roughness: 0.34, metalness: 0.15 }),
      tealGlass: new THREE.MeshPhysicalMaterial({
        color: PALETTE.teal,
        roughness: 0.2,
        metalness: 0.05,
        transparent: true,
        opacity: 0.52
      }),
      orange: new THREE.MeshStandardMaterial({ color: PALETTE.orange, roughness: 0.36, metalness: 0.12 }),
      brass: new THREE.MeshStandardMaterial({ color: PALETTE.brass, roughness: 0.22, metalness: 0.88 }),
      copper: new THREE.MeshStandardMaterial({ color: PALETTE.copper, roughness: 0.2, metalness: 0.92 }),
      pcb: new THREE.MeshStandardMaterial({ color: PALETTE.pcbGreen, roughness: 0.55, metalness: 0.1 }),
      phoneBody: new THREE.MeshStandardMaterial({ color: PALETTE.phoneBody, roughness: 0.28, metalness: 0.55 }),
      acrylicLid: new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: 0.26,
        depthWrite: false
      }),
      screenMat: new THREE.MeshStandardMaterial({
        map: this.screenTexture,
        emissiveMap: this.screenTexture,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.36,
        roughness: 0.22,
        metalness: 0.05
      })
    };
  }

  setupLightingAndStudio() {
    // Balanced 3-point sunlit architectural lighting
    const hemi = new THREE.HemisphereLight(0xf8fbff, 0xd4dee9, 1.38);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.95);
    keyLight.position.set(2.4, 3.8, 2.9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -1.7;
    keyLight.shadow.camera.right = 1.7;
    keyLight.shadow.camera.top = 2.0;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.015;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.92);
    fillLight.position.set(-2.6, 2.2, 1.8);
    this.scene.add(fillLight);

    const rightBounce = new THREE.DirectionalLight(0xeef6ff, 0.68);
    rightBounce.position.set(3.2, 1.4, -0.4);
    this.scene.add(rightBounce);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.72);
    rimLight.position.set(-0.6, 2.4, -2.8);
    this.scene.add(rimLight);

    // Studio floor shadow catcher + crisp architectural grid
    const floorGeo = new THREE.CircleGeometry(9, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: PALETTE.floor,
      roughness: 0.92,
      metalness: 0.02
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle engineering reference grid on floor
    const grid = new THREE.GridHelper(4.8, 24, 0xc3cfdd, 0xd8e1eb);
    grid.position.y = 0.001;
    grid.material.opacity = 0.55;
    grid.material.transparent = true;
    this.scene.add(grid);
  }

  // ---------------------------------------------------------------------------
  // STATION BUILDER (Compact v3 Pilot 10C+2W & Master v2 12C+4W)
  // ---------------------------------------------------------------------------
  buildStationRig(mode) {
    const isV2 = mode === 'v2';
    const W = isV2 ? 0.86 : 0.72;
    const H = isV2 ? 1.52 : 1.05;
    const D = isV2 ? 0.34 : 0.30;
    const rows = isV2 ? 8 : 6;
    const bayMinY = isV2 ? 0.414 : 0.250; // relative to cabinet bottom!
    const bayMaxY = isV2 ? 1.206 : 0.842;
    const rowPitch = (bayMaxY - bayMinY) / (rows - 1);
    const bayW = isV2 ? 0.26 : 0.215;
    const bayH = rowPitch - 0.012;
    const bayD = D - 0.04;

    const root = new THREE.Group();
    const cabinet = new THREE.Group();
    root.add(cabinet);

    // Toggleable +200 mm ADA Pedestal (only for v3; v2 has integrated 400 mm plinth)
    let pedestal = null;
    if (!isV2) {
      pedestal = new THREE.Group();
      const pedBase = new THREE.Mesh(
        new THREE.BoxGeometry(W + 0.03, 0.175, D + 0.03),
        this.materials.pedestalWhite
      );
      pedBase.position.set(0, 0.10, 0);
      pedBase.castShadow = true;
      pedBase.receiveShadow = true;
      pedestal.add(pedBase);

      // Dark recessed toe kick
      const toeKick = new THREE.Mesh(
        new THREE.BoxGeometry(W - 0.02, 0.025, D - 0.02),
        this.materials.navyDark
      );
      toeKick.position.set(0, 0.0125, 0);
      pedestal.add(toeKick);

      // Front architectural louver grooves on pedestal
      for (let i = 0; i < 3; i += 1) {
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(W * 0.56, 0.008, 0.006),
          this.materials.aluminum
        );
        slot.position.set(0, 0.068 + i * 0.024, (D + 0.03) / 2 + 0.001);
        pedestal.add(slot);
      }

      // Small "+200 mm ADA Pedestal" plaque on front right
      const pedTag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.032),
        new THREE.MeshBasicMaterial({ map: makeAdaTagTexture('+200 mm ADA Base', '#1d63dc') })
      );
      pedTag.position.set(0, 0.155, (D + 0.03) / 2 + 0.002);
      pedestal.add(pedTag);

      root.add(pedestal);
    }

    // True Hollow-Bay Chassis Architecture:
    // Rear core (electronics/thermal plenum) + Left/Right outer cheeks + Top header + Bottom plinth + Center column!
    // This leaves genuine recessed 140 mm deep locker cavities so opening ANY door exposes the 5° tray, cable/Qi pad & phone!
    const cavityDepth = 0.14;
    const rearCoreDepth = D - cavityDepth;
    const rearCore = new THREE.Mesh(
      new THREE.BoxGeometry(W, H, rearCoreDepth),
      this.materials.navyBody
    );
    rearCore.position.set(0, H / 2, -cavityDepth / 2);
    rearCore.castShadow = true;
    rearCore.receiveShadow = true;
    cabinet.add(rearCore);

    // Outer left & right full-depth side walls
    const sideWallT = 0.018;
    for (const sx of [-1, 1]) {
      const sideWall = new THREE.Mesh(
        new THREE.BoxGeometry(sideWallT, H, cavityDepth),
        this.materials.navyBody
      );
      sideWall.position.set(sx * (W / 2 - sideWallT / 2), H / 2, D / 2 - cavityDepth / 2);
      sideWall.castShadow = true;
      sideWall.receiveShadow = true;
      cabinet.add(sideWall);
    }

    // Full-depth top header block above bays
    const headerBlockH = H - (bayMaxY + bayH * 0.5);
    const topBlock = new THREE.Mesh(
      new THREE.BoxGeometry(W, headerBlockH, cavityDepth),
      this.materials.navyBody
    );
    topBlock.position.set(0, H - headerBlockH / 2, D / 2 - cavityDepth / 2);
    topBlock.castShadow = true;
    cabinet.add(topBlock);

    // Full-depth lower base block below bays
    const lowerBlockH = bayMinY - bayH * 0.5;
    const botBlock = new THREE.Mesh(
      new THREE.BoxGeometry(W, lowerBlockH, cavityDepth),
      this.materials.navyBody
    );
    botBlock.position.set(0, lowerBlockH / 2, D / 2 - cavityDepth / 2);
    botBlock.castShadow = true;
    cabinet.add(botBlock);

    // Full-depth center console column block separating left & right bay stacks
    const centerBlockW = W - 2 * (bayW + 0.022) + 0.008;
    const centerBlock = new THREE.Mesh(
      new THREE.BoxGeometry(centerBlockW, bayMaxY - bayMinY + bayH, cavityDepth),
      this.materials.navyBody
    );
    centerBlock.position.set(0, (bayMaxY + bayMinY) / 2, D / 2 - cavityDepth / 2);
    cabinet.add(centerBlock);

    // Side structural chamfers / machined aluminum edge trims
    for (const sx of [-1, 1]) {
      const sideTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, H - 0.02, 0.012),
        this.materials.aluminum
      );
      sideTrim.position.set(sx * (W / 2 - 0.004), H / 2, D / 2 + 0.001);
      cabinet.add(sideTrim);
    }

    // Integrated 400 mm plinth visual band for Master v2
    if (isV2) {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(W + 0.02, 0.34, D + 0.02),
        this.materials.navyDark
      );
      plinth.position.set(0, 0.17, 0);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      cabinet.add(plinth);
      for (let i = 0; i < 4; i += 1) {
        const louver = new THREE.Mesh(
          new THREE.BoxGeometry(W * 0.72, 0.01, 0.008),
          this.materials.navyTrim
        );
        louver.position.set(0, 0.10 + i * 0.034, (D + 0.02) / 2 + 0.002);
        cabinet.add(louver);
      }
    } else {
      // Compact v3 lower ventilation louvers
      for (let i = 0; i < 3; i += 1) {
        const louver = new THREE.Mesh(
          new THREE.BoxGeometry(W * 0.74, 0.008, 0.006),
          this.materials.navyDark
        );
        louver.position.set(0, 0.055 + i * 0.024, D / 2 + 0.002);
        cabinet.add(louver);
      }
    }

    // Header fascia plaque
    const headerH = isV2 ? 0.21 : 0.145;
    const headerTex = makeHeaderTexture(
      isV2 ? 'AUT Smart Charging Station' : 'AUT Smart Charging Pilot',
      isV2 ? 'Master v2  |  12C USB-C PD + 4W Qi  |  414–1206 mm ADA' : 'Compact v3  |  10C USB-C PD + 2W Qi  |  450–1042 mm ADA'
    );
    const headerPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.04, headerH),
      new THREE.MeshBasicMaterial({ map: headerTex })
    );
    headerPlane.position.set(0, H - headerH / 2 - 0.015, D / 2 + 0.003);
    cabinet.add(headerPlane);

    // Center Kiosk Console Column (Live Touchscreen + 3x4 Keypad + QR/NFC Pad)
    const centerW = isV2 ? 0.25 : 0.21;
    const consoleTopY = bayMaxY + bayH * 0.48;
    const consoleBotY = bayMinY - bayH * 0.48;
    const consoleH = consoleTopY - consoleBotY;
    const consoleMidY = (consoleTopY + consoleBotY) / 2;

    const consoleBezel = new THREE.Mesh(
      new THREE.BoxGeometry(centerW, consoleH, 0.014),
      this.materials.navyDark
    );
    consoleBezel.position.set(0, consoleMidY, D / 2 + 0.004);
    cabinet.add(consoleBezel);

    // Live CanvasTexture Touchscreen (7" on v3, 10.1" on v2)
    const screenW = isV2 ? 0.215 : 0.175;
    const screenH = isV2 ? 0.14 : 0.115;
    const screenY = consoleTopY - screenH / 2 - 0.032;

    const screenFrame = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 0.014, screenH + 0.014, 0.012),
      this.materials.aluminum
    );
    screenFrame.position.set(0, screenY, D / 2 + 0.009);
    cabinet.add(screenFrame);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(screenW, screenH),
      this.materials.screenMat
    );
    screenMesh.position.set(0, screenY, D / 2 + 0.016);
    cabinet.add(screenMesh);

    // 3x4 Tactile Stainless Keypad below screen
    const keypadY = screenY - screenH / 2 - (isV2 ? 0.13 : 0.10);
    const kpPanel = new THREE.Mesh(
      new THREE.BoxGeometry(centerW * 0.72, isV2 ? 0.15 : 0.125, 0.01),
      this.materials.navyTrim
    );
    kpPanel.position.set(0, keypadY, D / 2 + 0.01);
    cabinet.add(kpPanel);

    const keySpacingX = isV2 ? 0.038 : 0.031;
    const keySpacingY = isV2 ? 0.031 : 0.026;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const keyBtn = new THREE.Mesh(
          new THREE.BoxGeometry(keySpacingX * 0.72, keySpacingY * 0.72, 0.009),
          this.materials.steel
        );
        keyBtn.position.set(
          (c - 1) * keySpacingX,
          keypadY + (1.5 - r) * keySpacingY,
          D / 2 + 0.016
        );
        cabinet.add(keyBtn);
      }
    }

    // QR + NFC Payment Reader Module
    const qrY = keypadY - (isV2 ? 0.145 : 0.115);
    const nfcBox = new THREE.Mesh(
      new THREE.BoxGeometry(centerW * 0.72, isV2 ? 0.105 : 0.088, 0.012),
      this.materials.doorPanel
    );
    nfcBox.position.set(0, qrY, D / 2 + 0.01);
    cabinet.add(nfcBox);

    const nfcRing = new THREE.Mesh(
      new THREE.RingGeometry(0.018, 0.024, 24),
      new THREE.MeshBasicMaterial({ color: PALETTE.cobalt, side: THREE.DoubleSide })
    );
    nfcRing.position.set(0, qrY, D / 2 + 0.017);
    cabinet.add(nfcRing);

    // Construct all Locker Bays (Left & Right columns)
    const bayEntries = new Map();
    const bayIds = isV2
      ? [
          // Left column (top to bottom): 1C..8C
          '1C', '2C', '3C', '4C', '5C', '6C', '7C', '8C',
          // Right column (top to bottom): 9C..12C, 1W..4W
          '9C', '10C', '11C', '12C', '1W', '2W', '3W', '4W'
        ]
      : [
          // Left column (top to bottom): 1C..6C
          '1C', '2C', '3C', '4C', '5C', '6C',
          // Right column (top to bottom): 7C..10C, 1W..2W
          '7C', '8C', '9C', '10C', '1W', '2W'
        ];

    const colOffsetX = W / 2 - bayW / 2 - 0.022;

    bayIds.forEach((bayId, idx) => {
      const col = idx < rows ? 0 : 1; // 0 = left, 1 = right
      const rowFromTop = idx % rows;
      const cx = col === 0 ? -colOffsetX : colOffsetX;
      const cy = bayMaxY - rowFromTop * rowPitch;
      const isWired = bayId.endsWith('C');

      const bayGroup = new THREE.Group();
      bayGroup.position.set(cx, cy, D / 2);
      cabinet.add(bayGroup);

      // Recessed true bay floor & divider shelf + interior liner
      const cavityFloor = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.004, 0.008, 0.135),
        this.materials.navyTrim
      );
      cavityFloor.position.set(0, -bayH / 2 + 0.002, -0.068);
      bayGroup.add(cavityFloor);

      const cavityBack = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.008, bayH - 0.008, 0.008),
        this.materials.darkInterior
      );
      cavityBack.position.set(0, 0, -0.134);
      bayGroup.add(cavityBack);

      // Internal 5° forward-sloped tray
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.024, 0.006, 0.12),
        this.materials.aluminum
      );
      tray.position.set(0, -bayH * 0.34, -0.065);
      tray.rotation.x = THREE.MathUtils.degToRad(5);
      bayGroup.add(tray);

      // Internal Wired USB-C Cable OR Teal Ø72 mm Qi Pad
      if (isWired) {
        const cableCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-bayW * 0.25, -bayH * 0.1, -0.12),
          new THREE.Vector3(-bayW * 0.18, -bayH * 0.26, -0.05),
          new THREE.Vector3(0.0, -bayH * 0.28, -0.02)
        ]);
        const cable = new THREE.Mesh(
          new THREE.TubeGeometry(cableCurve, 12, 0.0032, 8, false),
          this.materials.cobalt
        );
        bayGroup.add(cable);
      } else {
        const qiPad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 0.005, 24),
          this.materials.teal
        );
        qiPad.position.set(0, -bayH * 0.30, -0.065);
        qiPad.rotation.x = THREE.MathUtils.degToRad(5);
        bayGroup.add(qiPad);
      }

      // Smartphone mesh inside bay (toggled via bay.hasPhone!)
      const phoneGroup = new THREE.Group();
      const phoneBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.072, 0.009, 0.145),
        this.materials.phoneBody
      );
      phoneGroup.add(phoneBody);
      const phoneScreenMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: new THREE.Color(isWired ? PALETTE.cobalt : PALETTE.teal),
        emissiveIntensity: 0.45,
        roughness: 0.15
      });
      const phoneScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.064, 0.132),
        phoneScreenMat
      );
      phoneScreen.rotation.x = -Math.PI / 2;
      phoneScreen.position.y = 0.005;
      phoneGroup.add(phoneScreen);
      phoneGroup.position.set(0, -bayH * 0.25, -0.062);
      phoneGroup.rotation.x = THREE.MathUtils.degToRad(5);
      phoneGroup.visible = false;
      bayGroup.add(phoneGroup);

      // Hinged Door Pivot (Left col hinges left, Right col hinges right? Better: ALL doors hinge on LEFT like real 1:1 CAD bay!)
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-bayW / 2 + 0.006, 0, 0.006);
      bayGroup.add(doorPivot);

      const doorMat = this.materials.doorPanel.clone();
      const doorMesh = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.012, bayH - 0.01, 0.014),
        doorMat
      );
      doorMesh.position.set((bayW - 0.012) / 2, 0, 0);
      doorMesh.castShadow = true;
      doorMesh.receiveShadow = true;
      doorMesh.userData = { bayId, rigMode: mode };
      doorPivot.add(doorMesh);
      this.clickableMeshes.push(doorMesh);

      // Door front graphic badge (Bay ID + USB-C / Qi tag)
      const labelTex = makeLabelTexture(
        bayId,
        isWired ? 'USB-C PD' : 'Qi Wireless',
        {
          bg: '#f7f9fc',
          fg: '#13294b',
          accent: isWired ? '#1d63dc' : '#0d8a7b'
        }
      );
      const labelPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(bayW - 0.044, bayH - 0.024),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      labelPlane.position.set((bayW - 0.012) / 2 - 0.01, 0, 0.008);
      labelPlane.userData = { bayId, rigMode: mode };
      doorPivot.add(labelPlane);
      this.clickableMeshes.push(labelPlane);

      // Live Emissive D-11 Status LED on right edge of door
      const ledMat = new THREE.MeshStandardMaterial({
        color: PALETTE.ledFree,
        emissive: new THREE.Color(PALETTE.ledFree),
        emissiveIntensity: 1.5,
        roughness: 0.2
      });
      const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 14, 14), ledMat);
      ledMesh.position.set(bayW - 0.026, bayH * 0.2, 0.009);
      doorPivot.add(ledMesh);

      // Subtle handle notch
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.007, bayH * 0.34, 0.006),
        this.materials.steel
      );
      handle.position.set(bayW - 0.024, -bayH * 0.14, 0.01);
      doorPivot.add(handle);

      // Selection highlight frame around door
      const selEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(bayW - 0.006, bayH - 0.004, 0.02)),
        new THREE.LineBasicMaterial({ color: PALETTE.cobalt })
      );
      selEdges.position.set((bayW - 0.012) / 2, 0, 0);
      selEdges.visible = false;
      doorPivot.add(selEdges);

      bayEntries.set(bayId, {
        bayId,
        doorPivot,
        doorMat,
        ledMat,
        phoneGroup,
        phoneScreenMat,
        selEdges,
        currentAngle: 0
      });
    });

    // Rear Service Assembly (Service Panel, Thermal Chimney, Exhaust Fan, UPS Battery Pack)
    const rearFans = [];
    const rearZ = -D / 2;

    // Rear keyed service panel outline
    const servicePanel = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.84, H * 0.62, 0.008),
      this.materials.navyTrim
    );
    servicePanel.position.set(0, H * 0.45, rearZ - 0.004);
    cabinet.add(servicePanel);

    // Keyed cylinder lock
    const keyLock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.012, 16),
      this.materials.steel
    );
    keyLock.rotation.x = Math.PI / 2;
    keyLock.position.set(W * 0.34, H * 0.48, rearZ - 0.008);
    cabinet.add(keyLock);

    // Translucent inspection window on rear showing UPS + eFuse rail
    const upsWindow = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.56, 0.19, 0.01),
      this.materials.acrylicLid
    );
    upsWindow.position.set(0, H * 0.28, rearZ - 0.009);
    cabinet.add(upsWindow);

    const upsBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.11, 0.05),
      this.materials.teal
    );
    upsBlock.position.set(-0.06, H * 0.27, rearZ + 0.03);
    cabinet.add(upsBlock);

    const efuseBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.05, 0.02),
      this.materials.pcb
    );
    efuseBar.position.set(0.12, H * 0.28, rearZ + 0.02);
    cabinet.add(efuseBar);

    // Exhaust fan (Top 120 mm exhaust on Master v2; Rear 80/120 mm thermal chimney exhaust on Compact v3)
    const fanDiameter = isV2 ? 0.12 : 0.10;
    const fanAssembly = this.createSpinningFan(fanDiameter);
    if (isV2) {
      // Mounted at top rear thermal chimney — clearly visible from Rear Service & 3/4!
      fanAssembly.group.position.set(0, H + 0.004, -D * 0.22);
      fanAssembly.group.rotation.x = -Math.PI / 2;
    } else {
      fanAssembly.group.position.set(0, H * 0.84, rearZ - 0.008);
      fanAssembly.group.rotation.y = Math.PI;
    }
    cabinet.add(fanAssembly.group);
    rearFans.push(fanAssembly.rotor);

    return {
      mode,
      root,
      cabinet,
      pedestal,
      bayEntries,
      rearFans,
      upsBlock,
      currentLiftY: isV2 ? 0 : 0.20
    };
  }

  createSpinningFan(diameter) {
    const group = new THREE.Group();
    const r = diameter / 2;

    // Outer fan frame
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(diameter, diameter, diameter * 0.22),
      this.materials.rubber
    );
    group.add(frame);

    // Circular shroud ring
    const shroud = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.88, r * 0.08, 10, 24),
      this.materials.aluminum
    );
    shroud.position.z = diameter * 0.1;
    group.add(shroud);

    // Rotating hub + 7 angled blades
    const rotor = new THREE.Group();
    rotor.position.z = diameter * 0.04;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.28, r * 0.28, diameter * 0.16, 16),
      this.materials.steel
    );
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    const bladeGeo = new THREE.BoxGeometry(r * 0.62, r * 0.22, diameter * 0.04);
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = a;
      const blade = new THREE.Mesh(bladeGeo, this.materials.navyTrim);
      blade.position.x = r * 0.52;
      blade.rotation.x = 0.42;
      bladeWrap.add(blade);
      rotor.add(bladeWrap);
    }
    group.add(rotor);
    return { group, rotor };
  }

  // ---------------------------------------------------------------------------
  // ADA 380–1220 mm REACH ENVELOPE VISUAL OVERLAY
  // ---------------------------------------------------------------------------
  buildAdaOverlay() {
    const root = new THREE.Group();

    // Translucent green compliant zone (Y = 0.380 m to 1.220 m)
    const okHeight = 1.22 - 0.38; // 0.84 m
    const okBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, okHeight, 0.46),
      new THREE.MeshBasicMaterial({
        color: PALETTE.ledFree,
        transparent: true,
        opacity: 0.08,
        depthWrite: false
      })
    );
    okBand.position.set(0, 0.38 + okHeight / 2, 0);
    root.add(okBand);

    // Crisp horizontal boundary frames at 380 mm and 1220 mm
    const makeLineRect = (w, d, y, color) => {
      const pts = [
        new THREE.Vector3(-w / 2, y, -d / 2),
        new THREE.Vector3(w / 2, y, -d / 2),
        new THREE.Vector3(w / 2, y, d / 2),
        new THREE.Vector3(-w / 2, y, d / 2),
        new THREE.Vector3(-w / 2, y, -d / 2)
      ];
      return new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color })
      );
    };

    root.add(makeLineRect(1.18, 0.46, 0.38, PALETTE.ledFree));
    root.add(makeLineRect(1.18, 0.46, 1.22, PALETTE.ledFree));

    // Side callout labels (tightly tucked beside cabinet so zero overlap with HUD/camera chrome!)
    const maxTag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.056),
      new THREE.MeshBasicMaterial({ map: makeAdaTagTexture('1220 mm ADA Max', '#16a34a'), side: THREE.DoubleSide })
    );
    maxTag.position.set(0.71, 1.22, 0.14);
    root.add(maxTag);

    const minTag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.056),
      new THREE.MeshBasicMaterial({ map: makeAdaTagTexture('380 mm ADA Min', '#16a34a'), side: THREE.DoubleSide })
    );
    minTag.position.set(0.71, 0.38, 0.14);
    root.add(minTag);

    // Red Violation Zone (shown ONLY when v3 pedestal is OFF -> bottom row at 250 mm!)
    const violationGroup = new THREE.Group();
    const violBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.18, 0.38),
      new THREE.MeshBasicMaterial({
        color: PALETTE.ledOccupied,
        transparent: true,
        opacity: 0.24,
        depthWrite: false
      })
    );
    violBand.position.set(0, 0.29, 0);
    violationGroup.add(violBand);
    violationGroup.add(makeLineRect(0.84, 0.38, 0.25, PALETTE.ledOccupied));

    const violTag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.072),
      new THREE.MeshBasicMaterial({ map: makeAdaTagTexture('250 mm VIOLATION!', '#dc2626'), side: THREE.DoubleSide })
    );
    violTag.position.set(0.78, 0.25, 0.16);
    violationGroup.add(violTag);
    violationGroup.visible = false;
    root.add(violationGroup);

    return { root, violationGroup };
  }

  // ---------------------------------------------------------------------------
  // MODE 3: 1:1 SINGLE BAY CUTAWAY (220 x 250 x 84 mm interior, 4.62 L)
  // Exact millimeter proportions rendered at 3.2x studio inspection scale!
  // ---------------------------------------------------------------------------
  buildCutawayRig() {
    const S = 3.2; // Visual inspection scale (1 mm = 0.001 * 3.2 scene units)
    const mm = v => v * 0.001 * S;

    const bayW = mm(220);
    const bayD = mm(250);
    const bayH = mm(84);
    const wall = mm(6);
    const spineW = mm(42);   // Right-side lock spine (12V solenoid + P12 plunger + Ø6 mm rod)
    const rearD = mm(70);    // Rear thermal & isolated electronics plenum (69.5 mm)

    const root = new THREE.Group();
    const bayUnit = new THREE.Group();
    // Center the unit cleanly above studio floor
    bayUnit.position.set(-spineW * 0.25, mm(12), rearD * 0.2);
    root.add(bayUnit);

    // Subtle workbench plinth plate beneath 1:1 bay
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(bayW + spineW + mm(50), mm(8), bayD + rearD + mm(50)),
      this.materials.pedestalWhite
    );
    plinth.position.set(spineW / 2, -mm(4), -rearD / 2);
    plinth.receiveShadow = true;
    bayUnit.add(plinth);

    // 1. PETG Anodized Navy Open-Top Structural Housing
    const totalW = bayW + spineW + wall * 2;
    const totalD = bayD + rearD + wall * 2;
    const floorPlate = new THREE.Mesh(
      new THREE.BoxGeometry(totalW, wall, totalD),
      this.materials.navyBody
    );
    floorPlate.position.set(spineW / 2, wall / 2, -rearD / 2);
    floorPlate.castShadow = true;
    floorPlate.receiveShadow = true;
    bayUnit.add(floorPlate);

    // Left outer wall
    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(wall, bayH, totalD),
      this.materials.navyBody
    );
    leftWall.position.set(-bayW / 2 - wall / 2, bayH / 2 + wall, -rearD / 2);
    leftWall.castShadow = true;
    bayUnit.add(leftWall);

    // Right outer wall (outside lock spine)
    const rightWall = new THREE.Mesh(
      new THREE.BoxGeometry(wall, bayH, totalD),
      this.materials.navyBody
    );
    rightWall.position.set(bayW / 2 + spineW + wall / 2, bayH / 2 + wall, -rearD / 2);
    rightWall.castShadow = true;
    bayUnit.add(rightWall);

    // Divider wall between phone chamber and right lock spine (with cutout for latch & plunger!)
    const spineWallRear = new THREE.Mesh(
      new THREE.BoxGeometry(wall, bayH * 0.85, bayD * 0.65),
      this.materials.navyTrim
    );
    spineWallRear.position.set(bayW / 2 + wall / 2, bayH * 0.45 + wall, -bayD * 0.16);
    bayUnit.add(spineWallRear);

    // Rear thermal firewall (isolating phone bay from PD/Qi PCBs & 80 mm fan plenum!)
    const firewall = new THREE.Mesh(
      new THREE.BoxGeometry(bayW + spineW, bayH * 0.92, mm(5)),
      this.materials.navyTrim
    );
    firewall.position.set(spineW / 2, bayH * 0.46 + wall, -bayD / 2);
    bayUnit.add(firewall);

    // Back wall of rear exhaust chamber (with centered 80 mm exhaust fan)
    const backWallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(totalW * 0.34, bayH, wall),
      this.materials.navyBody
    );
    backWallLeft.position.set(-totalW * 0.33 + spineW / 2, bayH / 2 + wall, -bayD / 2 - rearD - wall / 2);
    bayUnit.add(backWallLeft);

    const backWallRight = new THREE.Mesh(
      new THREE.BoxGeometry(totalW * 0.34, bayH, wall),
      this.materials.navyBody
    );
    backWallRight.position.set(totalW * 0.33 + spineW / 2, bayH / 2 + wall, -bayD / 2 - rearD - wall / 2);
    bayUnit.add(backWallRight);

    // Bolted side flanges (DFM clamped S1b/S1c FoS 14.8–22.2!)
    for (const sx of [-1, 1]) {
      for (const fz of [-bayD * 0.35, bayD * 0.25]) {
        const flange = new THREE.Mesh(
          new THREE.BoxGeometry(mm(14), mm(18), mm(24)),
          this.materials.navyTrim
        );
        const fx = sx < 0 ? (-bayW / 2 - wall - mm(7)) : (bayW / 2 + spineW + wall + mm(7));
        flange.position.set(fx, bayH * 0.72, fz);
        flange.castShadow = true;
        bayUnit.add(flange);
      }
    }

    // Translucent smoked acrylic cutaway lid strip across front top (mimicking hero render!)
    const acrylicStrip = new THREE.Mesh(
      new THREE.BoxGeometry(totalW, mm(4), mm(72)),
      this.materials.acrylicLid
    );
    acrylicStrip.position.set(spineW / 2, bayH + wall + mm(2), bayD * 0.12);
    bayUnit.add(acrylicStrip);

    // 2. 5° Forward-Sloped Tray with 45 mm Front U-Cutout + Underside Stiffening Rib
    const trayGroup = new THREE.Group();
    trayGroup.position.set(0, wall + mm(16), mm(5));
    trayGroup.rotation.x = THREE.MathUtils.degToRad(5);
    bayUnit.add(trayGroup);

    // Build U-cutout tray geometry (left wing, right wing, rear deck -> exact 45 mm front center U-cutout!)
    const trayW = bayW - mm(14);
    const trayD = bayD - mm(32);
    const cutoutW = mm(45);
    const cutoutD = mm(32);
    const wingW = (trayW - cutoutW) / 2;

    const trayBack = new THREE.Mesh(
      new THREE.BoxGeometry(trayW, mm(4), trayD - cutoutD),
      this.materials.aluminum
    );
    trayBack.position.set(0, 0, -cutoutD / 2);
    trayBack.receiveShadow = true;
    trayGroup.add(trayBack);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(wingW, mm(4), cutoutD),
        this.materials.aluminum
      );
      wing.position.set(sx * (cutoutW / 2 + wingW / 2), 0, (trayD - cutoutD) / 2);
      wing.receiveShadow = true;
      trayGroup.add(wing);
    }

    // Raised lateral phone guide rails on tray
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(mm(6), mm(10), trayD * 0.82),
        this.materials.pedestalWhite
      );
      rail.position.set(sx * (trayW / 2 - mm(10)), mm(5), -mm(4));
      trayGroup.add(rail);
    }

    // Underside stiffening wedge rib (S2b FoS 15.61, 0.65 mm deflection!)
    const underRib = new THREE.Mesh(
      new THREE.BoxGeometry(mm(12), mm(10), trayD * 0.72),
      this.materials.navyTrim
    );
    underRib.position.set(0, -mm(7), -mm(8));
    trayGroup.add(underRib);

    // 3. Wired Mode Sub-Assembly (280 mm USB-C U-loop cable + grommet + isolated PD PCB)
    const wiredGroup = new THREE.Group();
    const grommet = new THREE.Mesh(
      new THREE.CylinderGeometry(mm(8), mm(8), mm(9), 18),
      this.materials.rubber
    );
    grommet.rotation.x = Math.PI / 2;
    grommet.position.set(-mm(44), wall + mm(24), -bayD / 2);
    wiredGroup.add(grommet);

    const usbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-mm(44), wall + mm(24), -bayD / 2 - mm(8)),
      new THREE.Vector3(-mm(44), wall + mm(24), -bayD * 0.25),
      new THREE.Vector3(-mm(56), wall + mm(20), mm(28)),
      new THREE.Vector3(-mm(32), wall + mm(18), mm(78)),
      new THREE.Vector3(0, wall + mm(18), mm(86))
    ]);
    const usbCable = new THREE.Mesh(
      new THREE.TubeGeometry(usbCurve, 36, mm(2.6), 10, false),
      this.materials.cobalt
    );
    usbCable.castShadow = true;
    wiredGroup.add(usbCable);

    // USB-C plug head
    const usbHead = new THREE.Mesh(
      new THREE.BoxGeometry(mm(12), mm(7), mm(18)),
      this.materials.navyDark
    );
    usbHead.position.set(0, wall + mm(18), mm(84));
    wiredGroup.add(usbHead);

    // Isolated USB-C PD 20–30 W PCB behind firewall (DATA-WALL)
    const pdPcb = new THREE.Mesh(
      new THREE.BoxGeometry(mm(72), mm(4), mm(42)),
      this.materials.cobalt
    );
    pdPcb.position.set(-mm(36), wall + mm(10), -bayD / 2 - rearD * 0.48);
    wiredGroup.add(pdPcb);
    bayUnit.add(wiredGroup);

    // 4. Wireless Qi Mode Sub-Assembly (Gleaming multi-turn copper Ø72 mm Qi coil + 9-fin brushed aluminum heatsink!)
    const qiGroup = new THREE.Group();

    // Multi-turn gleaming copper Ø72 mm coil embedded directly on tray centerline
    const coilCenterY = wall + mm(19);
    const coilCenterZ = -mm(10);
    for (let t = 0; t < 7; t += 1) {
      const turnRadius = mm(16 + t * 3.1); // outer diameter ~72 mm!
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(turnRadius, mm(1.25), 10, 40),
        this.materials.copper
      );
      torus.rotation.x = Math.PI / 2 + THREE.MathUtils.degToRad(5);
      torus.position.set(0, coilCenterY, coilCenterZ);
      qiGroup.add(torus);
    }

    // Translucent teal Ø72 mm Qi alignment pad over copper coil
    const qiPad = new THREE.Mesh(
      new THREE.CylinderGeometry(mm(36), mm(36), mm(3.2), 36),
      this.materials.tealGlass
    );
    qiPad.position.set(0, coilCenterY + mm(2), coilCenterZ);
    qiPad.rotation.x = THREE.MathUtils.degToRad(5);
    qiGroup.add(qiPad);

    // 9-Fin Brushed Aluminum Heatsink extending straight through rear firewall into exhaust chamber!
    const hsBase = new THREE.Mesh(
      new THREE.BoxGeometry(mm(66), mm(4), mm(84)),
      this.materials.brushedAl
    );
    hsBase.position.set(0, wall + mm(13), -bayD * 0.42);
    qiGroup.add(hsBase);

    for (let f = 0; f < 9; f += 1) {
      const fx = -mm(28) + f * mm(7);
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(mm(2.2), mm(24), mm(82)),
        this.materials.brushedAl
      );
      fin.position.set(fx, wall + mm(27), -bayD * 0.42);
      fin.castShadow = true;
      qiGroup.add(fin);
    }

    // Isolated Qi Driver PCB behind rear firewall
    const qiPcb = new THREE.Mesh(
      new THREE.BoxGeometry(mm(64), mm(4), mm(36)),
      this.materials.pcb
    );
    qiPcb.position.set(-mm(54), wall + mm(12), -bayD / 2 - rearD * 0.46);
    qiGroup.add(qiPcb);

    bayUnit.add(qiGroup);

    // Shared 2.5 A eFuse Protection Board in Rear Electronics Plenum
    const efuseBoard = new THREE.Mesh(
      new THREE.BoxGeometry(mm(46), mm(5), mm(32)),
      this.materials.pcb
    );
    efuseBoard.position.set(mm(66), wall + mm(12), -bayD / 2 - rearD * 0.45);
    bayUnit.add(efuseBoard);

    const efuseLedMat = new THREE.MeshStandardMaterial({
      color: PALETTE.ledFree,
      emissive: new THREE.Color(PALETTE.ledFree),
      emissiveIntensity: 1.2
    });
    const efuseLed = new THREE.Mesh(new THREE.BoxGeometry(mm(10), mm(5), mm(10)), efuseLedMat);
    efuseLed.position.set(mm(66), wall + mm(16), -bayD / 2 - rearD * 0.45);
    bayUnit.add(efuseLed);

    // 5. Smartphone Resting on 5° Tray (slightly offset right on tray so Ø72 mm copper Qi coil rings peek cleanly!)
    const phoneGroup = new THREE.Group();
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(mm(74), mm(8.5), mm(150)),
      this.materials.phoneBody
    );
    phoneBody.castShadow = true;
    phoneGroup.add(phoneBody);

    // Subtle crisp glass phone display texture (charging bolt + SoC ring)
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 256;
    pCanvas.height = 512;
    const pCtx = pCanvas.getContext('2d');
    pCtx.fillStyle = '#0f172a';
    pCtx.fillRect(0, 0, 256, 512);
    pCtx.strokeStyle = '#0d8a7b';
    pCtx.lineWidth = 10;
    pCtx.beginPath();
    pCtx.arc(128, 220, 62, 0, Math.PI * 2);
    pCtx.stroke();
    pCtx.fillStyle = '#ffffff';
    pCtx.font = '700 44px "Plus Jakarta Sans", sans-serif';
    pCtx.textAlign = 'center';
    pCtx.textBaseline = 'middle';
    pCtx.fillText('72%', 128, 222);
    pCtx.fillStyle = '#94a3b8';
    pCtx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    pCtx.fillText('AUT CHARGING', 128, 326);
    const pTex = new THREE.CanvasTexture(pCanvas);
    pTex.colorSpace = THREE.SRGBColorSpace;

    const cutawayPhoneScreenMat = new THREE.MeshStandardMaterial({
      map: pTex,
      emissiveMap: pTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.08
    });
    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(mm(66), mm(138)),
      cutawayPhoneScreenMat
    );
    phoneScreen.rotation.x = -Math.PI / 2;
    phoneScreen.position.y = mm(4.5);
    phoneGroup.add(phoneScreen);

    // Position smartphone slightly forward/left-edge so multi-turn copper Qi coil + heatsink shine!
    phoneGroup.position.set(-mm(26), wall + mm(29), mm(14));
    phoneGroup.rotation.x = THREE.MathUtils.degToRad(5);
    bayUnit.add(phoneGroup);

    // 6. Hinged Front Door + Orange P11 Latch Hook + Live D-11 LED
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-bayW / 2 - wall / 2, wall + bayH / 2, bayD / 2 + wall / 2);
    bayUnit.add(doorPivot);

    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(bayW + wall, bayH, mm(12)),
      this.materials.doorPanel
    );
    doorPanel.position.set((bayW + wall) / 2, 0, 0);
    doorPanel.castShadow = true;
    doorPanel.receiveShadow = true;
    doorPivot.add(doorPanel);

    // Orange P11 Printed PETG Latch Hook (protruding inward from right edge of door!)
    const p11Hook = new THREE.Mesh(
      new THREE.BoxGeometry(mm(10), mm(12), mm(36)),
      this.materials.orange
    );
    p11Hook.position.set(bayW + mm(4), -mm(8), -mm(20));
    p11Hook.castShadow = true;
    doorPivot.add(p11Hook);

    // Front D-11 Status LED on door
    const ledMat = new THREE.MeshStandardMaterial({
      color: PALETTE.ledFree,
      emissive: new THREE.Color(PALETTE.ledFree),
      emissiveIntensity: 1.6,
      roughness: 0.2
    });
    const doorLed = new THREE.Mesh(new THREE.CylinderGeometry(mm(6), mm(6), mm(4), 20), ledMat);
    doorLed.rotation.x = Math.PI / 2;
    doorLed.position.set(bayW - mm(18), mm(20), mm(7));
    doorPivot.add(doorLed);

    // 7. Animated 12V Fail-Secure Solenoid + Brass Strike Pin (inside right lock spine!)
    const solenoidBody = new THREE.Mesh(
      new THREE.BoxGeometry(mm(26), mm(26), mm(42)),
      this.materials.navyDark
    );
    solenoidBody.position.set(bayW / 2 + spineW * 0.52, wall + mm(34), bayD / 2 - mm(54));
    solenoidBody.castShadow = true;
    bayUnit.add(solenoidBody);

    const solenoidCoil = new THREE.Mesh(
      new THREE.CylinderGeometry(mm(11), mm(11), mm(26), 20),
      this.materials.copper
    );
    solenoidCoil.rotation.x = Math.PI / 2;
    solenoidCoil.position.set(bayW / 2 + spineW * 0.52, wall + mm(34), bayD / 2 - mm(54));
    bayUnit.add(solenoidCoil);

    // Gleaming Brass Strike Pin (retracts rearward into coil on unlock / override!)
    const brassPin = new THREE.Mesh(
      new THREE.CylinderGeometry(mm(4.5), mm(4.5), mm(34), 16),
      this.materials.brass
    );
    brassPin.rotation.x = Math.PI / 2;
    const brassPinLockedZ = bayD / 2 - mm(22);
    brassPin.position.set(bayW / 2 + spineW * 0.52, wall + mm(34), brassPinLockedZ);
    brassPin.castShadow = true;
    bayUnit.add(brassPin);

    // 8. Animated P12 Orange Spring-Pop Plunger (front lower right of lock spine)
    const p12PlungerGroup = new THREE.Group();
    const p12RestZ = bayD / 2 - mm(4);
    p12PlungerGroup.position.set(bayW / 2 + spineW * 0.48, wall + mm(14), p12RestZ);

    const p12Tip = new THREE.Mesh(
      new THREE.CylinderGeometry(mm(6), mm(6), mm(18), 16),
      this.materials.orange
    );
    p12Tip.rotation.x = Math.PI / 2;
    p12PlungerGroup.add(p12Tip);

    // Visible chrome spring coils behind P12 plunger
    for (let s = 0; s < 5; s += 1) {
      const coilRing = new THREE.Mesh(
        new THREE.TorusGeometry(mm(5.2), mm(1.0), 8, 18),
        this.materials.steel
      );
      coilRing.position.z = -mm(10 + s * 4.5);
      p12PlungerGroup.add(coilRing);
    }
    bayUnit.add(p12PlungerGroup);

    // 9. Animated Ø6 mm Stainless Steel Emergency Override Rod (pulls rearward on manual override!)
    const overrideRodGroup = new THREE.Group();
    const overrideRestZ = 0;
    const rodLen = bayD + rearD + mm(28);
    const steelRod = new THREE.Mesh(
      new THREE.CylinderGeometry(mm(3), mm(3), rodLen, 16),
      this.materials.steel
    );
    steelRod.rotation.x = Math.PI / 2;
    steelRod.position.set(bayW / 2 + spineW * 0.78, wall + mm(56), -rearD / 2 - mm(10));
    steelRod.castShadow = true;
    overrideRodGroup.add(steelRod);

    // Cobalt pull handle at rear exit of Ø6 mm rod
    const pullKnob = new THREE.Mesh(
      new THREE.BoxGeometry(mm(16), mm(16), mm(14)),
      this.materials.cobalt
    );
    pullKnob.position.set(bayW / 2 + spineW * 0.78, wall + mm(56), -bayD / 2 - rearD - mm(24));
    overrideRodGroup.add(pullKnob);
    bayUnit.add(overrideRodGroup);

    // 10. Spinning 80 mm Rear Exhaust Fan centered on back wall
    const rearFan = this.createSpinningFan(mm(76));
    rearFan.group.position.set(0, wall + bayH * 0.48, -bayD / 2 - rearD - mm(3));
    rearFan.group.rotation.y = Math.PI;
    bayUnit.add(rearFan.group);

    // Magnetic reed tamper switch on upper front right frame
    const reedSwitch = new THREE.Mesh(
      new THREE.BoxGeometry(mm(8), mm(8), mm(22)),
      this.materials.teal
    );
    reedSwitch.position.set(bayW / 2 + mm(10), wall + bayH - mm(10), bayD / 2 - mm(10));
    bayUnit.add(reedSwitch);

    return {
      root,
      bayUnit,
      doorPivot,
      wiredGroup,
      qiGroup,
      phoneGroup,
      cutawayPhoneScreenMat,
      ledMat,
      efuseLedMat,
      brassPin,
      brassPinLockedZ,
      brassPinRetractDelta: mm(19),
      p12PlungerGroup,
      p12RestZ,
      p12ExtendDelta: mm(18),
      overrideRodGroup,
      overrideRestZ,
      overridePullDelta: mm(30),
      fanRotor: rearFan.rotor,
      currentDoorAngle: 0,
      currentPinOffset: 0,
      currentPlungerOffset: 0,
      currentOverrideOffset: 0,
      currentPhoneSlideZ: mm(14),
      phoneBaseZ: mm(14),
      phoneEjectZ: mm(48)
    };
  }

  // ---------------------------------------------------------------------------
  // LIVE 3D TOUCHSCREEN CANVASTEXTURE UPDATER
  // ---------------------------------------------------------------------------
  updateTouchscreenCanvas(state) {
    const ctx = this.screenCtx;
    const W = this.screenCanvas.width;
    const H = this.screenCanvas.height;

    // Clean Swiss screen background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Top AUT Navy header bar
    ctx.fillStyle = '#13294b';
    ctx.fillRect(0, 0, W, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('AUT Smart Charging Kiosk', 20, 31);

    // Right status pill on screen header
    const freeCnt = state.bays.filter(b => b.status === 'FREE').length;
    ctx.fillStyle = state.gridOutage ? '#d97706' : (state.tamperActive ? '#dc2626' : '#16a34a');
    ctx.fillRect(W - 148, 15, 130, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    const topTag = state.tamperActive ? 'TAMPER R9' : (state.gridOutage ? 'UPS MODE' : `${freeCnt} FREE`);
    ctx.fillText(topTag, W - 83, 31);

    ctx.textAlign = 'left';

    if (state.tamperActive) {
      ctx.fillStyle = '#fef2f2';
      ctx.fillRect(18, 78, W - 36, 178);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 78, W - 36, 178);

      ctx.fillStyle = '#dc2626';
      ctx.font = '800 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(`R9 TAMPER ALERT: BAY ${state.tamperBayId}`, 38, 128);
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText('Power cut to 0.0 W  |  Reed <50 ms', 38, 175);
      ctx.fillText('Campus operations notified', 38, 212);
    } else if (state.gridOutage) {
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(18, 78, W - 36, 178);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 78, W - 36, 178);

      ctx.fillStyle = '#b45309';
      ctx.font = '800 28px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText('AC OUTAGE — UPS RETRIEVAL', 38, 125);
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(`UPS Charge: ${state.upsPercent.toFixed(0)}%  |  Charging: 0.0 W`, 38, 172);
      ctx.fillText('Enter 4-digit PIN to retrieve phone', 38, 212);
    } else if (state.kioskSubMode === 'retrieve') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(18, 78, W - 36, 178);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 78, W - 36, 178);

      ctx.fillStyle = '#13294b';
      ctx.font = '700 26px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(`Retrieve Phone — Bay ${state.retrieveBayId || 'Select'}`, 36, 120);
      ctx.fillStyle = '#475569';
      ctx.font = '600 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      const dots = '● '.repeat(state.retrievePin.length) + '○ '.repeat(4 - state.retrievePin.length);
      ctx.fillText(`PIN Entry:  ${dots}`, 36, 172);
      ctx.fillStyle = '#0d8a7b';
      ctx.font = '600 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText('0.0 W cutoff -> 250 ms solenoid -> 5° tray', 36, 218);
    } else {
      // Deposit flow mirror
      const stepLabels = [
        '',
        '1. Choose USB-C PD or Qi Wireless',
        `2. Select Available Bay (${state.selectedBayId || '—'})`,
        `3. Simulated Payment (${state.payMethod})`,
        `4. Set 4-Digit PIN (Bay ${state.selectedBayId || '—'})`,
        `5. Place Phone & Close Bay ${state.selectedBayId || '—'}`,
        `Charging Active — Bay ${state.lastReceipt?.bayId || state.selectedBayId || '—'}`
      ];
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(18, 78, W - 36, 178);
      ctx.strokeStyle = '#1d63dc';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 78, W - 36, 178);

      ctx.fillStyle = '#1d63dc';
      ctx.font = '700 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(state.activeTrial ? `EXP-6 TRIAL ${state.activeTrial.participantId}` : 'STUDENT DEPOSIT FLOW', 36, 112);

      ctx.fillStyle = '#13294b';
      ctx.font = '700 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(stepLabels[state.depositStep] || 'Ready', 36, 156);

      ctx.fillStyle = '#475569';
      ctx.font = '600 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      const priceText = state.pricingMode === 'benchmark' ? '5,000 UZS / 30 min' : '8,000 UZS / 30 min';
      ctx.fillText(`Tariff: ${priceText}  [SIMULATED]`, 36, 206);
    }

    // Bottom live status bar
    ctx.fillStyle = '#edf1f5';
    ctx.fillRect(0, H - 64, W, 64);
    const activeBay = state.bays.find(b => b.status === 'CHARGING');
    ctx.fillStyle = '#13294b';
    ctx.font = '600 17px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const footText = activeBay
      ? `Live: Bay ${activeBay.id} ${activeBay.powerW.toFixed(1)} W  |  ${formatMMSS(activeBay.remainingSec)}  |  ${activeBay.tempC.toFixed(1)}°C`
      : 'Green: Free   |   Red: Occupied   |   Amber: Expired';
    ctx.fillText(footText, 20, H - 32);

    this.screenTexture.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // MODE SWITCHING & CAMERA PRESETS
  // ---------------------------------------------------------------------------
  setVisibleMode(mode, instantCam = false) {
    this.currentMode = mode;
    this.v3Rig.root.visible = mode === 'v3';
    this.v2Rig.root.visible = mode === 'v2';
    this.cutawayRig.root.visible = mode === 'cutaway';

    this.setCameraPreset('hero', instantCam);
  }

  setCameraPreset(preset = 'hero', instant = false) {
    let pos;
    let target;

    if (this.currentMode === 'cutaway') {
      if (preset === 'front') {
        pos = new THREE.Vector3(0.0, 0.46, 1.62);
        target = new THREE.Vector3(0.0, 0.15, 0.0);
      } else if (preset === 'rear') {
        pos = new THREE.Vector3(-0.38, 0.68, -1.58);
        target = new THREE.Vector3(0.0, 0.15, -0.06);
      } else {
        // 'hero' or 'reset' — generous 3/4 framing showing open door, P11 hook, P12 plunger, brass solenoid, Ø6mm rod, 5° tray, phone, copper Qi coil, 9-fin heatsink & 80mm fan!
        pos = new THREE.Vector3(1.16, 1.18, 1.56);
        target = new THREE.Vector3(0.02, 0.13, -0.02);
      }
    } else if (this.currentMode === 'v2') {
      if (preset === 'front') {
        pos = new THREE.Vector3(0.0, 0.84, 3.05);
        target = new THREE.Vector3(0.0, 0.78, 0.0);
      } else if (preset === 'rear') {
        pos = new THREE.Vector3(-1.25, 1.38, -2.55);
        target = new THREE.Vector3(0.0, 0.80, 0.0);
      } else {
        pos = new THREE.Vector3(1.72, 1.24, 2.86);
        target = new THREE.Vector3(0.04, 0.78, 0.0);
      }
    } else {
      // Compact v3 Pilot — well-framed with breathing room around top pills and bottom HUD!
      if (preset === 'front') {
        pos = new THREE.Vector3(0.0, 0.72, 2.55);
        target = new THREE.Vector3(0.0, 0.66, 0.0);
      } else if (preset === 'rear') {
        pos = new THREE.Vector3(-1.12, 1.14, -2.20);
        target = new THREE.Vector3(0.0, 0.66, 0.0);
      } else {
        pos = new THREE.Vector3(1.42, 1.06, 2.38);
        target = new THREE.Vector3(0.04, 0.64, 0.0);
      }
    }

    if (instant) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      this.camAnim = null;
    } else {
      this.camAnim = {
        fromPos: this.camera.position.clone(),
        toPos: pos,
        fromTarget: this.controls.target.clone(),
        toTarget: target,
        t: 0
      };
    }
  }

  // ---------------------------------------------------------------------------
  // SYNC FSM STATE -> 3D SCENE
  // ---------------------------------------------------------------------------
  syncFromState(state) {
    this.lastState = state;
    if (state.hardwareMode !== this.currentMode) {
      this.setVisibleMode(state.hardwareMode, false);
    }

    // ADA overlay visibility (stations only, hidden in 1:1 cutaway)
    const showAda = state.showAdaOverlay && state.hardwareMode !== 'cutaway';
    this.adaRig.root.visible = showAda;
    this.adaRig.violationGroup.visible = showAda && state.hardwareMode === 'v3' && !state.adaPedestalOn;

    // Update UPS pack accent color on rear service panel (amber = baseline 7Ah at risk, teal = EC-P4-01 9Ah robust)
    const upsColor = state.upsPackId === 'ec_p4_01_9ah' ? PALETTE.teal : PALETTE.ledExpired;
    this.v3Rig.upsBlock.material = state.upsPackId === 'ec_p4_01_9ah' ? this.materials.teal : this.materials.orange;
    this.v2Rig.upsBlock.material = this.v3Rig.upsBlock.material;
    void upsColor;

    // Update live 3D touchscreen
    this.updateTouchscreenCanvas(state);

    // Sync active station bays
    const activeRig = state.hardwareMode === 'v2' ? this.v2Rig : this.v3Rig;
    const selectedId = state.activeTab === 'lab'
      ? state.labTargetBayId
      : (state.kioskSubMode === 'retrieve' ? state.retrieveBayId : state.selectedBayId);

    for (const bay of state.bays) {
      const entry = activeRig.bayEntries.get(bay.id);
      if (!entry) continue;

      entry.phoneGroup.visible = bay.hasPhone;
      entry.phoneScreenMat.emissiveIntensity = bay.status === 'CHARGING' && !state.gridOutage ? 0.65 : 0.08;
      entry.selEdges.visible = bay.id === selectedId || bay.id === this.hoveredBayId;

      const ledColor = this.getLedColorForBay(bay);
      entry.ledMat.color.setHex(ledColor);
      entry.ledMat.emissive.setHex(ledColor);
    }

    // Sync 1:1 Cutaway hardware mode (Wired vs Wireless Qi)
    const isQiCutaway = state.cutawayMode === 'W';
    this.cutawayRig.qiGroup.visible = isQiCutaway;
    this.cutawayRig.wiredGroup.visible = !isQiCutaway;

    const cutBay = state.bays.find(b => b.id === state.cutawayBayId) || state.bays[0];
    if (cutBay) {
      const cLed = this.getLedColorForBay(cutBay);
      this.cutawayRig.ledMat.color.setHex(cLed);
      this.cutawayRig.ledMat.emissive.setHex(cLed);

      // Show phone resting on 5° tray whenever occupied OR in clean cutaway demo preview
      this.cutawayRig.phoneGroup.visible = true;
      this.cutawayRig.cutawayPhoneScreenMat.emissive.setHex(0xffffff);
      this.cutawayRig.cutawayPhoneScreenMat.emissiveIntensity =
        cutBay.status === 'CHARGING' && !state.gridOutage ? 0.65 : 0.35;

      // eFuse LED (red if isolated, green if healthy)
      const fuseHex = cutBay.status === 'FAULT_ISOLATED' ? PALETTE.ledFault : PALETTE.ledFree;
      this.cutawayRig.efuseLedMat.color.setHex(fuseHex);
      this.cutawayRig.efuseLedMat.emissive.setHex(fuseHex);
    }
  }

  getLedColorForBay(bay) {
    switch (bay.status) {
      case 'FREE':
        return PALETTE.ledFree;
      case 'RESERVED':
      case 'AWAITING_DEPOSIT':
      case 'AWAITING_RETRIEVAL':
        return PALETTE.ledSetup;
      case 'CHARGING':
        return PALETTE.ledOccupied;
      case 'EXPIRED':
        return PALETTE.ledExpired;
      case 'FAULT_ISOLATED':
      case 'TAMPER_ALERT':
        return PALETTE.ledFault;
      default:
        return PALETTE.ledFree;
    }
  }

  // ---------------------------------------------------------------------------
  // ANIMATION LOOP (60 FPS smooth doors, ADA pedestal, solenoid, plunger, rod, fan)
  // ---------------------------------------------------------------------------
  animate() {
    if (this.disposed) return;
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.05);
    const elapsed = this.timer.getElapsed();

    // Smooth camera preset animation
    if (this.camAnim) {
      this.camAnim.t = Math.min(1, this.camAnim.t + dt * 2.8);
      const ease = 1 - Math.pow(1 - this.camAnim.t, 3);
      this.camera.position.lerpVectors(this.camAnim.fromPos, this.camAnim.toPos, ease);
      this.controls.target.lerpVectors(this.camAnim.fromTarget, this.camAnim.toTarget, ease);
      if (this.camAnim.t >= 1) this.camAnim = null;
    }

    this.controls.update();

    const state = this.lastState;
    if (state) {
      const damp = 1 - Math.exp(-8.5 * dt);

      // 1. Compact v3 +200 mm ADA Pedestal vertical lift animation
      const targetLift = state.adaPedestalOn ? 0.20 : 0.0;
      this.v3Rig.currentLiftY += (targetLift - this.v3Rig.currentLiftY) * damp;
      this.v3Rig.cabinet.position.y = this.v3Rig.currentLiftY;
      if (this.v3Rig.pedestal) {
        const s = Math.max(0.001, this.v3Rig.currentLiftY / 0.20);
        this.v3Rig.pedestal.visible = this.v3Rig.currentLiftY > 0.006;
        this.v3Rig.pedestal.scale.y = s;
      }

      // 2. Station Door Swing (65° = 1.1345 rad) + Fault/Tamper LED Flash
      const activeRig = state.hardwareMode === 'v2' ? this.v2Rig : this.v3Rig;
      const flashHigh = Math.sin(elapsed * 12) > 0;
      for (const bay of state.bays) {
        const entry = activeRig.bayEntries.get(bay.id);
        if (!entry) continue;
        const targetAngle = bay.doorOpen ? -THREE.MathUtils.degToRad(65) : 0;
        entry.currentAngle += (targetAngle - entry.currentAngle) * damp;
        entry.doorPivot.rotation.y = entry.currentAngle;

        if (bay.status === 'TAMPER_ALERT' || bay.status === 'FAULT_ISOLATED') {
          entry.ledMat.emissiveIntensity = flashHigh ? 2.6 : 0.25;
        } else {
          entry.ledMat.emissiveIntensity = 1.35;
        }
      }

      // 3. Fan Spinning (Station rear/top fans + Cutaway 80 mm rear exhaust fan!)
      const targetFanSpeed = state.fanOn && !state.gridOutage ? 11.5 : 0.0;
      this.fanSpinSpeed += (targetFanSpeed - this.fanSpinSpeed) * (1 - Math.exp(-4.0 * dt));
      for (const rotor of this.v3Rig.rearFans) rotor.rotation.z -= this.fanSpinSpeed * dt;
      for (const rotor of this.v2Rig.rearFans) rotor.rotation.z -= this.fanSpinSpeed * dt;
      this.cutawayRig.fanRotor.rotation.z -= this.fanSpinSpeed * dt;

      // 4. 1:1 Single Bay Cutaway Mechanical Animations
      const cutBay = state.bays.find(b => b.id === state.cutawayBayId) || state.bays[0];
      const cutOpen = cutBay ? cutBay.doorOpen : false;
      const cutUnlocked = cutBay
        ? (cutBay.doorOpen || cutBay.solenoidActivating || cutBay.overridePulled || state.overrideRodActive)
        : false;

      // Door swings open 65° cleanly on unlock / solenoid pulse / manual override
      const cutTargetAngle = cutOpen ? -THREE.MathUtils.degToRad(65) : 0;
      this.cutawayRig.currentDoorAngle += (cutTargetAngle - this.cutawayRig.currentDoorAngle) * damp;
      this.cutawayRig.doorPivot.rotation.y = this.cutawayRig.currentDoorAngle;

      // Brass strike pin retracts cleanly on unlock / solenoid pulse / override!
      const pinTarget = cutUnlocked ? -this.cutawayRig.brassPinRetractDelta : 0;
      this.cutawayRig.currentPinOffset += (pinTarget - this.cutawayRig.currentPinOffset) * (1 - Math.exp(-14 * dt));
      this.cutawayRig.brassPin.position.z = this.cutawayRig.brassPinLockedZ + this.cutawayRig.currentPinOffset;

      // P12 orange spring-pop plunger pushes forward when door opens!
      const plungerTarget = cutOpen || cutTargetAngle < -0.2 ? this.cutawayRig.p12ExtendDelta : 0;
      this.cutawayRig.currentPlungerOffset += (plungerTarget - this.cutawayRig.currentPlungerOffset) * (1 - Math.exp(-12 * dt));
      this.cutawayRig.p12PlungerGroup.position.z = this.cutawayRig.p12RestZ + this.cutawayRig.currentPlungerOffset;

      // Ø6 mm stainless emergency override rod pulls smoothly rearward on mechanical override!
      const rodTarget = (state.overrideRodActive || cutBay?.overridePulled) ? -this.cutawayRig.overridePullDelta : 0;
      this.cutawayRig.currentOverrideOffset += (rodTarget - this.cutawayRig.currentOverrideOffset) * damp;
      this.cutawayRig.overrideRodGroup.position.z = this.cutawayRig.overrideRestZ + this.cutawayRig.currentOverrideOffset;

      // Phone slides gently forward on 5° tray during retrieval presentation
      const phoneTargetZ = cutBay?.status === 'AWAITING_RETRIEVAL'
        ? this.cutawayRig.phoneEjectZ
        : this.cutawayRig.phoneBaseZ;
      this.cutawayRig.currentPhoneSlideZ += (phoneTargetZ - this.cutawayRig.currentPhoneSlideZ) * damp;
      this.cutawayRig.phoneGroup.position.z = this.cutawayRig.currentPhoneSlideZ;

      if (cutBay && (cutBay.status === 'TAMPER_ALERT' || cutBay.status === 'FAULT_ISOLATED')) {
        this.cutawayRig.ledMat.emissiveIntensity = flashHigh ? 2.6 : 0.25;
      } else {
        this.cutawayRig.ledMat.emissiveIntensity = 1.4;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  // ---------------------------------------------------------------------------
  // POINTER RAYCASTING & RESIZE
  // ---------------------------------------------------------------------------
  bindEvents() {
    const dom = this.renderer.domElement;

    this._onPointerDown = e => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    this._onPointerUp = e => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags!
      const hitBay = this.raycastBay(e);
      if (hitBay) {
        this.onBayClick(hitBay);
      }
    };

    this._onPointerMove = e => {
      const hitBay = this.raycastBay(e);
      if (hitBay !== this.hoveredBayId) {
        this.hoveredBayId = hitBay;
        dom.style.cursor = hitBay ? 'pointer' : 'grab';
        if (this.lastState) this.syncFromState(this.lastState);
      }
    };

    this._onResize = () => {
      if (this.disposed) return;
      const w = Math.max(this.container.clientWidth, 280);
      const h = Math.max(this.container.clientHeight, 280);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
    dom.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('resize', this._onResize);

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this._onResize());
      this._resizeObserver.observe(this.container);
    }
  }

  raycastBay(e) {
    if (this.currentMode === 'cutaway') return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const activeMeshes = this.clickableMeshes.filter(m => m.userData.rigMode === this.currentMode);
    const hits = this.raycaster.intersectObjects(activeMeshes, false);
    if (hits.length > 0) {
      return hits[0].object.userData.bayId || null;
    }
    return null;
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this._onPointerDown);
    dom.removeEventListener('pointerup', this._onPointerUp);
    dom.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('resize', this._onResize);
    if (this._resizeObserver) this._resizeObserver.disconnect();

    this.scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          for (const val of Object.values(m)) {
            if (val && val.isTexture) val.dispose();
          }
          m.dispose();
        }
      }
    });
    this.controls.dispose();
    this.renderer.dispose();
  }
}
