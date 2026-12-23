import type {
  CrashDiagnostic,
  HardwareInfo,
  InstalledMod,
  PerformancePreset,
} from '../types/steel';

/**
 * Validates standard Minecraft Java Edition usernames (3-16 alphanumeric + underscore).
 */
export function validateMinecraftUsername(name: string): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'Username cannot be empty.' };
  }
  if (trimmed.length < 3 || trimmed.length > 16) {
    return { valid: false, error: 'Username must be between 3 and 16 characters.' };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    return { valid: false, error: 'Only letters, numbers, and underscores are allowed.' };
  }
  return { valid: true };
}

/**
 * Pure deterministic UUID generator matching Minecraft's OfflinePlayer:<name> namespace format
 * (version 3 bit layout, RFC 4122 variant). Runs cleanly in both browser and Node.
 */
export function generateOfflineUuid(username: string): string {
  const input = `OfflinePlayer:${username.trim()}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(input);

  // Deterministic 128-bit mixing hash (four 32-bit lanes)
  let h1 = 0xdeadbeef ^ data.length;
  let h2 = 0x41c6ce57 ^ data.length;
  let h3 = 0x9e3779b9 ^ data.length;
  let h4 = 0x85ebca6b ^ data.length;

  for (let i = 0; i < data.length; i++) {
    const ch = data[i];
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ (ch + i), 2246822507);
    h4 = Math.imul(h4 ^ (ch * 31), 3266489909);
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  h3 = Math.imul(h3 ^ (h3 >>> 16), 2246822507) ^ Math.imul(h4 ^ (h4 >>> 13), 3266489909);
  h4 = Math.imul(h4 ^ (h4 >>> 16), 2246822507) ^ Math.imul(h3 ^ (h3 >>> 13), 3266489909);

  const bytes = new Uint8Array(16);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, h1 >>> 0);
  view.setUint32(4, h2 >>> 0);
  view.setUint32(8, h3 >>> 0);
  view.setUint32(12, h4 >>> 0);

  // Set RFC 4122 version 3 & variant bits
  bytes[6] = (bytes[6] & 0x0f) | 0x30;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Recommends a safe RAM allocation (never allocates all system memory).
 */
export function computeSafeRamMb(systemRamGb: number | null, preset: PerformancePreset): number {
  const totalGb = systemRamGb && systemRamGb > 0 ? systemRamGb : 8;
  const maxSafeMb = Math.max(2048, Math.floor(totalGb * 1024 * 0.65 / 512) * 512);

  const desired: Record<PerformancePreset, number> = {
    potato: 2048,
    competitive: 4096,
    balanced: 4096,
    ultra: 6144,
  };

  return Math.min(desired[preset], maxSafeMb);
}

/**
 * Recommends a performance preset from detected hardware characteristics.
 */
export function recommendPerformancePreset(
  hardware: Pick<HardwareInfo, 'cpuCores' | 'deviceMemoryGb' | 'gpuRenderer'>
): PerformancePreset {
  const gpu = hardware.gpuRenderer.toLowerCase();
  const isIntegrated = /intel|uhd|iris|vega|radeon graphics|swiftshader|llvmpipe|mesa/.test(gpu);
  const mem = hardware.deviceMemoryGb ?? 8;

  if (mem <= 4 || hardware.cpuCores <= 2) return 'potato';
  if (isIntegrated && mem <= 8) return 'competitive';
  if (mem >= 16 && hardware.cpuCores >= 8 && !isIntegrated) return 'ultra';
  return 'balanced';
}

/**
 * Generates safe, modern G1GC JVM arguments for Minecraft Java 21 / 1.21.11 Fabric.
 */
export function generateJvmArguments(options: {
  ramMb: number;
  preset: PerformancePreset;
  customArgs?: string;
  mcVersion: string;
}): string[] {
  const ram = Math.max(1024, Math.min(options.ramMb, 16384));
  const minRam = options.preset === 'potato' ? Math.min(1024, ram) : Math.floor(ram * 0.5 / 512) * 512;

  const base = [
    `-Xms${Math.max(1024, minRam)}M`,
    `-Xmx${ram}M`,
    '-XX:+UseG1GC',
    '-XX:+ParallelRefProcEnabled',
    '-XX:MaxGCPauseMillis=200',
    '-XX:+UnlockExperimentalVMOptions',
    '-XX:+DisableExplicitGC',
    '-XX:G1NewSizePercent=30',
    '-XX:G1MaxNewSizePercent=40',
    '-XX:G1HeapRegionSize=8M',
    '-XX:G1ReservePercent=20',
    '-XX:G1HeapWastePercent=5',
    '-XX:G1MixedGCCountTarget=4',
    '-XX:InitiatingHeapOccupancyPercent=15',
    '-XX:G1MixedGCLiveThresholdPercent=90',
    '-XX:G1RSetUpdatingPauseTimePercent=5',
    '-XX:SurvivorRatio=32',
    '-XX:+PerfDisableSharedMem',
    '-XX:MaxTenuringThreshold=1',
    `-Dsteel.mc.version=${options.mcVersion}`,
    `-Dsteel.preset=${options.preset}`,
  ];

  if (options.customArgs && options.customArgs.trim()) {
    const extra = options.customArgs
      .trim()
      .split(/\s+/)
      .filter((flag) => flag.startsWith('-') && !flag.includes('javaagent:http'));
    return [...base, ...extra];
  }

  return base;
}

export interface ModConflict {
  severity: 'error' | 'warning';
  message: string;
  modIds: string[];
}

/**
 * Checks installed mods for duplicate optimization engines, version mismatches, and untrusted JARs.
 */
export function detectModConflicts(mods: InstalledMod[], targetMcVersion: string): ModConflict[] {
  const active = mods.filter((m) => m.enabled);
  const conflicts: ModConflict[] = [];

  const slugSet = new Map<string, InstalledMod>();
  for (const mod of active) {
    const key = mod.slug.toLowerCase();
    if (slugSet.has(key)) {
      conflicts.push({
        severity: 'error',
        message: `Duplicate mod detected: "${mod.title}" is loaded more than once.`,
        modIds: [slugSet.get(key)!.id, mod.id],
      });
    } else {
      slugSet.set(key, mod);
    }

    if (mod.mcVersion && mod.mcVersion !== 'all' && mod.mcVersion !== targetMcVersion) {
      conflicts.push({
        severity: 'warning',
        message: `"${mod.title}" targets Minecraft ${mod.mcVersion}, while this profile uses ${targetMcVersion}.`,
        modIds: [mod.id],
      });
    }

    if (mod.untrusted) {
      conflicts.push({
        severity: 'warning',
        message: `"${mod.title}" was imported from a local JAR and is unverified by Modrinth.`,
        modIds: [mod.id],
      });
    }
  }

  // Known mutually exclusive renderer pairs
  const hasSodium = active.some((m) => m.slug.toLowerCase().includes('sodium') && !m.slug.toLowerCase().includes('extra'));
  const hasOptifine = active.some((m) => m.slug.toLowerCase().includes('optifine'));
  if (hasSodium && hasOptifine) {
    conflicts.push({
      severity: 'error',
      message: 'Sodium and OptiFine cannot be enabled together. Disable OptiFine to prevent rendering crashes.',
      modIds: active
        .filter((m) => m.slug.toLowerCase().includes('sodium') || m.slug.toLowerCase().includes('optifine'))
        .map((m) => m.id),
    });
  }

  const hasIris = active.some((m) => m.slug.toLowerCase() === 'iris');
  const hasCanvas = active.some((m) => m.slug.toLowerCase() === 'canvas');
  if (hasIris && hasCanvas) {
    conflicts.push({
      severity: 'error',
      message: 'Iris Shaders and Canvas Renderer conflict. Keep only one active.',
      modIds: active
        .filter((m) => ['iris', 'canvas'].includes(m.slug.toLowerCase()))
        .map((m) => m.id),
    });
  }

  return conflicts;
}

/**
 * Analyzes Minecraft/Fabric/JVM crash logs and returns structured actionable diagnostics.
 */
export function analyzeCrashLog(logText: string): CrashDiagnostic[] {
  const diagnostics: CrashDiagnostic[] = [];
  const text = logText || '';

  if (/UnsupportedClassVersionError|class file version 65\.0|requires Java 21/i.test(text)) {
    diagnostics.push({
      category: 'Java Runtime',
      severity: 'critical',
      title: 'Incompatible Java Version',
      explanation: 'Minecraft 1.21.11 and Fabric require Java 21 (class file version 65.0).',
      actions: ['Install or select a Java 21 runtime in Profile Settings', 'Re-run launch verification'],
    });
  }

  if (/java\.lang\.OutOfMemoryError|Java heap space/i.test(text)) {
    diagnostics.push({
      category: 'Memory',
      severity: 'critical',
      title: 'Insufficient Allocated RAM',
      explanation: 'The JVM exhausted its maximum heap size while loading chunks, textures, or mods.',
      actions: [
        'Increase RAM allocation in Play or Settings (recommended 4 GB for Fabric)',
        'Switch performance preset to Balanced or Potato Mode',
      ],
    });
  }

  if (/ModResolutionException|Incompatible mod set|Could not find required mod/i.test(text)) {
    diagnostics.push({
      category: 'Mods',
      severity: 'critical',
      title: 'Mod Dependency or Version Conflict',
      explanation: 'One or more Fabric mods are missing required dependencies (such as Fabric API) or target a different Minecraft version.',
      actions: [
        'Open Mod Manager and inspect version warnings',
        'Disable recently installed mods and verify Fabric API is enabled',
      ],
    });
  }

  if (/MixinApplyError|InjectionError|Critical injection failure/i.test(text)) {
    diagnostics.push({
      category: 'Mixin',
      severity: 'critical',
      title: 'Mixin Injection Failure',
      explanation: 'Two mods modified the same Minecraft bytecode target incompatibly.',
      actions: ['Disable the most recently updated rendering or optimization mod', 'Roll back to the previous compatible mod version'],
    });
  }

  if (/GLFW error|Pixel format not accelerated|WGL: The driver does not appear to support OpenGL/i.test(text)) {
    diagnostics.push({
      category: 'Graphics Driver',
      severity: 'critical',
      title: 'Unsupported Graphics Driver',
      explanation: 'OpenGL 3.2+ initialization failed. Your GPU driver may be outdated or running in fallback mode.',
      actions: ['Update Windows GPU drivers from Intel, AMD, or NVIDIA', 'Disable shader packs and enable Potato Mode'],
    });
  }

  if (/Unrecognized VM option|Could not create the Java Virtual Machine/i.test(text)) {
    diagnostics.push({
      category: 'JVM Arguments',
      severity: 'warning',
      title: 'Invalid Custom JVM Flag',
      explanation: 'The Java runtime rejected one of the custom JVM flags supplied in your profile.',
      actions: ['Reset JVM arguments to Steel Client defaults in Profile Settings'],
    });
  }

  if (/Invalid session|Failed to verify username|401 Unauthorized|Entitlement/i.test(text)) {
    diagnostics.push({
      category: 'Authentication',
      severity: 'warning',
      title: 'Session Expired or Unverified Account',
      explanation: 'The server rejected your authentication token or requires a verified Microsoft Minecraft account.',
      actions: [
        'Re-authenticate your Microsoft account in Account Manager',
        'For local LAN play, ensure the server explicitly allows offline mode',
      ],
    });
  }

  if (/UnknownHostException|Connection timed out|ConnectException|SSLHandshakeException/i.test(text)) {
    diagnostics.push({
      category: 'Network',
      severity: 'warning',
      title: 'Network Connection Failure',
      explanation: 'Steel Client could not reach the Minecraft or Modrinth endpoint due to DNS, firewall, or offline status.',
      actions: ['Check internet connectivity and firewall rules', 'Launch in Offline mode for cached local profiles'],
    });
  }

  if (diagnostics.length === 0 && text.trim().length > 0) {
    diagnostics.push({
      category: 'General',
      severity: 'info',
      title: 'No Known Signature Matched',
      explanation: 'The log did not match a standard crash pattern. Export a redacted diagnostic bundle for manual review.',
      actions: ['Check the last 30 lines of the log for the root exception', 'Run Repair Instance to validate file hashes'],
    });
  }

  return diagnostics;
}

/**
 * Strips sensitive tokens, emails, Bearer headers, and session strings before diagnostic export.
 */
export function redactSensitiveLogs(logText: string): string {
  return logText
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/(--accessToken\s+)\S+/gi, '$1[REDACTED]')
    .replace(/(access_token|refresh_token|client_secret|password|authorization)["']?\s*[:=]\s*["']?[^\s"',}]+/gi, '$1=[REDACTED]')
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[REDACTED_EMAIL]')
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[REDACTED_JWT]');
}

/**
 * Clamps and optionally snaps HUD coordinates into normalized [0..1] screen space.
 */
export function normalizeHudPosition(
  x: number,
  y: number,
  snapToGrid: boolean,
  gridStep = 0.02
): { x: number; y: number } {
  let nx = Math.max(0.01, Math.min(0.95, x));
  let ny = Math.max(0.02, Math.min(0.94, y));
  if (snapToGrid && gridStep > 0) {
    nx = Math.round(nx / gridStep) * gridStep;
    ny = Math.round(ny / gridStep) * gridStep;
  }
  return { x: Number(nx.toFixed(4)), y: Number(ny.toFixed(4)) };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, exp);
  return `${val >= 100 || exp === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[exp]}`;
}

export function formatDownloads(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0s';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}
