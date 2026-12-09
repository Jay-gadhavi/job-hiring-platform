import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import API from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import BlueprintCanvas from '../components/BlueprintCanvas';
import ThemeToggle from '../components/ThemeToggle';
import { IconAlertTriangle, IconSearch, IconTool } from '../components/Icons';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const pageRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.auth-anim', {
        y: 20,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, pageRef);
    return () => ctx.revert();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError('Please fill in all fields');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await API.post('/auth/register', form);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={pageRef} className="auth-split-layout">
      {/* Left Brand / WebGL Panel */}
      <div style={styles.brandPanel}>
        <BlueprintCanvas />
        <div style={styles.brandInner}>
          <div style={styles.logoGroup}>
            <div style={styles.logoBadge}>SH</div>
            <span style={styles.logoText}>SKILLHIRE</span>
          </div>

          <div style={{ marginTop: 'auto', marginBottom: 'auto', padding: '40px 0' }}>
            <div className="auth-anim" style={styles.eyebrow}>
              <span style={styles.eyebrowDot} />
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Create Your Account</span>
            </div>
            <h1 className="auth-anim" style={styles.heroTitle}>
              Join the Local <span style={{ color: 'var(--accent)' }}>Trades Network.</span>
            </h1>
            <p className="auth-anim" style={styles.heroDesc}>
              Whether you need a verified specialist at your doorstep or want to list your trade and receive direct bookings, get started in seconds.
            </p>
          </div>

          <div className="auth-anim" style={styles.specStrip}>
            <div style={styles.specItem}>
              <span className="mono-label" style={{ color: '#6b7280' }}>CUSTOMERS</span>
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Book &amp; Track</span>
            </div>
            <div style={styles.specItem}>
              <span className="mono-label" style={{ color: '#6b7280' }}>WORKERS</span>
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Set Rates &amp; GPS</span>
            </div>
            <div style={styles.specItem}>
              <span className="mono-label" style={{ color: '#6b7280' }}>REVIEWS</span>
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Verified Ratings</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div style={styles.formPanel}>
        <div style={{ position: 'absolute', top: '20px', right: '24px' }}>
          <ThemeToggle />
        </div>
        <div className="auth-anim" style={styles.formBox}>
          <span style={{ color: 'var(--accent)', fontSize: '13px', fontWeight: 700 }}>NEW ACCOUNT</span>
          <h2 style={styles.title}>Create Account</h2>
          <p style={styles.subtitle}>Choose whether you want to hire workers or offer your skills</p>

          {error && (
            <div style={styles.errorAlert}>
              <IconAlertTriangle size={16} color="#ff5500" />
              <span style={{ flex: 1 }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.inputGroup}>
              <label className="mono-label" style={styles.label}>FULL NAME</label>
              <input
                type="text"
                className="modern-input"
                placeholder="John Doe"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div style={styles.inputGroup}>
              <label className="mono-label" style={styles.label}>EMAIL ADDRESS</label>
              <input
                type="email"
                className="modern-input"
                placeholder="john@example.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div style={styles.inputGroup}>
              <label className="mono-label" style={styles.label}>PASSWORD</label>
              <input
                type="password"
                className="modern-input"
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <div style={styles.inputGroup}>
              <label className="mono-label" style={styles.label}>ACCOUNT ROLE</label>
              <div className="role-selectors">
                <div
                  className={`role-card ${form.role === 'customer' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'customer' })}
                >
                  <div className="role-icon">
                    <IconSearch size={20} color={form.role === 'customer' ? '#ff5500' : '#9ca3af'} />
                  </div>
                  <span className="role-title">Hire Help</span>
                  <p style={styles.roleDesc}>Find workers</p>
                </div>

                <div
                  className={`role-card ${form.role === 'worker' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'worker' })}
                >
                  <div className="role-icon">
                    <IconTool size={20} color={form.role === 'worker' ? '#ff5500' : '#9ca3af'} />
                  </div>
                  <span className="role-title">Find Work</span>
                  <p style={styles.roleDesc}>Provide service</p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={styles.button}
              disabled={loading}
            >
              {loading ? <span style={styles.spinner} /> : 'Create Account →'}
            </button>
          </form>

          <p style={styles.footerLink}>
            Already have an account? <Link to="/login" style={styles.linkText}>Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  brandPanel: {
    position: 'relative',
    overflow: 'hidden',
    background: 'var(--bg-primary)',
    borderRight: '1px solid var(--border-structural)',
    padding: '36px 40px',
    display: 'flex',
    flexDirection: 'column',
  },
  brandInner: {
    position: 'relative',
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  },
  logoGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  logoBadge: {
    width: '34px',
    height: '34px',
    borderRadius: '4px',
    background: 'var(--accent)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '15px',
    fontWeight: '700',
    fontFamily: 'var(--font-heading)',
  },
  logoText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '18px',
    fontWeight: '700',
    letterSpacing: '0.04em',
  },
  eyebrow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '5px 10px',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-structural)',
    borderRadius: '3px',
    color: 'var(--text-primary)',
    marginBottom: '18px',
  },
  eyebrowDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: 'var(--accent)',
  },
  heroTitle: {
    fontSize: 'clamp(30px, 3.6vw, 44px)',
    lineHeight: 1.08,
    marginBottom: '14px',
  },
  heroDesc: {
    fontSize: '15px',
    lineHeight: 1.6,
    color: 'var(--text-secondary)',
    maxWidth: '440px',
  },
  specStrip: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '12px',
    paddingTop: '20px',
    borderTop: '1px solid var(--border-structural)',
  },
  specItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  formPanel: {
    position: 'relative',
    background: 'var(--bg-secondary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 28px',
  },
  formBox: {
    width: '100%',
    maxWidth: '420px',
  },
  title: {
    fontSize: '28px',
    marginTop: '6px',
    marginBottom: '6px',
  },
  subtitle: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    marginBottom: '22px',
  },
  errorAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    background: 'var(--accent-subtle)',
    border: '1px solid var(--accent)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    marginBottom: '16px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    color: '#9ca3af',
  },
  roleDesc: {
    fontSize: '11.5px',
    color: 'var(--text-secondary)',
    marginTop: '3px',
  },
  button: {
    width: '100%',
    padding: '13px',
    marginTop: '4px',
  },
  footerLink: {
    marginTop: '20px',
    fontSize: '13.5px',
    color: 'var(--text-secondary)',
    textAlign: 'center',
  },
  linkText: {
    color: 'var(--accent)',
    fontWeight: '600',
    textDecoration: 'none',
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid rgba(255,255,255,0.3)',
    borderTopColor: '#ffffff',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    display: 'inline-block',
  },
};
