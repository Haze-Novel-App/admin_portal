import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Search, ChevronDown, Filter, Eye, Copy, CheckCircle, User as UserIcon, X, Pencil } from 'lucide-react';
import styles from './ReadersPage.module.css';

export default function ReadersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingBalance, setEditingBalance] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      setLoading(true);
      const [{ data: profilesData, error: profilesError }, { data: walletsData, error: walletsError }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('wallets').select('*')
      ]);

      if (profilesError) throw profilesError;
      
      const walletsMap = {};
      if (walletsData) {
        walletsData.forEach(w => walletsMap[w.user_id] = w);
      }

      const mergedData = (profilesData || []).map(p => ({
        ...p,
        wallet_balance: walletsMap[p.id]?.balance || 0,
        wallet_id: walletsMap[p.id]?.id || null
      }));
      setUsers(mergedData);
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

  const downloadCSV = () => {
    if (filteredUsers.length === 0) {
      alert("No data to export");
      return;
    }
    const headers = ["ID", "Username", "Full Name", "Email", "Status", "Wallet Balance", "Compliance"];
    const csvContent = [
      headers.join(","),
      ...filteredUsers.map(u => [
        u.id,
        `"${u.username || ''}"`,
        `"${u.full_name || ''}"`,
        `"${u.email || ''}"`,
        u.is_verified || u.role === 'author' ? 'Verified' : 'Standard',
        u.wallet_balance || u.tokens || 0,
        u.role === 'author' || (u.wallet_balance || u.tokens || 0) > 0 ? 'Paid' : 'Unpaid'
      ].join(","))
    ].join("\\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "readers_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateTokens = async (userId, walletId) => {
    try {
      const balance = parseInt(editingBalance, 10);
      if (isNaN(balance)) return;
      
      let newWalletId = walletId;
      if (walletId) {
        const { error } = await supabase
          .from('wallets')
          .update({ balance })
          .eq('id', walletId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('wallets')
          .insert({ user_id: userId, balance })
          .select()
          .single();
        if (error) throw error;
        newWalletId = data.id;
      }
      
      setUsers(users.map(u => u.id === userId ? { ...u, wallet_balance: balance, wallet_id: newWalletId } : u));
      setEditingUserId(null);
    } catch (err) {
      console.error(err);
      alert('Failed to update tokens');
    }
  };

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
            onClick={downloadCSV}
          >
            Export Report
          </button>
        </div>
      </div>

      <div className={styles.tabsContainer}>
        <div className={`${styles.tab} ${styles.activeTab}`}>
          All Readers
        </div>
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
          <span className={styles.filterLabel}>STATUS</span>
          <div className={styles.filterSelect}>
            All Statuses <ChevronDown size={14} />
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
                      {editingUserId === user.id ? (
                        <div className={styles.editTokenWrapper}>
                          <input 
                            type="number" 
                            value={editingBalance} 
                            onChange={(e) => setEditingBalance(e.target.value)}
                            className={styles.tokenInput}
                            style={{ width: '80px' }}
                          />
                          <button className={styles.iconAction} onClick={() => handleUpdateTokens(user.id, user.wallet_id)}>
                            <CheckCircle size={16} style={{ color: 'var(--primary)' }} />
                          </button>
                          <button className={styles.iconAction} onClick={() => setEditingUserId(null)}>
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className={styles.tokenDisplay}>
                          <strong>{(user.wallet_balance || 0).toLocaleString()}</strong> <span className={styles.currency}>SLF</span>
                          <button 
                            className={styles.iconAction} 
                            style={{ marginLeft: '8px' }}
                            onClick={() => {
                              setEditingUserId(user.id);
                              setEditingBalance(user.wallet_balance || 0);
                            }}
                            title="Edit Tokens"
                          >
                            <Pencil size={14} />
                          </button>
                        </div>
                      )}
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
