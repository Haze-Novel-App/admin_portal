import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, User, BookOpen, Layers, CheckSquare, Shield, CreditCard, Wallet, HelpCircle, BarChart3, Settings, LogOut, Bell, Search } from 'lucide-react';
import { supabase } from '../supabaseClient';
import styles from './AdminLayout.module.css';
import { useState, useEffect, useRef } from 'react';
import logo from '../pages/2-removebg-preview.png';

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
        <div className={styles.brandSection}>
          <img src={logo} alt="Shelfie Logo" style={{ height: '80px', marginBottom: '16px', objectFit: 'contain' }} />
        </div>

        <nav className={styles.navMenu}>
          <NavItem icon={<LayoutDashboard size={18} />} label="Overview" active={location.pathname === '/dashboard'} onClick={() => navigate('/dashboard')} />
          <NavItem icon={<Users size={18} />} label="Users" active={location.pathname === '/dashboard/readers'} onClick={() => navigate('/dashboard/readers')} />
          <NavItem icon={<User size={18} />} label="Authors" active={location.pathname === '/dashboard/authors'} onClick={() => navigate('/dashboard/authors')} />
          <NavItem icon={<BookOpen size={18} />} label="Books" active={location.pathname === '/dashboard/all-books'} onClick={() => navigate('/dashboard/all-books')} />
          <NavItem icon={<Layers size={18} />} label="Chapters" active={location.pathname === '/dashboard/videos'} onClick={() => navigate('/dashboard/videos')} />
          <NavItem icon={<CheckSquare size={18} />} label="Review Queue" active={location.pathname === '/dashboard/books-review'} onClick={() => navigate('/dashboard/books-review')} />
          <NavItem icon={<Shield size={18} />} label="Moderation" active={location.pathname === '/dashboard/moderation'} onClick={() => navigate('/dashboard/moderation')} />
          <NavItem icon={<CreditCard size={18} />} label="Transactions" active={location.pathname === '/dashboard/transactions'} onClick={() => navigate('/dashboard/transactions')} />
          <NavItem icon={<Wallet size={18} />} label="Wallets" active={location.pathname === '/dashboard/wallets'} onClick={() => navigate('/dashboard/wallets')} />
          <NavItem icon={<HelpCircle size={18} />} label="Support" active={location.pathname === '/dashboard/support'} onClick={() => navigate('/dashboard/support')} />
          <NavItem icon={<BarChart3 size={18} />} label="Analytics" active={location.pathname === '/dashboard/analytics'} onClick={() => navigate('/dashboard/analytics')} />
          <NavItem icon={<Settings size={18} />} label="Settings" active={location.pathname === '/dashboard/settings'} onClick={() => navigate('/dashboard/settings')} />
        </nav>

        <div className={styles.sidebarFooter}>
          <div 
            className={styles.navItem} 
            onClick={handleLogout}
            style={{ color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            {/* --- Search Bar --- */}
            <div ref={searchRef} style={{ position: 'relative', flex: 1, maxWidth: '600px' }}>
              <div className={styles.searchBar}>
                <Search size={16} />
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setShowSearchDrop(true)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search operational database..."
                  className={styles.searchInput}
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
          </div>

          <div className={styles.topbarRight}>
            <div className={styles.iconBtn} onClick={() => { setShowNotifs(v => !v); if (!showNotifs) fetchNotifications(); }}>
              <Bell size={18} />
              {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </div>
            <div className={styles.iconBtn}>
              <HelpCircle size={18} />
            </div>
            <div className={styles.topAvatar}>
              {getInitials(adminName)}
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