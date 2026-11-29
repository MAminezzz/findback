import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Ban,
  CheckCircle2,
  Flag,
  MessageSquare,
  MoreVertical,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { SignInGate } from '../components/ui';
import { toFriendlyError } from '../lib/errors';
import {
  blockChat,
  createReport,
  listMyChats,
  markItemReturnedAndCloseChat,
  sendChatMessage,
  subscribeToChatMessages,
} from '../lib/firestore';
import {
  checkMessageForScamOnDevice,
  STATIC_CHAT_SAFETY_TIPS,
  type ScamCheckResult,
} from '../lib/aiTasks';
import { InferenceBadge } from '../components/InferenceBadge';
import type { Chat, ChatMessage } from '../types/models';

export function ChatsPage() {
  const { user, signInWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedChatId = searchParams.get('chatId') ?? '';

  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState(preselectedChatId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loadingChats, setLoadingChats] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [scamLoading, setScamLoading] = useState(false);
  const [scamResult, setScamResult] = useState<ScamCheckResult | null>(null);
  const [scamError, setScamError] = useState<string | null>(null);

  const [actionsOpen, setActionsOpen] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    void listMyChats(user.uid)
      .then((list) => {
        if (!active) return;
        setChats(list);
        if (!preselectedChatId && list.length > 0) {
          setActiveChatId(list[0].id);
        }
        setLoadingChats(false);
      })
      .catch((err) => {
        if (active) {
          setError(toFriendlyError(err, 'Could not load your chats right now.'));
          setLoadingChats(false);
        }
      });
    return () => {
      active = false;
    };
  }, [user, preselectedChatId]);

  useEffect(() => {
    if (!user || !activeChatId) return;
    const unsub = subscribeToChatMessages(
      activeChatId,
      (msgs) => {
        setMessages(msgs);
      },
      (err) => setError(toFriendlyError(err, 'Could not refresh chat messages.')),
    );
    return unsub;
  }, [user, activeChatId]);

  if (!user) {
    return (
      <SignInGate
        title="Sign in to continue"
        description="Sign in with Google to open your chats after a claim is approved."
        onSignIn={() => void signInWithGoogle()}
      />
    );
  }

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeChat || activeChat.status !== 'open') return;
    const text = messageInput.trim();
    if (!text) return;
    setError(null);
    setSending(true);
    try {
      await sendChatMessage(activeChat.id, user.uid, text);
      setMessageInput('');
    } catch (err) {
      setError(toFriendlyError(err, 'Could not send your message.'));
    } finally {
      setSending(false);
    }
  };

  const handleScanScamOnDevice = async () => {
    const incomingText = messages
      .filter((m) => m.senderUid !== user.uid)
      .slice(-5)
      .map((m) => m.text)
      .join('\n');
    const targetText = incomingText || messageInput.trim();
    if (!targetText) {
      setScamError('No incoming or draft message text to check yet.');
      return;
    }
    setScamLoading(true);
    setScamError(null);
    setScamResult(null);
    try {
      const result = await checkMessageForScamOnDevice(targetText);
      setScamResult(result);
    } catch (err) {
      setScamError(
        toFriendlyError(
          err,
          'Automatic scam check is not available in this browser. Follow the safety tips above.',
        ),
      );
    } finally {
      setScamLoading(false);
    }
  };

  const handleBlockChat = async () => {
    if (!activeChat) return;
    setError(null);
    setActionsOpen(false);
    try {
      await blockChat(activeChat.id, user.uid);
      setChats((prev) =>
        prev.map((c) =>
          c.id === activeChat.id
            ? { ...c, status: 'blocked', blockedBy: user.uid }
            : c,
        ),
      );
      setNotice('Chat blocked. Neither person can send new messages.');
    } catch (err) {
      setError(toFriendlyError(err, 'Could not block this chat.'));
    }
  };

  const handleMarkReturned = async () => {
    if (!activeChat) return;
    setError(null);
    setActionsOpen(false);
    try {
      await markItemReturnedAndCloseChat(activeChat);
      setChats((prev) =>
        prev.map((c) =>
          c.id === activeChat.id ? { ...c, status: 'closed' } : c,
        ),
      );
      setNotice('Item marked as returned and chat closed.');
    } catch (err) {
      setError(toFriendlyError(err, 'Could not mark item as returned.'));
    }
  };

  const handleReportChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeChat) return;
    setError(null);
    try {
      await createReport({
        reporterUid: user.uid,
        targetType: 'chat',
        targetId: activeChat.id,
        reason: reportReason,
      });
      setShowReport(false);
      setReportReason('');
      setNotice('Report sent.');
    } catch (err) {
      setError(toFriendlyError(err, 'Could not send report.'));
    }
  };

  return (
    <div className="stack">
      <div className="row">
        <span className="icon-medallion">
          <MessageSquare size={20} aria-hidden="true" />
        </span>
        <div>
          <h1 style={{ margin: 0 }}>Chats</h1>
          <p className="muted" style={{ margin: 0 }}>
            Private messaging between the finder and the approved claimant.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}
      {loadingChats && <div className="card muted">Loading chats...</div>}

      {!loadingChats && chats.length === 0 ? (
        <div className="card muted">
          No open chats yet. A chat opens automatically when a finder accepts a
          claim on a found item.
        </div>
      ) : (
        <div className="chat-layout">
          <aside className="card stack" style={{ alignSelf: 'start' }}>
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Conversations</h2>
            {chats.map((chat) => (
              <button
                key={chat.id}
                type="button"
                className={
                  chat.id === activeChatId ? 'btn' : 'btn btn-secondary'
                }
                style={{ justifyContent: 'space-between', textAlign: 'left' }}
                onClick={() => {
                  setActiveChatId(chat.id);
                  setScamResult(null);
                  setScamError(null);
                  setActionsOpen(false);
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {chat.itemTitle}
                </span>
                <span className="badge badge-muted">{chat.status}</span>
              </button>
            ))}
          </aside>

          {activeChat && (
            <section className="card stack">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                    {activeChat.itemTitle}
                  </h2>
                  <span
                    className={
                      activeChat.status === 'open'
                        ? 'badge badge-device'
                        : 'badge badge-danger'
                    }
                  >
                    {activeChat.status.toUpperCase()}
                  </span>
                </div>

                <div className="row" style={{ position: 'relative' }}>
                  {activeChat.status === 'open' &&
                    activeChat.finderUid === user.uid && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => void handleMarkReturned()}
                      >
                        <CheckCircle2 size={15} aria-hidden="true" />
                        Mark Returned
                      </button>
                    )}

                  <button
                    type="button"
                    className="btn btn-secondary"
                    aria-label="Safety actions menu"
                    aria-expanded={actionsOpen}
                    onClick={() => setActionsOpen((o) => !o)}
                  >
                    <MoreVertical size={16} aria-hidden="true" />
                    Safety Menu
                  </button>

                  {actionsOpen && (
                    <div className="user-menu-dropdown" role="menu">
                      {activeChat.status === 'open' && (
                        <button
                          type="button"
                          role="menuitem"
                          className="menu-item menu-item-danger"
                          onClick={() => void handleBlockChat()}
                        >
                          <Ban size={15} aria-hidden="true" />
                          Block Chat
                        </button>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        className="menu-item"
                        onClick={() => {
                          setShowReport((v) => !v);
                          setActionsOpen(false);
                        }}
                      >
                        <Flag size={15} aria-hidden="true" />
                        Report Chat
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {showReport && (
                <form className="alert alert-info stack" onSubmit={(e) => void handleReportChat(e)}>
                  <label htmlFor="chat-report-reason">
                    <strong>Report Chat Reason (5-500 chars)</strong>
                  </label>
                  <textarea
                    id="chat-report-reason"
                    className="textarea"
                    rows={2}
                    required
                    minLength={5}
                    maxLength={500}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                  />
                  <div>
                    <button type="submit" className="btn btn-danger">
                      Submit Report
                    </button>
                  </div>
                </form>
              )}

              <div className="alert alert-warn stack" style={{ gap: '0.45rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div className="row">
                    <ShieldAlert size={16} aria-hidden="true" />
                    <strong>Message safety check</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={scamLoading}
                    onClick={() => void handleScanScamOnDevice()}
                  >
                    {scamLoading ? 'Checking...' : 'Check messages for scams'}
                  </button>
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.88rem' }}>
                  {STATIC_CHAT_SAFETY_TIPS.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>

                {scamResult && (
                  <div
                    className={
                      scamResult.isSuspicious
                        ? 'alert alert-danger stack'
                        : 'alert alert-success stack'
                    }
                    style={{ gap: '0.35rem' }}
                  >
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <span className="row">
                        <ShieldCheck size={16} aria-hidden="true" />
                        <strong>
                          {scamResult.isSuspicious
                            ? 'Warning: Possible scam signal found'
                            : 'No scam signals found'}
                        </strong>
                      </span>
                      <InferenceBadge source={scamResult.inferenceSource} />
                    </div>
                    {scamResult.reasons.length > 0 && (
                      <span>Why: {scamResult.reasons.join('; ')}</span>
                    )}
                    <span>{scamResult.advice}</span>
                  </div>
                )}

                {scamError && (
                  <div className="muted" style={{ fontSize: '0.86rem' }}>
                    {scamError} Your messages stay private on your device for safety checks.
                  </div>
                )}
              </div>

              <div
                className="stack"
                style={{
                  minHeight: '240px',
                  maxHeight: '380px',
                  overflowY: 'auto',
                  padding: '12px',
                  border: '1px solid var(--border)',
                  borderRadius: '14px',
                  background: 'var(--bg)',
                }}
                aria-live="polite"
              >
                {messages.length === 0 ? (
                  <span className="muted">
                    No messages yet. Say hello and suggest a safe public campus
                    meeting spot.
                  </span>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderUid === user.uid;
                    return (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: isMine ? 'flex-end' : 'flex-start',
                          maxWidth: '82%',
                          padding: '10px 14px',
                          borderRadius: isMine
                            ? '16px 16px 4px 16px'
                            : '16px 16px 16px 4px',
                          background: isMine ? 'var(--primary)' : 'var(--surface)',
                          color: isMine ? '#fff' : 'var(--text)',
                          border: isMine ? 'none' : '1px solid var(--border)',
                          boxShadow: 'var(--shadow)',
                        }}
                      >
                        <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                        <div
                          style={{
                            fontSize: '0.72rem',
                            opacity: 0.78,
                            marginTop: '4px',
                          }}
                        >
                          {isMine ? 'You' : 'Campus Member'} &middot;{' '}
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {activeChat.status === 'open' ? (
                <form className="row" onSubmit={(e) => void handleSend(e)}>
                  <input
                    className="input"
                    style={{ flex: '1 1 200px', minWidth: 0 }}
                    aria-label="Chat message"
                    maxLength={1000}
                    placeholder="Suggest a public campus spot and time..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn"
                    disabled={sending || !messageInput.trim()}
                  >
                    <Send size={15} aria-hidden="true" />
                    Send
                  </button>
                </form>
              ) : (
                <div className="alert alert-warn">
                  This chat is <strong>{activeChat.status}</strong>. Sending new
                  messages is disabled.
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
