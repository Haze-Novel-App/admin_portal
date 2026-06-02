import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Search, Ban, Trash2, Mail, Calendar, Coins } from 'lucide-react';
import styles from './ReadersPage.module.css';

export default function ReadersPage() {
  const [readers, setReaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchReaders();
  }, []);

  async function fetchReaders() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'reader')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReaders(data || []);
    } catch (err) {
      console.error('Error fetching readers:', err);
    } finally {
      setLoading(false);
    }
  }

  const handleBan = async (readerId, isBanned) => {
    const confirmMsg = isBanned 
      ? 'Are you sure you want to unban this user?' 
      : 'Are you sure you want to ban this user? They will not be able to log in.';
    if (!window.confirm(confirmMsg)) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_banned: !isBanned })
        .eq('id', readerId);
      
      if (error) throw error;
      setReaders(prev => prev.map(r => r.id === readerId ? { ...r, is_banned: !isBanned } : r));
    } catch (err) {
      console.error('Error banning reader:', err);
      alert('Error updating user status.');
    }
  };

  const handleDelete = async (readerId) => {
    if (!window.confirm('Are you ABSOLUTELY sure you want to delete this user? This action cannot be undone.')) return;
    
    try {
      // In a real app, you would likely call an edge function to delete the auth.users record as well.
      // For now, deleting the profile record.
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', readerId);
      
      if (error) throw error;
      setReaders(prev => prev.filter(r => r.id !== readerId));
    } catch (err) {
      console.error('Error deleting reader:', err);
      alert('Error deleting user.');
    }
  };

  const filteredReaders = readers.filter(r => 
    (r.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.username || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.email || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.searchBox}>
          <Search size={18} className={styles.searchIcon} />
          <input 
            type="text" 
            placeholder="Search readers by name or email..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.stats}>
          Total Readers: <strong>{readers.length}</strong>
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Reader</th>
              <th>Contact</th>
              <th>Tokens</th>
              <th>Joined Date</th>
              <th>Status</th>
              <th className={styles.actionsCell}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className={styles.emptyState}>Loading readers...</td>
              </tr>
            ) : filteredReaders.length === 0 ? (
              <tr>
                <td colSpan="6" className={styles.emptyState}>No readers found.</td>
              </tr>
            ) : (
              filteredReaders.map((reader) => (
                <tr key={reader.id} className={reader.is_banned ? styles.bannedRow : ''}>
                  <td>
                    <div className={styles.userCell}>
                      <div className={styles.avatar}>
                        {(reader.full_name || reader.username || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className={styles.userName}>{reader.full_name || reader.username || 'Unknown'}</div>
                        <div className={styles.userId}>ID: {reader.id.slice(0,8)}...</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className={styles.contactCell}>
                      <Mail size={14} />
                      {reader.email || 'No email'}
                    </div>
                  </td>
                  <td>
                    <div className={styles.tokenCell}>
                      <Coins size={14} className={styles.tokenIcon} />
                      <strong>{reader.tokens || 0}</strong>
                    </div>
                  </td>
                  <td>
                    <div className={styles.dateCell}>
                      <Calendar size={14} />
                      {new Date(reader.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td>
                    {reader.is_banned ? (
                      <span className={`${styles.badge} ${styles.badgeBanned}`}>Banned</span>
                    ) : (
                      <span className={`${styles.badge} ${styles.badgeActive}`}>Active</span>
                    )}
                  </td>
                  <td className={styles.actionsCell}>
                    <button 
                      className={`${styles.actionBtn} ${reader.is_banned ? styles.btnRestore : styles.btnBan}`}
                      onClick={() => handleBan(reader.id, reader.is_banned)}
                      title={reader.is_banned ? "Restore User" : "Ban User"}
                    >
                      <Ban size={16} />
                      {reader.is_banned ? 'Restore' : 'Ban'}
                    </button>
                    <button 
                      className={`${styles.actionBtn} ${styles.btnDelete}`}
                      onClick={() => handleDelete(reader.id)}
                      title="Delete User"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
