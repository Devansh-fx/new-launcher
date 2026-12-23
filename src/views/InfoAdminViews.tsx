import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Copy,
  Download,
  FileWarning,
  Newspaper,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { ARCHITECTURE_BLUEPRINTS } from '../data/seedData';
import { analyzeCrashLog, redactSensitiveLogs } from '../utils/steelLogic';
import type { CosmeticCategory, LauncherState, NewsArticle, Rarity, SteelUser } from '../types/steel';

export function NewsView({ news }: { news: NewsArticle[] }) {
  const [channel, setChannel] = useState<'All' | 'Stable' | 'Beta'>('All');
  const [selectedId, setSelectedId] = useState<string>(news[0]?.id || '');

  const filtered = news.filter((n) => channel === 'All' || n.channel === channel);
  const active = filtered.find((n) => n.id === selectedId) || filtered[0];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <p className="text-xs text-[#828894]">Changelogs, Security Advisories &amp; Releases</p>
          <h1 className="font-display text-3xl font-bold text-[#F4F5F7] mt-1">News</h1>
        </div>
        <div className="flex items-center p-1 rounded-lg bg-[#101114] border border-white/[0.08]">
          {(['All', 'Stable', 'Beta'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setChannel(c)}
              className={`px-3 py-1 rounded text-xs ${
                channel === c ? 'bg-[#22252D] text-[#F4F5F7]' : 'text-[#828894]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              className={`w-full text-left p-4 rounded-xl border transition-colors ${
                active?.id === item.id
                  ? 'bg-[#1E2128] border-[#FF7924]/50'
                  : 'bg-[#17191D] border-white/[0.06] hover:border-white/20'
              }`}
            >
              <p className="text-[11px] text-[#FF9A52]">
                {item.category} · {item.channel}
              </p>
              <h2 className="text-sm font-semibold text-[#F4F5F7] mt-1 leading-snug">{item.title}</h2>
              <p className="text-[11px] text-[#828894] mt-1.5 font-mono">
                {item.publishedAt.slice(0, 10)} · {item.author}
              </p>
            </button>
          ))}
        </div>

        <article className="lg:col-span-2 steel-surface rounded-xl p-6 space-y-4">
          {active ? (
            <>
              <div className="flex items-center gap-2 text-xs text-[#FF9A52]">
                <Newspaper className="w-3.5 h-3.5" />
                <span>{active.category}</span>
                <span>·</span>
                <span>{active.channel}</span>
                <span>·</span>
                <span className="font-mono text-[#828894]">{active.publishedAt.slice(0, 10)}</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F4F5F7]">{active.title}</h2>
              <p className="text-sm text-[#C7CDD6] leading-relaxed">{active.summary}</p>
              <div className="pt-4 border-t border-white/[0.08] text-sm text-[#F4F5F7]/90 leading-relaxed whitespace-pre-line">
                {active.body}
              </div>
            </>
          ) : (
            <p className="text-sm text-[#828894]">No articles published for this channel.</p>
          )}
        </article>
      </div>
    </div>
  );
}

const SAMPLE_CRASHES = [
  {
    label: 'Java 17 Instead of 21',
    log: 'Exception in thread "main" java.lang.UnsupportedClassVersionError: net/minecraft/client/main/Main has been compiled by a more recent version of the Java Runtime (class file version 65.0)',
  },
  {
    label: 'Out of Memory',
    log: 'java.lang.OutOfMemoryError: Java heap space\n--accessToken secret_token_do_not_export\nuser@example.com',
  },
  {
    label: 'Missing Fabric API',
    log: 'net.fabricmc.loader.impl.FormattedException: ModResolutionException: Could not find required mod: fabric-api',
  },
];

export function SupportView({ onNotify }: { onNotify: (msg: string) => void }) {
  const [tab, setTab] = useState<'crash' | 'architecture'>('crash');
  const [logInput, setLogInput] = useState(SAMPLE_CRASHES[0].log);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const diagnostics = analyzeCrashLog(logInput);

  const handleExportRedacted = () => {
    const clean = redactSensitiveLogs(logInput);
    const blob = new Blob([clean], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `steel-diagnostic-redacted.log`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Redacted diagnostic report exported.');
  };

  const copyCode = async (id: string, code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <p className="text-xs text-[#828894]">Crash Recovery, Redacted Logs &amp; Companion Source Blueprints</p>
          <h1 className="font-display text-3xl font-bold text-[#F4F5F7] mt-1">Support &amp; Architecture</h1>
        </div>
        <div className="flex items-center p-1 rounded-lg bg-[#101114] border border-white/[0.08]">
          <button
            onClick={() => setTab('crash')}
            className={`px-3 py-1.5 rounded text-xs font-medium ${
              tab === 'crash' ? 'bg-[#22252D] text-[#F4F5F7]' : 'text-[#828894]'
            }`}
          >
            Crash Analyzer
          </button>
          <button
            onClick={() => setTab('architecture')}
            className={`px-3 py-1.5 rounded text-xs font-medium ${
              tab === 'architecture' ? 'bg-[#22252D] text-[#F4F5F7]' : 'text-[#828894]'
            }`}
          >
            Architecture Blueprints
          </button>
        </div>
      </div>

      {tab === 'crash' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="steel-surface rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#F4F5F7] flex items-center gap-2">
                <FileWarning className="w-4 h-4 text-[#FF7924]" />
                Paste Crash Log
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_CRASHES.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => setLogInput(s.log)}
                    className="px-2 py-1 rounded bg-[#101114] border border-white/[0.08] text-[10px] text-[#C7CDD6] hover:text-[#F4F5F7]"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={logInput}
              onChange={(e) => setLogInput(e.target.value)}
              rows={9}
              placeholder="Paste your latest.log or crash report here..."
              className="steel-input w-full rounded-lg p-3 font-mono text-xs leading-relaxed"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#828894]">
                Export automatically strips tokens, JWTs &amp; emails.
              </span>
              <button
                onClick={handleExportRedacted}
                className="h-8 px-3 rounded-md bg-[#22252D] text-xs font-medium text-[#F4F5F7] flex items-center gap-1.5 hover:bg-[#2B3345]"
              >
                <Download className="w-3.5 h-3.5" />
                Export Redacted Log
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Detected Issues ({diagnostics.length})</h2>
            {diagnostics.map((d, idx) => (
              <div key={idx} className="steel-surface rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2">
                  {d.severity === 'critical' ? (
                    <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#FF9A52]" />
                  )}
                  <span className="text-xs font-mono text-[#828894]">{d.category}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#F4F5F7]">{d.title}</h3>
                <p className="text-xs text-[#C7CDD6] leading-relaxed">{d.explanation}</p>
                <ul className="space-y-1 pt-1">
                  {d.actions.map((act, i) => (
                    <li key={i} className="text-xs text-[#22C55E]">
                      • {act}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {ARCHITECTURE_BLUEPRINTS.map((bp) => (
            <div key={bp.id} className="steel-surface rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#F4F5F7] flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-[#FF7924]" />
                    {bp.title}
                  </h3>
                  <p className="text-[11px] font-mono text-[#828894]">{bp.path}</p>
                </div>
                <button
                  onClick={() => copyCode(bp.id, bp.code)}
                  className="h-8 px-3 rounded-md bg-[#22252D] text-xs text-[#F4F5F7] flex items-center gap-1.5"
                >
                  {copiedId === bp.id ? (
                    <>
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#22C55E]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
              <p className="px-4 pt-3 text-xs text-[#C7CDD6]">{bp.description}</p>
              <pre className="m-4 rounded-lg bg-[#08090B] border border-white/[0.07] p-3.5 text-[11px] font-mono text-[#C7CDD6] overflow-x-auto leading-relaxed">
                {bp.code}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface AdminViewProps {
  state: LauncherState;
  onCreateCosmetic: (payload: {
    name: string;
    category: CosmeticCategory;
    rarity: Rarity;
    primaryColor: string;
    secondaryColor: string;
    slot: 'cape' | 'wings' | 'head' | 'face' | 'aura' | 'companion' | 'badge';
  }) => Promise<void>;
  onGrantCosmetic: (id: string, owned: boolean) => Promise<void>;
  onPublishNews: (payload: { title: string; summary: string; body: string; category: NewsArticle['category'] }) => Promise<void>;
  onDeleteNews: (id: string) => Promise<void>;
  onUpdateReport: (id: string, status: 'resolved' | 'dismissed') => Promise<void>;
  onUpdateUser: (id: string, patch: { status?: SteelUser['status']; role?: SteelUser['role'] }) => Promise<void>;
}

export function AdminView({
  state,
  onCreateCosmetic,
  onGrantCosmetic,
  onPublishNews,
  onDeleteNews,
  onUpdateReport,
  onUpdateUser,
}: AdminViewProps) {
  const [tab, setTab] = useState<'overview' | 'cosmetics' | 'news' | 'users' | 'audit'>('overview');
  const [cName, setCName] = useState('');
  const [cCat, setCCat] = useState<CosmeticCategory>('Cape');
  const [cRarity, setCRarity] = useState<Rarity>('Epic');
  const [cPrimary, setCPrimary] = useState('#171C26');
  const [cSecondary, setCSecondary] = useState('#FF7924');

  const [nTitle, setNTitle] = useState('');
  const [nSummary, setNSummary] = useState('');
  const [nBody, setNBody] = useState('');

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <p className="text-xs text-[#FF9A52] flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            Admin Dashboard · Require MFA + RBAC in Production
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F4F5F7] mt-1">Admin Console</h1>
        </div>
        <div className="flex items-center p-1 rounded-lg bg-[#101114] border border-white/[0.08] overflow-x-auto">
          {(['overview', 'cosmetics', 'news', 'users', 'audit'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded text-xs capitalize ${
                tab === t ? 'bg-[#22252D] text-[#F4F5F7]' : 'text-[#828894]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="steel-surface rounded-xl p-4">
              <p className="text-xs text-[#828894]">Total Users</p>
              <p className="font-mono text-2xl font-bold text-[#F4F5F7] mt-1 tabular-nums">
                {state.adminUsers.length}
              </p>
            </div>
            <div className="steel-surface rounded-xl p-4">
              <p className="text-xs text-[#828894]">Cosmetics Catalog</p>
              <p className="font-mono text-2xl font-bold text-[#F4F5F7] mt-1 tabular-nums">
                {state.cosmetics.length}
              </p>
            </div>
            <div className="steel-surface rounded-xl p-4">
              <p className="text-xs text-[#828894]">Open Reports</p>
              <p className="font-mono text-2xl font-bold text-[#FF9A52] mt-1 tabular-nums">
                {state.reports.filter((r) => r.status === 'open').length}
              </p>
            </div>
            <div className="steel-surface rounded-xl p-4">
              <p className="text-xs text-[#828894]">Audit Entries</p>
              <p className="font-mono text-2xl font-bold text-[#F4F5F7] mt-1 tabular-nums">
                {state.auditLogs.length}
              </p>
            </div>
          </div>

          <div className="steel-surface rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Moderation Reports Queue</h2>
            {state.reports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 rounded-lg bg-[#101114] border border-white/[0.06] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#F4F5F7]">
                    {rep.target}{' '}
                    <span className="font-normal text-[#828894]">· reported by {rep.reporter}</span>
                  </p>
                  <p className="text-xs text-[#C7CDD6] mt-0.5">{rep.reason}</p>
                </div>
                {rep.status === 'open' ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdateReport(rep.id, 'resolved')}
                      className="h-7 px-2.5 rounded bg-[#22C55E]/20 text-[#22C55E] text-xs"
                    >
                      Resolve
                    </button>
                    <button
                      onClick={() => onUpdateReport(rep.id, 'dismissed')}
                      className="h-7 px-2.5 rounded bg-[#22252D] text-[#828894] text-xs"
                    >
                      Dismiss
                    </button>
                  </div>
                ) : (
                  <span className="text-xs capitalize text-[#828894]">{rep.status}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'cosmetics' && (
        <div className="space-y-5">
          <form
            className="steel-surface rounded-xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!cName.trim()) return;
              const slotMap: Record<CosmeticCategory, 'cape' | 'wings' | 'head' | 'face' | 'aura' | 'companion' | 'badge'> = {
                Cape: 'cape',
                Wings: 'wings',
                Crown: 'head',
                Halo: 'head',
                Helmet: 'head',
                Mask: 'face',
                Aura: 'aura',
                Companion: 'companion',
                Badge: 'badge',
              };
              await onCreateCosmetic({
                name: cName.trim(),
                category: cCat,
                rarity: cRarity,
                primaryColor: cPrimary,
                secondaryColor: cSecondary,
                slot: slotMap[cCat],
              });
              setCName('');
            }}
          >
            <div className="md:col-span-2">
              <label className="block text-xs text-[#828894] mb-1">Cosmetic Name</label>
              <input
                type="text"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="e.g. Solar Mantle"
                className="steel-input w-full h-9 rounded-lg px-3 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[#828894] mb-1">Category</label>
              <select
                value={cCat}
                onChange={(e) => setCCat(e.target.value as CosmeticCategory)}
                className="steel-input w-full h-9 rounded-lg px-2 text-xs"
              >
                {(['Cape', 'Wings', 'Crown', 'Halo', 'Helmet', 'Mask', 'Aura', 'Companion', 'Badge'] as CosmeticCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#828894] mb-1">Rarity</label>
              <select
                value={cRarity}
                onChange={(e) => setCRarity(e.target.value as Rarity)}
                className="steel-input w-full h-9 rounded-lg px-2 text-xs"
              >
                {(['Common', 'Rare', 'Epic', 'Legendary', 'Founder', 'Developer'] as Rarity[]).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input type="color" value={cPrimary} onChange={(e) => setCPrimary(e.target.value)} className="w-9 h-9 bg-transparent border-0" />
              <input type="color" value={cSecondary} onChange={(e) => setCSecondary(e.target.value)} className="w-9 h-9 bg-transparent border-0" />
            </div>
            <button type="submit" className="steel-button-primary h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Publish
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.cosmetics.map((c) => (
              <div key={c.id} className="steel-surface rounded-lg p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F5F7] truncate">{c.name}</p>
                  <p className="text-[10px] text-[#828894]">
                    {c.rarity} · {c.category}
                  </p>
                </div>
                <button
                  onClick={() => onGrantCosmetic(c.id, !c.owned)}
                  className={`h-7 px-2.5 rounded text-[11px] font-medium ${
                    c.owned ? 'bg-[#22C55E]/20 text-[#22C55E]' : 'bg-[#FF7924]/15 text-[#FF9A52]'
                  }`}
                >
                  {c.owned ? 'Revoke' : 'Grant'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'news' && (
        <div className="space-y-5">
          <form
            className="steel-surface rounded-xl p-5 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!nTitle.trim() || !nSummary.trim()) return;
              await onPublishNews({
                title: nTitle.trim(),
                summary: nSummary.trim(),
                body: nBody.trim() || nSummary.trim(),
                category: 'Update',
              });
              setNTitle('');
              setNSummary('');
              setNBody('');
            }}
          >
            <h2 className="text-sm font-semibold text-[#F4F5F7]">Publish Announcement</h2>
            <input
              type="text"
              value={nTitle}
              onChange={(e) => setNTitle(e.target.value)}
              placeholder="Headline"
              className="steel-input w-full h-9 rounded-lg px-3 text-xs"
              required
            />
            <input
              type="text"
              value={nSummary}
              onChange={(e) => setNSummary(e.target.value)}
              placeholder="Short summary"
              className="steel-input w-full h-9 rounded-lg px-3 text-xs"
              required
            />
            <textarea
              value={nBody}
              onChange={(e) => setNBody(e.target.value)}
              rows={3}
              placeholder="Full article body..."
              className="steel-input w-full rounded-lg p-3 text-xs"
            />
            <button type="submit" className="steel-button-primary h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer">
              Publish Article
            </button>
          </form>

          <div className="space-y-2">
            {state.news.map((n) => (
              <div key={n.id} className="steel-surface rounded-lg p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F5F7] truncate">{n.title}</p>
                  <p className="text-[11px] text-[#828894]">{n.publishedAt.slice(0, 10)} · {n.category}</p>
                </div>
                <button
                  onClick={() => onDeleteNews(n.id)}
                  aria-label={`Delete ${n.title}`}
                  className="p-1.5 text-[#828894] hover:text-[#EF4444]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="steel-surface rounded-xl divide-y divide-white/[0.06]">
          {state.adminUsers.map((u) => (
            <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#F4F5F7]">{u.username}</p>
                <p className="text-xs text-[#828894]">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={u.role}
                  onChange={(e) => onUpdateUser(u.id, { role: e.target.value as SteelUser['role'] })}
                  className="steel-input h-8 rounded px-2 text-xs"
                >
                  {['Player', 'Support', 'Cosmetic Designer', 'Moderator', 'Developer', 'Administrator', 'Owner'].map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    onUpdateUser(u.id, { status: u.status === 'active' ? 'suspended' : 'active' })
                  }
                  className={`h-8 px-3 rounded text-xs font-medium ${
                    u.status === 'active' ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-[#22C55E]/15 text-[#22C55E]'
                  }`}
                >
                  {u.status === 'active' ? 'Suspend' : 'Restore'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="steel-surface rounded-xl p-4 space-y-2 max-h-[480px] overflow-y-auto font-mono text-xs">
          {state.auditLogs.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-white/[0.05] last:border-b-0">
              <div>
                <span className="text-[#FF9A52]">{entry.action}</span>
                <span className="text-[#828894]"> · {entry.actor}</span>
                <p className="text-[#C7CDD6] text-[11px]">{entry.detail}</p>
              </div>
              <span className="text-[10px] text-[#828894] tabular-nums">
                {new Date(entry.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
