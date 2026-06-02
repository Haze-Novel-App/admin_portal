import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import styles from './ResetPassword.module.css';
import { Eye, EyeOff, Mail, Lock, BookOpen } from 'lucide-react';

const REDIRECT_URL = 'https://admin.shelfiebooks.in/reset-password';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const code = useMemo(() => searchParams.get('code'), [searchParams]);
  const tokenHash = useMemo(() => searchParams.get('token_hash'), [searchParams]);
  const type = useMemo(() => searchParams.get('type') || 'recovery', [searchParams]);
  const errorParam = useMemo(() => searchParams.get('error') || '', [searchParams]);
  const errorDescParam = useMemo(() => searchParams.get('error_description') || '', [searchParams]);

  const [mode, setMode] = useState('request');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
        setMode('set');
        setMessage('');
      }
    });

    return () => authSub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const hashParams = new URLSearchParams(hash);
    const hashError = hashParams.get('error') || '';
    const hashErrorDescription = hashParams.get('error_description') || '';
    const accessToken = hashParams.get('access_token');
    const refreshToken = hashParams.get('refresh_token');

    const processLink = async () => {
      setLoading(true);
      setMessage('');
      try {
        if (hashError || errorParam) {
          const rawMsg = decodeURIComponent(hashErrorDescription || errorDescParam || hashError || errorParam);
          if (rawMsg.toLowerCase().includes('expired') || rawMsg.toLowerCase().includes('otp')) {
            setMessage('This reset link has expired. Please request a new reset link.');
          } else {
            setMessage(rawMsg);
          }
          setMode('request');
          return;
        }

        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
          setMode('set');
          window.history.replaceState({}, '', window.location.pathname);
          return;
        }

        // Preferred flow for web password recovery: token_hash + type=recovery
        if (tokenHash && type === 'recovery') {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          });
          if (error) throw error;
          setMode('set');
          window.history.replaceState({}, '', window.location.pathname);
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          setMode('set');
          window.history.replaceState({}, '', window.location.pathname);
          return;
        }

        setMode('request');
      } catch (err) {
        const msg = err?.message || 'Unable to open reset link.';
        if (msg.toLowerCase().includes('code verifier')) {
          setMessage('Reset link format is outdated for web recovery. Please use the latest email link.');
        } else if (msg.toLowerCase().includes('expired') || msg.toLowerCase().includes('otp')) {
          setMessage('This reset link has expired. Please request a new reset link.');
        } else {
          setMessage(msg);
        }
        setMode('request');
      } finally {
        setLoading(false);
      }
    };
    processLink();
  }, [code, tokenHash, type, errorParam, errorDescParam]);

  const handleRequest = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: REDIRECT_URL,
      });
      if (error) throw error;
      setMessage('Reset email sent. Check your inbox.');
    } catch (err) {
      setMessage(err.message || 'Failed to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage('Password updated. Please sign in.');
      await supabase.auth.signOut();
      navigate('/');
    } catch (err) {
      setMessage(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.brandIcon} style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--sp-2)' }}>
          <BookOpen size={28} color="var(--primary)" />
        </div>
        <h2 className={styles.title}>
          {mode === 'set' ? 'Set New Password' : 'Reset Password'}
        </h2>
        {mode === 'request' && (
          <p style={{ fontSize: 14, textAlign: 'center', color: 'var(--text-muted)', margin: '0 0 var(--sp-8)' }}>
            Enter your email to receive a reset link
          </p>
        )}
        {mode === 'set' && (
          <p style={{ fontSize: 14, textAlign: 'center', color: 'var(--text-muted)', margin: '0 0 var(--sp-8)' }}>
            Please enter your new password below
          </p>
        )}

        {message && <div className={styles.message}>{message}</div>}

        {mode === 'request' && (
          <form onSubmit={handleRequest}>
            <div className={styles.inputGroup}>
              <Mail className={styles.inputIcon} size={20} />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.input}
                required
              />
            </div>
            <button type="submit" disabled={loading} className={styles.button}>
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        )}

        {mode === 'set' && (
          <form onSubmit={handleSetPassword}>
            <div className={styles.inputGroup}>
              <Lock className={styles.inputIcon} size={20} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={styles.input}
                required
              />
              <button
                type="button"
                className={styles.eyeButton}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className={styles.inputGroup}>
              <Lock className={styles.inputIcon} size={20} />
              <input
                type={showConfirm ? 'text' : 'password'}
                placeholder="Confirm password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={styles.input}
                required
              />
              <button
                type="button"
                className={styles.eyeButton}
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button type="submit" disabled={loading} className={styles.button}>
              {loading ? 'Updating...' : 'Update password'}
            </button>
          </form>
        )}

        <div className={styles.linkRow}>
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => navigate('/')}
          >
            Back to sign in
          </button>
        </div>
      </div>
    </div>
  );
}
