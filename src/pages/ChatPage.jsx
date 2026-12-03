import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { connect, sendPrivateMessage, disconnect } from '../services/WebSocketService';
import { searchUsers, getUserProfile, updateProfile } from '../services/UserService';
import { getConversations, getMessages } from '../services/MessageService';
import Avatar from '../components/Avatar';
import {
  PulseLogo,
  IconSearch,
  IconSend,
  IconLogout,
  IconArrowLeft,
  IconClose,
  IconEdit,
  IconSun,
  IconMoon,
  IconInfo,
  IconMessageCircle,
  IconUser,
} from '../components/Icons';

export default function ChatPage() {
  const { user, token, profile, logout, refreshProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Connection state
  const [connected, setConnected] = useState(false);
  const [connError, setConnError] = useState('');

  // Conversations & active thread
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);

  // Active thread messages
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // User search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Composer
  const [inputMsg, setInputMsg] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const searchTimerRef = useRef(null);

  // Self profile drawer
  const [showProfile, setShowProfile] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ displayName: '', bio: '', profilePictureUrl: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Contact inspector drawer
  const [contactProfile, setContactProfile] = useState(null);
  const [showContactProfile, setShowContactProfile] = useState(false);
  const [contactProfileLoading, setContactProfileLoading] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(Array.isArray(data) ? data : []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (token) loadConversations();
  }, [token, loadConversations]);

  const activeChatRef = useRef(activeChat);
  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  const handleIncomingMessage = useCallback(
    (msg) => {
      const otherUser =
        msg.senderUsername === user?.userName ? msg.recipientUsername : msg.senderUsername;

      if (activeChatRef.current === otherUser) {
        setMessages((prev) => {
          const isDupe = prev.some(
            (m) =>
              m.timestamp === msg.timestamp &&
              m.senderUsername === msg.senderUsername &&
              m.message === msg.message
          );
          if (isDupe) return prev;
          return [...prev, msg];
        });
      }

      loadConversations();
    },
    [user?.userName, loadConversations]
  );

  const handleIncomingRef = useRef(handleIncomingMessage);
  useEffect(() => {
    handleIncomingRef.current = handleIncomingMessage;
  }, [handleIncomingMessage]);

  useEffect(() => {
    if (!token) return;
    connect(
      token,
      (msg) => handleIncomingRef.current(msg),
      () => {
        setConnected(true);
        setConnError('');
      },
      () => {
        setConnected(false);
      },
      (err) => {
        setConnError(err);
        setConnected(false);
      }
    );
    return () => disconnect();
  }, [token]);

  useEffect(() => {
    if (!activeChat) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoadingMessages(true);
    getMessages(activeChat)
      .then((data) => {
        if (!cancelled) setMessages(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (activeChat && connected) inputRef.current?.focus();
  }, [activeChat, connected]);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const handleSearchChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!q.trim()) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const results = await searchUsers(q.trim());
        setSearchResults(Array.isArray(results) ? results : []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 280);
  };

  const clearSearch = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setSearchQuery('');
    setSearchResults([]);
    setSearchLoading(false);
  };

  const selectSearchResult = (username) => {
    setActiveChat(username);
    clearSearch();
    setShowContactProfile(false);
  };

  const selectConversation = (username) => {
    setActiveChat(username);
    setShowContactProfile(false);
  };

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = inputMsg.trim();
    if (!trimmed || !connected || !activeChat) return;
    sendPrivateMessage(activeChat, trimmed);
    setInputMsg('');
    inputRef.current?.focus();
  };

  const openProfile = () => {
    setShowProfile(true);
    setEditingProfile(false);
    setProfileError('');
    setProfileForm({
      displayName: profile?.displayName || '',
      bio: profile?.bio || '',
      profilePictureUrl: profile?.profilePictureUrl || '',
    });
  };

  const startEditing = () => {
    setEditingProfile(true);
    setProfileError('');
    setProfileForm({
      displayName: profile?.displayName || '',
      bio: profile?.bio || '',
      profilePictureUrl: profile?.profilePictureUrl || '',
    });
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.displayName.trim()) {
      setProfileError('Display name is required.');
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
      setProfileError('Failed to update profile. Please try again.');
    } finally {
      setProfileSaving(false);
    }
  };

  const openContactProfile = async (username) => {
    if (showContactProfile && contactProfile?.username === username) {
      setShowContactProfile(false);
      return;
    }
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

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const selfName = profile?.displayName || user?.userName || 'You';
  const getConvData = (username) => conversations.find((c) => c.username === username);
  const activeConv = activeChat ? getConvData(activeChat) : null;
  const isSearchActive = searchQuery.trim().length > 0;

  return (
    <div className={`cp-shell ${activeChat ? 'cp-shell--chat-open' : ''}`}>
      {/* ── LEFT NAVIGATION RAIL ── */}
      <nav className="cp-rail" aria-label="Workspace navigation">
        <div className="cp-rail__top">
          <div className="cp-rail__logo" title="Pro-Chat">
            <PulseLogo size={32} />
          </div>
          <button
            type="button"
            className={`cp-rail__btn ${!showProfile ? 'is-active' : ''}`}
            onClick={() => setShowProfile(false)}
            title="Messages"
            aria-label="Messages"
          >
            <IconMessageCircle size={20} />
          </button>
          <button
            type="button"
            className={`cp-rail__btn ${showProfile ? 'is-active' : ''}`}
            onClick={openProfile}
            title="Your Profile"
            aria-label="Your Profile"
          >
            <IconUser size={20} />
          </button>
        </div>

        <div className="cp-rail__bottom">
          <div
            className={`cp-conn-pill ${connected ? 'is-online' : connError ? 'is-error' : 'is-pending'}`}
            title={connected ? 'WebSocket connected' : connError || 'Connecting to server…'}
          >
            <span className="cp-conn-pill__dot" />
          </div>

          <button
            type="button"
            className="cp-rail__btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <IconSun size={19} /> : <IconMoon size={19} />}
          </button>

          <button
            type="button"
            className="cp-rail__avatar-btn"
            onClick={openProfile}
            title={`${selfName} — View profile`}
          >
            <Avatar src={profile?.profilePictureUrl} name={selfName} size="sm" isSelf />
          </button>

          <button
            type="button"
            className="cp-rail__btn cp-rail__btn--danger"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <IconLogout size={19} />
          </button>
        </div>
      </nav>

      {/* ── CONVERSATIONS SIDEBAR ── */}
      <aside className="cp-sidebar">
        <header className="cp-sidebar__header">
          <div className="cp-sidebar__title-group">
            <h1>Messages</h1>
            {conversations.length > 0 && (
              <span className="cp-badge">{conversations.length}</span>
            )}
          </div>
          <div className="cp-sidebar__mobile-actions">
            <button
              type="button"
              className="cp-icon-btn"
              onClick={toggleTheme}
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
            </button>
            <button
              type="button"
              className="cp-icon-btn"
              onClick={openProfile}
              title="Profile"
              aria-label="Profile"
            >
              <Avatar src={profile?.profilePictureUrl} name={selfName} size="xs" isSelf />
            </button>
            <button
              type="button"
              className="cp-icon-btn cp-icon-btn--danger"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <IconLogout size={18} />
            </button>
          </div>
        </header>

        <div className="cp-sidebar__search">
          <div className="cp-search-field">
            <IconSearch size={16} />
            <input
              type="text"
              placeholder="Search people by username…"
              value={searchQuery}
              onChange={handleSearchChange}
              onKeyDown={(e) => {
                if (e.key === 'Escape') clearSearch();
              }}
            />
            {isSearchActive && (
              <button
                type="button"
                className="cp-search-clear"
                onClick={clearSearch}
                aria-label="Clear search"
              >
                <IconClose size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="cp-sidebar__status-bar">
          <span className={`cp-status-chip ${connected ? 'is-online' : connError ? 'is-error' : ''}`}>
            <span className="cp-status-chip__dot" />
            {connected ? 'Live sync active' : connError ? 'Connection lost' : 'Connecting…'}
          </span>
        </div>

        {isSearchActive ? (
          <div className="cp-list" role="list">
            <div className="cp-list__section-label">Search Results</div>
            {searchLoading ? (
              <div className="cp-list__empty">
                <span className="cp-spinner cp-spinner--accent" />
                <span>Searching users…</span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="cp-list__empty">No users matched &ldquo;{searchQuery.trim()}&rdquo;</div>
            ) : (
              searchResults.map((u) => (
                <button
                  type="button"
                  key={u.username}
                  className={`cp-thread ${activeChat === u.username ? 'is-active' : ''}`}
                  onClick={() => selectSearchResult(u.username)}
                >
                  <Avatar name={u.username} size="md" online={Boolean(u.online)} />
                  <div className="cp-thread__body">
                    <div className="cp-thread__top">
                      <span className="cp-thread__name">@{u.username}</span>
                      <span className={`cp-presence-tag ${u.online ? 'is-online' : ''}`}>
                        {u.online ? 'Online' : 'Offline'}
                      </span>
                    </div>
                    {u.email && <p className="cp-thread__preview">{u.email}</p>}
                  </div>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="cp-list" role="list">
            {conversations.length === 0 ? (
              <div className="cp-list__empty cp-list__empty--card">
                <IconMessageCircle size={26} />
                <p>No conversations yet</p>
                <span>Search for a username above to start a private chat.</span>
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  type="button"
                  key={conv.username}
                  className={`cp-thread ${activeChat === conv.username ? 'is-active' : ''}`}
                  onClick={() => selectConversation(conv.username)}
                >
                  <Avatar
                    src={conv.profilePictureUrl}
                    name={conv.displayName || conv.username}
                    size="md"
                    online={Boolean(conv.online)}
                  />
                  <div className="cp-thread__body">
                    <div className="cp-thread__top">
                      <span className="cp-thread__name">{conv.displayName || conv.username}</span>
                      {conv.lastMessageTime && (
                        <span className="cp-thread__time">{conv.lastMessageTime}</span>
                      )}
                    </div>
                    <p className="cp-thread__preview">
                      {conv.lastMessage || `@${conv.username}`}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </aside>

      {/* ── MAIN CHAT STAGE ── */}
      <main className="cp-stage">
        {!activeChat ? (
          <div className="cp-empty-stage">
            <div className="cp-empty-stage__card">
              <div className="cp-empty-stage__icon">
                <PulseLogo size={48} />
              </div>
              <h2>Welcome to Pro-Chat, {selfName}</h2>
              <p>
                Select an existing thread from the sidebar or search for any user by username to
                start a real-time private conversation.
              </p>
              <div className={`cp-empty-stage__pill ${connected ? 'is-online' : connError ? 'is-error' : ''}`}>
                <span className="cp-status-chip__dot" />
                {connected
                  ? 'WebSocket connected & ready'
                  : connError || 'Establishing WebSocket connection…'}
              </div>
            </div>
          </div>
        ) : (
          <>
            <header className="cp-stage__header">
              <div className="cp-stage__header-left">
                <button
                  type="button"
                  className="cp-icon-btn cp-back-btn"
                  onClick={() => {
                    setActiveChat(null);
                    setShowContactProfile(false);
                  }}
                  aria-label="Back to conversations"
                >
                  <IconArrowLeft size={20} />
                </button>

                <button
                  type="button"
                  className="cp-stage__contact-btn"
                  onClick={() => openContactProfile(activeChat)}
                >
                  <Avatar
                    src={activeConv?.profilePictureUrl}
                    name={activeConv?.displayName || activeChat}
                    size="md"
                    online={Boolean(activeConv?.online)}
                  />
                  <div className="cp-stage__contact-meta">
                    <span className="cp-stage__contact-name">
                      {activeConv?.displayName || activeChat}
                    </span>
                    <span className="cp-stage__contact-sub">
                      @{activeChat} ·{' '}
                      <span className={activeConv?.online ? 'cp-text-online' : ''}>
                        {activeConv?.online ? 'Online' : connected ? 'Offline' : 'Connecting…'}
                      </span>
                    </span>
                  </div>
                </button>
              </div>

              <button
                type="button"
                className={`cp-icon-btn ${showContactProfile ? 'is-active' : ''}`}
                onClick={() => openContactProfile(activeChat)}
                title="Contact details"
                aria-label="Contact details"
              >
                <IconInfo size={19} />
              </button>
            </header>

            {connError && <div className="cp-banner-error">{connError}</div>}

            <div className="cp-stream">
              {loadingMessages ? (
                <div className="cp-stream__state">
                  <span className="cp-spinner cp-spinner--accent" />
                  <span>Loading conversation…</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="cp-stream__state cp-stream__state--empty">
                  <Avatar
                    src={activeConv?.profilePictureUrl}
                    name={activeConv?.displayName || activeChat}
                    size="lg"
                  />
                  <h3>Start a conversation with {activeConv?.displayName || activeChat}</h3>
                  <p>Messages are delivered in real time. Say hello below!</p>
                </div>
              ) : (
                <div className="cp-messages">
                  {messages.map((msg, i) => {
                    const isSelf = msg.senderUsername === user?.userName;
                    const prevMsg = i > 0 ? messages[i - 1] : null;
                    const nextMsg = i < messages.length - 1 ? messages[i + 1] : null;
                    const samePrev = prevMsg && prevMsg.senderUsername === msg.senderUsername;
                    const sameNext = nextMsg && nextMsg.senderUsername === msg.senderUsername;

                    return (
                      <div
                        key={`${msg.timestamp || i}-${i}`}
                        className={[
                          'cp-msg',
                          isSelf ? 'cp-msg--out' : 'cp-msg--in',
                          samePrev ? 'is-cont-prev' : '',
                          sameNext ? 'is-cont-next' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <div className="cp-msg__bubble">
                          <p className="cp-msg__text">{msg.message}</p>
                          {msg.timestamp && <span className="cp-msg__time">{msg.timestamp}</span>}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            <footer className="cp-composer-wrap">
              <form className="cp-composer" onSubmit={handleSend}>
                <input
                  ref={inputRef}
                  type="text"
                  placeholder={connected ? `Message ${activeConv?.displayName || activeChat}…` : 'Waiting for connection…'}
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  disabled={!connected}
                  autoComplete="off"
                  maxLength={2000}
                />
                {inputMsg.length > 1600 && (
                  <span className="cp-composer__count">{inputMsg.length}/2000</span>
                )}
                <button
                  type="submit"
                  className="cp-send-btn"
                  disabled={!connected || !inputMsg.trim()}
                  title="Send message"
                  aria-label="Send message"
                >
                  <IconSend size={18} />
                </button>
              </form>
            </footer>
          </>
        )}
      </main>

      {/* ── CONTACT INSPECTOR DRAWER ── */}
      {showContactProfile && (
        <aside className="cp-drawer" aria-label="Contact details">
          <div className="cp-drawer__header">
            <h2>Contact Info</h2>
            <button
              type="button"
              className="cp-icon-btn"
              onClick={() => setShowContactProfile(false)}
              aria-label="Close contact info"
            >
              <IconClose size={18} />
            </button>
          </div>
          <div className="cp-drawer__body">
            {contactProfileLoading ? (
              <div className="cp-list__empty">
                <span className="cp-spinner cp-spinner--accent" />
                <span>Loading profile…</span>
              </div>
            ) : contactProfile ? (
              <>
                <div className="cp-profile-hero">
                  <Avatar
                    src={contactProfile.profilePictureUrl}
                    name={contactProfile.displayName || contactProfile.username}
                    size="xl"
                    online={Boolean(getConvData(contactProfile.username)?.online)}
                  />
                  <h3>{contactProfile.displayName || contactProfile.username}</h3>
                  <span className="cp-handle">@{contactProfile.username}</span>
                </div>

                <div className="cp-info-cards">
                  <div className="cp-info-card">
                    <span className="cp-info-card__label">About</span>
                    <p className="cp-info-card__value">{contactProfile.bio || 'No bio added yet.'}</p>
                  </div>
                  <div className="cp-info-card">
                    <span className="cp-info-card__label">Email</span>
                    <p className="cp-info-card__value">{contactProfile.email || '—'}</p>
                  </div>
                  <div className="cp-info-card">
                    <span className="cp-info-card__label">Member Since</span>
                    <p className="cp-info-card__value">
                      {contactProfile.createdAt
                        ? new Date(contactProfile.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '—'}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="cp-list__empty">User details unavailable</div>
            )}
          </div>
        </aside>
      )}

      {/* ── SELF PROFILE MODAL ── */}
      {showProfile && (
        <div
          className="cp-modal-backdrop"
          onClick={() => setShowProfile(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Your profile"
        >
          <div className="cp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cp-modal__header">
              <h2>Your Profile</h2>
              <button
                type="button"
                className="cp-icon-btn"
                onClick={() => setShowProfile(false)}
                aria-label="Close profile"
              >
                <IconClose size={18} />
              </button>
            </div>

            <div className="cp-modal__body">
              <div className="cp-profile-hero">
                <Avatar
                  src={editingProfile ? profileForm.profilePictureUrl : profile?.profilePictureUrl}
                  name={(editingProfile ? profileForm.displayName : profile?.displayName) || user?.userName}
                  size="xl"
                  isSelf
                />
                {!editingProfile && (
                  <>
                    <h3>{profile?.displayName || user?.userName}</h3>
                    <span className="cp-handle">@{profile?.username || user?.userName}</span>
                  </>
                )}
              </div>

              {editingProfile ? (
                <form className="cp-form" onSubmit={saveProfile}>
                  {profileError && <div className="cp-alert cp-alert--error">{profileError}</div>}

                  <div className="cp-field">
                    <label htmlFor="prof-display">Display Name</label>
                    <input
                      id="prof-display"
                      type="text"
                      maxLength={100}
                      value={profileForm.displayName}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, displayName: e.target.value })
                      }
                      placeholder="Your display name"
                    />
                  </div>

                  <div className="cp-field">
                    <label htmlFor="prof-bio">Bio</label>
                    <textarea
                      id="prof-bio"
                      maxLength={250}
                      rows={3}
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      placeholder="Tell others a little about yourself"
                    />
                  </div>

                  <div className="cp-field">
                    <label htmlFor="prof-pic">Avatar Image URL</label>
                    <input
                      id="prof-pic"
                      type="url"
                      value={profileForm.profilePictureUrl}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, profilePictureUrl: e.target.value })
                      }
                      placeholder="https://example.com/avatar.jpg"
                    />
                  </div>

                  <div className="cp-modal__actions">
                    <button
                      type="button"
                      className="cp-btn cp-btn--ghost"
                      onClick={() => setEditingProfile(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="cp-btn cp-btn--primary" disabled={profileSaving}>
                      {profileSaving ? 'Saving…' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="cp-info-cards">
                    <div className="cp-info-card">
                      <span className="cp-info-card__label">Bio</span>
                      <p className="cp-info-card__value">{profile?.bio || 'No bio added yet.'}</p>
                    </div>
                    <div className="cp-info-card">
                      <span className="cp-info-card__label">Email</span>
                      <p className="cp-info-card__value">{profile?.email || user?.email || '—'}</p>
                    </div>
                    {profile?.createdAt && (
                      <div className="cp-info-card">
                        <span className="cp-info-card__label">Joined</span>
                        <p className="cp-info-card__value">
                          {new Date(profile.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="cp-modal__actions cp-modal__actions--single">
                    <button
                      type="button"
                      className="cp-btn cp-btn--primary cp-btn--lg"
                      onClick={startEditing}
                    >
                      <IconEdit size={16} />
                      <span>Edit Profile</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
