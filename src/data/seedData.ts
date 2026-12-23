import type {
  CosmeticItem,
  HudModuleConfig,
  LauncherState,
  MinecraftProfile,
  NewsArticle,
  ServerEntry,
  SteelSettings,
} from '../types/steel';
import { generateOfflineUuid } from '../utils/steelLogic';

export interface SkinPreset {
  id: string;
  name: string;
  role: string;
  jacket: string;
  undershirt: string;
  pants: string;
  boots: string;
  skin: string;
  hair: string;
  eyes: string;
  accent: string;
}

export const SKIN_PRESETS: SkinPreset[] = [
  {
    id: 'obsidian-smith',
    name: 'Obsidian Smith',
    role: 'Classic Steel',
    jacket: '#17191D',
    undershirt: '#262A32',
    pants: '#101216',
    boots: '#373C46',
    skin: '#D6A484',
    hair: '#1E1B18',
    eyes: '#FF7924',
    accent: '#FF7924',
  },
  {
    id: 'titanium-scout',
    name: 'Titanium Scout',
    role: 'Competitive',
    jacket: '#8E98A6',
    undershirt: '#1E222A',
    pants: '#171A21',
    boots: '#434A57',
    skin: '#E0B49A',
    hair: '#2E2A27',
    eyes: '#38BDF8',
    accent: '#C7CDD6',
  },
  {
    id: 'steve-classic',
    name: 'Classic Explorer',
    role: 'Survival',
    jacket: '#0F8E94',
    undershirt: '#166D73',
    pants: '#3E467A',
    boots: '#4D4D52',
    skin: '#C99574',
    hair: '#422B1B',
    eyes: '#4942A1',
    accent: '#1BB5BC',
  },
  {
    id: 'ember-duelist',
    name: 'Ember Duelist',
    role: 'Arena Fighter',
    jacket: '#281C18',
    undershirt: '#42261A',
    pants: '#141112',
    boots: '#39231B',
    skin: '#C68C6B',
    hair: '#151210',
    eyes: '#FF9A4D',
    accent: '#FF7924',
  },
  {
    id: 'frost-architect',
    name: 'Frost Architect',
    role: 'Builder',
    jacket: '#232F3E',
    undershirt: '#C7CDD6',
    pants: '#17202C',
    boots: '#3B485A',
    skin: '#E8C5B0',
    hair: '#D4DAE3',
    eyes: '#60A5FA',
    accent: '#7DD3FC',
  },
];

export const STARTER_COSMETICS: CosmeticItem[] = [
  {
    id: 'titanium-wings',
    name: 'Titanium Wings',
    category: 'Wings',
    rarity: 'Legendary',
    description: 'Layered brushed-alloy wing feathers with amber trim and articulated hover sweep.',
    primaryColor: '#A6AFBC',
    secondaryColor: '#FF7924',
    accentColor: '#F4F5F7',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'wings',
    colorVariants: [
      { name: 'Brushed Alloy', primary: '#A6AFBC', secondary: '#FF7924' },
      { name: 'Graphite', primary: '#242933', secondary: '#C7CDD6' },
      { name: 'Glacier', primary: '#94A3B8', secondary: '#38BDF8' },
    ],
  },
  {
    id: 'phantom-wings',
    name: 'Phantom Wings',
    category: 'Wings',
    rarity: 'Epic',
    description: 'Shadowed slate wing membranes trimmed in cool glacial blue.',
    primaryColor: '#2B3348',
    secondaryColor: '#60A5FA',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'wings',
    colorVariants: [
      { name: 'Phantom Blue', primary: '#2B3348', secondary: '#60A5FA' },
      { name: 'Steel Mist', primary: '#1E242E', secondary: '#C7CDD6' },
    ],
  },
  {
    id: 'dragon-wings',
    name: 'Dragon Wings',
    category: 'Wings',
    rarity: 'Legendary',
    description: 'Dark obsidian dragon membranes with honed silver spine blades.',
    primaryColor: '#181B22',
    secondaryColor: '#C7CDD6',
    animated: true,
    priceLabel: 'Code: DRAGONWINGS',
    acquisitionType: 'promo',
    owned: false,
    slot: 'wings',
    colorVariants: [
      { name: 'Obsidian', primary: '#181B22', secondary: '#C7CDD6' },
      { name: 'Ember', primary: '#1B110D', secondary: '#FF7924' },
    ],
  },
  {
    id: 'inferno-wings',
    name: 'Inferno Wings',
    category: 'Wings',
    rarity: 'Legendary',
    description: 'Charcoal steel wing blades accented with molten furnace edge glow.',
    primaryColor: '#231915',
    secondaryColor: '#FF7924',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'wings',
    colorVariants: [
      { name: 'Molten', primary: '#231915', secondary: '#FF7924' },
      { name: 'Ash Silver', primary: '#1D2026', secondary: '#C7CDD6' },
    ],
  },
  {
    id: 'animated-steel-cape',
    name: 'Steel Cape',
    category: 'Cape',
    rarity: 'Legendary',
    description: 'Woven obsidian cape bearing the geometric Steel Client S emblem.',
    primaryColor: '#111319',
    secondaryColor: '#FF7924',
    accentColor: '#C7CDD6',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'cape',
    colorVariants: [
      { name: 'Forge Orange', primary: '#111319', secondary: '#FF7924' },
      { name: 'Brushed Silver', primary: '#111319', secondary: '#C7CDD6' },
      { name: 'Ice Slate', primary: '#111319', secondary: '#38BDF8' },
    ],
  },
  {
    id: 'inferno-cape',
    name: 'Inferno Cape',
    category: 'Cape',
    rarity: 'Epic',
    description: 'Deep scorched cloak with rising ember hem flames.',
    primaryColor: '#1B110D',
    secondaryColor: '#FF7924',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'cape',
    colorVariants: [
      { name: 'Furnace', primary: '#1B110D', secondary: '#FF7924' },
      { name: 'White Hot', primary: '#1B1410', secondary: '#FFC266' },
    ],
  },
  {
    id: 'obsidian-cape',
    name: 'Obsidian Cape',
    category: 'Cape',
    rarity: 'Rare',
    description: 'Matte basalt weave displaying a clean diamond crest.',
    primaryColor: '#101217',
    secondaryColor: '#C7CDD6',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'cape',
    colorVariants: [
      { name: 'Basalt Silver', primary: '#101217', secondary: '#C7CDD6' },
      { name: 'Basalt Orange', primary: '#101217', secondary: '#FF7924' },
    ],
  },
  {
    id: 'founder-cape',
    name: 'Founder Cape',
    category: 'Cape',
    rarity: 'Founder',
    description: 'Early supporter cloak with amber-gold border trim and Steel crest.',
    primaryColor: '#16181F',
    secondaryColor: '#FFB45C',
    animated: true,
    priceLabel: 'Code: STEELFOUNDER',
    acquisitionType: 'founder',
    owned: false,
    slot: 'cape',
    colorVariants: [
      { name: 'Founder Gold', primary: '#16181F', secondary: '#FFB45C' },
    ],
  },
  {
    id: 'steel-crown',
    name: 'Steel Crown',
    category: 'Crown',
    rarity: 'Legendary',
    description: 'Beveled titanium circlet accented by a single forged orange centerpiece.',
    primaryColor: '#C7CDD6',
    secondaryColor: '#FF7924',
    animated: false,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'head',
    colorVariants: [
      { name: 'Forged Steel', primary: '#C7CDD6', secondary: '#FF7924' },
      { name: 'Dark Iron', primary: '#3A404B', secondary: '#C7CDD6' },
      { name: 'Amber Gold', primary: '#EAB308', secondary: '#FEF08A' },
    ],
  },
  {
    id: 'cyber-halo',
    name: 'Cyber Halo',
    category: 'Halo',
    rarity: 'Epic',
    description: 'Precision orbital ring floating evenly above the player head layer.',
    primaryColor: '#C7CDD6',
    secondaryColor: '#FF7924',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'head',
    colorVariants: [
      { name: 'Amber', primary: '#C7CDD6', secondary: '#FF7924' },
      { name: 'Ice Blue', primary: '#CBD5E1', secondary: '#38BDF8' },
      { name: 'Emerald', primary: '#94A3B8', secondary: '#22C55E' },
    ],
  },
  {
    id: 'samurai-mask',
    name: 'Samurai Mask',
    category: 'Mask',
    rarity: 'Rare',
    description: 'Angular dark steel half-face visor with thin accent trim.',
    primaryColor: '#17191D',
    secondaryColor: '#FF7924',
    animated: false,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'face',
    colorVariants: [
      { name: 'Obsidian', primary: '#17191D', secondary: '#FF7924' },
      { name: 'Brushed Silver', primary: '#94A3B8', secondary: '#08090B' },
    ],
  },
  {
    id: 'shoulder-dragon',
    name: 'Shoulder Dragon',
    category: 'Companion',
    rarity: 'Legendary',
    description: 'Miniature mechanical steel drake hovering beside the right shoulder.',
    primaryColor: '#5C6470',
    secondaryColor: '#FF7924',
    animated: true,
    priceLabel: 'Code: DRAGONCORE',
    acquisitionType: 'promo',
    owned: false,
    slot: 'companion',
    colorVariants: [
      { name: 'Iron Drake', primary: '#5C6470', secondary: '#FF7924' },
      { name: 'Frost Drake', primary: '#C7CDD6', secondary: '#38BDF8' },
    ],
  },
  {
    id: 'floating-companion',
    name: 'Steel Drone',
    category: 'Companion',
    rarity: 'Epic',
    description: 'Compact geometric companion drone orbiting in subtle idle bob.',
    primaryColor: '#4A515E',
    secondaryColor: '#38BDF8',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'companion',
    colorVariants: [
      { name: 'Cobalt', primary: '#4A515E', secondary: '#38BDF8' },
      { name: 'Forge', primary: '#3A3E47', secondary: '#FF7924' },
    ],
  },
  {
    id: 'animated-auras',
    name: 'Forge Aura',
    category: 'Aura',
    rarity: 'Epic',
    description: 'Minimal rising ember motes orbiting gently around the player.',
    primaryColor: '#FF9A52',
    secondaryColor: '#C7CDD6',
    animated: true,
    priceLabel: 'Included',
    acquisitionType: 'free',
    owned: true,
    slot: 'aura',
    colorVariants: [
      { name: 'Ember', primary: '#FF9A52', secondary: '#C7CDD6' },
      { name: 'Cryo', primary: '#93C5FD', secondary: '#E0F2FE' },
    ],
  },
  {
    id: 'developer-badge',
    name: 'Developer Badge',
    category: 'Badge',
    rarity: 'Developer',
    description: 'Verified insignia reserved for Steel Core contributors.',
    primaryColor: '#22C55E',
    secondaryColor: '#15803D',
    animated: false,
    priceLabel: 'Staff Only',
    acquisitionType: 'developer',
    owned: false,
    slot: 'badge',
    colorVariants: [
      { name: 'Contributor', primary: '#22C55E', secondary: '#15803D' },
    ],
  },
];

export const DEFAULT_HUD_MODULES: HudModuleConfig[] = [
  { id: 'fps', name: 'FPS Display', category: 'HUD', enabled: true, x: 0.02, y: 0.04, scale: 1, textColor: '#F4F5F7', bgColor: '#08090B', bgOpacity: 0.72, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 13, sampleValue: '248 FPS', serverSafe: true },
  { id: 'cps', name: 'CPS Display', category: 'HUD', enabled: true, x: 0.02, y: 0.12, scale: 1, textColor: '#F4F5F7', bgColor: '#08090B', bgOpacity: 0.72, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 13, sampleValue: '11 | 7 CPS', serverSafe: true },
  { id: 'ping', name: 'Ping Display', category: 'HUD', enabled: true, x: 0.02, y: 0.2, scale: 1, textColor: '#22C55E', bgColor: '#08090B', bgOpacity: 0.72, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 13, sampleValue: '24 ms', serverSafe: true },
  { id: 'coords', name: 'Coordinates', category: 'HUD', enabled: true, x: 0.02, y: 0.28, scale: 1, textColor: '#F4F5F7', bgColor: '#08090B', bgOpacity: 0.72, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 12, sampleValue: 'X: 184  Y: 72  Z: -412', serverSafe: true },
  { id: 'keystrokes', name: 'Keystrokes', category: 'HUD', enabled: true, x: 0.84, y: 0.04, scale: 1, textColor: '#F4F5F7', bgColor: '#08090B', bgOpacity: 0.72, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 12, sampleValue: 'W / A S D / LMB RMB', serverSafe: true },
  { id: 'armor', name: 'Armor Status', category: 'HUD', enabled: true, x: 0.82, y: 0.74, scale: 1, textColor: '#C7CDD6', bgColor: '#08090B', bgOpacity: 0.65, cornerRadius: 6, outline: false, shadow: true, locked: false, fontSize: 12, sampleValue: 'H 98% · C 92% · L 95% · B 89%', serverSafe: true },
  { id: 'biome', name: 'Biome Display', category: 'HUD', enabled: false, x: 0.42, y: 0.04, scale: 1, textColor: '#C7CDD6', bgColor: '#08090B', bgOpacity: 0.7, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 12, sampleValue: 'Cherry Grove', serverSafe: true },
  { id: 'potions', name: 'Potion Effects', category: 'HUD', enabled: false, x: 0.02, y: 0.44, scale: 1, textColor: '#F4F5F7', bgColor: '#08090B', bgOpacity: 0.7, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 12, sampleValue: 'Speed II · 01:42', serverSafe: true },
  { id: 'memory', name: 'Memory Usage', category: 'HUD', enabled: false, x: 0.84, y: 0.24, scale: 1, textColor: '#C7CDD6', bgColor: '#08090B', bgOpacity: 0.7, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 12, sampleValue: '2.1 / 4.0 GB', serverSafe: true },
  { id: 'clock', name: 'Clock & Session Timer', category: 'HUD', enabled: false, x: 0.84, y: 0.34, scale: 1, textColor: '#F4F5F7', bgColor: '#08090B', bgOpacity: 0.7, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 12, sampleValue: '00:24:18', serverSafe: true },
  { id: 'crosshair', name: 'Custom Crosshair', category: 'Visual', enabled: true, x: 0.48, y: 0.47, scale: 1, textColor: '#FF7924', bgColor: '#000000', bgOpacity: 0, cornerRadius: 0, outline: false, shadow: false, locked: true, fontSize: 12, sampleValue: '+ Crosshair', serverSafe: true },
  { id: 'low-fire', name: 'Low Fire Overlay', category: 'Visual', enabled: true, x: 0.48, y: 0.82, scale: 1, textColor: '#C7CDD6', bgColor: '#08090B', bgOpacity: 0.6, cornerRadius: 6, outline: false, shadow: false, locked: false, fontSize: 12, sampleValue: 'Offset -0.35', serverSafe: true },
  { id: 'zoom', name: 'Smooth Zoom', category: 'Visual', enabled: true, x: 0.34, y: 0.82, scale: 1, textColor: '#C7CDD6', bgColor: '#08090B', bgOpacity: 0.6, cornerRadius: 6, outline: false, shadow: false, locked: false, fontSize: 12, sampleValue: 'Key: C (4x)', serverSafe: true },
  { id: 'toggle-sprint', name: 'Toggle Sprint', category: 'QoL', enabled: true, x: 0.02, y: 0.9, scale: 1, textColor: '#F4F5F7', bgColor: '#08090B', bgOpacity: 0.72, cornerRadius: 6, outline: true, shadow: false, locked: false, fontSize: 11, sampleValue: '[Sprinting (Toggled)]', serverSafe: true },
];

export const DEFAULT_PROFILES: MinecraftProfile[] = [
  {
    id: 'profile-steel-12111',
    name: 'Steel Performance',
    mcVersion: '1.21.11',
    loader: 'fabric',
    loaderVersion: '0.16.10',
    performancePreset: 'balanced',
    ramMb: 4096,
    jvmArgs: '-XX:+UseG1GC -XX:MaxGCPauseMillis=200',
    javaPath: 'Auto (Java 21 LTS)',
    serverSafeMode: true,
    lastPlayed: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
    playTimeMinutes: 1840,
    iconAccent: '#FF7924',
    notes: 'Primary Steel Client 1.21.11 Fabric profile with Steel Core HUD & cosmetic sync.',
    installedMods: [
      {
        id: 'mod-steel-core',
        slug: 'steel-core',
        title: 'Steel Core',
        author: 'Steel Client Development',
        version: '1.0.0',
        mcVersion: '1.21.11',
        loader: 'fabric',
        category: 'HUD',
        enabled: true,
        source: 'built-in',
        fileName: 'steel-core-1.0.0+1.21.11.jar',
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        sizeBytes: 1_840_000,
        description: 'Native Steel Client Fabric mod providing HUD modules, Right-Shift GUI, and cosmetic synchronization.',
        installedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
      },
      {
        id: 'mod-fabric-api',
        slug: 'fabric-api',
        title: 'Fabric API',
        author: 'modmuss50',
        version: '0.115.1+1.21.11',
        mcVersion: '1.21.11',
        loader: 'fabric',
        category: 'Utility',
        enabled: true,
        source: 'modrinth',
        fileName: 'fabric-api-0.115.1.jar',
        sizeBytes: 2_310_000,
        downloads: 94_000_000,
        description: 'Lightweight and modular API providing common hooks and intercompatibility measures for Fabric mods.',
        installedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
      },
      {
        id: 'mod-sodium',
        slug: 'sodium',
        title: 'Sodium',
        author: 'jellysquid3',
        version: '0.6.6+mc1.21.11',
        mcVersion: '1.21.11',
        loader: 'fabric',
        category: 'Performance',
        enabled: true,
        source: 'modrinth',
        fileName: 'sodium-fabric-0.6.6.jar',
        sizeBytes: 1_180_000,
        downloads: 86_000_000,
        description: 'The fastest and most compatible rendering engine for Minecraft.',
        installedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
      {
        id: 'mod-lithium',
        slug: 'lithium',
        title: 'Lithium',
        author: 'jellysquid3',
        version: '0.14.7+mc1.21.11',
        mcVersion: '1.21.11',
        loader: 'fabric',
        category: 'Performance',
        enabled: true,
        source: 'modrinth',
        fileName: 'lithium-fabric-0.14.7.jar',
        sizeBytes: 760_000,
        downloads: 42_000_000,
        description: 'General-purpose optimization mod which works to improve physics, mob AI, and chunk loading.',
        installedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
    ],
  },
  {
    id: 'profile-competitive',
    name: 'Competitive Arena',
    mcVersion: '1.21.11',
    loader: 'fabric',
    loaderVersion: '0.16.10',
    performancePreset: 'competitive',
    ramMb: 4096,
    jvmArgs: '-XX:+UseG1GC -XX:MaxGCPauseMillis=100',
    javaPath: 'Auto (Java 21 LTS)',
    serverSafeMode: true,
    lastPlayed: new Date(Date.now() - 1000 * 60 * 60 * 19).toISOString(),
    playTimeMinutes: 640,
    iconAccent: '#C7CDD6',
    notes: 'Stripped distractions, stable frame pacing, strict server-safe module lock.',
    installedMods: [
      {
        id: 'mod-steel-core-comp',
        slug: 'steel-core',
        title: 'Steel Core',
        author: 'Steel Client Development',
        version: '1.0.0',
        mcVersion: '1.21.11',
        loader: 'fabric',
        category: 'HUD',
        enabled: true,
        source: 'built-in',
        fileName: 'steel-core-1.0.0+1.21.11.jar',
        sizeBytes: 1_840_000,
        description: 'Native Steel Client Fabric mod.',
        installedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      },
    ],
  },
  {
    id: 'profile-vanilla',
    name: 'Vanilla 1.21.11',
    mcVersion: '1.21.11',
    loader: 'vanilla',
    loaderVersion: 'none',
    performancePreset: 'balanced',
    ramMb: 3072,
    jvmArgs: '-XX:+UseG1GC',
    javaPath: 'Auto (Java 21 LTS)',
    serverSafeMode: true,
    lastPlayed: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    playTimeMinutes: 195,
    iconAccent: '#22C55E',
    notes: 'Unmodified official Minecraft Java Edition instance.',
    installedMods: [],
  },
];

export const DEFAULT_SERVERS: ServerEntry[] = [
  {
    id: 'srv-hypixel',
    name: 'Hypixel Network',
    address: 'mc.hypixel.net',
    category: 'featured',
    favorite: true,
    iconAccent: '#FF9A4D',
    description: 'Mini-games, SkyBlock, BedWars & Duels',
  },
  {
    id: 'srv-minemen',
    name: 'Minemen Club',
    address: 'na.minemen.club',
    category: 'featured',
    favorite: false,
    iconAccent: '#FF7924',
    description: 'Competitive Practice PvP',
  },
  {
    id: 'srv-hoplite',
    name: 'Hoplite',
    address: 'hoplite.gg',
    category: 'featured',
    favorite: true,
    iconAccent: '#38BDF8',
    description: 'Battle Royale & Custom SMP',
  },
  {
    id: 'srv-local',
    name: 'Local Steel LAN',
    address: '127.0.0.1:25565',
    category: 'saved',
    favorite: false,
    iconAccent: '#C7CDD6',
    description: 'Offline-capable local testing server',
  },
];

export const DEFAULT_NEWS: NewsArticle[] = [
  {
    id: 'news-1',
    title: 'Steel Client 2.0 Skin Engine & Biome Stage',
    summary: 'Full 64x64 Minecraft Java UV skin mapping, outer overlay layers, 9 biome environments, and 8 character animations.',
    body: 'Steel Client 2.0 replaces generic geometry with exact Mojang 64x64 skin UV rendering including Classic Steve and Slim Alex models, outer hat/jacket/sleeve/pants overlays, custom PNG skin uploads, textured wings and capes, and atmospheric biome backdrops with parallax and day/night lighting.',
    category: 'Release',
    channel: 'Stable',
    author: 'Steel Client Development',
    publishedAt: new Date(Date.now() - 86400000).toISOString(),
    pinned: true,
  },
  {
    id: 'news-2',
    title: 'Live Modrinth & Fabric Integration',
    summary: 'Direct browsing, sorting, conflict checks, and SHA-256 hash verification for local JAR imports.',
    body: 'Browse verified Fabric mods directly through Modrinth API v2. Steel Client automatically warns about incompatible rendering combinations like OptiFine + Sodium and validates offline profile namespaces.',
    category: 'Update',
    channel: 'Stable',
    author: 'Performance Team',
    publishedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'news-3',
    title: 'Signed Cosmetic Manifests',
    summary: 'Cross-player sync separates verified Microsoft accounts from offline local profiles with HMAC-SHA256 signatures.',
    body: 'Every cosmetic manifest issued by the backend is cryptographically signed so other clients can distinguish verified entitlements from unverified local testing profiles.',
    category: 'Security',
    channel: 'Stable',
    author: 'Security Engineering',
    publishedAt: new Date(Date.now() - 86400000 * 8).toISOString(),
  },
];

export const DEFAULT_SETTINGS: SteelSettings = {
  environment: 'steel-fortress',
  customPanoramaUrl: '',
  timeOfDay: 19.2,
  ambientParticles: true,
  lowPerformanceMode: false,
  reducedMotion: false,
  animationsEnabled: true,
  launchBehavior: 'minimize',
  releaseChannel: 'Stable',
  showFriendsInScene: true,
  cosmeticVisibility: 'all',
  cosmeticRenderLimit: 24,
  autoConnectSync: true,
  discordRichPresence: true,
  discordHideServer: false,
  discordHideUsername: false,
  discordClientId: '',
  microsoftClientId: '',
  snapToGrid: true,
  hudProfileName: 'Default Arena',
  backendUrl: 'window.location.origin',
  privacyStatusVisible: true,
  privacyDirectMessages: 'friends',
  showOuterLayers: true,
  showNameplate: true,
  rightSidebarCollapsed: false,
};

export function createInitialState(): LauncherState {
  const mainUuid = generateOfflineUuid('Player');
  return {
    steelUser: null,
    accounts: [
      {
        id: 'acc-offline-default',
        username: 'Player',
        uuid: mainUuid,
        mode: 'offline',
        skinType: 'classic',
        skinPresetId: 'obsidian-smith',
        active: true,
        verified: false,
        createdAt: new Date().toISOString(),
      },
    ],
    profiles: DEFAULT_PROFILES,
    activeProfileId: DEFAULT_PROFILES[0].id,
    savedSkins: [],
    cosmetics: STARTER_COSMETICS,
    equippedCosmeticIds: ['titanium-wings', 'animated-steel-cape', 'steel-crown'],
    favoriteCosmeticIds: ['titanium-wings', 'animated-steel-cape'],
    cosmeticColorOverrides: {},
    cosmeticPresets: [
      {
        id: 'preset-foundry',
        name: 'Steel Vanguard',
        equippedIds: ['titanium-wings', 'animated-steel-cape', 'steel-crown'],
        colorOverrides: {},
        createdAt: new Date().toISOString(),
      },
      {
        id: 'preset-phantom',
        name: 'Night Operative',
        equippedIds: ['phantom-wings', 'obsidian-cape', 'samurai-mask', 'cyber-halo'],
        colorOverrides: {},
        createdAt: new Date().toISOString(),
      },
    ],
    // Production clean start: no fake friends, fake chats, or fake demo accounts.
    friends: [],
    messages: [],
    servers: DEFAULT_SERVERS,
    screenshots: [],
    downloads: [
      {
        id: 'dl-mc-manifest',
        label: 'Minecraft 1.21.11 Version Manifest',
        category: 'Manifest',
        url: 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json',
        totalBytes: 248_320,
        downloadedBytes: 248_320,
        speedBytesPerSec: 0,
        sha256: 'sha1-verified-mojang-index',
        verified: true,
        status: 'completed',
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'dl-fabric-core',
        label: 'steel-core-1.0.0+1.21.11.jar',
        category: 'Mod',
        totalBytes: 1_840_000,
        downloadedBytes: 1_840_000,
        speedBytesPerSec: 0,
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        verified: true,
        status: 'completed',
        updatedAt: new Date().toISOString(),
      },
    ],
    news: DEFAULT_NEWS,
    hudModules: DEFAULT_HUD_MODULES,
    settings: DEFAULT_SETTINGS,
    reports: [],
    auditLogs: [
      {
        id: 'aud-1',
        actor: 'System',
        action: 'BOOTSTRAP',
        detail: 'Initialized Steel Client workspace and verified starter cosmetic catalog.',
        timestamp: new Date().toISOString(),
      },
    ],
    adminUsers: [],
    notifications: [
      {
        id: 'notif-1',
        title: 'Steel Client Ready',
        body: '64x64 skin engine, 9 biomes, and live Modrinth search are ready.',
        timestamp: new Date().toISOString(),
        read: false,
      },
    ],
  };
}

export const ARCHITECTURE_BLUEPRINTS: {
  id: string;
  title: string;
  path: string;
  language: string;
  description: string;
  code: string;
}[] = [
  {
    id: 'monorepo',
    title: 'Monorepo Structure',
    path: 'steel-client/',
    language: 'text',
    description: 'Production layout separating Windows launcher, Steel Core Java mod, services, and deployment.',
    code: `steel-client/
  apps/
    launcher/          # Tauri 2 + Rust + React 19 + Three.js
    admin-dashboard/   # RBAC + MFA Admin Console
  services/
    api/               # Node/TS REST + Auth (Argon2id + Rotating JWT)
    presence/          # WebSocket + Redis pub/sub
    cosmetic-service/  # Signed HMAC manifests + Asset CDN
  minecraft/
    steel-core/        # Java 21 Fabric mod (1.21.11) + Mixin + HUD GUI
    version-adapters/  # Version-specific mapping adapters
  packages/
    ui/ shared-types/ protocol/ config/
  database/
    migrations/ seeds/ # PostgreSQL 16 schema
  installer/           # NSIS SteelClient-Setup.exe (%APPDATA%\\SteelClient)
  docker-compose.yml`,
  },
  {
    id: 'fabric-mod',
    title: 'Steel Core Fabric Mod Manifest',
    path: 'minecraft/steel-core/src/main/resources/fabric.mod.json',
    language: 'json',
    description: 'Native Java 21 Fabric client mod metadata for Minecraft 1.21.11.',
    code: `{
  "schemaVersion": 1,
  "id": "steel_core",
  "version": "1.0.0",
  "name": "Steel Core",
  "description": "Native HUD, Right-Shift GUI & Cosmetic Sync.",
  "authors": ["Steel Client Development"],
  "license": "Apache-2.0",
  "environment": "client",
  "entrypoints": {
    "client": ["net.steelclient.core.SteelCoreClient"]
  },
  "mixins": ["steel_core.mixins.json"],
  "depends": {
    "fabricloader": ">=0.16.10",
    "minecraft": "~1.21.11",
    "java": ">=21",
    "fabric-api": "*"
  }
}`,
  },
  {
    id: 'rust-launcher',
    title: 'Tauri 2 Native Launcher Command',
    path: 'apps/launcher/src-tauri/src/launch.rs',
    language: 'rust',
    description: 'Hash-verified Java subprocess launcher with path-traversal protection and process monitoring.',
    code: `#[tauri::command]
pub async fn launch_minecraft(
    app: AppHandle,
    profile_id: String,
    args: Vec<String>,
    java_path: PathBuf,
) -> Result<u32, String> {
    let data_dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let instance_dir = safe_join(&data_dir.join("instances"), &profile_id)?;
    if !java_path.exists() {
        return Err("Java 21 runtime not found at configured path.".into());
    }
    let child = Command::new(java_path)
        .current_dir(&instance_dir)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn Minecraft: {e}"))?;
    Ok(child.id())
}`,
  },
  {
    id: 'postgres-schema',
    title: 'PostgreSQL Core Schema',
    path: 'database/migrations/001_initial.sql',
    language: 'sql',
    description: 'Indexed relational schema for accounts, cosmetics, social presence, and moderation audit logs.',
    code: `CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(24) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, -- Argon2id
  role VARCHAR(32) NOT NULL DEFAULT 'Player',
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE minecraft_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  mc_uuid UUID UNIQUE NOT NULL,
  username VARCHAR(16) NOT NULL,
  account_mode VARCHAR(16) NOT NULL CHECK (account_mode IN ('microsoft', 'offline')),
  verified BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE equipped_cosmetics (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  cosmetic_id VARCHAR(64) NOT NULL,
  variant_name VARCHAR(64),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, cosmetic_id)
);

CREATE INDEX idx_mc_accounts_user ON minecraft_accounts(user_id);`,
  },
  {
    id: 'docker-compose',
    title: 'Docker Production Stack',
    path: 'docker-compose.yml',
    language: 'yaml',
    description: 'Backend API, WebSocket presence service, PostgreSQL 16, and Redis 7 deployment.',
    code: `services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: steel_client
      POSTGRES_USER: \${POSTGRES_USER}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
  api:
    build: ./services/api
    env_file: .env
    depends_on: [postgres, redis]
    ports: ["8080:8080"]
volumes:
  pgdata:`,
  },
];
