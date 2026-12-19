import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Send, Wifi, WifiOff } from 'lucide-react';
import Navbar from '../components/Navbar';
import api from '../utils/api';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../context/SocketContext';
import { formatRelativeDate } from '../utils/listings';

export default function MessagesPage() {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(searchParams.get('conversation') || null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [typingUser, setTypingUser] = useState(false);
  const [onlineMap, setOnlineMap] = useState({});
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  const loadConversations = async () => {
    try {
      const { data } = await api.get('/messages/conversations');
      setConversations(data || []);
      if (!activeId && data?.length > 0) {
        setActiveId(data[0]._id);
      }
      if (socket && data?.length > 0) {
        const peerIds = data.map((c) =>
          c.tenantId?._id === user?.id ? c.landlordId?._id : c.tenantId?._id
        ).filter(Boolean);
        socket.emit('presence:check', peerIds, (res) => {
          if (res) setOnlineMap(res);
        });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [user?.id]);

  // Load selected conversation messages & join Socket.IO room
  useEffect(() => {
    if (!activeId) return;
    setSearchParams({ conversation: activeId });

    api
      .get(`/messages/conversations/${activeId}/messages`)
      .then(({ data }) => {
        setMessages(data.messages || []);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      })
      .catch(() => {});

    if (socket) {
      socket.emit('conversation:join', activeId);
      socket.emit('message:read', { conversationId: activeId });
      return () => {
        socket.emit('conversation:leave', activeId);
      };
    }
  }, [activeId, socket]);

  // Real-time listeners
  useEffect(() => {
    if (!socket) return;

    const onNewMessage = (msg) => {
      if (msg.conversationId === activeId) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      }
      setConversations((prev) =>
        prev
          .map((c) =>
            c._id === msg.conversationId
              ? { ...c, lastMessage: msg.body, lastMessageAt: msg.createdAt }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt))
      );
    };

    const onTyping = ({ conversationId, userId, typing }) => {
      if (conversationId === activeId && userId !== user?.id) {
        setTypingUser(typing);
      }
    };

    const onPresence = ({ userId, online }) => {
      setOnlineMap((prev) => ({ ...prev, [userId]: online }));
    };

    socket.on('message:new', onNewMessage);
    socket.on('typing:update', onTyping);
    socket.on('presence:update', onPresence);

    return () => {
      socket.off('message:new', onNewMessage);
      socket.off('typing:update', onTyping);
      socket.off('presence:update', onPresence);
    };
  }, [socket, activeId, user?.id]);

  const handleTyping = (val) => {
    setDraft(val);
    if (!socket || !activeId) return;
    socket.emit('typing:start', { conversationId: activeId });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId: activeId });
    }, 1200);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeId) return;
    setDraft('');

    // Use Socket.IO when connected; fallback cleanly to REST
    if (socket && connected) {
      socket.emit('message:send', { conversationId: activeId, body: text }, (res) => {
        if (!res?.ok) {
          api.post(`/messages/conversations/${activeId}/messages`, { body: text }).then(({ data }) => {
            setMessages((prev) => [...prev, data]);
          });
        }
      });
    } else {
      try {
        const { data } = await api.post(`/messages/conversations/${activeId}/messages`, { body: text });
        setMessages((prev) => [...prev, data]);
      } catch {
        setDraft(text);
      }
    }
  };

  const activeConv = conversations.find((c) => c._id === activeId);
  const getPeer = (c) => (c?.tenantId?._id === user?.id ? c?.landlordId : c?.tenantId);

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Messages</h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              connected
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'Live' : 'REST sync'}
          </span>
        </div>

        <div className="surface-card grid h-[calc(100vh-190px)] min-h-[480px] overflow-hidden md:grid-cols-12">
          {/* Inbox list */}
          <aside className="overflow-y-auto border-b border-slate-200 md:col-span-4 md:border-b-0 md:border-r">
            {loading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16" />)}
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <MessageSquare className="h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-700">No conversations yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Open any native listing to start chatting with the landlord.
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const peer = getPeer(conv);
                const isOnline = Boolean(onlineMap[peer?._id]);
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => setActiveId(conv._id)}
                    className={`w-full border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 ${
                      conv._id === activeId ? 'bg-brand-50/70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <span
                          className={`h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-300'}`}
                        />
                        {peer?.name || 'User'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeDate(conv.lastMessageAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-brand-700">
                      {conv.listingId?.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {conv.lastMessage || 'No messages yet'}
                    </p>
                  </button>
                );
              })
            )}
          </aside>

          {/* Chat panel */}
          <section className="flex flex-col md:col-span-8">
            {activeConv ? (
              <>
                <div className="border-b border-slate-200 bg-white px-5 py-3.5">
                  <p className="text-sm font-bold text-slate-900">
                    {getPeer(activeConv)?.name || 'Conversation'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {activeConv.listingId?.title} · {activeConv.listingId?.locality},{' '}
                    {activeConv.listingId?.city}
                  </p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-5">
                  {messages.map((m) => {
                    const senderId = m.senderId?._id || m.senderId;
                    const mine = senderId === user?.id;
                    return (
                      <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            mine
                              ? 'bg-brand-700 text-white'
                              : 'border border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.body}</p>
                          <p
                            className={`mt-1 text-[10px] ${
                              mine ? 'text-brand-100' : 'text-slate-400'
                            }`}
                          >
                            {formatRelativeDate(m.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {typingUser && (
                    <p className="text-xs italic text-slate-500">Typing...</p>
                  )}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => handleTyping(e.target.value)}
                    placeholder="Type a message..."
                    maxLength={2000}
                    className="input-field py-2.5"
                  />
                  <button type="submit" disabled={!draft.trim()} className="btn-primary px-4">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">
                Select a conversation to start messaging.
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
