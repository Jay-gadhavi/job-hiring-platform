import { useEffect, useState, useRef } from 'react';
import gsap from 'gsap';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { IconSparkles, IconAlertTriangle, IconLocation, IconCheck } from '../components/Icons';

export default function WorkerProfile() {
  const [form, setForm] = useState({
    skills: '',
    city: '',
    experience: '',
    phone: '',
    bio: '',
    hourlyRate: 350,
    latitude: '',
    longitude: ''
  });
  const [isNewProfile, setIsNewProfile] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const navigate = useNavigate();
  const pageRef = useRef(null);

  useEffect(() => {
    fetchProfile();
    const ctx = gsap.context(() => {
      gsap.from('.prof-anim', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, pageRef);
    return () => ctx.revert();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await API.get('/workers/my-profile');
      if (data) {
        setIsNewProfile(false);
        const coords = data.location?.coordinates;
        setForm({
          skills: data.skills.join(', '),
          city: data.city,
          experience: data.experience,
          phone: data.phone,
          bio: data.bio,
          hourlyRate: data.hourlyRate || 350,
          longitude: coords?.[0] !== undefined && coords?.[0] !== 0 ? coords[0] : '',
          latitude: coords?.[1] !== undefined && coords?.[1] !== 0 ? coords[1] : ''
        });
      }
    } catch (err) {
      console.log('No profile yet');
    }
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }
    setError('');
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm(prev => ({
          ...prev,
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6))
        }));
        setDetectingGps(false);
      },
      (err) => {
        console.error(err);
        setError('Could not retrieve GPS coordinates. Please allow location permissions in your browser.');
        setDetectingGps(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.skills || !form.city || !form.experience || !form.phone || !form.bio) {
      setError('Please fill in all required fields');
      return;
    }

    setError('');
    setMessage('');
    setLoading(true);

    try {
      let lat = form.latitude ? parseFloat(form.latitude) : undefined;
      let lng = form.longitude ? parseFloat(form.longitude) : undefined;

      // Auto-geocode city/town when worker saves profile without GPS
      if ((lat === undefined || lng === undefined || isNaN(lat) || isNaN(lng)) && form.city.trim()) {
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(form.city.trim())}`
          );
          const geoData = await geoRes.json();
          if (Array.isArray(geoData) && geoData.length > 0) {
            lat = parseFloat(geoData[0].lat);
            lng = parseFloat(geoData[0].lon);
          }
        } catch (geoErr) {
          console.error('City geocoding skipped:', geoErr);
        }
      }

      const payload = {
        ...form,
        skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
        experience: Number(form.experience),
        hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : 350,
        latitude: lat,
        longitude: lng
      };

      if (isNewProfile) {
        await API.post('/workers/profile', payload);
        setMessage('Profile created successfully!');
      } else {
        await API.put('/workers/profile', payload);
        setMessage('Profile updated successfully!');
      }
      setTimeout(() => navigate('/'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const hasCoordinates = form.latitude !== '' && form.longitude !== '';
  const skillTags = form.skills.split(',').map(s => s.trim()).filter(Boolean);

  return (
    <div ref={pageRef} style={styles.container}>
      {/* Sticky Top Header */}
      <header style={styles.topBarWrap}>
        <div style={styles.topBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }} onClick={() => navigate('/')}>
              ← Back to Directory
            </button>
            <span className="hide-mobile" style={{ color: 'var(--text-secondary)', fontSize: '13.5px', fontWeight: 500 }}>
              Worker Profile Settings
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ThemeToggle />
            <span style={{ color: 'var(--accent)', fontSize: '13px', fontWeight: 700 }}>
              {isNewProfile ? 'New Profile' : 'Saved Profile'}
            </span>
          </div>
        </div>
      </header>

      <main style={styles.main}>
        <div className="profile-split-layout">
          {/* Left Column: Live Spec Preview & GPS Status */}
          <aside className="prof-anim" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="glass-card" style={styles.previewCard}>
              <div style={styles.previewHeader}>
                <span className="mono-label" style={{ color: 'var(--accent)' }}>LIVE SPEC PREVIEW</span>
                <span className="mono-label" style={{ color: '#22c55e' }}>● READY</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '10px' }}>
                <div>
                  <h3 style={{ fontSize: '20px' }}>{form.city || 'Your City'}</h3>
                  <span className="mono-label" style={{ color: '#9ca3af' }}>
                    {form.experience ? `${form.experience} YRS EXP` : 'EXP NOT SET'}
                  </span>
                </div>
                <div style={styles.rateTag}>
                  ₹{form.hourlyRate || 350}<small style={{ fontSize: '11px', color: '#9ca3af' }}>/hr</small>
                </div>
              </div>

              <div style={styles.skillsPreview}>
                {skillTags.length > 0 ? skillTags.map(s => (
                  <span key={s} className="mono-label" style={styles.skillChip}>{s}</span>
                )) : (
                  <span className="mono-label" style={{ color: '#6b7280' }}>No skills added yet</span>
                )}
              </div>

              <p style={styles.bioPreview}>
                {form.bio || 'Your bio pitch will appear here for customers reviewing your profile.'}
              </p>

              <div style={styles.previewFooter}>
                <span className="mono-label" style={{ color: '#9ca3af' }}>
                  PHONE: {form.phone || '—'}
                </span>
              </div>
            </div>

            {/* GPS Precision Card */}
            <div className="glass-card" style={styles.gpsCard}>
              <div style={styles.gpsHeader}>
                <div>
                  <span className="mono-label" style={{ color: 'var(--text-primary)' }}>GPS COORDINATES</span>
                  <p style={styles.gpsSubtitle}>Enables distance-radius discovery</p>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={detectLocation}
                  disabled={detectingGps}
                  style={{ padding: '8px 12px', fontSize: '12px' }}
                >
                  <IconLocation size={14} color="#ff5500" />
                  <span>{detectingGps ? 'Locating...' : hasCoordinates ? 'Update GPS' : 'Detect GPS'}</span>
                </button>
              </div>
              {hasCoordinates ? (
                <div style={styles.coordsBadge}>
                  <IconCheck size={14} color="#22c55e" />
                  <span className="mono-label" style={{ color: 'var(--text-primary)' }}>
                    {form.latitude}, {form.longitude}
                  </span>
                </div>
              ) : (
                <span className="mono-label" style={{ color: '#6b7280' }}>
                  NO COORDINATES CAPTURED
                </span>
              )}
            </div>
          </aside>

          {/* Right Column: Configuration Form */}
          <section className="prof-anim glass-card" style={styles.formCard}>
            <div style={styles.formHeader}>
              <span className="mono-label" style={{ color: 'var(--accent)' }}>PROFILE SETTINGS</span>
              <h2 style={styles.title}>{isNewProfile ? 'Create Worker Profile' : 'Update Worker Profile'}</h2>
              <p style={styles.subtitle}>Keep your trade skills, hourly rate, and location accurate for customer dispatch.</p>
            </div>

            {message && (
              <div style={styles.successAlert}>
                <IconSparkles size={16} color="#22c55e" />
                <span style={{ flex: 1 }}>{message}</span>
              </div>
            )}

            {error && (
              <div style={styles.errorAlert}>
                <IconAlertTriangle size={16} color="#ff5500" />
                <span style={{ flex: 1 }}>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.inputGroup}>
                <label className="mono-label" style={styles.label}>SKILLS OFFERED (COMMA SEPARATED)</label>
                <input
                  className="modern-input"
                  placeholder="e.g. electrician, wiring, repair"
                  value={form.skills}
                  onChange={e => setForm({ ...form, skills: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '14px' }}>
                <div style={styles.inputGroup}>
                  <label className="mono-label" style={styles.label}>CITY</label>
                  <input
                    className="modern-input"
                    placeholder="e.g. Mumbai"
                    value={form.city}
                    onChange={e => setForm({ ...form, city: e.target.value })}
                    required
                  />
                </div>

                <div style={styles.inputGroup}>
                  <label className="mono-label" style={styles.label}>EXPERIENCE (YEARS)</label>
                  <input
                    className="modern-input"
                    type="number"
                    min="0"
                    placeholder="e.g. 5"
                    value={form.experience}
                    onChange={e => setForm({ ...form, experience: e.target.value })}
                    required
                  />
                </div>

                <div style={styles.inputGroup}>
                  <label className="mono-label" style={styles.label}>HOURLY RATE (₹)</label>
                  <input
                    className="modern-input"
                    type="number"
                    min="50"
                    placeholder="e.g. 450"
                    value={form.hourlyRate}
                    onChange={e => setForm({ ...form, hourlyRate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={styles.inputGroup}>
                <label className="mono-label" style={styles.label}>CONTACT PHONE</label>
                <input
                  className="modern-input"
                  placeholder="e.g. +91 98765 43210"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>

              <div style={styles.inputGroup}>
                <label className="mono-label" style={styles.label}>SHORT BIO / PITCH</label>
                <textarea
                  className="modern-input"
                  style={{ height: '105px', resize: 'vertical' }}
                  placeholder="Tell customers about your experience, tools, and work quality..."
                  value={form.bio}
                  onChange={e => setForm({ ...form, bio: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate('/')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                >
                  {loading ? <span style={styles.spinner} /> : 'Save Profile Settings'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    paddingBottom: '80px',
  },
  topBarWrap: {
    borderBottom: '1px solid var(--border-structural)',
    background: 'var(--nav-bg)',
    backdropFilter: 'blur(12px)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  topBar: {
    maxWidth: '1220px',
    margin: '0 auto',
    padding: '14px 24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  main: {
    maxWidth: '1220px',
    margin: '0 auto',
    padding: '32px 24px 0',
  },
  previewCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  previewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '10px',
    borderBottom: '1px dashed var(--border-structural)',
  },
  rateTag: {
    fontFamily: 'var(--font-mono)',
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  skillsPreview: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  skillChip: {
    padding: '3px 8px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '3px',
    color: 'var(--text-primary)',
    fontSize: '10.5px',
  },
  bioPreview: {
    fontSize: '13px',
    lineHeight: 1.55,
    color: 'var(--text-secondary)',
  },
  previewFooter: {
    paddingTop: '10px',
    borderTop: '1px solid var(--border-structural)',
  },
  gpsCard: {
    padding: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  gpsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
  },
  gpsSubtitle: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginTop: '2px',
  },
  coordsBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 10px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
  },
  formCard: {
    padding: '28px',
  },
  formHeader: {
    marginBottom: '22px',
    paddingBottom: '16px',
    borderBottom: '1px solid var(--border-structural)',
  },
  title: {
    fontSize: '26px',
    marginTop: '6px',
    marginBottom: '6px',
  },
  subtitle: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
  },
  successAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    background: 'rgba(34, 197, 94, 0.1)',
    border: '1px solid #22c55e',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    marginBottom: '18px',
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
    marginBottom: '18px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    color: '#9ca3af',
  },
  spinner: {
    width: '15px',
    height: '15px',
    border: '2px solid rgba(255,255,255,0.3)',
    borderTopColor: '#ffffff',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    display: 'inline-block',
  },
};
