/**
 * Device Fingerprint Utility
 * Collects browser/device properties to create a unique fingerprint
 * Used for anti-fraud detection in Share Deal system
 */

interface FingerprintComponents {
  userAgent: string;
  language: string;
  languages: string[];
  platform: string;
  hardwareConcurrency: number;
  deviceMemory: number | undefined;
  screenResolution: string;
  availableScreenResolution: string;
  timezoneOffset: number;
  timezone: string;
  sessionStorage: boolean;
  localStorage: boolean;
  indexedDB: boolean;
  cookieEnabled: boolean;
  colorDepth: number;
  pixelRatio: number;
  touchSupport: {
    maxTouchPoints: number;
    touchEvent: boolean;
    touchStart: boolean;
  };
  canvas: string;
  webgl: {
    vendor: string;
    renderer: string;
  };
  fonts: string[];
  audio: string;
}

interface FingerprintResult {
  hash: string;
  components: Partial<FingerprintComponents>;
  confidence: number;
}

/**
 * Generate a hash from string using simple but fast algorithm
 */
function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  // Convert to hex and ensure positive
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Get canvas fingerprint
 */
function getCanvasFingerprint(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 50;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Text with different styles
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f60';
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('VunVen.vn 🎁', 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.fillText('Vun Vén Rewards', 4, 45);

    // Add some shapes
    ctx.beginPath();
    ctx.arc(50, 50, 50, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.fill();

    return canvas.toDataURL();
  } catch (e) {
    return '';
  }
}

/**
 * Get WebGL fingerprint
 */
function getWebGLFingerprint(): { vendor: string; renderer: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return { vendor: '', renderer: '' };

    const debugInfo = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) return { vendor: '', renderer: '' };

    return {
      vendor: (gl as WebGLRenderingContext).getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || '',
      renderer: (gl as WebGLRenderingContext).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '',
    };
  } catch (e) {
    return { vendor: '', renderer: '' };
  }
}

/**
 * Get audio fingerprint
 */
async function getAudioFingerprint(): Promise<string> {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return '';

    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const analyser = context.createAnalyser();
    const gainNode = context.createGain();
    const scriptProcessor = context.createScriptProcessor(4096, 1, 1);

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(10000, context.currentTime);

    gainNode.gain.setValueAtTime(0, context.currentTime);

    oscillator.connect(analyser);
    analyser.connect(scriptProcessor);
    scriptProcessor.connect(gainNode);
    gainNode.connect(context.destination);

    oscillator.start(0);

    return new Promise((resolve) => {
      scriptProcessor.onaudioprocess = function(event) {
        const output = event.inputBuffer.getChannelData(0);
        let sum = 0;
        for (let i = 0; i < output.length; i++) {
          sum += Math.abs(output[i]);
        }
        oscillator.disconnect();
        scriptProcessor.disconnect();
        context.close();
        resolve(sum.toString());
      };

      setTimeout(() => {
        resolve('');
      }, 1000);
    });
  } catch (e) {
    return '';
  }
}

/**
 * Detect available fonts
 */
function getAvailableFonts(): string[] {
  const baseFonts = ['monospace', 'sans-serif', 'serif'];
  const testFonts = [
    'Arial', 'Arial Black', 'Calibri', 'Cambria', 'Comic Sans MS',
    'Courier New', 'Georgia', 'Helvetica', 'Impact', 'Lucida Console',
    'Palatino Linotype', 'Segoe UI', 'Tahoma', 'Times New Roman',
    'Trebuchet MS', 'Verdana', 'Roboto', 'Open Sans', 'Noto Sans'
  ];

  const testString = 'mmmmmmmmmmlli';
  const testSize = '72px';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  const getWidth = (font: string): number => {
    ctx.font = `${testSize} ${font}`;
    return ctx.measureText(testString).width;
  };

  const baseWidths = baseFonts.map(font => getWidth(font));
  const availableFonts: string[] = [];

  testFonts.forEach(font => {
    const detected = baseFonts.some((baseFont, index) => {
      const width = getWidth(`${font}, ${baseFont}`);
      return width !== baseWidths[index];
    });
    if (detected) {
      availableFonts.push(font);
    }
  });

  return availableFonts;
}

/**
 * Get touch support info
 */
function getTouchSupport(): FingerprintComponents['touchSupport'] {
  return {
    maxTouchPoints: navigator.maxTouchPoints || 0,
    touchEvent: 'ontouchstart' in window,
    touchStart: 'TouchEvent' in window,
  };
}

/**
 * Collect all fingerprint components
 */
async function collectComponents(): Promise<Partial<FingerprintComponents>> {
  const components: Partial<FingerprintComponents> = {};

  // Basic navigator properties
  components.userAgent = navigator.userAgent;
  components.language = navigator.language;
  components.languages = [...(navigator.languages || [])];
  components.platform = navigator.platform;
  components.hardwareConcurrency = navigator.hardwareConcurrency || 0;
  components.deviceMemory = (navigator as any).deviceMemory;

  // Screen properties
  components.screenResolution = `${screen.width}x${screen.height}`;
  components.availableScreenResolution = `${screen.availWidth}x${screen.availHeight}`;
  components.colorDepth = screen.colorDepth;
  components.pixelRatio = window.devicePixelRatio || 1;

  // Timezone
  components.timezoneOffset = new Date().getTimezoneOffset();
  try {
    components.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (e) {
    components.timezone = '';
  }

  // Storage support
  components.sessionStorage = !!window.sessionStorage;
  components.localStorage = !!window.localStorage;
  components.indexedDB = !!window.indexedDB;
  components.cookieEnabled = navigator.cookieEnabled;

  // Touch support
  components.touchSupport = getTouchSupport();

  // Canvas fingerprint
  components.canvas = getCanvasFingerprint();

  // WebGL fingerprint
  components.webgl = getWebGLFingerprint();

  // Fonts (can be slow, do last)
  try {
    components.fonts = getAvailableFonts();
  } catch (e) {
    components.fonts = [];
  }

  // Audio fingerprint (async)
  try {
    components.audio = await getAudioFingerprint();
  } catch (e) {
    components.audio = '';
  }

  return components;
}

/**
 * Generate fingerprint hash from components
 */
function generateHash(components: Partial<FingerprintComponents>): string {
  // Create a stable string from components (exclude some volatile ones)
  const stableComponents = {
    ua: components.userAgent,
    lang: components.language,
    platform: components.platform,
    cores: components.hardwareConcurrency,
    memory: components.deviceMemory,
    screen: components.screenResolution,
    tz: components.timezone,
    colorDepth: components.colorDepth,
    pixelRatio: components.pixelRatio,
    touch: components.touchSupport?.maxTouchPoints,
    canvas: components.canvas ? hashString(components.canvas) : '',
    webgl: `${components.webgl?.vendor}|${components.webgl?.renderer}`,
    fonts: components.fonts?.join(','),
    audio: components.audio ? hashString(components.audio) : '',
  };

  const str = JSON.stringify(stableComponents);
  
  // Create multi-part hash for better uniqueness
  const hash1 = hashString(str);
  const hash2 = hashString(str.split('').reverse().join(''));
  const hash3 = hashString(str + hash1);
  
  return `${hash1}-${hash2}-${hash3}`;
}

/**
 * Calculate confidence score (0-100)
 * Higher score = more components collected = more reliable fingerprint
 */
function calculateConfidence(components: Partial<FingerprintComponents>): number {
  let score = 0;
  const weights = {
    userAgent: 5,
    language: 3,
    platform: 5,
    hardwareConcurrency: 5,
    deviceMemory: 5,
    screenResolution: 8,
    timezone: 5,
    colorDepth: 3,
    pixelRatio: 5,
    touchSupport: 5,
    canvas: 20,
    webgl: 15,
    fonts: 10,
    audio: 6,
  };

  if (components.userAgent) score += weights.userAgent;
  if (components.language) score += weights.language;
  if (components.platform) score += weights.platform;
  if (components.hardwareConcurrency) score += weights.hardwareConcurrency;
  if (components.deviceMemory) score += weights.deviceMemory;
  if (components.screenResolution) score += weights.screenResolution;
  if (components.timezone) score += weights.timezone;
  if (components.colorDepth) score += weights.colorDepth;
  if (components.pixelRatio) score += weights.pixelRatio;
  if (components.touchSupport) score += weights.touchSupport;
  if (components.canvas) score += weights.canvas;
  if (components.webgl?.vendor) score += weights.webgl;
  if (components.fonts && components.fonts.length > 0) score += weights.fonts;
  if (components.audio) score += weights.audio;

  return score;
}

/**
 * Get device fingerprint
 * Returns hash + components + confidence score
 */
export async function getDeviceFingerprint(): Promise<FingerprintResult> {
  const components = await collectComponents();
  const hash = generateHash(components);
  const confidence = calculateConfidence(components);

  return {
    hash,
    components,
    confidence,
  };
}

/**
 * Get quick fingerprint (faster, less accurate)
 * Use when full fingerprint is not needed
 */
export function getQuickFingerprint(): string {
  const components = [
    navigator.userAgent,
    navigator.language,
    navigator.platform,
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || 0,
  ];
  
  return hashString(components.join('|'));
}

/**
 * Store fingerprint in localStorage for consistency
 */
export function getStoredFingerprint(): string | null {
  try {
    return localStorage.getItem('_dfp');
  } catch {
    return null;
  }
}

export function storeFingerprint(hash: string): void {
  try {
    localStorage.setItem('_dfp', hash);
  } catch {
    // Ignore
  }
}

/**
 * Get or generate fingerprint (cached)
 */
let cachedFingerprint: FingerprintResult | null = null;

export async function getFingerprint(): Promise<FingerprintResult> {
  // Return cached if available
  if (cachedFingerprint) {
    return cachedFingerprint;
  }

  // Check localStorage
  const stored = getStoredFingerprint();
  if (stored) {
    cachedFingerprint = {
      hash: stored,
      components: {},
      confidence: 50, // Unknown confidence for stored
    };
    return cachedFingerprint;
  }

  // Generate new
  cachedFingerprint = await getDeviceFingerprint();
  storeFingerprint(cachedFingerprint.hash);
  
  return cachedFingerprint;
}

/**
 * Compare two fingerprints and return similarity score (0-100)
 */
export function compareFingerprints(fp1: string, fp2: string): number {
  if (fp1 === fp2) return 100;
  
  // Split by dash and compare parts
  const parts1 = fp1.split('-');
  const parts2 = fp2.split('-');
  
  let matches = 0;
  const total = Math.max(parts1.length, parts2.length);
  
  for (let i = 0; i < total; i++) {
    if (parts1[i] === parts2[i]) matches++;
  }
  
  return Math.round((matches / total) * 100);
}
