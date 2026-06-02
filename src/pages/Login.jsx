import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import styles from './Login.module.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
        if (profile?.role !== 'admin') {
            await supabase.auth.signOut();
            setErrorMsg('Access Denied: Admins Only');
        } else {
            navigate('/dashboard');
        }
    } catch (error) {
        setErrorMsg(error.message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div style={{ margin: 'calc(-1 * var(--sp-10)) calc(-1 * var(--sp-8)) var(--sp-6) calc(-1 * var(--sp-8))', overflow: 'hidden', borderTopLeftRadius: 'var(--radius-xl)', borderTopRightRadius: 'var(--radius-xl)', borderBottom: '1px solid var(--border)' }}>
          <img src="/src/assets/logo.svg" alt="Staffari Logo" style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }} />
        </div>
        <p className={styles.subtitle}>Sign in to manage the portal</p>
        
        {errorMsg && <div className={styles.error}>{errorMsg}</div>}

        <form onSubmit={handleLogin}>
          <label className={styles.label}>Email Address</label>
          <input
            type="email"
            placeholder="admin@shelfie.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={styles.input}
            required
          />
          
          <label className={styles.label}>Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={styles.input}
            required
          />
          
          <button 
            type="submit" 
            disabled={loading}
            className={styles.button}
          >
            {loading ? 'Verifying...' : 'Sign In'}
          </button>
        </form>
        <div style={{ marginTop: 'var(--sp-5)', textAlign: 'center' }}>
          <button
            type="button"
            style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
            onClick={() => navigate('/reset-password')}
          >
            Forgot password?
          </button>
        </div>
      </div>
    </div>
  );
}
