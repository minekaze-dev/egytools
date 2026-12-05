import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  MessageCircle,
  Send,
  Search,
  Check,
  CheckCheck,
  BellRing,
  Users,
  RefreshCw,
  ArrowLeft,
  LogIn,
  ImagePlus,
  X,
  Pencil,
  Undo2,
  Ban,
} from 'lucide-react';
import { ChatUserProfile, ChatMessage, ChatMessageType } from '../types/chat';

interface ChatViewProps {
  currentUser: { id: string; fullName: string; email?: string } | null;
  users: ChatUserProfile[];
  messages: ChatMessage[];
  onlineUserIds: string[];
  selectedPeerId: string | null;
  onSelectPeer: (peerId: string | null) => void;
  onSendMessage: (
    receiverId: string,
    text: string,
    type?: ChatMessageType,
    mediaUrls?: string[]
  ) => Promise<void>;
  onEditMessage: (messageId: string, newText: string) => Promise<void>;
  onRecallMessage: (messageId: string) => Promise<void>;
  onMarkConversationRead: (peerId: string) => void;
  onRefreshUsers: () => void;
  needsSqlSetup?: boolean;
  onOpenSqlModal?: () => void;
  onOpenAuth?: () => void;
}

const TEN_MINUTES_MS = 10 * 60 * 1000;
const MAX_MEDIA_PER_MSG = 3;

const formatChatTimeWIB = (iso: string) => {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

const compressChatImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (!dataUrl) {
        reject(new Error('Gagal membaca file gambar'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.76));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });
};

export const ChatView: React.FC<ChatViewProps> = ({
  currentUser,
  users,
  messages,
  onlineUserIds,
  selectedPeerId,
  onSelectPeer,
  onSendMessage,
  onEditMessage,
  onRecallMessage,
  onMarkConversationRead,
  onRefreshUsers,
  onOpenAuth,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [draftText, setDraftText] = useState('');
  const [pendingMedia, setPendingMedia] = useState<string[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [confirmRecallId, setConfirmRecallId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [pingCooldown, setPingCooldown] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  const onlineSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

  // Periodically refresh current timestamp so the 10-minute edit/recall window expires automatically
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Clear composer edit/media state when switching peer
  useEffect(() => {
    setEditingMessageId(null);
    setConfirmRecallId(null);
    setPendingMedia([]);
    setDraftText('');
  }, [selectedPeerId]);

  // Mark messages from selected peer as read whenever viewing that conversation or new messages arrive
  useEffect(() => {
    if (!currentUser || !selectedPeerId) return;
    const hasUnread = messages.some(
      (m) => m.senderId === selectedPeerId && m.receiverId === currentUser.id && !m.isRead
    );
    if (hasUnread) {
      onMarkConversationRead(selectedPeerId);
    }
  }, [currentUser?.id, selectedPeerId, messages, onMarkConversationRead]);

  // Peer list enriched with online status, unread count, and latest message (NO email shown)
  const peersList = useMemo(() => {
    if (!currentUser) return [];
    const q = searchTerm.trim().toLowerCase();

    return users
      .filter((u) => u.id !== currentUser.id)
      .filter((u) => {
        if (!q) return true;
        return u.fullName.toLowerCase().includes(q);
      })
      .map((u) => {
        const isOnline = onlineSet.has(u.id);
        const convoMessages = messages.filter(
          (m) =>
            (m.senderId === currentUser.id && m.receiverId === u.id) ||
            (m.senderId === u.id && m.receiverId === currentUser.id)
        );
        const lastMessage = convoMessages.length > 0 ? convoMessages[convoMessages.length - 1] : null;
        const unreadCount = convoMessages.filter(
          (m) => m.senderId === u.id && m.receiverId === currentUser.id && !m.isRead
        ).length;

        return {
          ...u,
          isOnline,
          lastMessage,
          unreadCount,
        };
      })
      .sort((a, b) => {
        if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
        const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
        if (timeA !== timeB) return timeB - timeA;
        return a.fullName.localeCompare(b.fullName);
      });
  }, [users, currentUser, searchTerm, onlineSet, messages]);

  const selectedPeer = useMemo(
    () => peersList.find((u) => u.id === selectedPeerId) || null,
    [peersList, selectedPeerId]
  );

  const activeConversationMessages = useMemo(() => {
    if (!currentUser || !selectedPeerId) return [];
    return messages
      .filter(
        (m) =>
          (m.senderId === currentUser.id && m.receiverId === selectedPeerId) ||
          (m.senderId === selectedPeerId && m.receiverId === currentUser.id)
      )
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [currentUser, selectedPeerId, messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversationMessages.length, selectedPeerId]);

  const canModifyWithin10Mins = (msg: ChatMessage) => {
    if (!currentUser || msg.senderId !== currentUser.id) return false;
    if (msg.isDeleted || msg.messageType === 'ping') return false;
    const elapsed = nowTick - new Date(msg.createdAt).getTime();
    return elapsed >= 0 && elapsed < TEN_MINUTES_MS;
  };

  const handleMediaSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, MAX_MEDIA_PER_MSG - pendingMedia.length);
    const chosen = files.slice(0, remainingSlots);
    if (chosen.length === 0) return;

    try {
      const compressed = await Promise.all(chosen.map((f) => compressChatImage(f)));
      setPendingMedia((prev) => [...prev, ...compressed].slice(0, MAX_MEDIA_PER_MSG));
    } catch {
      // Ignore failed file reads
    }
  };

  const handleStartEdit = (msg: ChatMessage) => {
    if (!canModifyWithin10Mins(msg)) return;
    setConfirmRecallId(null);
    setPendingMedia([]);
    setEditingMessageId(msg.id);
    setDraftText(msg.message === '[Media]' ? '' : msg.message);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setDraftText('');
  };

  const handleSubmitComposer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeerId || isSending) return;

    if (editingMessageId) {
      const target = activeConversationMessages.find((m) => m.id === editingMessageId);
      const trimmed = draftText.trim();
      if (!target || !canModifyWithin10Mins(target)) {
        setEditingMessageId(null);
        setDraftText('');
        return;
      }
      const nextText = trimmed || (target.mediaUrls && target.mediaUrls.length > 0 ? '[Media]' : '');
      if (!nextText) return;

      setIsSending(true);
      try {
        await onEditMessage(editingMessageId, nextText);
        setEditingMessageId(null);
        setDraftText('');
      } finally {
        setIsSending(false);
      }
      return;
    }

    const trimmed = draftText.trim();
    if (!trimmed && pendingMedia.length === 0) return;

    const mediaToSend = [...pendingMedia];
    const messageType: ChatMessageType = mediaToSend.length > 0 ? 'media' : 'text';
    const messageBody = trimmed || '[Media]';

    setDraftText('');
    setPendingMedia([]);
    setIsSending(true);
    try {
      await onSendMessage(selectedPeerId, messageBody, messageType, mediaToSend);
    } finally {
      setIsSending(false);
    }
  };

  const handleSendPing = async () => {
    if (!selectedPeerId || pingCooldown) return;
    setPingCooldown(true);
    try {
      await onSendMessage(selectedPeerId, 'PING!!!', 'ping');
    } finally {
      setTimeout(() => setPingCooldown(false), 1200);
    }
  };

  const formatLastMessagePreview = (lastMessage: ChatMessage) => {
    if (lastMessage.isDeleted) return 'Pesan telah ditarik';
    const prefix = lastMessage.senderId === currentUser?.id ? 'Anda: ' : '';
    if (lastMessage.mediaUrls && lastMessage.mediaUrls.length > 0) {
      const caption = lastMessage.message && lastMessage.message !== '[Media]' ? ` ${lastMessage.message}` : '';
      return `${prefix}[Foto]${caption}`;
    }
    return `${prefix}${lastMessage.message}`;
  };

  if (!currentUser) {
    return (
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-8 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto border border-blue-200/80 dark:border-blue-800/60">
          <MessageCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Obrolan Antar Anggota Terdaftar
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Silakan login dengan akun terdaftar Anda untuk melihat rekan tim yang sedang online dan saling chat.
        </p>
        {onOpenAuth && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Login Sekarang</span>
          </button>
        )}
      </div>
    );
  }

  const totalOnlinePeers = peersList.filter((p) => p.isOnline).length;

  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200/80 dark:border-slate-800/80 shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-145px)] min-h-[500px]">
        {/* Left Pane: Registered Users List */}
        <div
          className={`md:col-span-4 lg:col-span-4 border-r border-slate-200/80 dark:border-slate-800/80 flex flex-col min-h-0 ${
            selectedPeerId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Header */}
          <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Obrolan
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>{totalOnlinePeers} Online</span>
                  <span>&bull;</span>
                  <span>{peersList.length} Anggota</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onRefreshUsers}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
              title="Muat ulang daftar anggota & pesan"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Search */}
          <div className="p-3 border-b border-slate-100 dark:border-slate-800/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama anggota..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>

          {/* Peers List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
            {peersList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <Users className="w-7 h-7 mx-auto text-slate-400" />
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  Belum ada anggota terdaftar lainnya.
                </p>
                <p className="text-[11px] leading-relaxed">
                  Pengguna lain yang sudah daftar dan login akan otomatis muncul di daftar ini beserta status online-nya.
                </p>
              </div>
            ) : (
              peersList.map((peer) => {
                const isSelected = peer.id === selectedPeerId;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => onSelectPeer(peer.id)}
                    className={`w-full p-3 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/90 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                        {getInitials(peer.fullName)}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white dark:ring-[#0F172A] ${
                          peer.isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                        title={peer.isOnline ? 'Online' : 'Offline'}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {peer.fullName}
                        </span>
                        {peer.lastMessage && (
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {formatChatTimeWIB(peer.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span
                          className={`text-[11px] truncate ${
                            peer.lastMessage?.isDeleted
                              ? 'italic text-slate-400 dark:text-slate-500'
                              : peer.lastMessage?.messageType === 'ping'
                              ? 'font-extrabold text-rose-600 dark:text-rose-400'
                              : peer.unreadCount > 0
                              ? 'font-bold text-slate-800 dark:text-slate-200'
                              : peer.isOnline
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {peer.lastMessage
                            ? formatLastMessagePreview(peer.lastMessage)
                            : peer.isOnline
                            ? 'Sedang Online'
                            : 'Offline'}
                        </span>

                        {peer.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 min-w-[20px] text-center rounded-lg bg-blue-600 text-white text-[10px] font-bold shrink-0">
                            {peer.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Active Chat Room */}
        <div
          className={`md:col-span-8 lg:col-span-8 flex flex-col min-h-0 bg-slate-50/50 dark:bg-[#0B1120]/50 ${
            !selectedPeerId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {selectedPeer ? (
            <>
              {/* Chat Header */}
              <div className="p-3.5 bg-white dark:bg-[#0F172A] border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectPeer(null)}
                    className="md:hidden p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <div className="relative shrink-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                      {getInitials(selectedPeer.fullName)}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#0F172A] ${
                        selectedPeer.isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {selectedPeer.fullName}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      {selectedPeer.isOnline ? (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Online
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">Offline</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick BBM-Style PING! Button (Top Header) */}
                <button
                  type="button"
                  onClick={handleSendPing}
                  disabled={pingCooldown}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-extrabold text-xs tracking-wider flex items-center gap-1.5 shadow-xs shadow-rose-600/20 cursor-pointer transition-all shrink-0"
                  title="Kirim panggilan cepat PING! seperti BBM"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span>PING!</span>
                </button>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {activeConversationMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 space-y-2">
                    <MessageCircle className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300">
                      Belum ada percakapan dengan {selectedPeer.fullName}
                    </p>
                    <p className="text-[11px]">
                      Kirim pesan teks atau media untuk mulai mengobrol.
                    </p>
                  </div>
                ) : (
                  activeConversationMessages.map((msg) => {
                    const isMe = msg.senderId === currentUser.id;
                    const isPing = msg.messageType === 'ping' && !msg.isDeleted;
                    const isModifiable = canModifyWithin10Mins(msg);
                    const hasMedia =
                      !msg.isDeleted && Array.isArray(msg.mediaUrls) && msg.mediaUrls.length > 0;
                    const hasCaption =
                      !msg.isDeleted && msg.message && msg.message !== '[Media]';

                    return (
                      <div
                        key={msg.id}
                        className={`group flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div className={`flex items-end gap-1.5 max-w-[85%] sm:max-w-[74%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                          <div
                            className={`px-3.5 py-2 rounded-2xl text-xs shadow-2xs ${
                              msg.isDeleted
                                ? isMe
                                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300/70 dark:border-slate-700 rounded-br-sm'
                                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-bl-sm'
                                : isPing
                                ? isMe
                                  ? 'bg-rose-600 text-white border border-rose-500 rounded-br-sm'
                                  : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-200 border border-rose-300 dark:border-rose-700 rounded-bl-sm'
                                : isMe
                                ? 'bg-blue-600 text-white rounded-br-sm'
                                : 'bg-white dark:bg-[#0F172A] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-bl-sm'
                            }`}
                          >
                            {msg.isDeleted ? (
                              <div className="flex items-center gap-1.5 italic font-medium text-[11px]">
                                <Ban className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                <span>Pesan telah ditarik</span>
                              </div>
                            ) : isPing ? (
                              <div className="flex items-center gap-1.5 font-extrabold tracking-wider text-sm">
                                <BellRing className="w-4 h-4 shrink-0" />
                                <span>PING!!!</span>
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                {hasMedia && (
                                  <div
                                    className={`grid gap-1.5 ${
                                      msg.mediaUrls!.length === 1
                                        ? 'grid-cols-1'
                                        : msg.mediaUrls!.length === 2
                                        ? 'grid-cols-2'
                                        : 'grid-cols-3'
                                    }`}
                                  >
                                    {msg.mediaUrls!.map((imgSrc, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setLightboxImage(imgSrc)}
                                        className="block rounded-xl overflow-hidden border border-black/10 dark:border-white/15 cursor-pointer hover:opacity-90 transition-opacity"
                                        title="Klik untuk memperbesar gambar"
                                      >
                                        <img
                                          src={imgSrc}
                                          alt="Media obrolan"
                                          className="w-full max-h-52 object-cover"
                                        />
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {hasCaption && (
                                  <p className="whitespace-pre-wrap break-words leading-relaxed font-medium">
                                    {msg.message}
                                  </p>
                                )}
                              </div>
                            )}

                            <div
                              className={`flex items-center justify-end gap-1.5 mt-1 text-[10px] ${
                                msg.isDeleted
                                  ? 'text-slate-400 dark:text-slate-500'
                                  : isPing
                                  ? isMe
                                    ? 'text-rose-100'
                                    : 'text-rose-500 dark:text-rose-300'
                                  : isMe
                                  ? 'text-blue-100'
                                  : 'text-slate-400'
                              }`}
                            >
                              {msg.isEdited && !msg.isDeleted && (
                                <span className="italic opacity-85">diedit</span>
                              )}
                              <span className="font-mono">{formatChatTimeWIB(msg.createdAt)}</span>
                              {isMe && !msg.isDeleted && (
                                <span
                                  className="inline-flex items-center gap-0.5 font-semibold"
                                  title={msg.isRead ? 'Pesan sudah dibaca' : 'Pesan terkirim'}
                                >
                                  {msg.isRead ? (
                                    <>
                                      <CheckCheck
                                        className={`w-3.5 h-3.5 ${
                                          isPing ? 'text-white' : 'text-cyan-200'
                                        }`}
                                      />
                                      <span>Dibaca</span>
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-3 h-3 opacity-80" />
                                      <span>Terkirim</span>
                                    </>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Edit & Recall ("Tarik") Controls within 10 minutes */}
                          {isModifiable && (
                            <div className="flex items-center gap-1 shrink-0 pb-1">
                              {confirmRecallId === msg.id ? (
                                <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-lg px-1.5 py-0.5 shadow-xs text-[10px] font-bold">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setConfirmRecallId(null);
                                      if (editingMessageId === msg.id) handleCancelEdit();
                                      await onRecallMessage(msg.id);
                                    }}
                                    className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                  >
                                    Tarik
                                  </button>
                                  <span className="text-slate-300">|</span>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRecallId(null)}
                                    className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEdit(msg)}
                                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 shadow-2xs cursor-pointer"
                                    title="Edit pesan (sebelum 10 menit)"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRecallId(msg.id)}
                                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 shadow-2xs cursor-pointer"
                                    title="Tarik pesan (sebelum 10 menit)"
                                  >
                                    <Undo2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Editing Banner / Pending Media Preview Strip */}
              {editingMessageId && (
                <div className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/50 border-t border-blue-200/80 dark:border-blue-800/70 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-semibold">
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span>Mengedit pesan...</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="p-1 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-300 cursor-pointer"
                    title="Batal edit"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {pendingMedia.length > 0 && !editingMessageId && (
                <div className="px-3.5 py-2.5 bg-white dark:bg-[#0F172A] border-t border-slate-200/80 dark:border-slate-800/80 flex items-center gap-2.5 overflow-x-auto">
                  {pendingMedia.map((src, idx) => (
                    <div key={idx} className="relative shrink-0">
                      <img
                        src={src}
                        alt={`Preview ${idx + 1}`}
                        className="w-14 h-14 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPendingMedia((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xs cursor-pointer"
                        title="Hapus media"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                    {pendingMedia.length}/{MAX_MEDIA_PER_MSG} Media siap dikirim
                  </span>
                </div>
              )}

              {/* Message Composer (Bottom-left Upload Media replaces PING!) */}
              <form
                onSubmit={handleSubmitComposer}
                className="p-3 bg-white dark:bg-[#0F172A] border-t border-slate-200/80 dark:border-slate-800/80 flex items-center gap-2"
              >
                <input
                  ref={mediaInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleMediaSelect}
                  className="hidden"
                />

                {!editingMessageId && (
                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    disabled={pendingMedia.length >= MAX_MEDIA_PER_MSG}
                    className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 disabled:opacity-50"
                    title="Upload Media Gambar (maks. 3 foto)"
                  >
                    <ImagePlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="hidden sm:inline">Media</span>
                  </button>
                )}

                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={
                    editingMessageId
                      ? 'Ketik perubahan pesan...'
                      : `Kirim pesan ke ${selectedPeer.fullName}...`
                  }
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-hidden focus:border-blue-500"
                />

                <button
                  type="submit"
                  disabled={
                    isSending ||
                    (editingMessageId
                      ? !draftText.trim()
                      : !draftText.trim() && pendingMedia.length === 0)
                  }
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {editingMessageId ? 'Simpan' : 'Kirim'}
                  </span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400 space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/70 dark:border-blue-800/60">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Pilih Anggota untuk Mulai Obrolan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Pilih anggota terdaftar di daftar sebelah kiri. Anggota yang sedang membuka aplikasi ditandai titik hijau Online.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Media Lightbox Preview Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full max-h-[88vh] flex items-center justify-center"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute -top-3 -right-3 p-2 rounded-full bg-white text-slate-900 shadow-lg hover:bg-slate-100 cursor-pointer"
              title="Tutup pratinjau"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxImage}
              alt="Preview media obrolan"
              className="max-h-[84vh] max-w-full rounded-2xl shadow-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
