import React from 'react';
import { User, Bell, Shield, Smartphone } from 'lucide-react';

export default function Settings() {
  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ marginBottom: 'var(--sp-8)' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.03em' }}>
          Settings
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: '4px 0 0' }}>
          Manage your administrative preferences and account settings
        </p>
      </div>

      <div style={{ display: 'grid', gap: '24px' }}>
        
        {/* Admin Profile */}
        <div className="card" style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <User size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main)' }}>Admin Profile</h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: '0 0 16px' }}>Update your personal details and contact information.</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--text-main)' }}>Full Name</label>
                <input type="text" defaultValue="Admin User" style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', background: 'var(--surface)', color: 'var(--text-main)' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--text-main)' }}>Email Address</label>
                <input type="email" defaultValue="admin@shelfiebooks.in" style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)', background: 'var(--surface)', color: 'var(--text-main)' }} />
              </div>
            </div>
            <button style={{ marginTop: 20, padding: '10px 20px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)' }}>Save Changes</button>
          </div>
        </div>

        {/* Security & Access */}
        <div className="card" style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--bg-main)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Shield size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main)' }}>Security & Password</h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: '0 0 16px' }}>Ensure your account is using a strong password.</p>
            <button style={{ padding: '8px 16px', background: 'var(--surface)', color: 'var(--text-main)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)', fontWeight: 600, cursor: 'pointer' }}>Change Password</button>
          </div>
        </div>

        {/* Preferences */}
        <div className="card" style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--bg-main)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Bell size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main)' }}>Notifications</h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: '0 0 16px' }}>Choose what alerts you receive from the platform.</p>
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-light)' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 14 }}>New Book Submissions</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Get notified when an author submits a new book</div>
              </div>
              <input type="checkbox" defaultChecked style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 14 }}>System Alerts</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Important maintenance and update notices</div>
              </div>
              <input type="checkbox" defaultChecked style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}