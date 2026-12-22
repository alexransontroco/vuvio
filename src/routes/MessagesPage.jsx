import { BellOff, Edit3, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  cacheProfile,
  getConversations,
  getMessageLive,
  getOrCreateConversation,
  getOtherParticipant,
  getUnreadConversationCount,
  searchConversations,
  searchUsers,
  subscribeToMessaging,
} from '../services/messagingService.js';

const FILTER_VALUES = ['all', 'unread', 'creators', 'requests'];

function ConstellationSvg() {
  return (
    <svg width="72" height="52" viewBox="0 0 72 52" fill="none" className="messages-empty__constellation" aria-hidden="true">
      <circle cx="12" cy="26" r="3.5" fill="rgba(43,217,200,0.72)" />
      <circle cx="12" cy="26" r="8" fill="rgba(43,217,200,0.1)" />
      <circle cx="60" cy="26" r="3.5" fill="rgba(95,163,255,0.72)" />
      <circle cx="60" cy="26" r="8" fill="rgba(95,163,255,0.1)" />
      <path d="M15.5 26 Q36 8 56.5 26" stroke="rgba(43,217,200,0.28)" strokeWidth="1.2" fill="none" />
      <circle cx="36" cy="14" r="1.5" fill="rgba(43,217,200,0.4)" />
    </svg>
  );
}

function LiveDot({ status }) {
  const { t } = useTranslation();
  if (status === 'live') {
    return <span className="conv-avatar__live-ring is-live" aria-label={t('messages.liveNowAria')}><i>{t('messages.liveBadge')}</i></span>;
  }
  if (status === 'upcoming') {
    return <span className="conv-avatar__live-ring is-upcoming" aria-label={t('messages.upcomingLiveAria')} />;
  }
  return null;
}

function ConversationRow({ conversation }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const participant = getOtherParticipant(conversation);
  const lastMessage = conversation.messages.at(-1);
  const live = conversation.relatedLiveId ? getMessageLive(conversation.relatedLiveId) : null;

  const preview = conversation.previewText ?? (lastMessage?.type === 'live' ? t('messages.sharedALive') : lastMessage?.text ?? '');
  const isUnread = conversation.unreadCount > 0;

  return (
    <button
      type="button"
      className={`conv-row${isUnread ? ' is-unread' : ''}`}
      onClick={() => navigate(`/messages/${conversation.id}`)}
    >
      <span className="conv-row__avatar-wrap">
        <img className="conv-row__avatar" src={participant.avatar} alt="" />
        {participant.online && !participant.liveStatus ? <i className="conv-row__online-dot" aria-hidden="true" /> : null}
        {participant.liveStatus ? <LiveDot status={participant.liveStatus} /> : null}
      </span>
      <span className="conv-row__body">
        <span className="conv-row__top">
          <strong className="conv-row__name">{participant.name}</strong>
          <time className="conv-row__time">{conversation.lastMessageAt}</time>
        </span>
        <span className="conv-row__sub">
          {participant.profession ?? participant.username}
          {participant.isMuted ? <BellOff size={10} strokeWidth={1.8} className="conv-row__muted-icon" /> : null}
        </span>
        <span className="conv-row__preview-row">
          <em className="conv-row__preview">{preview}</em>
          <span className="conv-row__indicators">
            {live ? <img className="conv-row__thumb" src={live.image} alt="" /> : null}
            {isUnread ? <i className="conv-row__unread-dot" aria-hidden="true" /> : null}
          </span>
        </span>
      </span>
    </button>
  );
}

function RequestRow({ conversation, requestCount }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="conv-requests-row"
      onClick={() => navigate('/messages?filter=requests')}
      aria-label={`${t('messages.messageRequests')} · ${requestCount}`}
    >
      <span className="conv-requests-row__label">{t('messages.messageRequests')}</span>
      <span className="conv-requests-row__count">{requestCount}</span>
      <span className="conv-requests-row__arrow" aria-hidden="true">›</span>
    </button>
  );
}

function MessageRequestCard({ conversation }) {
  const participant = getOtherParticipant(conversation);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const requestTypeLabel = {
    partnership: t('messages.requestTypes.partnership'),
    collaboration: t('messages.requestTypes.collaboration'),
  }[conversation.requestType] ?? t('messages.requestTypes.default');

  return (
    <article className="conv-request-card">
      <button type="button" className="conv-request-card__main" onClick={() => navigate(`/messages/${conversation.id}`)}>
        <span className="conv-row__avatar-wrap">
          <img className="conv-row__avatar" src={participant.avatar} alt="" />
        </span>
        <span className="conv-request-card__body">
          <span className="conv-request-card__top">
            <strong>{participant.name}</strong>
            <time>{conversation.lastMessageAt}</time>
          </span>
          <span className="conv-request-card__sub">{participant.profession}</span>
          <em className="conv-request-card__preview">{conversation.previewText}</em>
        </span>
        <i className="conv-row__unread-dot" style={{ '--dot-color': conversation.requestType === 'collaboration' ? '#f97316' : '#3b82f6' }} aria-hidden="true" />
      </button>
    </article>
  );
}

function NewConversationSheet({ onClose }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openingId, setOpeningId] = useState(null);
  const [openError, setOpenError] = useState(false);
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const requestIdRef = useRef(0);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    clearTimeout(timerRef.current);
    const trimmed = query.trim();
    const requestId = ++requestIdRef.current;
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    timerRef.current = setTimeout(async () => {
      try {
        const found = await searchUsers(trimmed);
        if (requestId === requestIdRef.current) setResults(found);
      } catch {
        if (requestId === requestIdRef.current) setResults([]);
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    }, 240);
    return () => {
      clearTimeout(timerRef.current);
      requestIdRef.current += 1;
    };
  }, [query]);

  const handleSelect = async (user) => {
    if (openingId) return;
    cacheProfile(user);
    setOpenError(false);
    setOpeningId(user.id);
    try {
      const conv = await getOrCreateConversation(user.id);
      onClose();
      navigate(`/messages/${conv.id}`);
    } catch {
      setOpenError(true);
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="msg-sheet" role="dialog" aria-modal="true" aria-label={t('messages.newConversation')}>
      <button type="button" className="msg-sheet__backdrop" onClick={onClose} aria-label={t('common.close')} />
      <div className="msg-sheet__panel">
        <header className="msg-sheet__header">
          <h2>{t('messages.newMessage')}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.close')}><X size={17} strokeWidth={2} /></button>
        </header>
        <div className="messages-search" style={{ margin: '4px 0 8px' }}>
          <Search size={15} strokeWidth={1.8} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('messages.searchByNameOrUsername')}
            type="search"
          />
          {query ? (
            <button type="button" className="messages-search__clear" onClick={() => setQuery('')} aria-label={t('messages.clear')}>
              <X size={13} strokeWidth={2.5} />
            </button>
          ) : null}
        </div>
        <div className="new-conv-results">
          {openError ? <p className="new-conv-error" role="alert">{t('messages.openConversationFailed')}</p> : null}
          {loading ? (
            <span className="conv-skeleton" style={{ margin: '4px 0' }} />
          ) : results.length > 0 ? (
            results.map((user) => (
              <div key={user.id} className="new-conv-user-row">
                <Link to={`/profile/${encodeURIComponent(user.id)}`} className="new-conv-user-row__profile" onClick={onClose}>
                  <img src={user.avatar} alt="" className="new-conv-user-row__avatar" />
                  <span className="new-conv-user-row__info">
                    <strong>{user.name}</strong>
                    {user.profession ? <small>{user.profession}</small> : <small>@{user.username}</small>}
                  </span>
                </Link>
                <button
                  type="button"
                  className="new-conv-user-row__message"
                  onClick={() => handleSelect(user)}
                  disabled={Boolean(openingId)}
                >
                  {openingId === user.id ? t('messages.openingConversation') : t('common.sendMessage')}
                </button>
              </div>
            ))
          ) : query.trim() ? (
            <p className="new-conv-empty">{t('messages.noUsersFound')}</p>
          ) : (
            <p className="new-conv-empty">{t('messages.startTypingHint')}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ filter, hasQuery, onExplore }) {
  const { t } = useTranslation();
  const title = hasQuery
    ? t('messages.empty.noResults')
    : filter === 'unread'
      ? t('messages.empty.unread')
      : filter === 'creators'
        ? t('messages.empty.creators')
        : filter === 'requests'
          ? t('messages.empty.requests')
          : t('messages.empty.default');

  const text = hasQuery
    ? t('messages.empty.tryAnother')
    : t('messages.empty.ctaBody');

  return (
    <div className="messages-empty">
      <ConstellationSvg />
      <h2>{title}</h2>
      <p>{text}</p>
      {filter === 'all' && !hasQuery ? (
        <button type="button" onClick={onExplore}>{t('messages.empty.exploreCta')}</button>
      ) : null}
    </div>
  );
}

export default function MessagesPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const FILTERS = FILTER_VALUES.map((value) => ({ value, label: t(`messages.filters.${value}`) }));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newConvOpen, setNewConvOpen] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => subscribeToMessaging(() => setVersion((v) => v + 1)), []);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 220);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const f = params.get('filter');
    if (f && FILTERS.some((x) => x.value === f)) setFilter(f);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const allConversations = useMemo(() => searchConversations(query, filter), [filter, query, version]);
  const requestConversations = useMemo(() => {
    if (filter === 'requests') return [];
    const all = getConversations();
    return all.filter((c) => c.request);
  }, [version, filter]);
  const activeConversations = useMemo(
    () => (filter === 'requests' ? [] : allConversations),
    [allConversations, filter],
  );
  const requestCount = useMemo(() => requestConversations.length, [requestConversations.length]);
  const unreadCount = useMemo(() => getUnreadConversationCount(), [version]);

  const filterCounts = useMemo(() => ({
    requests: requestCount,
  }), [requestCount]);

  return (
    <section className="messages-screen" aria-label={t('messages.title')}>
      <header className="messages-home-header">
        <div className="messages-title-row">
          <h1>{t('messages.title')}</h1>
          <div className="messages-header-actions">
            <button type="button" className="messages-icon-btn" aria-label={t('common.search')} onClick={() => setSearchOpen((o) => !o)}>
              <Search size={19} strokeWidth={1.8} />
            </button>
            <button type="button" className="messages-icon-btn" aria-label={t('messages.newConversation')} onClick={() => setNewConvOpen(true)}>
              <Edit3 size={19} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="messages-search">
          <Search size={15} strokeWidth={1.8} />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('messages.searchConversations')}
            type="search"
          />
          {query ? (
            <button type="button" className="messages-search__clear" onClick={() => setQuery('')} aria-label={t('messages.clear')}>
              <X size={13} strokeWidth={2.5} />
            </button>
          ) : null}
        </div>
      )}

      <div className="messages-filter-row" role="tablist" aria-label={t('messages.filtersAria')}>
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            className={filter === item.value ? 'is-active' : ''}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
            {filterCounts[item.value] > 0 ? <span>{filterCounts[item.value]}</span> : null}
          </button>
        ))}
      </div>

      <div className="conv-list" aria-busy={loading}>
        {loading ? (
          <>
            <span className="conv-skeleton" />
            <span className="conv-skeleton" />
            <span className="conv-skeleton" />
          </>
        ) : filter === 'requests' ? (
          allConversations.length ? (
            allConversations.map((c) => <MessageRequestCard key={c.id} conversation={c} />)
          ) : (
            <EmptyState filter={filter} hasQuery={query.trim().length > 0} onExplore={() => navigate('/watch')} />
          )
        ) : activeConversations.length || requestConversations.length ? (
          <>
            {activeConversations.length > 0 && (
              <>
                <p className="conv-section-label">{t('messages.activeConversations')}</p>
                {activeConversations.map((c) => <ConversationRow key={c.id} conversation={c} />)}
              </>
            )}
            {requestConversations.length > 0 && !query && (
              <>
                <RequestRow requestCount={requestCount} />
                {requestConversations.map((c) => <MessageRequestCard key={c.id} conversation={c} />)}
              </>
            )}
          </>
        ) : (
          <EmptyState filter={filter} hasQuery={query.trim().length > 0} onExplore={() => navigate('/watch')} />
        )}
      </div>

      {newConvOpen ? <NewConversationSheet onClose={() => setNewConvOpen(false)} /> : null}
    </section>
  );
}

