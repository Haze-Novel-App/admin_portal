import React from 'react';
import { Construction } from 'lucide-react';

export default function ComingSoon({ title = "Coming Soon" }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      minHeight: '60vh',
      textAlign: 'center',
      color: 'var(--text-muted)'
    }}>
      <Construction size={64} style={{ opacity: 0.3, marginBottom: 'var(--sp-4)' }} />
      <h2 style={{ 
        fontFamily: 'var(--font-serif)', 
        fontSize: '32px', 
        color: 'var(--text-main)',
        marginBottom: 'var(--sp-2)'
      }}>
        {title}
      </h2>
      <p style={{ maxWidth: 400, lineHeight: 1.5 }}>
        We are working hard to bring you this feature. Check back later for updates!
      </p>
    </div>
  );
}
