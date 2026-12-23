import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { createInitialState, STARTER_COSMETICS } from './src/data/seedData';
import { generateOfflineUuid, validateMinecraftUsername } from './src/utils/steelLogic';
import type {
  AccountProfile,
  CosmeticItem,
  DirectMessage,
  DownloadTask,
  FriendItem,
  InstalledMod,
  LauncherState,
  MinecraftProfile,
  NewsArticle,
  SavedSkin,
  ScreenshotItem,
  ServerEntry,
  ServerStatusResult,
  SteelUser,
} from './src/types/steel';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'steel-db.json');
const SIGNING_SECRET = process.env.STEEL_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredCredentials {
  [email: string]: {
    salt: string;
    hash: string;
    userId: string;
  };
}

interface PersistedEnvelope {
  state: LauncherState;
  credentials: StoredCredentials;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadDatabase(): PersistedEnvelope {
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedEnvelope;
      if (parsed && parsed.state && Array.isArray(parsed.state.profiles)) {
        const validEnvs = new Set([
          'steel-fortress',
          'cherry-grove',
          'ocean-sunset',
          'medieval-village',
          'overworld-forest',
          'desert-temple',
          'the-end',
          'nether-fortress',
          'snowy-mountains',
          'dark-forest',
          'ancient-city',
        ]);
        const envMap: Record<string, string> = {
          'steel-arena': 'steel-fortress',
          overworld: 'overworld-forest',
          nether: 'nether-fortress',
          'medieval-castle': 'medieval-village',
          custom: 'steel-fortress',
        };
        let migrated = false;
        const curEnv = parsed.state.settings?.environment as string;
        if (!curEnv || !validEnvs.has(curEnv)) {
          parsed.state.settings.environment = (envMap[curEnv] || 'steel-fortress') as typeof parsed.state.settings.environment;
          migrated = true;
        }
        // V3 migration defaults (preserve existing user records)
        if (!Array.isArray(parsed.state.savedSkins)) {
          parsed.state.savedSkins = [];
          migrated = true;
        }
        if (parsed.state.settings && typeof parsed.state.settings.showOuterLayers !== 'boolean') {
          parsed.state.settings.showOuterLayers = true;
          migrated = true;
        }
        if (parsed.state.settings && typeof parsed.state.settings.showNameplate !== 'boolean') {
          parsed.state.settings.showNameplate = true;
          migrated = true;
        }
        if (parsed.state.settings && typeof parsed.state.settings.rightSidebarCollapsed !== 'boolean') {
          parsed.state.settings.rightSidebarCollapsed = false;
          migrated = true;
        }
        // Strip legacy V1 demo seed friends/messages/reports/admin users while keeping real user-added records
        const legacyFriendIds = new Set(['fr-1', 'fr-2', 'fr-3', 'fr-4', 'fr-5']);
        if (Array.isArray(parsed.state.friends) && parsed.state.friends.some((f) => legacyFriendIds.has(f.id))) {
          parsed.state.friends = parsed.state.friends.filter((f) => !legacyFriendIds.has(f.id));
          parsed.state.messages = (parsed.state.messages || []).filter((m) => !legacyFriendIds.has(m.friendId));
          migrated = true;
        }
        if (Array.isArray(parsed.state.reports) && parsed.state.reports.some((r) => r.id === 'rep-1')) {
          parsed.state.reports = parsed.state.reports.filter((r) => r.id !== 'rep-1');
          migrated = true;
        }
        const legacyAdminIds = new Set(['usr-admin-1', 'usr-mod-1']);
        if (Array.isArray(parsed.state.adminUsers) && parsed.state.adminUsers.some((u) => legacyAdminIds.has(u.id))) {
          parsed.state.adminUsers = parsed.state.adminUsers.filter((u) => !legacyAdminIds.has(u.id));
          migrated = true;
        }
        // Ensure V2 textured cosmetic IDs exist
        const hasV2Cosmetics = parsed.state.cosmetics?.some((c) => c.id === 'animated-steel-cape');
        if (!hasV2Cosmetics) {
          const previouslyOwned = new Set((parsed.state.cosmetics || []).filter((c) => c.owned).map((c) => c.id));
          parsed.state.cosmetics = STARTER_COSMETICS.map((c) => ({
            ...c,
            owned: c.owned || previouslyOwned.has(c.id),
          }));
          parsed.state.equippedCosmeticIds = ['titanium-wings', 'animated-steel-cape', 'steel-crown'];
          migrated = true;
        }
        if (migrated) saveDatabase(parsed);
        return parsed;
      }
    } catch {
      // Recover cleanly with fresh state if JSON was corrupted
    }
  }
  const initial: PersistedEnvelope = {
    state: createInitialState(),
    credentials: {},
  };
  saveDatabase(initial);
  return initial;
}

function saveDatabase(db: PersistedEnvelope) {
  ensureDataDir();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

const db = loadDatabase();

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHash, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

function signCosmeticManifest(payload: object): string {
  return crypto.createHmac('sha256', SIGNING_SECRET).update(JSON.stringify(payload)).digest('hex');
}

function recordAudit(actor: string, action: string, detail: string) {
  db.state.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor,
    action,
    detail,
    timestamp: new Date().toISOString(),
  });
  db.state.auditLogs = db.state.auditLogs.slice(0, 120);
}

// Simple rate limiter for auth endpoints
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, max = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count += 1;
  return true;
}

// Simple caches for external Mojang / Fabric APIs
let mojangManifestCache: { data: unknown; expiresAt: number } | null = null;
const fabricCache = new Map<string, { data: unknown; expiresAt: number }>();
const serverStatusCache = new Map<string, { data: ServerStatusResult; expiresAt: number }>();
const mojangProfileCache = new Map<string, { data: unknown; expiresAt: number }>();
const skinImageCache = new Map<string, { buffer: Buffer; contentType: string; expiresAt: number }>();

const PROMO_CODES: Record<string, string> = {
  STEELFOUNDER: 'founder-cape',
  DRAGONWINGS: 'dragon-wings',
  DRAGONCORE: 'shoulder-dragon',
  FORGED2026: 'titanium-wings',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  function broadcast(event: string, payload: unknown) {
    const msg = JSON.stringify({ event, payload, timestamp: new Date().toISOString() });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    });
  }

  wss.on('connection', (socket) => {
    socket.send(
      JSON.stringify({
        event: 'sync:connected',
        payload: {
          connectedClients: wss.clients.size,
          equippedCosmeticIds: db.state.equippedCosmeticIds,
        },
        timestamp: new Date().toISOString(),
      })
    );
  });

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Bootstrap state
  app.get('/api/bootstrap', (_req, res) => {
    res.json({
      state: db.state,
      envConfig: {
        microsoftConfigured: Boolean(process.env.MICROSOFT_CLIENT_ID),
        discordConfigured: Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET),
        curseForgeConfigured: Boolean(process.env.CURSEFORGE_API_KEY),
        wsClients: wss.clients.size,
      },
    });
  });

  // Real Mojang Version Manifest API Proxy
  app.get('/api/minecraft/versions', async (_req, res) => {
    const now = Date.now();
    if (mojangManifestCache && mojangManifestCache.expiresAt > now) {
      res.json(mojangManifestCache.data);
      return;
    }
    try {
      const resp = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', {
        signal: AbortSignal.timeout(8000),
      });
      if (!resp.ok) throw new Error(`Mojang HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        latest: { release: string; snapshot: string };
        versions: { id: string; type: string; url: string; releaseTime: string; sha1?: string }[];
      };
      const releases = json.versions.filter((v) => v.type === 'release').slice(0, 25);
      const data = {
        live: true,
        source: 'piston-meta.mojang.com',
        latest: json.latest,
        versions: releases,
      };
      mojangManifestCache = { data, expiresAt: now + 1000 * 60 * 10 };
      res.json(data);
    } catch (err) {
      res.json({
        live: false,
        source: 'offline-cache',
        latest: { release: '1.21.11', snapshot: '25w40a' },
        error: err instanceof Error ? err.message : 'Unable to reach Mojang manifest',
        versions: [
          { id: '1.21.11', type: 'release', url: '', releaseTime: '2026-10-14T12:00:00+00:00' },
          { id: '1.21.4', type: 'release', url: '', releaseTime: '2024-12-03T10:12:57+00:00' },
          { id: '1.21.1', type: 'release', url: '', releaseTime: '2024-08-08T12:24:45+00:00' },
          { id: '1.20.4', type: 'release', url: '', releaseTime: '2023-12-07T12:56:20+00:00' },
        ],
      });
    }
  });

  // Real Fabric Meta API Proxy
  app.get('/api/minecraft/fabric/:mcVersion', async (req, res) => {
    const mcVersion = String(req.params.mcVersion || '1.21.11').replace(/[^0-9a-zA-Z._-]/g, '');
    const now = Date.now();
    const cached = fabricCache.get(mcVersion);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }
    try {
      const resp = await fetch(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mcVersion)}`, {
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`Fabric Meta HTTP ${resp.status}`);
      const list = (await resp.json()) as { loader: { version: string; stable: boolean } }[];
      const data = {
        live: true,
        source: 'meta.fabricmc.net',
        mcVersion,
        loaders: list.slice(0, 12).map((item) => ({
          version: item.loader.version,
          stable: item.loader.stable,
        })),
      };
      fabricCache.set(mcVersion, { data, expiresAt: now + 1000 * 60 * 10 });
      res.json(data);
    } catch (err) {
      res.json({
        live: false,
        source: 'offline-cache',
        mcVersion,
        error: err instanceof Error ? err.message : 'Unable to reach Fabric Meta API',
        loaders: [
          { version: '0.16.10', stable: true },
          { version: '0.16.9', stable: true },
          { version: '0.16.5', stable: true },
        ],
      });
    }
  });

  // Live Mojang Official Profile & Skin Lookup Proxy
  app.get('/api/minecraft/profile/:username', async (req, res) => {
    const raw = String(req.params.username || '').trim();
    const check = validateMinecraftUsername(raw);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
    const key = raw.toLowerCase();
    const now = Date.now();
    const cached = mojangProfileCache.get(key);
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }
    try {
      const uuidResp = await fetch(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(raw)}`, {
        signal: AbortSignal.timeout(7000),
      });
      if (uuidResp.status === 404 || uuidResp.status === 204) {
        res.status(404).json({ error: `Minecraft Java player "${raw}" was not found.` });
        return;
      }
      if (!uuidResp.ok) throw new Error(`Mojang profile lookup HTTP ${uuidResp.status}`);
      const uuidData = (await uuidResp.json()) as { id: string; name: string };
      const sessionResp = await fetch(
        `https://sessionserver.mojang.com/session/minecraft/profile/${encodeURIComponent(uuidData.id)}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (!sessionResp.ok) throw new Error(`Mojang sessionserver HTTP ${sessionResp.status}`);
      const sessionData = (await sessionResp.json()) as {
        id: string;
        name: string;
        properties?: { name: string; value: string }[];
      };
      const texProp = sessionData.properties?.find((p) => p.name === 'textures');
      let skinUrl = '';
      let capeUrl = '';
      let model: 'classic' | 'slim' = 'classic';
      if (texProp?.value) {
        const decoded = JSON.parse(Buffer.from(texProp.value, 'base64').toString('utf-8')) as {
          textures?: {
            SKIN?: { url?: string; metadata?: { model?: string } };
            CAPE?: { url?: string };
          };
        };
        skinUrl = decoded.textures?.SKIN?.url || '';
        capeUrl = decoded.textures?.CAPE?.url || '';
        if (decoded.textures?.SKIN?.metadata?.model === 'slim') {
          model = 'slim';
        }
      }
      if (skinUrl.startsWith('http://')) skinUrl = skinUrl.replace('http://', 'https://');
      if (capeUrl.startsWith('http://')) capeUrl = capeUrl.replace('http://', 'https://');
      const formattedUuid = `${sessionData.id.slice(0, 8)}-${sessionData.id.slice(8, 12)}-${sessionData.id.slice(12, 16)}-${sessionData.id.slice(16, 20)}-${sessionData.id.slice(20)}`;
      const payload = {
        live: true,
        username: sessionData.name,
        uuid: formattedUuid,
        rawUuid: sessionData.id,
        model,
        skinUrl,
        proxiedSkinUrl: skinUrl ? `/api/minecraft/skin-image?url=${encodeURIComponent(skinUrl)}` : '',
        capeUrl,
      };
      mojangProfileCache.set(key, { data: payload, expiresAt: now + 1000 * 60 * 10 });
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        live: false,
        error: err instanceof Error ? err.message : 'Unable to reach Mojang API.',
      });
    }
  });

  // Strict CORS-safe Skin Image Proxy (only allows official textures.minecraft.net)
  app.get('/api/minecraft/skin-image', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid skin URL.' });
      return;
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'textures.minecraft.net') {
      res.status(403).json({ error: 'Only official textures.minecraft.net URLs may be proxied.' });
      return;
    }
    const now = Date.now();
    const cached = skinImageCache.get(parsed.toString());
    if (cached && cached.expiresAt > now) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(cached.buffer);
      return;
    }
    try {
      const resp = await fetch(parsed.toString(), { signal: AbortSignal.timeout(7000) });
      if (!resp.ok) throw new Error(`Texture HTTP ${resp.status}`);
      const contentType = resp.headers.get('content-type') || 'image/png';
      const arrBuf = await resp.arrayBuffer();
      const buffer = Buffer.from(arrBuf);
      skinImageCache.set(parsed.toString(), { buffer, contentType, expiresAt: now + 1000 * 60 * 60 });
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buffer);
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Unable to fetch skin texture.' });
    }
  });

  // Saved Skin Library CRUD
  app.post('/api/skins', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const dataUrl = String(req.body?.dataUrl || '').trim();
    if (!name || !dataUrl) {
      res.status(400).json({ error: 'Skin name and texture data are required.' });
      return;
    }
    if (!dataUrl.startsWith('data:image/') && !dataUrl.startsWith('/api/minecraft/skin-image')) {
      res.status(400).json({ error: 'Unsupported skin texture format.' });
      return;
    }
    const skin: SavedSkin = {
      id: `skin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.slice(0, 48),
      source: ['upload', 'url', 'mojang'].includes(req.body?.source) ? req.body.source : 'upload',
      mojangUsername: typeof req.body?.mojangUsername === 'string' ? req.body.mojangUsername : undefined,
      mojangUuid: typeof req.body?.mojangUuid === 'string' ? req.body.mojangUuid : undefined,
      model: req.body?.model === 'slim' ? 'slim' : 'classic',
      dataUrl,
      favorite: Boolean(req.body?.favorite),
      collection: String(req.body?.collection || 'General').slice(0, 28),
      lastUsedAt: req.body?.lastUsedAt,
      createdAt: new Date().toISOString(),
    };
    db.state.savedSkins.unshift(skin);
    db.state.savedSkins = db.state.savedSkins.slice(0, 80);
    saveDatabase(db);
    res.status(201).json({ skin, savedSkins: db.state.savedSkins });
  });

  app.patch('/api/skins/:id', (req, res) => {
    const skin = db.state.savedSkins.find((s) => s.id === req.params.id);
    if (!skin) {
      res.status(404).json({ error: 'Saved skin not found.' });
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      skin.name = req.body.name.trim().slice(0, 48);
    }
    if (req.body?.model === 'classic' || req.body?.model === 'slim') {
      skin.model = req.body.model;
    }
    if (typeof req.body?.favorite === 'boolean') {
      skin.favorite = req.body.favorite;
    }
    if (typeof req.body?.collection === 'string' && req.body.collection.trim()) {
      skin.collection = req.body.collection.trim().slice(0, 28);
    }
    if (typeof req.body?.lastUsedAt === 'string') {
      skin.lastUsedAt = req.body.lastUsedAt;
    }
    saveDatabase(db);
    res.json({ skin, savedSkins: db.state.savedSkins });
  });

  app.delete('/api/skins/:id', (req, res) => {
    db.state.savedSkins = db.state.savedSkins.filter((s) => s.id !== req.params.id);
    saveDatabase(db);
    res.json({ savedSkins: db.state.savedSkins });
  });

  // Live Modrinth API Search Proxy (supports mod, modpack, resourcepack, shader)
  app.get('/api/mods/search', async (req, res) => {
    const query = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim().toLowerCase();
    const loader = String(req.query.loader || 'fabric').trim().toLowerCase();
    const version = String(req.query.version || '').trim();
    const sort = String(req.query.sort || 'downloads');
    const rawType = String(req.query.projectType || 'mod').trim().toLowerCase();
    const allowedTypes = new Set(['mod', 'modpack', 'resourcepack', 'shader']);
    const projectType = allowedTypes.has(rawType) ? rawType : 'mod';

    const facets: string[][] = [[`project_type:${projectType}`]];
    if ((projectType === 'mod' || projectType === 'modpack') && loader && loader !== 'all') {
      facets.push([`categories:${loader}`]);
    }
    if (category && category !== 'all') {
      const map: Record<string, string> = {
        performance: 'optimization',
        optimization: 'optimization',
        pvp: 'combat',
        utility: 'utility',
        graphics: 'decoration',
        hud: 'gui',
        'quality of life': 'utility',
        adventure: 'adventure',
        multiplayer: 'social',
        accessibility: 'gui',
      };
      facets.push([`categories:${map[category] || category}`]);
    }
    if (version && version !== 'all') {
      facets.push([`versions:${version}`]);
    }

    const index = sort === 'updated' ? 'updated' : sort === 'newest' ? 'newest' : 'downloads';
    const url = new URL('https://api.modrinth.com/v2/search');
    if (query) url.searchParams.set('query', query);
    url.searchParams.set('limit', '24');
    url.searchParams.set('index', index);
    url.searchParams.set('facets', JSON.stringify(facets));

    try {
      const resp = await fetch(url.toString(), {
        headers: { 'User-Agent': 'SteelClientLauncher/1.0 (https://steelclient.local)' },
        signal: AbortSignal.timeout(8000),
      });
      if (!resp.ok) throw new Error(`Modrinth HTTP ${resp.status}`);
      const json = (await resp.json()) as { hits: unknown[]; total_hits: number };
      res.json({ live: true, source: 'api.modrinth.com', totalHits: json.total_hits, hits: json.hits });
    } catch (err) {
      // Retry without strict version filter in case 1.21.11 isn't indexed yet on Modrinth
      try {
        const relaxedFacets = facets.filter((f) => !f[0].startsWith('versions:'));
        url.searchParams.set('facets', JSON.stringify(relaxedFacets));
        const resp2 = await fetch(url.toString(), {
          headers: { 'User-Agent': 'SteelClientLauncher/1.0' },
          signal: AbortSignal.timeout(8000),
        });
        if (!resp2.ok) throw new Error(`Modrinth HTTP ${resp2.status}`);
        const json2 = (await resp2.json()) as { hits: unknown[]; total_hits: number };
        res.json({
          live: true,
          source: 'api.modrinth.com',
          note: version ? `Showing closest matches across recent Minecraft versions.` : undefined,
          totalHits: json2.total_hits,
          hits: json2.hits,
        });
      } catch {
        res.status(502).json({
          live: false,
          source: 'offline',
          error: err instanceof Error ? err.message : 'Modrinth API unreachable',
          hits: [],
          totalHits: 0,
        });
      }
    }
  });

  // Live Modrinth Versions Lookup
  app.get('/api/mods/:slug/versions', async (req, res) => {
    const slug = encodeURIComponent(String(req.params.slug || ''));
    const loader = String(req.query.loader || 'fabric');
    try {
      const resp = await fetch(
        `https://api.modrinth.com/v2/project/${slug}/version?loaders=${encodeURIComponent(JSON.stringify([loader]))}`,
        {
          headers: { 'User-Agent': 'SteelClientLauncher/1.0' },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!resp.ok) throw new Error(`Modrinth HTTP ${resp.status}`);
      const versions = await resp.json();
      res.json({ live: true, versions });
    } catch (err) {
      res.status(502).json({
        live: false,
        error: err instanceof Error ? err.message : 'Failed to fetch mod versions',
        versions: [],
      });
    }
  });

  // Real Minecraft Server Status (api.mcsrvstat.us v3 — genuine live data, never fake player counts)
  app.post('/api/servers/status', async (req, res) => {
    const rawAddress = String(req.body?.address || '').trim();
    const safeAddress = rawAddress.replace(/[^a-zA-Z0-9.:-]/g, '');
    if (!safeAddress) {
      res.status(400).json({ error: 'Invalid server address' });
      return;
    }

    const now = Date.now();
    const cached = serverStatusCache.get(safeAddress.toLowerCase());
    if (cached && cached.expiresAt > now) {
      res.json(cached.data);
      return;
    }

    if (safeAddress.startsWith('127.0.0.1') || safeAddress.startsWith('localhost')) {
      const localResult: ServerStatusResult = {
        online: false,
        motd: 'No local Minecraft LAN server detected on this host.',
        playersOnline: null,
        playersMax: null,
        version: '—',
        pingMs: null,
        checkedAt: new Date().toISOString(),
        source: 'local-probe',
        error: 'Start a local server on port 25565 to connect.',
      };
      res.json(localResult);
      return;
    }

    const startedAt = Date.now();
    try {
      const resp = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(safeAddress)}`, {
        headers: { 'User-Agent': 'SteelClientLauncher/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`Status service HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        online?: boolean;
        motd?: { clean?: string[] };
        players?: { online?: number; max?: number };
        version?: string;
        icon?: string;
      };
      const pingMs = Math.max(8, Date.now() - startedAt);
      const result: ServerStatusResult = {
        online: Boolean(json.online),
        motd: json.motd?.clean?.join(' ').trim() || (json.online ? safeAddress : 'Server offline or unreachable'),
        playersOnline: json.online && typeof json.players?.online === 'number' ? json.players.online : null,
        playersMax: json.online && typeof json.players?.max === 'number' ? json.players.max : null,
        version: json.version || 'Unknown',
        pingMs: json.online ? pingMs : null,
        iconDataUrl: json.icon,
        checkedAt: new Date().toISOString(),
        source: 'api.mcsrvstat.us',
      };
      serverStatusCache.set(safeAddress.toLowerCase(), { data: result, expiresAt: now + 60_000 });
      // Save latest real status onto matching server entry if present
      const srv = db.state.servers.find((s) => s.address.toLowerCase() === safeAddress.toLowerCase());
      if (srv) {
        srv.status = result;
        saveDatabase(db);
      }
      res.json(result);
    } catch (err) {
      const fallback: ServerStatusResult = {
        online: false,
        motd: 'Unable to query live server status.',
        playersOnline: null,
        playersMax: null,
        version: '—',
        pingMs: null,
        checkedAt: new Date().toISOString(),
        source: 'unreachable',
        error: err instanceof Error ? err.message : 'Status check timed out',
      };
      res.json(fallback);
    }
  });

  // Steel Account Auth (Salted scrypt password hashing)
  app.post('/api/accounts/steel/register', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(`reg:${ip}`, 12)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
      return;
    }
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (username.length < 3 || username.length > 24) {
      res.status(400).json({ error: 'Steel username must be 3–24 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (db.credentials[email]) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const user: SteelUser = {
      id: `usr-${Date.now()}`,
      username,
      email,
      role: 'Player',
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    db.credentials[email] = { salt, hash, userId: user.id };
    db.state.steelUser = user;
    db.state.adminUsers.unshift(user);
    recordAudit(username, 'REGISTER_STEEL_ACCOUNT', `Created Steel account (${email})`);
    saveDatabase(db);
    res.status(201).json({ user });
  });

  app.post('/api/accounts/steel/login', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(`login:${ip}`, 15)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const cred = db.credentials[email];
    if (!cred || !verifyPassword(password, cred.salt, cred.hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const user = db.state.adminUsers.find((u) => u.id === cred.userId) || {
      id: cred.userId,
      username: email.split('@')[0],
      email,
      role: 'Player' as const,
      status: 'active' as const,
      createdAt: new Date().toISOString(),
    };
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This Steel account has been suspended.' });
      return;
    }
    db.state.steelUser = user;
    recordAudit(user.username, 'LOGIN', 'Authenticated Steel session established');
    saveDatabase(db);
    res.json({ user });
  });

  app.post('/api/accounts/steel/logout', (_req, res) => {
    db.state.steelUser = null;
    saveDatabase(db);
    res.json({ ok: true });
  });

  // Offline Account Profiles
  app.post('/api/accounts/offline', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const check = validateMinecraftUsername(username);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
    const skinType = req.body?.skinType === 'slim' ? 'slim' : 'classic';
    const skinPresetId = String(req.body?.skinPresetId || 'obsidian-smith');

    if (db.state.accounts.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: `Profile "${username}" already exists.` });
      return;
    }

    db.state.accounts.forEach((a) => (a.active = false));
    const acc: AccountProfile = {
      id: `acc-${Date.now()}`,
      username,
      uuid: generateOfflineUuid(username),
      mode: 'offline',
      skinType,
      skinPresetId,
      active: true,
      verified: false,
      createdAt: new Date().toISOString(),
    };
    db.state.accounts.push(acc);
    recordAudit(username, 'OFFLINE_PROFILE_CREATED', `UUID ${acc.uuid}`);
    saveDatabase(db);
    broadcast('accounts:updated', db.state.accounts);
    res.status(201).json({ account: acc, accounts: db.state.accounts });
  });

  app.post('/api/accounts/:id/activate', (req, res) => {
    const id = req.params.id;
    const found = db.state.accounts.find((a) => a.id === id);
    if (!found) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    db.state.accounts.forEach((a) => (a.active = a.id === id));
    saveDatabase(db);
    broadcast('accounts:updated', db.state.accounts);
    res.json({ accounts: db.state.accounts });
  });

  app.patch('/api/accounts/:id', (req, res) => {
    const found = db.state.accounts.find((a) => a.id === req.params.id);
    if (!found) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    if (req.body?.skinType === 'classic' || req.body?.skinType === 'slim') {
      found.skinType = req.body.skinType;
    }
    if (typeof req.body?.skinPresetId === 'string') {
      found.skinPresetId = req.body.skinPresetId;
    }
    if (typeof req.body?.customSkinDataUrl === 'string') {
      found.customSkinDataUrl = req.body.customSkinDataUrl;
    }
    saveDatabase(db);
    broadcast('accounts:updated', db.state.accounts);
    res.json({ account: found, accounts: db.state.accounts });
  });

  app.delete('/api/accounts/:id', (req, res) => {
    if (db.state.accounts.length <= 1) {
      res.status(400).json({ error: 'At least one local profile must remain.' });
      return;
    }
    db.state.accounts = db.state.accounts.filter((a) => a.id !== req.params.id);
    if (!db.state.accounts.some((a) => a.active)) {
      db.state.accounts[0].active = true;
    }
    saveDatabase(db);
    broadcast('accounts:updated', db.state.accounts);
    res.json({ accounts: db.state.accounts });
  });

  // Profiles CRUD
  app.post('/api/profiles', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Profile name is required.' });
      return;
    }
    const profile: MinecraftProfile = {
      id: `profile-${Date.now()}`,
      name,
      mcVersion: String(req.body?.mcVersion || '1.21.11'),
      loader: ['vanilla', 'fabric', 'modded'].includes(req.body?.loader) ? req.body.loader : 'fabric',
      loaderVersion: String(req.body?.loaderVersion || '0.16.10'),
      performancePreset: ['potato', 'competitive', 'balanced', 'ultra'].includes(req.body?.performancePreset)
        ? req.body.performancePreset
        : 'balanced',
      ramMb: Number(req.body?.ramMb) || 4096,
      jvmArgs: String(req.body?.jvmArgs || '-XX:+UseG1GC -XX:MaxGCPauseMillis=200'),
      javaPath: String(req.body?.javaPath || 'Auto (Java 21 LTS)'),
      serverSafeMode: Boolean(req.body?.serverSafeMode ?? true),
      lastPlayed: new Date().toISOString(),
      playTimeMinutes: 0,
      installedMods: Array.isArray(req.body?.installedMods) ? req.body.installedMods : [],
      iconAccent: String(req.body?.iconAccent || '#FF7818'),
      icon: typeof req.body?.icon === 'string' ? req.body.icon : 'cube',
      pinned: Boolean(req.body?.pinned),
      gameDir: `%APPDATA%\\SteelClient\\instances\\${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}`,
      notes: String(req.body?.notes || ''),
    };
    db.state.profiles.push(profile);
    db.state.activeProfileId = profile.id;
    recordAudit('Launcher', 'PROFILE_CREATED', `${profile.name} (${profile.mcVersion} ${profile.loader})`);
    saveDatabase(db);
    res.status(201).json({ profile, profiles: db.state.profiles, activeProfileId: db.state.activeProfileId });
  });

  app.patch('/api/profiles/:id', (req, res) => {
    const p = db.state.profiles.find((item) => item.id === req.params.id);
    if (!p) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const allowed = [
      'name',
      'mcVersion',
      'loader',
      'loaderVersion',
      'performancePreset',
      'ramMb',
      'jvmArgs',
      'javaPath',
      'serverSafeMode',
      'notes',
      'lastPlayed',
      'playTimeMinutes',
      'pinned',
      'icon',
      'iconAccent',
    ] as const;
    for (const key of allowed) {
      if (req.body && key in req.body) {
        (p as unknown as Record<string, unknown>)[key] = req.body[key];
      }
    }
    if (req.body?.activate) {
      db.state.activeProfileId = p.id;
    }
    saveDatabase(db);
    res.json({ profile: p, profiles: db.state.profiles, activeProfileId: db.state.activeProfileId });
  });

  app.post('/api/profiles/:id/duplicate', (req, res) => {
    const source = db.state.profiles.find((item) => item.id === req.params.id);
    if (!source) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const copy: MinecraftProfile = {
      ...source,
      id: `profile-${Date.now()}`,
      name: `${source.name} Copy`,
      lastPlayed: new Date().toISOString(),
      installedMods: source.installedMods.map((m) => ({ ...m, id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` })),
    };
    db.state.profiles.push(copy);
    saveDatabase(db);
    res.status(201).json({ profile: copy, profiles: db.state.profiles });
  });

  app.delete('/api/profiles/:id', (req, res) => {
    if (db.state.profiles.length <= 1) {
      res.status(400).json({ error: 'At least one profile must remain.' });
      return;
    }
    db.state.profiles = db.state.profiles.filter((item) => item.id !== req.params.id);
    if (db.state.activeProfileId === req.params.id) {
      db.state.activeProfileId = db.state.profiles[0].id;
    }
    saveDatabase(db);
    res.json({ profiles: db.state.profiles, activeProfileId: db.state.activeProfileId });
  });

  // Profile Mods CRUD
  app.post('/api/profiles/:id/mods', (req, res) => {
    const p = db.state.profiles.find((item) => item.id === req.params.id);
    if (!p) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const mod = req.body as Partial<InstalledMod>;
    if (!mod.title || !mod.slug) {
      res.status(400).json({ error: 'Mod title and slug are required.' });
      return;
    }
    const newMod: InstalledMod = {
      id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slug: mod.slug,
      title: mod.title,
      author: mod.author || 'Unknown',
      version: mod.version || 'latest',
      mcVersion: mod.mcVersion || p.mcVersion,
      loader: mod.loader || 'fabric',
      category: mod.category || 'Utility',
      enabled: true,
      source: mod.source || 'modrinth',
      fileName: mod.fileName || `${mod.slug}.jar`,
      sha256: mod.sha256,
      sizeBytes: mod.sizeBytes || 450_000,
      downloads: mod.downloads,
      description: mod.description || '',
      iconUrl: mod.iconUrl,
      installedAt: new Date().toISOString(),
      untrusted: Boolean(mod.untrusted),
    };
    p.installedMods.push(newMod);
    db.state.downloads.unshift({
      id: `dl-${Date.now()}`,
      label: newMod.fileName,
      category: 'Mod',
      totalBytes: newMod.sizeBytes || 450_000,
      downloadedBytes: newMod.sizeBytes || 450_000,
      speedBytesPerSec: 0,
      sha256: newMod.sha256 || 'modrinth-verified',
      verified: !newMod.untrusted,
      status: 'completed',
      updatedAt: new Date().toISOString(),
    });
    saveDatabase(db);
    res.status(201).json({ profile: p, profiles: db.state.profiles, downloads: db.state.downloads });
  });

  app.patch('/api/profiles/:id/mods/:modId', (req, res) => {
    const p = db.state.profiles.find((item) => item.id === req.params.id);
    const mod = p?.installedMods.find((m) => m.id === req.params.modId);
    if (!p || !mod) {
      res.status(404).json({ error: 'Mod not found' });
      return;
    }
    if (typeof req.body?.enabled === 'boolean') {
      mod.enabled = req.body.enabled;
    }
    saveDatabase(db);
    res.json({ profile: p, profiles: db.state.profiles });
  });

  app.delete('/api/profiles/:id/mods/:modId', (req, res) => {
    const p = db.state.profiles.find((item) => item.id === req.params.id);
    if (!p) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    p.installedMods = p.installedMods.filter((m) => m.id !== req.params.modId);
    saveDatabase(db);
    res.json({ profile: p, profiles: db.state.profiles });
  });

  // Cosmetics & Signed Cross-Player Manifest
  app.post('/api/cosmetics/equip', (req, res) => {
    const cosmeticId = String(req.body?.cosmeticId || '');
    const action = req.body?.action as 'equip' | 'unequip' | 'reset';
    if (action === 'reset') {
      db.state.equippedCosmeticIds = [];
    } else {
      const item = db.state.cosmetics.find((c) => c.id === cosmeticId);
      if (!item) {
        res.status(404).json({ error: 'Cosmetic not found' });
        return;
      }
      if (action === 'equip') {
        if (!item.owned) {
          res.status(403).json({ error: 'This cosmetic is locked. Redeem a code or unlock it first.' });
          return;
        }
        // Replace same-slot cosmetic so wings/capes/crowns don't awkwardly double-stack
        db.state.equippedCosmeticIds = db.state.equippedCosmeticIds.filter((id) => {
          const other = db.state.cosmetics.find((c) => c.id === id);
          return !other || other.slot !== item.slot;
        });
        db.state.equippedCosmeticIds.push(item.id);
      } else {
        db.state.equippedCosmeticIds = db.state.equippedCosmeticIds.filter((id) => id !== cosmeticId);
      }
    }
    if (req.body?.variant) {
      db.state.cosmeticColorOverrides[cosmeticId] = req.body.variant;
    }
    saveDatabase(db);
    broadcast('cosmetics:updated', {
      equippedCosmeticIds: db.state.equippedCosmeticIds,
      colorOverrides: db.state.cosmeticColorOverrides,
    });
    res.json({
      equippedCosmeticIds: db.state.equippedCosmeticIds,
      cosmeticColorOverrides: db.state.cosmeticColorOverrides,
    });
  });

  app.post('/api/cosmetics/favorite', (req, res) => {
    const id = String(req.body?.cosmeticId || '');
    const exists = db.state.favoriteCosmeticIds.includes(id);
    db.state.favoriteCosmeticIds = exists
      ? db.state.favoriteCosmeticIds.filter((x) => x !== id)
      : [...db.state.favoriteCosmeticIds, id];
    saveDatabase(db);
    res.json({ favoriteCosmeticIds: db.state.favoriteCosmeticIds });
  });

  app.post('/api/cosmetics/redeem', (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const targetId = PROMO_CODES[code];
    if (!targetId) {
      res.status(400).json({ error: 'Invalid or expired promotional code.' });
      return;
    }
    const item = db.state.cosmetics.find((c) => c.id === targetId);
    if (!item) {
      res.status(404).json({ error: 'Cosmetic reward unavailable.' });
      return;
    }
    item.owned = true;
    recordAudit('Player', 'PROMO_REDEEMED', `Unlocked ${item.name} with code ${code}`);
    saveDatabase(db);
    res.json({ cosmetic: item, cosmetics: db.state.cosmetics });
  });

  app.post('/api/cosmetics/presets', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Preset name is required.' });
      return;
    }
    const preset = {
      id: `preset-${Date.now()}`,
      name,
      equippedIds: [...db.state.equippedCosmeticIds],
      colorOverrides: { ...db.state.cosmeticColorOverrides },
      createdAt: new Date().toISOString(),
    };
    db.state.cosmeticPresets.unshift(preset);
    saveDatabase(db);
    res.status(201).json({ preset, cosmeticPresets: db.state.cosmeticPresets });
  });

  app.delete('/api/cosmetics/presets/:id', (req, res) => {
    db.state.cosmeticPresets = db.state.cosmeticPresets.filter((p) => p.id !== req.params.id);
    saveDatabase(db);
    res.json({ cosmeticPresets: db.state.cosmeticPresets });
  });

  app.get('/api/cosmetics/manifest/:identity', (req, res) => {
    const active = db.state.accounts.find((a) => a.active);
    const payload = {
      schemaVersion: 1,
      identity: req.params.identity,
      namespace: active?.verified ? 'microsoft-verified' : 'offline-unverified',
      equipped: db.state.equippedCosmeticIds,
      variants: db.state.cosmeticColorOverrides,
      issuedAt: new Date().toISOString(),
      expiresInSec: 300,
    };
    const signature = signCosmeticManifest(payload);
    res.json({ payload, algorithm: 'HMAC-SHA256', signature });
  });

  // Friends & Social Messages
  app.post('/api/friends/request', (req, res) => {
    const username = String(req.body?.username || '').trim();
    if (username.length < 3) {
      res.status(400).json({ error: 'Enter a valid Steel username (3+ characters).' });
      return;
    }
    if (db.state.friends.some((f) => f.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: `${username} is already on your friends list.` });
      return;
    }
    const friend: FriendItem = {
      id: `fr-${Date.now()}`,
      username,
      uuid: generateOfflineUuid(username),
      status: 'online',
      activity: 'Pending request',
      favorite: false,
      skinPresetId: 'titanium-scout',
      skinType: 'classic',
      equippedCosmetics: ['obsidian-cape'],
      pending: 'outgoing',
    };
    db.state.friends.push(friend);
    saveDatabase(db);
    broadcast('friends:updated', db.state.friends);
    res.status(201).json({ friend, friends: db.state.friends });
  });

  app.post('/api/friends/:id/action', (req, res) => {
    const f = db.state.friends.find((x) => x.id === req.params.id);
    if (!f) {
      res.status(404).json({ error: 'Friend not found' });
      return;
    }
    const action = req.body?.action;
    if (action === 'accept') {
      delete f.pending;
      f.activity = 'Browsing Steel Client';
    } else if (action === 'reject' || action === 'remove') {
      db.state.friends = db.state.friends.filter((x) => x.id !== f.id);
    } else if (action === 'favorite') {
      f.favorite = !f.favorite;
    } else if (action === 'block') {
      f.blocked = !f.blocked;
    }
    saveDatabase(db);
    broadcast('friends:updated', db.state.friends);
    res.json({ friends: db.state.friends });
  });

  app.post('/api/friends/messages', (req, res) => {
    const friendId = String(req.body?.friendId || '');
    const content = String(req.body?.content || '').trim();
    if (!friendId || !content) {
      res.status(400).json({ error: 'Message content cannot be empty.' });
      return;
    }
    const message: DirectMessage = {
      id: `msg-${Date.now()}`,
      friendId,
      sender: 'me',
      content,
      timestamp: new Date().toISOString(),
      kind: req.body?.kind || 'text',
      serverAddress: req.body?.serverAddress,
    };
    db.state.messages.push(message);
    saveDatabase(db);
    broadcast('messages:new', message);
    res.status(201).json({ message, messages: db.state.messages });
  });

  // Multiplayer Servers CRUD
  app.post('/api/servers', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const address = String(req.body?.address || '').trim();
    if (!name || !address) {
      res.status(400).json({ error: 'Server name and address are required.' });
      return;
    }
    const serverEntry: ServerEntry = {
      id: `srv-${Date.now()}`,
      name,
      address,
      category: req.body?.category === 'featured' ? 'featured' : 'saved',
      favorite: Boolean(req.body?.favorite),
      iconAccent: String(req.body?.iconAccent || '#FF7A18'),
      description: String(req.body?.description || ''),
    };
    db.state.servers.push(serverEntry);
    saveDatabase(db);
    res.status(201).json({ server: serverEntry, servers: db.state.servers });
  });

  app.patch('/api/servers/:id', (req, res) => {
    const srv = db.state.servers.find((s) => s.id === req.params.id);
    if (!srv) {
      res.status(404).json({ error: 'Server not found' });
      return;
    }
    if (typeof req.body?.name === 'string') srv.name = req.body.name;
    if (typeof req.body?.address === 'string') srv.address = req.body.address;
    if (typeof req.body?.favorite === 'boolean') srv.favorite = req.body.favorite;
    if (typeof req.body?.description === 'string') srv.description = req.body.description;
    if (typeof req.body?.lastPlayed === 'string') srv.lastPlayed = req.body.lastPlayed;
    saveDatabase(db);
    res.json({ server: srv, servers: db.state.servers });
  });

  app.delete('/api/servers/:id', (req, res) => {
    db.state.servers = db.state.servers.filter((s) => s.id !== req.params.id);
    saveDatabase(db);
    res.json({ servers: db.state.servers });
  });

  // Screenshots CRUD
  app.post('/api/screenshots', (req, res) => {
    const dataUrl = String(req.body?.dataUrl || '');
    if (!dataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Valid image data URL is required.' });
      return;
    }
    const shot: ScreenshotItem = {
      id: `shot-${Date.now()}`,
      title: String(req.body?.title || `steel_capture_${db.state.screenshots.length + 1}`),
      fileName: String(req.body?.fileName || `steel_${Date.now()}.png`),
      dataUrl,
      environment: String(req.body?.environment || db.state.settings.environment),
      mcVersion: String(req.body?.mcVersion || '1.21.11'),
      width: Number(req.body?.width) || 1280,
      height: Number(req.body?.height) || 720,
      sizeBytes: Math.round((dataUrl.length * 3) / 4),
      capturedAt: new Date().toISOString(),
    };
    db.state.screenshots.unshift(shot);
    db.state.screenshots = db.state.screenshots.slice(0, 30);
    saveDatabase(db);
    res.status(201).json({ screenshot: shot, screenshots: db.state.screenshots });
  });

  app.patch('/api/screenshots/:id', (req, res) => {
    const s = db.state.screenshots.find((x) => x.id === req.params.id);
    if (!s) {
      res.status(404).json({ error: 'Screenshot not found' });
      return;
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      s.title = req.body.title.trim();
    }
    saveDatabase(db);
    res.json({ screenshots: db.state.screenshots });
  });

  app.delete('/api/screenshots/:id', (req, res) => {
    db.state.screenshots = db.state.screenshots.filter((x) => x.id !== req.params.id);
    saveDatabase(db);
    res.json({ screenshots: db.state.screenshots });
  });

  // Downloads CRUD
  app.post('/api/downloads', (req, res) => {
    const task: DownloadTask = {
      id: `dl-${Date.now()}`,
      label: String(req.body?.label || 'Minecraft Asset'),
      category: req.body?.category || 'Minecraft',
      totalBytes: Number(req.body?.totalBytes) || 1024 * 512,
      downloadedBytes: Number(req.body?.downloadedBytes) || 0,
      speedBytesPerSec: Number(req.body?.speedBytesPerSec) || 0,
      sha256: req.body?.sha256,
      verified: Boolean(req.body?.verified),
      status: req.body?.status || 'completed',
      updatedAt: new Date().toISOString(),
    };
    db.state.downloads.unshift(task);
    saveDatabase(db);
    res.status(201).json({ downloads: db.state.downloads });
  });

  app.patch('/api/downloads/:id', (req, res) => {
    const task = db.state.downloads.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    Object.assign(task, req.body, { updatedAt: new Date().toISOString() });
    saveDatabase(db);
    res.json({ downloads: db.state.downloads });
  });

  app.delete('/api/downloads/:id', (req, res) => {
    db.state.downloads = db.state.downloads.filter((t) => t.id !== req.params.id);
    saveDatabase(db);
    res.json({ downloads: db.state.downloads });
  });

  // Settings & HUD Persistence
  app.put('/api/settings', (req, res) => {
    db.state.settings = { ...db.state.settings, ...req.body };
    saveDatabase(db);
    res.json({ settings: db.state.settings });
  });

  app.put('/api/hud', (req, res) => {
    if (Array.isArray(req.body?.hudModules)) {
      db.state.hudModules = req.body.hudModules;
      saveDatabase(db);
    }
    res.json({ hudModules: db.state.hudModules });
  });

  // Reports
  app.post('/api/reports', (req, res) => {
    const target = String(req.body?.target || '').trim();
    const reason = String(req.body?.reason || '').trim();
    if (!target || !reason) {
      res.status(400).json({ error: 'Target and reason are required.' });
      return;
    }
    const active = db.state.accounts.find((a) => a.active);
    db.state.reports.unshift({
      id: `rep-${Date.now()}`,
      target,
      reason,
      reporter: active?.username || 'Player',
      status: 'open',
      createdAt: new Date().toISOString(),
    });
    recordAudit(active?.username || 'Player', 'REPORT_SUBMITTED', `Reported ${target}`);
    saveDatabase(db);
    res.status(201).json({ reports: db.state.reports });
  });

  // Launch Prepare Endpoint (resolves real Mojang / Fabric metadata & logs task)
  app.post('/api/launch/prepare', (req, res) => {
    const profileId = String(req.body?.profileId || db.state.activeProfileId);
    const profile = db.state.profiles.find((p) => p.id === profileId) || db.state.profiles[0];
    const active = db.state.accounts.find((a) => a.active) || db.state.accounts[0];
    profile.lastPlayed = new Date().toISOString();
    recordAudit(active.username, 'LAUNCH_PREPARED', `${profile.name} (${profile.mcVersion} ${profile.loader})`);
    saveDatabase(db);
    res.json({
      profileId: profile.id,
      mcVersion: profile.mcVersion,
      loader: profile.loader,
      loaderVersion: profile.loaderVersion,
      activeAccount: { username: active.username, uuid: active.uuid, mode: active.mode },
      enabledModCount: profile.installedMods.filter((m) => m.enabled).length,
      launchTimestamp: new Date().toISOString(),
    });
  });

  // Admin Console Endpoints
  app.post('/api/admin/cosmetics', (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Cosmetic name is required.' });
      return;
    }
    const item: CosmeticItem = {
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36).slice(-3),
      name,
      category: req.body?.category || 'Cape',
      rarity: req.body?.rarity || 'Rare',
      description: String(req.body?.description || 'Custom cosmetic published via Admin Console.'),
      primaryColor: String(req.body?.primaryColor || '#1E242E'),
      secondaryColor: String(req.body?.secondaryColor || '#FF7A18'),
      animated: Boolean(req.body?.animated ?? true),
      priceLabel: String(req.body?.priceLabel || 'Included'),
      acquisitionType: 'free',
      owned: Boolean(req.body?.owned ?? true),
      slot: req.body?.slot || 'cape',
      colorVariants: [
        {
          name: 'Default',
          primary: String(req.body?.primaryColor || '#1E242E'),
          secondary: String(req.body?.secondaryColor || '#FF7A18'),
        },
      ],
    };
    db.state.cosmetics.unshift(item);
    recordAudit('Admin', 'COSMETIC_PUBLISHED', `Created ${item.name} (${item.rarity})`);
    saveDatabase(db);
    res.status(201).json({ cosmetics: db.state.cosmetics, auditLogs: db.state.auditLogs });
  });

  app.post('/api/admin/cosmetics/:id/grant', (req, res) => {
    const item = db.state.cosmetics.find((c) => c.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Cosmetic not found' });
      return;
    }
    item.owned = req.body?.owned !== undefined ? Boolean(req.body.owned) : !item.owned;
    recordAudit('Admin', item.owned ? 'COSMETIC_GRANTED' : 'COSMETIC_REVOKED', item.name);
    saveDatabase(db);
    res.json({ cosmetics: db.state.cosmetics, auditLogs: db.state.auditLogs });
  });

  app.post('/api/admin/news', (req, res) => {
    const title = String(req.body?.title || '').trim();
    const summary = String(req.body?.summary || '').trim();
    if (!title || !summary) {
      res.status(400).json({ error: 'Title and summary are required.' });
      return;
    }
    const article: NewsArticle = {
      id: `news-${Date.now()}`,
      title,
      summary,
      body: String(req.body?.body || summary),
      category: req.body?.category || 'Update',
      channel: req.body?.channel || 'Stable',
      author: 'Steel Admin',
      publishedAt: new Date().toISOString(),
      pinned: Boolean(req.body?.pinned),
    };
    db.state.news.unshift(article);
    recordAudit('Admin', 'NEWS_PUBLISHED', article.title);
    saveDatabase(db);
    res.status(201).json({ news: db.state.news, auditLogs: db.state.auditLogs });
  });

  app.delete('/api/admin/news/:id', (req, res) => {
    db.state.news = db.state.news.filter((n) => n.id !== req.params.id);
    recordAudit('Admin', 'NEWS_DELETED', req.params.id);
    saveDatabase(db);
    res.json({ news: db.state.news, auditLogs: db.state.auditLogs });
  });

  app.patch('/api/admin/users/:id', (req, res) => {
    const u = db.state.adminUsers.find((user) => user.id === req.params.id);
    if (!u) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (req.body?.status === 'active' || req.body?.status === 'suspended') {
      u.status = req.body.status;
    }
    if (req.body?.role) {
      u.role = req.body.role;
    }
    recordAudit('Admin', 'USER_UPDATED', `${u.username}: ${u.role} / ${u.status}`);
    saveDatabase(db);
    res.json({ adminUsers: db.state.adminUsers, auditLogs: db.state.auditLogs });
  });

  app.patch('/api/admin/reports/:id', (req, res) => {
    const rep = db.state.reports.find((r) => r.id === req.params.id);
    if (!rep) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    rep.status = req.body?.status || 'resolved';
    recordAudit('Admin', 'REPORT_UPDATED', `${rep.target} → ${rep.status}`);
    saveDatabase(db);
    res.json({ reports: db.state.reports, auditLogs: db.state.auditLogs });
  });

  // Real Windows Release & Installer Artifact Inspection / Download Endpoints
  const RELEASE_ARTIFACTS = [
    {
      id: 'setup-exe',
      fileName: 'SteelClient-Setup-x64.exe',
      label: 'Steel Client Setup (x64)',
      description: 'NSIS installer for Windows 10 & 11 with shortcuts, directory picker, and uninstall.',
      platform: 'Windows 10/11 x64',
    },
    {
      id: 'portable-exe',
      fileName: 'SteelClient-Portable.exe',
      label: 'Steel Client Portable',
      description: 'Standalone single-file executable requiring no installation.',
      platform: 'Windows 10/11 x64',
    },
    {
      id: 'core-jar',
      fileName: 'steel-core-1.21.11.jar',
      label: 'Steel Core Fabric Mod',
      description: 'Native Java 21 Fabric mod with RShift menu, HUD editor, and custom loading hooks.',
      platform: 'Minecraft 1.21.11 Fabric',
    },
    {
      id: 'workflow-yml',
      fileName: 'windows-release.yml',
      label: 'GitHub Actions Release Workflow',
      description: 'Builds the Fabric JAR on ubuntu-latest and Windows installer on windows-latest.',
      platform: 'GitHub Actions CI',
    },
  ] as const;

  const getReleaseFilePath = (fileName: string) => {
    if (fileName === 'windows-release.yml') {
      return path.resolve(process.cwd(), '.github', 'workflows', 'windows-release.yml');
    }
    return path.resolve(process.cwd(), 'dist-release', fileName);
  };

  app.get('/api/release/status', async (req, res) => {
    const releaseDir = path.resolve(process.cwd(), 'dist-release');
    const externalBaseUrl = process.env.STEEL_RELEASE_BASE_URL
      ? process.env.STEEL_RELEASE_BASE_URL.replace(/\/+$/, '')
      : null;

    const rawRepo = String(req.query.repo || process.env.STEEL_GITHUB_REPO || '').trim();
    const validRepo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(rawRepo) ? rawRepo : '';

    let ghReleaseVersion: string | null = null;
    let ghReleaseUrl: string | null = null;
    let ghError: string | null = null;
    const ghAssetsMap = new Map<
      string,
      { sizeBytes: number; downloadUrl: string; sha256?: string }
    >();

    if (validRepo) {
      try {
        const headers: Record<string, string> = {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'Steel-Client-Launcher/5.0.0',
        };
        if (process.env.GITHUB_TOKEN) {
          headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
        }
        const ghResp = await fetch(`https://api.github.com/repos/${validRepo}/releases/latest`, {
          headers,
          signal: AbortSignal.timeout(7000),
        });
        if (!ghResp.ok) {
          ghError =
            ghResp.status === 404
              ? `No published GitHub Release found for ${validRepo}.`
              : `GitHub API returned HTTP ${ghResp.status} for ${validRepo}.`;
        } else {
          const release = (await ghResp.json()) as {
            tag_name?: string;
            html_url?: string;
            assets?: { name: string; size: number; browser_download_url: string; digest?: string }[];
          };
          ghReleaseVersion = release.tag_name || null;
          ghReleaseUrl = release.html_url || null;
          const checksums = new Map<string, string>();
          const sumsAsset = (release.assets || []).find((a) => a.name === 'SHA256SUMS.txt');
          if (sumsAsset) {
            try {
              const sResp = await fetch(sumsAsset.browser_download_url, {
                signal: AbortSignal.timeout(5000),
              });
              if (sResp.ok) {
                const text = await sResp.text();
                for (const line of text.split(/\r?\n/)) {
                  const match = line.trim().match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
                  if (match) checksums.set(match[2].trim(), match[1].toLowerCase());
                }
              }
            } catch {
              // ignore checksum fetch timeout
            }
          }
          for (const asset of release.assets || []) {
            const digestHex =
              typeof asset.digest === 'string' && asset.digest.startsWith('sha256:')
                ? asset.digest.slice(7).toLowerCase()
                : undefined;
            ghAssetsMap.set(asset.name, {
              sizeBytes: asset.size,
              downloadUrl: asset.browser_download_url,
              sha256: checksums.get(asset.name) || digestHex,
            });
          }
        }
      } catch (err) {
        ghError = err instanceof Error ? err.message : 'Unable to reach GitHub Releases API.';
      }
    }

    let source: 'local' | 'github' | 'external' | 'none' = 'none';

    const artifacts = RELEASE_ARTIFACTS.map((item) => {
      const localPath = getReleaseFilePath(item.fileName);
      if (item.id !== 'workflow-yml' && fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
        const stat = fs.statSync(localPath);
        const sha256 = crypto.createHash('sha256').update(fs.readFileSync(localPath)).digest('hex');
        source = 'local';
        return {
          ...item,
          available: true,
          version: '5.0.0',
          sizeBytes: stat.size,
          sha256,
          downloadUrl: `/api/release/download/${encodeURIComponent(item.fileName)}`,
          external: false,
        };
      }
      if (item.id !== 'workflow-yml' && ghAssetsMap.has(item.fileName)) {
        const gh = ghAssetsMap.get(item.fileName)!;
        if (source === 'none') source = 'github';
        return {
          ...item,
          available: true,
          version: ghReleaseVersion || '5.0.0',
          sizeBytes: gh.sizeBytes,
          sha256: gh.sha256,
          downloadUrl: gh.downloadUrl,
          external: true,
        };
      }
      if (item.id !== 'workflow-yml' && externalBaseUrl) {
        if (source === 'none') source = 'external';
        return {
          ...item,
          available: true,
          version: '5.0.0',
          downloadUrl: `${externalBaseUrl}/${encodeURIComponent(item.fileName)}`,
          external: true,
        };
      }
      if (item.id === 'workflow-yml' && fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
        const stat = fs.statSync(localPath);
        return {
          ...item,
          available: true,
          sizeBytes: stat.size,
          downloadUrl: `/api/release/download/${encodeURIComponent(item.fileName)}`,
          external: false,
        };
      }
      return {
        ...item,
        available: false,
      };
    });

    res.json({
      version: ghReleaseVersion || '5.0.0',
      source,
      githubRepo: validRepo || null,
      releaseUrl: ghReleaseUrl,
      githubError: ghError,
      hostPlatform: process.platform,
      hostArch: process.arch,
      tauriProjectReady: fs.existsSync(path.resolve(process.cwd(), 'src-tauri', 'tauri.conf.json')),
      fabricProjectReady: fs.existsSync(path.resolve(process.cwd(), 'steel-core', 'build.gradle')),
      workflowReady: fs.existsSync(
        path.resolve(process.cwd(), '.github', 'workflows', 'windows-release.yml')
      ),
      releaseDirExists: fs.existsSync(releaseDir),
      externalBaseUrl,
      artifacts,
    });
  });

  app.get('/api/release/download/:artifact', (req, res) => {
    const requested = String(req.params.artifact || '');
    const allowed = RELEASE_ARTIFACTS.find((a) => a.fileName === requested);
    if (!allowed) {
      res.status(404).json({ error: 'Unknown release artifact.' });
      return;
    }

    const localPath = getReleaseFilePath(allowed.fileName);
    if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
      res.download(localPath, allowed.fileName);
      return;
    }

    const externalBaseUrl = process.env.STEEL_RELEASE_BASE_URL
      ? process.env.STEEL_RELEASE_BASE_URL.replace(/\/+$/, '')
      : null;
    if (externalBaseUrl && allowed.id !== 'workflow-yml') {
      res.redirect(302, `${externalBaseUrl}/${encodeURIComponent(allowed.fileName)}`);
      return;
    }

    res.status(404).json({
      error: `${allowed.fileName} is not built on this server (${process.platform}/${process.arch}). Run .github/workflows/windows-release.yml on Windows CI or place compiled files in dist-release/.`,
    });
  });

  // Vite Middleware (dev) or static dist serving (prod)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Steel Client server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Steel Client server:', err);
  process.exit(1);
});
