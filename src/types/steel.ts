export type NavPage =
  | 'home'
  | 'play'
  | 'profiles'
  | 'explore'
  | 'mods'
  | 'chat'
  | 'friends'
  | 'looks'
  | 'wardrobe'
  | 'store'
  | 'cosmetics'
  | 'multiplayer'
  | 'screenshots'
  | 'downloads'
  | 'settings'
  | 'accounts'
  | 'news'
  | 'support'
  | 'admin';

export type SceneEnvironment =
  | 'steel-fortress'
  | 'cherry-grove'
  | 'ocean-sunset'
  | 'medieval-village'
  | 'overworld-forest'
  | 'desert-temple'
  | 'the-end'
  | 'nether-fortress'
  | 'snowy-mountains'
  | 'dark-forest'
  | 'ancient-city';

export type CharacterModelType = 'classic' | 'slim';
export type CharacterAnimation =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sneak'
  | 'wave'
  | 'sit'
  | 'dance'
  | 'sword'
  | 'inspect';

export type PerformancePreset = 'potato' | 'competitive' | 'balanced' | 'ultra';
export type LaunchBehavior = 'keep-open' | 'minimize' | 'close';
export type AccountMode = 'microsoft' | 'offline';
export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Founder' | 'Developer';

export type CosmeticCategory =
  | 'Cape'
  | 'Wings'
  | 'Halo'
  | 'Crown'
  | 'Helmet'
  | 'Mask'
  | 'Aura'
  | 'Companion'
  | 'Badge';

export interface CosmeticItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  rarity: Rarity;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  animated: boolean;
  priceLabel: string;
  acquisitionType: 'free' | 'premium' | 'founder' | 'developer' | 'promo';
  owned: boolean;
  colorVariants: { name: string; primary: string; secondary: string }[];
  slot: 'cape' | 'wings' | 'head' | 'face' | 'aura' | 'companion' | 'badge';
}

export interface CosmeticPreset {
  id: string;
  name: string;
  equippedIds: string[];
  colorOverrides: Record<string, { primary: string; secondary: string }>;
  createdAt: string;
}

export interface InstalledMod {
  id: string;
  slug: string;
  title: string;
  author: string;
  version: string;
  mcVersion: string;
  loader: 'fabric' | 'quilt' | 'forge';
  category: string;
  enabled: boolean;
  source: 'modrinth' | 'local' | 'built-in';
  fileName: string;
  sha256?: string;
  sizeBytes?: number;
  downloads?: number;
  description: string;
  iconUrl?: string;
  installedAt: string;
  untrusted?: boolean;
}

export interface ModSearchItem {
  project_id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  categories: string[];
  display_categories?: string[];
  downloads: number;
  icon_url?: string;
  date_modified: string;
  latest_version?: string;
  versions: string[];
  client_side: string;
  server_side: string;
  license?: string;
  gallery?: string[];
}

export interface MinecraftProfile {
  id: string;
  name: string;
  mcVersion: string;
  loader: 'vanilla' | 'fabric' | 'modded';
  loaderVersion: string;
  performancePreset: PerformancePreset;
  ramMb: number;
  jvmArgs: string;
  javaPath: string;
  serverSafeMode: boolean;
  lastPlayed: string;
  playTimeMinutes: number;
  installedMods: InstalledMod[];
  iconAccent: string;
  icon?: string;
  pinned?: boolean;
  gameDir?: string;
  notes?: string;
}

export interface SavedSkin {
  id: string;
  name: string;
  source: 'upload' | 'url' | 'mojang';
  mojangUsername?: string;
  mojangUuid?: string;
  model: CharacterModelType;
  dataUrl: string;
  favorite: boolean;
  collection: string;
  lastUsedAt?: string;
  createdAt: string;
}

export interface AccountProfile {
  id: string;
  username: string;
  uuid: string;
  mode: AccountMode;
  skinType: CharacterModelType;
  skinPresetId: string;
  customSkinDataUrl?: string;
  active: boolean;
  verified: boolean;
  createdAt: string;
}

export interface SteelUser {
  id: string;
  username: string;
  email: string;
  role: 'Player' | 'Owner' | 'Administrator' | 'Developer' | 'Moderator' | 'Cosmetic Designer' | 'Support';
  status: 'active' | 'suspended';
  createdAt: string;
  discord?: {
    connected: boolean;
    username: string;
    discriminator?: string;
    roles: string[];
  };
  microsoftLinked?: boolean;
}

export interface FriendItem {
  id: string;
  username: string;
  uuid: string;
  status: 'in-game' | 'launcher' | 'online' | 'offline';
  activity: string;
  serverAddress?: string;
  favorite: boolean;
  skinPresetId: string;
  skinType: CharacterModelType;
  equippedCosmetics: string[];
  blocked?: boolean;
  pending?: 'incoming' | 'outgoing';
}

export interface DirectMessage {
  id: string;
  friendId: string;
  sender: 'me' | 'them';
  content: string;
  timestamp: string;
  kind?: 'text' | 'party-invite' | 'server-invite';
  serverAddress?: string;
}

export interface ServerEntry {
  id: string;
  name: string;
  address: string;
  category: 'featured' | 'saved' | 'recent';
  favorite: boolean;
  lastPlayed?: string;
  iconAccent: string;
  description?: string;
  status?: ServerStatusResult;
}

export interface ServerStatusResult {
  online: boolean;
  motd: string;
  playersOnline: number | null;
  playersMax: number | null;
  version: string;
  pingMs: number | null;
  iconDataUrl?: string;
  checkedAt: string;
  source: string;
  error?: string;
}

export interface ScreenshotItem {
  id: string;
  title: string;
  fileName: string;
  dataUrl: string;
  environment: string;
  mcVersion: string;
  width: number;
  height: number;
  sizeBytes: number;
  capturedAt: string;
}

export interface DownloadTask {
  id: string;
  label: string;
  category: 'Minecraft' | 'Fabric' | 'Mod' | 'Cosmetic' | 'Java' | 'Manifest';
  url?: string;
  totalBytes: number;
  downloadedBytes: number;
  speedBytesPerSec: number;
  sha256?: string;
  verified: boolean;
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
  error?: string;
  updatedAt: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: 'Release' | 'Update' | 'Security' | 'Community' | 'Event';
  channel: 'Stable' | 'Beta';
  author: string;
  publishedAt: string;
  pinned?: boolean;
}

export interface HudModuleConfig {
  id: string;
  name: string;
  category: 'HUD' | 'Visual' | 'QoL';
  enabled: boolean;
  x: number;
  y: number;
  scale: number;
  textColor: string;
  bgColor: string;
  bgOpacity: number;
  cornerRadius: number;
  outline: boolean;
  shadow: boolean;
  locked: boolean;
  fontSize: number;
  sampleValue: string;
  serverSafe: boolean;
}

export interface SteelSettings {
  environment: SceneEnvironment;
  customPanoramaUrl: string;
  timeOfDay: number;
  ambientParticles: boolean;
  lowPerformanceMode: boolean;
  reducedMotion: boolean;
  animationsEnabled: boolean;
  launchBehavior: LaunchBehavior;
  releaseChannel: 'Stable' | 'Beta';
  showFriendsInScene: boolean;
  cosmeticVisibility: 'all' | 'friends' | 'self';
  cosmeticRenderLimit: number;
  autoConnectSync: boolean;
  discordRichPresence: boolean;
  discordHideServer: boolean;
  discordHideUsername: boolean;
  discordClientId: string;
  microsoftClientId: string;
  snapToGrid: boolean;
  hudProfileName: string;
  backendUrl: string;
  privacyStatusVisible: boolean;
  privacyDirectMessages: 'everyone' | 'friends' | 'nobody';
  showOuterLayers?: boolean;
  showNameplate?: boolean;
  rightSidebarCollapsed?: boolean;
  launcherFpsLimit?: 30 | 60 | 0;
  staticEnvironment?: boolean;
}

export interface ReportItem {
  id: string;
  target: string;
  reason: string;
  reporter: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  actor: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface LauncherState {
  steelUser: SteelUser | null;
  accounts: AccountProfile[];
  profiles: MinecraftProfile[];
  activeProfileId: string;
  savedSkins: SavedSkin[];
  cosmetics: CosmeticItem[];
  equippedCosmeticIds: string[];
  favoriteCosmeticIds: string[];
  cosmeticColorOverrides: Record<string, { primary: string; secondary: string }>;
  cosmeticPresets: CosmeticPreset[];
  friends: FriendItem[];
  messages: DirectMessage[];
  servers: ServerEntry[];
  screenshots: ScreenshotItem[];
  downloads: DownloadTask[];
  news: NewsArticle[];
  hudModules: HudModuleConfig[];
  settings: SteelSettings;
  reports: ReportItem[];
  auditLogs: AuditLogItem[];
  adminUsers: SteelUser[];
  notifications: { id: string; title: string; body: string; timestamp: string; read: boolean }[];
}

export interface CrashDiagnostic {
  category: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  explanation: string;
  actions: string[];
}

export interface HardwareInfo {
  cpuCores: number;
  deviceMemoryGb: number | null;
  gpuRenderer: string;
  screenResolution: string;
  platform: string;
  javaExpected: string;
  recommendedPreset: PerformancePreset;
  recommendedRamMb: number;
}
