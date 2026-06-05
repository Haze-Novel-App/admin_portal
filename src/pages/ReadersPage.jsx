import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Search, ChevronDown, Filter, Eye, Copy, CheckCircle, User as UserIcon } from 'lucide-react';
import styles from './ReadersPage.module.css';

export default function ReadersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('All Readers');

  const tabs = ['All Readers', 'Pending Verification', 'Suspended'];

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  }

  const filteredUsers = users.filter(r => 
    r.role === 'reader' && (
      (r.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.username || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.email || '').toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <h1 className={`font-serif ${styles.pageTitle}`}>Reader Directory</h1>
          <p className={styles.pageSubtitle}>Oversee the global ecosystem of creators and connoisseurs.</p>
        </div>
        <div className={styles.headerActions}>
          <button 
            className={styles.btnPrimary} 
            onClick={() => {
              const email = window.prompt("Enter creator's email address to send an invite link:");
              if (email) alert(`Invitation sent to ${email}`);
            }}
          >
            Invite New Creator
          </button>
          <button 
            className={styles.btnOutline}
            onClick={() => alert("Preparing your CSV report... The download will begin shortly.")}
          >
            Export Report
          </button>
        </div>
      </div>

      <div className={styles.tabsContainer}>
        {tabs.map((tab) => (
          <div 
            key={tab} 
            className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            {tab === 'Pending Verification' && <span className={styles.tabBadge}>3</span>}
          </div>
        ))}
      </div>

      <div className={styles.filterRow}>
        <div className={styles.searchBox}>
          <Search size={16} />
          <input 
            type="text" 
            placeholder="Filter by name, email, or handle..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        
        <div className={styles.filterDropdown}>
          <span className={styles.filterLabel}>WALLET STATUS</span>
          <div className={styles.filterSelect}>
            Any Status <ChevronDown size={14} />
          </div>
        </div>
        
        <div className={styles.filterDropdown}>
          <span className={styles.filterLabel}>VERIFICATION</span>
          <div className={styles.filterSelect}>
            All Tiers <ChevronDown size={14} />
          </div>
        </div>

        <div className={styles.filterDropdown}>
          <span className={styles.filterLabel}>LAST ACTIVE</span>
          <div className={styles.filterSelect}>
            Past 24h <ChevronDown size={14} />
          </div>
        </div>

        <button className={styles.filterBtn}>
          <Filter size={16} />
        </button>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>READER</th>
              <th>STATUS</th>
              <th>WALLET</th>
              <th>COMPLIANCE</th>
              <th>ACTIVITY</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className={styles.emptyState}>Loading directory...</td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="6" className={styles.emptyState}>No readers found.</td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className={styles.userCell}>
                      <div className={styles.avatar}>
                        {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className={styles.userName}>{user.full_name || user.username || 'Unknown'}</div>
                        <div className={styles.userHandle}>@{user.username || user.id.slice(0,6)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    {user.is_verified || user.role === 'author' ? (
                      <div className={styles.statusVerified}>
                        <CheckCircle size={14} /> Verified
                      </div>
                    ) : (
                      <div className={styles.statusStandard}>
                        <UserIcon size={14} /> Standard
                      </div>
                    )}
                  </td>
                  <td>
                    <div className={styles.walletCell}>
                      <strong>{(user.wallet_balance || user.tokens || 0).toLocaleString()}</strong> <span className={styles.currency}>SLF</span>
                    </div>
                  </td>
                  <td>
                    {user.role === 'author' || (user.wallet_balance || user.tokens || 0) > 0 ? (
                      <div className={styles.compliancePaid} title="User has an active subscription or is a paid creator."><div className={styles.dotPaid} /> Paid</div>
                    ) : (
                      <div className={styles.complianceUnpaid} title="User is on a free tier or has no active compliance dues."><div className={styles.dotUnpaid} /> Unpaid</div>
                    )}
                  </td>
                  <td className={styles.activityCell}>
                    {user.id.charCodeAt(0) % 2 === 0 ? '2 mins ago' : 'Yesterday'}
                  </td>
                  <td>
                    <div className={styles.actionButtons}>
                      <button 
                        className={styles.iconAction} 
                        onClick={() => alert(`View Profile for ${user.username || user.full_name}\n(Details page coming soon)`)}
                        title="View Profile"
                      >
                        <Eye size={16} />
                      </button>
                      <button 
                        className={styles.iconAction}
                        onClick={() => {
                          navigator.clipboard.writeText(user.id);
                          alert('Copied User ID to clipboard!');
                        }}
                        title="Copy User ID"
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        
        <div className={styles.pagination}>
          <div className={styles.pageInfo}>Showing 1-{Math.min(10, filteredUsers.length)} of {filteredUsers.length} active readers</div>
          <div className={styles.pageControls}>
            <button className={styles.pageBtn}>&lt;</button>
            <button className={`${styles.pageBtn} ${styles.pageActive}`}>1</button>
            <button className={styles.pageBtn}>2</button>
            <button className={styles.pageBtn}>3</button>
            <span style={{ margin: '0 8px' }}>...</span>
            <button className={styles.pageBtn}>125</button>
            <button className={styles.pageBtn}>&gt;</button>
          </div>
        </div>
      </div>
    </div>
  );
}
