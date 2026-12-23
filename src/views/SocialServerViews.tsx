import { useState } from 'react';
import {
  Ban,
  Check,
  Flag,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Star,
  Trash2,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import { renderSkinHeadDataUrl } from '../utils/mcSkinTexture';
import { CinematicBanner } from '../components/CinematicHeader';
import type { FriendItem, LauncherState, ServerEntry } from '../types/steel';

interface FriendsViewProps {
  state: LauncherState;
  onAddFriend: (username: string) => Promise<{ ok: boolean; error?: string }>;
  onFriendAction: (id: string, action: 'accept' | 'reject' | 'remove' | 'favorite' | 'block') => Promise<void>;
  onSendMessage: (friendId: string, content: string, kind?: 'text' | 'party-invite' | 'server-invite', serverAddress?: string) => Promise<void>;
  onReport: (target: string, reason: string) => Promise<void>;
  onJoinServer: (address: string) => void;
}

export function FriendsView({
  state,
  onAddFriend,
  onFriendAction,
  onSendMessage,
  onReport,
  onJoinServer,
}: FriendsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(state.friends.find((f) => !f.pending)?.id || '');
  const [addName, setAddName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [msgText, setMsgText] = useState('');
  const [reportTarget, setReportTarget] = useState<FriendItem | null>(null);
  const [reportReason, setReportReason] = useState('');

  const selected = state.friends.find((f) => f.id === selectedId) || state.friends[0];
  const pending = state.friends.filter((f) => f.pending);
  const active = state.friends.filter((f) => !f.pending);
  const thread = selected ? state.messages.filter((m) => m.friendId === selected.id) : [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim()) return;
    const res = await onAddFriend(addName.trim());
    if (res.ok) {
      setAddName('');
      setAddError(null);
    } else {
      setAddError(res.error || 'Could not add friend');
    }
  };

  return (
    <div className="p-5 sm:p-6 max-w-6xl mx-auto space-y-6">
      <CinematicBanner
        artwork="steel-citadel"
        compact
        eyebrow="Real-Time Presence"
        eyebrowMeta="WebSocket Sync"
        title="Friends & Chat"
        subtitle="Direct messages, party invitations, server invites, and cosmetic previews with real Steel Client players."
        actions={
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <div className="relative">
              <UserPlus className="w-3.5 h-3.5 text-[#9097A3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="Add Steel username..."
                aria-label="Add friend by Steel username"
                className="steel-input h-9 pl-8 pr-3 rounded-lg text-xs w-48"
              />
            </div>
            <button
              type="submit"
              className="steel-button-primary h-9 px-4 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Send Request
            </button>
          </form>
        }
      />

      {addError && <p className="text-xs text-[#EF4444]">{addError}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 min-h-[480px]">
        {/* Friends List */}
        <div className="steel-surface rounded-xl p-4 space-y-4 overflow-y-auto">
          {pending.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#FF9A52]">Pending Requests ({pending.length})</p>
              {pending.map((f) => (
                <div
                  key={f.id}
                  className="p-2.5 rounded-lg bg-[#101114] border border-white/[0.07] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F4F5F7] truncate">{f.username}</p>
                    <p className="text-[10px] text-[#828894]">
                      {f.pending === 'incoming' ? 'Incoming' : 'Outgoing'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {f.pending === 'incoming' && (
                      <button
                        onClick={() => onFriendAction(f.id, 'accept')}
                        aria-label={`Accept ${f.username}`}
                        className="p-1.5 rounded bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E] hover:text-[#08090B]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => onFriendAction(f.id, 'reject')}
                      aria-label={`Reject ${f.username}`}
                      className="p-1.5 rounded bg-[#EF4444]/15 text-[#EF4444]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#828894]">All Friends ({active.length})</p>
            {active.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-md bg-[#101114] border border-white/[0.06] space-y-2">
                <p className="text-xs font-medium text-[#C7CDD6]">Your friends list is empty</p>
                <p className="text-[11px] text-[#828894]">
                  Add a real Steel Client username above to sync presence and cosmetics.
                </p>
              </div>
            ) : (
              active.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedId(f.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center gap-2.5 ${
                    selected?.id === f.id
                      ? 'bg-[#1E2128] border-[#FF7924]/50'
                      : 'bg-[#101114] border-white/[0.05] hover:border-white/15'
                  }`}
                >
                  <img
                    src={renderSkinHeadDataUrl(f.skinPresetId)}
                    alt={`${f.username} head avatar`}
                    className="w-9 h-9 rounded-[3px] pixelated bg-[#08090B] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#F4F5F7] truncate">
                        {f.username}
                        {f.blocked && ' (Blocked)'}
                      </span>
                      <span
                        className={`text-[10px] ${
                          f.status === 'in-game'
                            ? 'text-[#22C55E]'
                            : f.status === 'launcher'
                            ? 'text-[#FF9A52]'
                            : 'text-[#828894]'
                        }`}
                      >
                        {f.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#828894] truncate">{f.activity}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Direct Messages & Actions */}
        <div className="lg:col-span-2 steel-surface rounded-xl flex flex-col overflow-hidden">
          {selected ? (
            <>
              <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-[#F4F5F7]">{selected.username}</h2>
                  <p className="text-[11px] text-[#828894]">
                    {selected.activity}
                    {selected.equippedCosmetics.length > 0 &&
                      ` · Wearing ${selected.equippedCosmetics.length} Steel cosmetic(s)`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {selected.serverAddress && (
                    <button
                      onClick={() => onJoinServer(selected.serverAddress!)}
                      className="h-8 px-2.5 rounded-md bg-[#FF7924]/15 text-[#FF9A52] hover:bg-[#FF7924] hover:text-[#08090B] text-xs font-medium"
                    >
                      Join Server
                    </button>
                  )}
                  <button
                    onClick={() => onFriendAction(selected.id, 'favorite')}
                    aria-label="Toggle favorite friend"
                    className={`p-1.5 rounded-md border border-white/[0.08] ${
                      selected.favorite ? 'text-[#FF9A52]' : 'text-[#828894]'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${selected.favorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    onClick={() => onFriendAction(selected.id, 'block')}
                    aria-label="Block or unblock user"
                    className="p-1.5 rounded-md border border-white/[0.08] text-[#828894] hover:text-[#EF4444]"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setReportTarget(selected)}
                    aria-label="Report user"
                    className="p-1.5 rounded-md border border-white/[0.08] text-[#828894] hover:text-[#FF9A52]"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onFriendAction(selected.id, 'remove')}
                    aria-label="Remove friend"
                    className="p-1.5 rounded-md border border-white/[0.08] text-[#828894] hover:text-[#EF4444]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#0D0E11]">
                {thread.length === 0 ? (
                  <p className="text-xs text-[#828894] text-center py-12">
                    No messages with {selected.username} yet. Start a conversation or send a party invite.
                  </p>
                ) : (
                  thread.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] px-3.5 py-2 rounded-xl text-xs leading-relaxed ${
                          m.sender === 'me'
                            ? 'bg-[#FF7924] text-[#08090B] font-medium'
                            : 'bg-[#17191D] text-[#F4F5F7] border border-white/[0.07]'
                        }`}
                      >
                        {m.kind === 'party-invite' && (
                          <p className="text-[10px] font-semibold uppercase mb-0.5 opacity-80">
                            Party Invite
                          </p>
                        )}
                        <p>{m.content}</p>
                        <p className="text-[10px] opacity-65 mt-1 font-mono">
                          {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-3 border-t border-white/[0.08] flex items-center gap-2 bg-[#101114]">
                <button
                  type="button"
                  onClick={() =>
                    onSendMessage(selected.id, 'Invited you to join their Steel party.', 'party-invite')
                  }
                  className="h-9 px-3 rounded-lg bg-[#1B1F2A] text-xs text-[#C7CDD6] hover:text-[#F4F5F7] whitespace-nowrap"
                >
                  Invite Party
                </button>
                <form
                  className="flex-1 flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!msgText.trim()) return;
                    await onSendMessage(selected.id, msgText.trim());
                    setMsgText('');
                  }}
                >
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={`Message ${selected.username}...`}
                    className="steel-input flex-1 h-9 rounded-lg px-3 text-xs"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="steel-button-primary h-9 px-3 rounded-lg flex items-center justify-center cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5 text-center p-8">
              <p className="text-sm font-medium text-[#C7CDD6]">No conversation selected</p>
              <p className="text-xs text-[#828894]">
                {state.friends.length === 0
                  ? 'Add a friend by username to start chatting or sharing server invites.'
                  : 'Select a friend from the list to message.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="steel-surface rounded-xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-semibold text-[#F4F5F7]">
              Report {reportTarget.username}
            </h3>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={3}
              placeholder="Describe the issue (spam, impersonation, harassment)..."
              className="steel-input w-full rounded-lg p-3 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setReportTarget(null)}
                className="px-3 py-1.5 rounded-md text-xs text-[#828894] hover:text-[#F4F5F7]"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!reportReason.trim()) return;
                  await onReport(reportTarget.username, reportReason.trim());
                  setReportReason('');
                  setReportTarget(null);
                }}
                className="steel-button-primary px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MultiplayerViewProps {
  servers: ServerEntry[];
  onAddServer: (entry: { name: string; address: string; description?: string }) => Promise<void>;
  onDeleteServer: (id: string) => Promise<void>;
  onToggleFavorite: (id: string, favorite: boolean) => Promise<void>;
  onPingServer: (address: string) => Promise<void>;
  onConnect: (address: string) => void;
}

export function MultiplayerView({
  servers,
  onAddServer,
  onDeleteServer,
  onToggleFavorite,
  onPingServer,
  onConnect,
}: MultiplayerViewProps) {
  const [search, setSearch] = useState('');
  const [directAddress, setDirectAddress] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAddr, setNewAddr] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [pinging, setPinging] = useState<string | null>(null);

  const filtered = servers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.address.toLowerCase().includes(search.toLowerCase())
  );

  const handlePingAll = async () => {
    setPinging('all');
    await Promise.all(servers.map((s) => onPingServer(s.address)));
    setPinging(null);
  };

  return (
    <div className="p-5 sm:p-6 max-w-6xl mx-auto space-y-6">
      <CinematicBanner
        artwork="ocean-horizon"
        compact
        eyebrow="Live Status Queries"
        eyebrowMeta={`${servers.length} saved servers`}
        title="Multiplayer"
        subtitle="Ping real Minecraft servers for live player counts, MOTDs, latency, and instant Quick Join."
        actions={
          <>
            <button
              onClick={handlePingAll}
              className="h-9 px-3.5 rounded-lg bg-[#0C0E12]/85 hover:bg-[#1A1E25] border border-white/[0.12] text-xs font-medium text-[#F5F6F8] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${pinging === 'all' ? 'animate-spin' : ''}`} />
              Refresh All
            </button>
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="steel-button-primary h-9 px-4 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Server
            </button>
          </>
        }
      />

      {showAdd && (
        <form
          className="steel-surface rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newName.trim() || !newAddr.trim()) return;
            await onAddServer({ name: newName.trim(), address: newAddr.trim(), description: newDesc.trim() });
            setNewName('');
            setNewAddr('');
            setNewDesc('');
            setShowAdd(false);
          }}
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Server Name"
            className="steel-input h-9 rounded-lg px-3 text-xs"
            required
          />
          <input
            type="text"
            value={newAddr}
            onChange={(e) => setNewAddr(e.target.value)}
            placeholder="play.example.net"
            className="steel-input h-9 rounded-lg px-3 text-xs font-mono"
            required
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Description (optional)"
            className="steel-input h-9 rounded-lg px-3 text-xs"
          />
          <button type="submit" className="steel-button-primary h-9 rounded-lg text-xs font-semibold cursor-pointer">
            Save Server
          </button>
        </form>
      )}

      {/* Search + Direct Connect */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#828894] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter saved or featured servers..."
            className="steel-input w-full h-10 pl-9 pr-3 rounded-lg text-xs"
          />
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (directAddress.trim()) onConnect(directAddress.trim());
          }}
        >
          <input
            type="text"
            value={directAddress}
            onChange={(e) => setDirectAddress(e.target.value)}
            placeholder="Direct connect address..."
            className="steel-input flex-1 h-10 rounded-lg px-3 text-xs font-mono"
          />
          <button type="submit" className="h-10 px-4 rounded-lg bg-[#22252D] text-xs font-medium text-[#F4F5F7] hover:bg-[#FF7924] hover:text-[#08090B] transition-colors">
            Connect
          </button>
        </form>
      </div>

      {/* Server List */}
      <div className="space-y-2.5">
        {filtered.map((srv) => (
          <div
            key={srv.id}
            className="steel-surface rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              {srv.status?.iconDataUrl ? (
                <img
                  src={srv.status.iconDataUrl}
                  alt={srv.name}
                  className="w-11 h-11 rounded-lg bg-[#0D0E11] shrink-0 pixelated"
                />
              ) : (
                <div
                  className="w-11 h-11 rounded-lg flex items-center justify-center font-display font-bold text-sm text-[#08090B] shrink-0"
                  style={{ backgroundColor: srv.iconAccent }}
                >
                  {srv.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-[#F4F5F7]">{srv.name}</h3>
                  <span className="font-mono text-xs text-[#828894]">{srv.address}</span>
                  <span className="text-[10px] text-[#FF9A52] capitalize">· {srv.category}</span>
                </div>
                <p className="text-xs text-[#C7CDD6]/85 mt-0.5 truncate">
                  {srv.status?.motd || srv.description || 'Click refresh to inspect live MOTD and status.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right font-mono tabular-nums text-xs">
                <p className={srv.status?.online ? 'text-[#22C55E]' : 'text-[#828894]'}>
                  {srv.status?.online && srv.status.playersOnline !== null
                    ? `${srv.status.playersOnline.toLocaleString()} / ${srv.status.playersMax?.toLocaleString() ?? '?'}`
                    : srv.status
                    ? 'Offline'
                    : 'Not pinged'}
                </p>
                <p className="text-[11px] text-[#828894] flex items-center justify-end gap-1">
                  <Wifi className="w-3 h-3" />
                  {srv.status?.pingMs !== null && srv.status?.pingMs !== undefined ? `${srv.status.pingMs} ms` : '—'}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={async () => {
                    setPinging(srv.id);
                    await onPingServer(srv.address);
                    setPinging(null);
                  }}
                  aria-label={`Ping ${srv.name}`}
                  className="p-2 rounded-lg bg-[#101114] border border-white/[0.08] text-[#828894] hover:text-[#F4F5F7]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${pinging === srv.id ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={() => onToggleFavorite(srv.id, !srv.favorite)}
                  aria-label={`Favorite ${srv.name}`}
                  className={`p-2 rounded-lg bg-[#101114] border border-white/[0.08] ${
                    srv.favorite ? 'text-[#FF9A52]' : 'text-[#828894]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${srv.favorite ? 'fill-current' : ''}`} />
                </button>
                <button
                  onClick={() => onConnect(srv.address)}
                  className="steel-button-primary h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Join
                </button>
                <button
                  onClick={() => onDeleteServer(srv.id)}
                  aria-label={`Remove ${srv.name}`}
                  className="p-2 rounded-lg text-[#828894] hover:text-[#EF4444]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
