import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { connect, sendPrivateMessage, disconnect } from '../services/WebSocketService';
import { searchUsers, getUserProfile, updateProfile } from '../services/UserService';
import { getConversations, getMessages } from '../services/MessageService';

export default function ChatPage() {
  const { user, token, profile, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  // ─── Connection ────────────────────────────────────────
  const [connected, setConnected] = useState(false);
  const [connError, setConnError] = useState('');

  // ─── Conversations from API ────────────────────────────
  // ConversationSummaryDto[]: { username, displayName, profilePictureUrl, lastMessage, lastMessageTime, online }
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);

  // ─── Messages for active chat ──────────────────────────
  // MessageDto[]: { senderUsername, recipientUsername, message, timestamp, chatType }
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // ─── Search ────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // ─── Input ─────────────────────────────────────────────
  const [inputMsg, setInputMsg] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const searchTimerRef = useRef(null);

  // ─── Profile Panel (self) ──────────────────────────────
  const [showProfile, setShowProfile] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ displayName: '', bio: '', profilePictureUrl: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  // ─── Contact Profile (other user) ──────────────────────
  const [contactProfile, setContactProfile] = useState(null);
  const [showContactProfile, setShowContactProfile] = useState(false);
  const [contactProfileLoading, setContactProfileLoading] = useState(false);

  // ─── LOAD CONVERSATIONS ON MOUNT ───────────────────────
  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (token) loadConversations();
  }, [token, loadConversations]);

  // ─── STOMP CONNECTION ─────────────────────────────────
  useEffect(() => {
    if (!token) return;
    connect(
      token,
      (msg) => {
        // msg = MessageDto { senderUsername, recipientUsername, message, timestamp, chatType }
        // Backend echoes sent messages back — append to current chat if relevant
        setMessages((prev) => {
          const otherUser =
            msg.senderUsername === user?.userName
              ? msg.recipientUsername
              : msg.senderUsername;
          // Only append if this message belongs to the active conversation
          // We use a ref-like approach via functional update
          return prev;
        });

        // We use a separate handler with a ref to activeChat
        handleIncomingMessage(msg);
      },
      () => { setConnected(true); setConnError(''); },
      () => { setConnected(false); },
      (err) => { setConnError(err); setConnected(false); }
    );
    return () => disconnect();
  }, [token]);

  // Use ref for activeChat so WebSocket callback always has latest value
  const activeChatRef = useRef(activeChat);
  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

  const handleIncomingMessage = useCallback((msg) => {
    const otherUser =
      msg.senderUsername === user?.userName
        ? msg.recipientUsername
        : msg.senderUsername;

    // If this message belongs to the active chat, append to messages
    if (activeChatRef.current === otherUser) {
      setMessages((prev) => {
        // Avoid duplicates by checking timestamp + sender + message
        const isDupe = prev.some(
          (m) => m.timestamp === msg.timestamp && m.senderUsername === msg.senderUsername && m.message === msg.message
        );
        if (isDupe) return prev;
        return [...prev, msg];
      });
    }

    // Refresh conversation list to update lastMessage/lastTime/order
    loadConversations();
  }, [user?.userName, loadConversations]);

  // ─── LOAD CHAT HISTORY ON ACTIVE CHAT CHANGE ──────────
  useEffect(() => {
    if (!activeChat) { setMessages([]); return; }
    let cancelled = false;
    setLoadingMessages(true);
    getMessages(activeChat)
      .then((data) => { if (!cancelled) setMessages(data); })
      .catch(() => { if (!cancelled) setMessages([]); })
      .finally(() => { if (!cancelled) setLoadingMessages(false); });
    return () => { cancelled = true; };
  }, [activeChat]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input on chat change
  useEffect(() => {
    if (activeChat && connected) inputRef.current?.focus();
  }, [activeChat, connected]);

  // ─── SEARCH (debounced) ────────────────────────────────
  const handleSearchChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!q.trim()) { setSearchResults([]); setSearching(false); return; }
    setSearching(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const results = await searchUsers(q.trim());
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      }
    }, 300);
  };

  const selectSearchResult = (username) => {
    setActiveChat(username);
    setSearchQuery('');
    setSearchResults([]);
    setSearching(false);
    setShowContactProfile(false);
  };

  const selectConversation = (username) => {
    setActiveChat(username);
    setShowContactProfile(false);
  };

  // ─── SEND MESSAGE ──────────────────────────────────────
  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = inputMsg.trim();
    if (!trimmed || !connected || !activeChat) return;
    sendPrivateMessage(activeChat, trimmed);
    setInputMsg('');
    inputRef.current?.focus();
    // Do NOT manually add the message — wait for the WebSocket echo from backend
  };

  // ─── SELF PROFILE ─────────────────────────────────────
  const openProfile = () => {
    setShowProfile(true);
    setEditingProfile(false);
    setProfileError('');
    if (profile) {
      setProfileForm({
        displayName: profile.displayName || '',
        bio: profile.bio || '',
        profilePictureUrl: profile.profilePictureUrl || '',
      });
    }
  };

  const startEditing = () => {
    setEditingProfile(true);
    setProfileError('');
    if (profile) {
      setProfileForm({
        displayName: profile.displayName || '',
        bio: profile.bio || '',
        profilePictureUrl: profile.profilePictureUrl || '',
      });
    }
  };

  const saveProfile = async () => {
    if (!profileForm.displayName.trim()) {
      setProfileError('Display name is required');
      return;
    }
    setProfileSaving(true);
    setProfileError('');
    try {
      const data = await updateProfile({
        displayName: profileForm.displayName.trim(),
        bio: profileForm.bio.trim(),
        profilePictureUrl: profileForm.profilePictureUrl.trim(),
      });
      refreshProfile(data);
      setEditingProfile(false);
    } catch {
      setProfileError('Failed to update profile');
    } finally {
      setProfileSaving(false);
    }
  };

  // ─── CONTACT PROFILE ──────────────────────────────────
  const openContactProfile = async (username) => {
    setShowContactProfile(true);
    setContactProfileLoading(true);
    try {
      const data = await getUserProfile(username);
      setContactProfile(data || { username });
    } catch {
      setContactProfile({ username });
    } finally {
      setContactProfileLoading(false);
    }
  };

  // ─── LOGOUT ────────────────────────────────────────────
  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };

  // ─── HELPERS ───────────────────────────────────────────
  const getInitial = (name) => name ? name[0].toUpperCase() : '?';
  const getDisplayName = () => profile?.displayName || user?.userName || 'You';

  // Render avatar with profile picture or initial
  const renderAvatar = (picUrl, name, sizeClass = '') => {
    if (picUrl) {
      return <div className={`wa-avatar ${sizeClass}`}><img src={picUrl} alt={name} /></div>;
    }
    return <div className={`wa-avatar ${sizeClass}`}>{getInitial(name)}</div>;
  };

  // Find conversation data for a username
  const getConvData = (username) => conversations.find((c) => c.username === username);

  return (
    <div className={`wa-app ${activeChat ? 'wa-app--chat-active' : ''}`}>
      {/* ─── SELF PROFILE PANEL (slides over sidebar) ─── */}
      {showProfile && (
        <aside className="wa-profile-panel">
          <div className="wa-profile-panel__header">
            <button className="wa-icon-btn" onClick={() => setShowProfile(false)}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
              </svg>
            </button>
            <span>Profile</span>
          </div>
          <div className="wa-profile-panel__body">
            <div className="wa-profile-panel__avatar">
              {profile?.profilePictureUrl
                ? <img src={profile.profilePictureUrl} alt="Profile" />
                : <div className="wa-avatar wa-avatar--large">{getInitial(profile?.displayName || user?.userName)}</div>
              }
            </div>
            {editingProfile ? (
              <div className="wa-profile-panel__form">
                {profileError && <div className="wa-profile-panel__error">{profileError}</div>}
                <div className="wa-profile-field">
                  <label>Display Name</label>
                  <input type="text" maxLength={100} value={profileForm.displayName}
                    onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                    placeholder="Your display name" />
                </div>
                <div className="wa-profile-field">
                  <label>Bio</label>
                  <textarea maxLength={250} rows={3} value={profileForm.bio}
                    onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                    placeholder="About you" />
                </div>
                <div className="wa-profile-field">
                  <label>Profile Picture URL</label>
                  <input type="text" value={profileForm.profilePictureUrl}
                    onChange={(e) => setProfileForm({ ...profileForm, profilePictureUrl: e.target.value })}
                    placeholder="https://..." />
                </div>
                <div className="wa-profile-panel__actions">
                  <button className="wa-btn wa-btn--outline" onClick={() => setEditingProfile(false)}>Cancel</button>
                  <button className="wa-btn wa-btn--primary" onClick={saveProfile} disabled={profileSaving}>
                    {profileSaving ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="wa-profile-panel__info">
                <div className="wa-profile-info-row">
                  <span className="wa-profile-info-label">Display Name</span>
                  <span className="wa-profile-info-value">{profile?.displayName || '—'}</span>
                </div>
                <div className="wa-profile-info-row">
                  <span className="wa-profile-info-label">Username</span>
                  <span className="wa-profile-info-value">@{profile?.username || user?.userName}</span>
                </div>
                <div className="wa-profile-info-row">
                  <span className="wa-profile-info-label">Email</span>
                  <span className="wa-profile-info-value">{profile?.email || user?.email}</span>
                </div>
                <div className="wa-profile-info-row">
                  <span className="wa-profile-info-label">Bio</span>
                  <span className="wa-profile-info-value">{profile?.bio || '—'}</span>
                </div>
                {profile?.createdAt && (
                  <div className="wa-profile-info-row">
                    <span className="wa-profile-info-label">Joined</span>
                    <span className="wa-profile-info-value">{new Date(profile.createdAt).toLocaleDateString()}</span>
                  </div>
                )}
                <button className="wa-btn wa-btn--primary wa-btn--full" onClick={startEditing}>Edit Profile</button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* ─── SIDEBAR ──────────────────────────────── */}
      <aside className={`wa-sidebar ${showProfile ? 'wa-sidebar--hidden' : ''}`}>
        {/* Header */}
        <div className="wa-sidebar__header">
          <div className="wa-sidebar__user" onClick={openProfile} style={{ cursor: 'pointer' }}>
            {renderAvatar(profile?.profilePictureUrl, profile?.displayName || user?.userName, 'wa-avatar--self')}
            <span className="wa-sidebar__username">{getDisplayName()}</span>
          </div>
          <button className="wa-icon-btn" onClick={handleLogout} title="Logout">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M16 13v-2H7V8l-5 4 5 4v-3zM20 3H9c-1.1 0-2 .9-2 2v4h2V5h11v14H9v-4H7v4c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/>
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="wa-sidebar__search">
          <div className="wa-search-box">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="#8696a0">
              <path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input type="text" placeholder="Search users…" value={searchQuery} onChange={handleSearchChange} />
          </div>
        </div>

        {/* Search Results */}
        {searching && searchQuery.trim() && (
          <div className="wa-sidebar__list">
            {searchResults.length === 0 ? (
              <div className="wa-sidebar__empty">No users found</div>
            ) : (
              searchResults.map((u) => (
                <div key={u.username} className="wa-contact" onClick={() => selectSearchResult(u.username)}>
                  <div className="wa-avatar">{getInitial(u.username)}</div>
                  <div className="wa-contact__info">
                    <div className="wa-contact__row">
                      <span className="wa-contact__name">{u.username}</span>
                      <span className={`wa-online-dot ${u.online ? 'wa-online-dot--on' : ''}`} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Conversation List from API */}
        {!searching && (
          <div className="wa-sidebar__list">
            {conversations.length === 0 ? (
              <div className="wa-sidebar__empty">Search for users to start chatting</div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.username}
                  className={`wa-contact ${activeChat === conv.username ? 'wa-contact--active' : ''}`}
                  onClick={() => selectConversation(conv.username)}
                >
                  <div className="wa-avatar-wrap">
                    {renderAvatar(conv.profilePictureUrl, conv.displayName || conv.username)}
                    {conv.online && <span className="wa-online-badge" />}
                  </div>
                  <div className="wa-contact__info">
                    <div className="wa-contact__row">
                      <span className="wa-contact__name">{conv.displayName || conv.username}</span>
                      {conv.lastMessageTime && <span className="wa-contact__time">{conv.lastMessageTime}</span>}
                    </div>
                    {conv.lastMessage && <p className="wa-contact__preview">{conv.lastMessage}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </aside>

      {/* ─── CHAT PANEL ───────────────────────────── */}
      <main className="wa-chat">
        {!activeChat ? (
          <div className="wa-chat__empty">
            <svg viewBox="0 0 303 172" width="250" fill="none" opacity="0.3">
              <circle cx="151.5" cy="76" r="60" fill="#2a3942"/>
              <path fill="#8696a0" d="M151.5 40c-19.9 0-36 16.1-36 36s16.1 36 36 36 36-16.1 36-36-16.1-36-36-36zm0 64c-15.5 0-28-12.5-28-28s12.5-28 28-28 28 12.5 28 28-12.5 28-28 28z"/>
            </svg>
            <h2>ChatPulse Web</h2>
            <p>Search for a user and start a private conversation</p>
            {connError && <p className="wa-chat__conn-err">{connError}</p>}
            {!connected && !connError && <p className="wa-chat__conn-status">Connecting…</p>}
          </div>
        ) : (
          <>
            {/* Chat Header — click to view contact profile */}
            <div className="wa-chat__header">
              <button className="wa-icon-btn wa-back-btn" onClick={(e) => { e.stopPropagation(); setActiveChat(null); setShowContactProfile(false); }}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                  <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
                </svg>
              </button>
              <div className="wa-chat__header-clickable" onClick={() => openContactProfile(activeChat)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                {(() => {
                  const conv = getConvData(activeChat);
                  return renderAvatar(conv?.profilePictureUrl, conv?.displayName || activeChat);
                })()}
                <div className="wa-chat__header-info">
                  <span className="wa-chat__header-name">
                    {getConvData(activeChat)?.displayName || activeChat}
                  </span>
                  <span className="wa-chat__header-status">
                    {getConvData(activeChat)?.online ? 'online' : connected ? 'offline' : 'connecting…'}
                  </span>
                </div>
              </div>
            </div>

            {connError && <div className="wa-chat__error-bar">{connError}</div>}

            {/* Messages */}
            <div className="wa-chat__messages">
              {loadingMessages ? (
                <div className="wa-chat__no-msg"><p>Loading messages…</p></div>
              ) : messages.length === 0 ? (
                <div className="wa-chat__no-msg"><p>No messages yet. Say hello! 👋</p></div>
              ) : (
                messages.map((msg, i) => {
                  const isSelf = msg.senderUsername === user?.userName;
                  return (
                    <div key={i} className={`wa-msg ${isSelf ? 'wa-msg--out' : 'wa-msg--in'}`}>
                      <div className="wa-msg__bubble">
                        <span className="wa-msg__text">{msg.message}</span>
                        <span className="wa-msg__time">{msg.timestamp || ''}</span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="wa-chat__footer">
              <form className="wa-chat__input-row" onSubmit={handleSend}>
                <input ref={inputRef} type="text"
                  placeholder={connected ? 'Type a message' : 'Connecting…'}
                  value={inputMsg} onChange={(e) => setInputMsg(e.target.value)}
                  disabled={!connected} autoComplete="off" maxLength={2000} />
                <button type="submit" disabled={!connected || !inputMsg.trim()} title="Send" className="wa-send-btn">
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                    <path d="M1.1 21.757l22.7-9.73L1.1 2.3l.01 7.57 16.19 2.16L1.11 14.19z"/>
                  </svg>
                </button>
              </form>
            </div>
          </>
        )}
      </main>

      {/* ─── CONTACT PROFILE PANEL (right side) ──── */}
      {showContactProfile && (
        <aside className="wa-contact-panel">
          <div className="wa-profile-panel__header">
            <button className="wa-icon-btn" onClick={() => setShowContactProfile(false)}>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
              </svg>
            </button>
            <span>Contact Info</span>
          </div>
          <div className="wa-profile-panel__body">
            {contactProfileLoading ? (
              <div className="wa-sidebar__empty">Loading…</div>
            ) : contactProfile ? (
              <>
                <div className="wa-profile-panel__avatar">
                  {contactProfile.profilePictureUrl
                    ? <img src={contactProfile.profilePictureUrl} alt={contactProfile.username} />
                    : <div className="wa-avatar wa-avatar--large">{getInitial(contactProfile.displayName || contactProfile.username)}</div>
                  }
                </div>
                <div className="wa-profile-panel__info">
                  <div className="wa-profile-info-row">
                    <span className="wa-profile-info-label">Display Name</span>
                    <span className="wa-profile-info-value">{contactProfile.displayName || '—'}</span>
                  </div>
                  <div className="wa-profile-info-row">
                    <span className="wa-profile-info-label">Username</span>
                    <span className="wa-profile-info-value">@{contactProfile.username}</span>
                  </div>
                  <div className="wa-profile-info-row">
                    <span className="wa-profile-info-label">Email</span>
                    <span className="wa-profile-info-value">{contactProfile.email || '—'}</span>
                  </div>
                  <div className="wa-profile-info-row">
                    <span className="wa-profile-info-label">Bio</span>
                    <span className="wa-profile-info-value">{contactProfile.bio || '—'}</span>
                  </div>
                  <div className="wa-profile-info-row">
                    <span className="wa-profile-info-label">Joined</span>
                    <span className="wa-profile-info-value">
                      {contactProfile.createdAt ? new Date(contactProfile.createdAt).toLocaleDateString() : '—'}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="wa-sidebar__empty">User not found</div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
