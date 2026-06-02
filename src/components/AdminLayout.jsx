import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Video, Settings, LogOut, Bell, Search, Users, BookOpen, Library } from 'lucide-react';
import { supabase } from '../supabaseClient';
import styles from './AdminLayout.module.css';
import { useState, useEffect, useRef } from 'react';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  // --- Search State ---
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSearchDrop, setShowSearchDrop] = useState(false);
  const searchRef = useRef(null);

  // --- Notification State ---
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const notifRef = useRef(null);

  // --- Admin name ---
  const [adminName, setAdminName] = useState('Admin');

  useEffect(() => {
    fetchNotifications();
    fetchAdminName();

    // Close dropdowns when clicking outside
    const handleClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchDrop(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function fetchAdminName() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username, full_name')
          .eq('id', user.id)
          .single();
        if (profile) {
          setAdminName(profile.full_name || profile.username || 'Admin');
        }
      }
    } catch (e) { /* silent */ }
  }

  async function fetchNotifications() {
    try {
      // Fetch latest 20 notifications for admin (all types)
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      const rows = data || [];
      setNotifications(rows);
      setUnreadCount(rows.filter(n => !n.is_read).length);
    } catch (e) { /* silent */ }
  }

  async function markAllRead() {
    try {
      const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
      if (unreadIds.length === 0) return;
      await supabase.from('notifications').update({ is_read: true }).in('id', unreadIds);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) { /* silent */ }
  }

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowSearchDrop(false);
      return;
    }
    const timer = setTimeout(() => runSearch(searchQuery.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  async function runSearch(q) {
    setSearchLoading(true);
    setShowSearchDrop(true);
    try {
      const [authorsRes, booksRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, username')
          .eq('role', 'author')
          .ilike('username', `%${q}%`)
          .limit(5),
        supabase
          .from('books')
          .select('id, title, author_name')
          .ilike('title', `%${q}%`)
          .limit(5),
      ]);
      const results = [
        ...(authorsRes.data || []).map(a => ({ type: 'author', id: a.id, label: a.username, sub: 'Author' })),
        ...(booksRes.data || []).map(b => ({ type: 'book', id: b.id, label: b.title, sub: b.author_name || 'Book' })),
      ];
      setSearchResults(results);
    } finally {
      setSearchLoading(false);
    }
  }

  function handleSearchSelect(item) {
    setSearchQuery('');
    setShowSearchDrop(false);
    if (item.type === 'author') navigate('/dashboard/authors', { state: { selectedAuthor: { id: item.id, full_name: item.label } } });
    else if (item.type === 'book') navigate('/dashboard/books-review', { state: { selectedBook: { id: item.id, title: item.label, author_name: item.sub } } });
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'Enter' && searchResults.length > 0) {
      handleSearchSelect(searchResults[0]);
    }
  }

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate('/');
    } catch (error) {
      console.error('Error logging out:', error.message);
      alert('Error logging out. Please try again.');
    }
  };

  const getInitials = (name) => name ? name.slice(0, 2).toUpperCase() : 'A';

  const formatNotifTime = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    const diff = Math.floor((now - d) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className={styles.layout}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div style={{ margin: 'calc(-1 * var(--sp-6)) calc(-1 * var(--sp-4)) var(--sp-4) calc(-1 * var(--sp-4))', borderBottom: '1px solid var(--border)' }}>
          <img src="/src/assets/logo.svg" alt="Staffari Logo" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} />
        </div>

        <nav>
          <div className={styles.navSection}>MAIN</div>
          <NavItem
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
            active={location.pathname === '/dashboard'}
            onClick={() => navigate('/dashboard')}
          />
          
          <div className={styles.navSection}>CONTENT</div>
          <NavItem
            icon={<Video size={20} />}
            label="Videos"
            active={location.pathname === '/dashboard/videos'}
            onClick={() => navigate('/dashboard/videos')}
          />
          <NavItem
            icon={<BookOpen size={20} />}
            label="Books Review"
            active={location.pathname === '/dashboard/books-review'}
            onClick={() => navigate('/dashboard/books-review')}
          />
          <NavItem
            icon={<Library size={20} />}
            label="View All Books"
            active={location.pathname === '/dashboard/all-books'}
            onClick={() => navigate('/dashboard/all-books')}
          />
          <NavItem
            icon={<Users size={20} />}
            label="Authors"
            active={location.pathname === '/dashboard/authors'}
            onClick={() => navigate('/dashboard/authors')}
          />
          <NavItem
            icon={<Users size={20} />}
            label="Readers"
            active={location.pathname === '/dashboard/readers'}
            onClick={() => navigate('/dashboard/readers')}
          />
          <NavItem
            icon={<Settings size={20} />}
            label="Settings"
            active={location.pathname === '/dashboard/settings'}
            onClick={() => navigate('/dashboard/settings')}
          />
        </nav>

        <div style={{ marginTop: 'auto' }}>
          <div className={styles.navDivider} />
          <NavItem
            icon={<LogOut size={20} />}
            label="Logout"
            onClick={handleLogout}
          />
        </div>
      </aside>

      {/* Main Area */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <h1 className={styles.pageTitle}>
            {location.pathname === '/dashboard' ? 'Overview'
              : location.pathname === '/dashboard/videos' ? 'Videos'
              : location.pathname === '/dashboard/books-review' ? 'Books Review'
              : location.pathname === '/dashboard/all-books' ? 'View All Books'
              : location.pathname === '/dashboard/authors' ? 'Authors'
              : location.pathname === '/dashboard/readers' ? 'Readers'
              : location.pathname === '/dashboard/settings' ? 'Settings'
              : 'Admin Portal'}
          </h1>
          <div className={styles.profileSection}>

            {/* --- Search Bar --- */}
            <div ref={searchRef} style={{ position: 'relative' }}>
              <div className={styles.searchBar}>
                <Search size={16} />
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setShowSearchDrop(true)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search authors, books…"
                  style={{
                    border: 'none', outline: 'none', background: 'transparent',
                    fontSize: 13, color: 'var(--text-main)', width: '160px',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
              {showSearchDrop && (
                <div style={{
                  position: 'absolute', top: '110%', left: 0, right: 0, minWidth: 260,
                  background: 'var(--bg-card)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)',
                  zIndex: 200, overflow: 'hidden',
                }}>
                  {searchLoading ? (
                    <div style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>Searching…</div>
                  ) : searchResults.length === 0 ? (
                    <div style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: 13 }}>No results found</div>
                  ) : searchResults.map((item, i) => (
                    <div
                      key={i}
                      onClick={() => handleSearchSelect(item)}
                      style={{
                        padding: '10px 16px', cursor: 'pointer', fontSize: 13,
                        borderBottom: i < searchResults.length - 1 ? '1px solid var(--border)' : 'none',
                        display: 'flex', alignItems: 'center', gap: 10,
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--primary-light)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <span style={{
                        fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                        padding: '2px 6px', borderRadius: 4,
                        background: item.type === 'author' ? 'var(--primary-light)' : 'var(--success-bg)',
                        color: item.type === 'author' ? 'var(--primary)' : 'var(--success)',
                      }}>{item.type}</span>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.label}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* --- Notification Bell --- */}
            <div ref={notifRef} style={{ position: 'relative' }}>
              <div
                className={styles.iconBtn}
                onClick={() => { setShowNotifs(v => !v); if (!showNotifs) fetchNotifications(); }}
                style={{ position: 'relative' }}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: 4, right: 4,
                    width: 16, height: 16, borderRadius: '50%',
                    background: 'var(--error)', color: 'white',
                    fontSize: 10, fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '2px solid var(--bg-topbar)',
                  }}>{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
              </div>

              {showNotifs && (
                <div style={{
                  position: 'absolute', top: '110%', right: 0, width: 340,
                  background: 'var(--bg-card)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)',
                  zIndex: 200, overflow: 'hidden',
                }}>
                  {/* Header */}
                  <div style={{
                    padding: '12px 16px', display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', borderBottom: '1px solid var(--border)',
                  }}>
                    <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-main)' }}>
                      Notifications {unreadCount > 0 && <span style={{ color: 'var(--primary)', fontSize: 12 }}>({unreadCount} new)</span>}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* List */}
                  <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                        No notifications yet
                      </div>
                    ) : notifications.map((n, i) => (
                      <div key={n.id || i} style={{
                        padding: '12px 16px',
                        borderBottom: i < notifications.length - 1 ? '1px solid var(--border)' : 'none',
                        background: n.is_read ? 'transparent' : 'var(--primary-light)',
                        display: 'flex', gap: 12, alignItems: 'flex-start',
                      }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                          background: n.type?.includes('reject') ? 'var(--error-bg)' : 'var(--success-bg)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 16,
                        }}>
                          {n.type?.includes('reject') ? '❌' : n.type?.includes('publish') ? '🚀' : '✅'}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-main)', marginBottom: 2 }}>{n.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>{n.body}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>{formatNotifTime(n.created_at)}</div>
                        </div>
                        {!n.is_read && (
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: 4 }} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Pill */}
            <div className={styles.userPill}>
              <div className={styles.avatar}>{getInitials(adminName)}</div>
              <div className={styles.userName}>{adminName}</div>
            </div>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`${styles.navItem} ${active ? styles.active : ''}`}
    >
      {icon}
      <span>{label}</span>
    </div>
  );
}