import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import API from '../api/axios';
import { useNavigate, Link } from 'react-router-dom';
import AuthBrandPanel from '../components/AuthBrandPanel';
import ThemeToggle from '../components/ThemeToggle';
import { IconAlertTriangle, IconSearch, IconTool, IconEye, IconEyeOff } from '../components/Icons';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [showPassword, setShowPassword] = useState(false);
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
      <AuthBrandPanel variant="register" role={form.role} />

      {/* Right Form Panel */}
      <div style={styles.formPanel}>
        <div style={{ position: 'absolute', top: '20px', right: '24px' }}>
          <ThemeToggle />
        </div>
        <div className="auth-anim" style={styles.formBox}>
          <span style={{ color: 'var(--accent)', fontSize: '13px', fontWeight: 700 }}>New Account</span>
          <h2 style={styles.title}>Create Account</h2>
          <p style={styles.subtitle}>Choose whether you want to hire workers or offer your skills</p>

          {error && (
            <div style={styles.errorAlert}>
              <IconAlertTriangle size={16} color="var(--accent)" />
              <span style={{ flex: 1 }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Full Name</label>
              <input
                type="text"
                className="modern-input"
                placeholder="Ramesh Kumar"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Email Address</label>
              <input
                type="email"
                className="modern-input"
                placeholder="yourname@gmail.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Password</label>
              <div className="password-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="modern-input"
                  placeholder="Create a password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                </button>
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>I want to</label>
              <div className="role-selectors">
                <div
                  className={`role-card ${form.role === 'customer' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'customer' })}
                >
                  <div className="role-icon">
                    <IconSearch size={20} color={form.role === 'customer' ? 'var(--accent)' : 'var(--text-muted)'} />
                  </div>
                  <span className="role-title">Hire Help</span>
                  <p style={styles.roleDesc}>Find workers</p>
                </div>

                <div
                  className={`role-card ${form.role === 'worker' ? 'active' : ''}`}
                  onClick={() => setForm({ ...form, role: 'worker' })}
                >
                  <div className="role-icon">
                    <IconTool size={20} color={form.role === 'worker' ? 'var(--accent)' : 'var(--text-muted)'} />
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
              {loading ? <span style={styles.spinner} /> : 'Create Account'}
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
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-secondary)',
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
