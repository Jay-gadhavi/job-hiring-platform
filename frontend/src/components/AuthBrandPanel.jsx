import { useState, useEffect } from 'react';
import { IconTool, IconStar, IconLocation } from './Icons';

const WORKER_SAMPLES = [
  {
    initials: 'RK',
    name: 'Ramesh Kumar',
    trade: 'Electrician',
    distance: '1.5 km away',
    rating: '4.8',
    jobs: '42 jobs',
    rate: '₹250 visit',
    badge: 'Available',
  },
  {
    initials: 'SP',
    name: 'Suresh Patel',
    trade: 'Plumber',
    distance: '2.1 km away',
    rating: '4.9',
    jobs: '67 jobs',
    rate: '₹200 visit',
    badge: 'Available',
  },
  {
    initials: 'MV',
    name: 'Mahesh Verma',
    trade: 'Carpenter',
    distance: '0.9 km away',
    rating: '4.7',
    jobs: '31 jobs',
    rate: '₹300 visit',
    badge: 'Available',
  },
  {
    initials: 'AK',
    name: 'Asif Khan',
    trade: 'AC & Fridge Repair',
    distance: '3.2 km away',
    rating: '4.8',
    jobs: '54 jobs',
    rate: '₹350 visit',
    badge: 'Available',
  },
];

const JOB_SAMPLES = [
  {
    initials: 'ER',
    name: 'Ceiling Fan & Wiring Fix',
    trade: 'Shastri Nagar',
    distance: '1.2 km away',
    rating: 'Verified',
    jobs: 'Today',
    rate: '₹450 budget',
    badge: 'New Job',
  },
  {
    initials: 'PL',
    name: 'Kitchen Tap & Pipe Leak',
    trade: 'Civil Lines',
    distance: '2.4 km away',
    rating: 'Verified',
    jobs: 'Flexible',
    rate: '₹350 budget',
    badge: 'New Job',
  },
  {
    initials: 'CR',
    name: 'Main Door Lock & Hinge Repair',
    trade: 'Station Road',
    distance: '0.8 km away',
    rating: 'Verified',
    jobs: 'Tomorrow',
    rate: '₹500 budget',
    badge: 'New Job',
  },
];

/**
 * Left-hand brand & rotating preview panel for Login and Register.
 * Displays a subtle grid background and cycles through realistic local worker or job cards.
 */
export default function AuthBrandPanel({ variant = 'login', role = 'customer' }) {
  const isWorkerSignup = variant === 'register' && role === 'worker';
  const items = isWorkerSignup ? JOB_SAMPLES : WORKER_SAMPLES;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setIndex(0);
  }, [isWorkerSignup]);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 3800);
    return () => clearInterval(timer);
  }, [paused, items.length]);

  const current = items[index % items.length];

  return (
    <div className="auth-warm-tint" style={styles.brandPanel}>
      <div style={styles.brandInner}>
        {/* Logo */}
        <div style={styles.logoGroup}>
          <div style={styles.logoBadge}>
            <IconTool size={18} color="#ffffff" />
          </div>
          <span style={styles.logoText}>SkillHire</span>
        </div>

        {/* Hero Copy */}
        <div style={styles.heroWrap}>
          <h1 className="auth-anim" style={styles.heroTitle}>
            {variant === 'register' ? (
              <>
                Find trusted local{' '}
                <span style={{ color: 'var(--accent)' }}>
                  {isWorkerSignup ? 'customers nearby.' : 'workers nearby.'}
                </span>
              </>
            ) : (
              <>
                Trusted local workers,{' '}
                <span style={{ color: 'var(--accent)' }}>one tap away.</span>
              </>
            )}
          </h1>
          <p className="auth-anim" style={styles.heroDesc}>
            {isWorkerSignup
              ? 'Get direct job requests in your area, set your own rates, and connect with customers by phone or chat.'
              : 'Book verified electricians, plumbers, and carpenters near you with clear upfront rates and direct chat.'}
          </p>

          {/* Rotating Preview Card */}
          <div
            className="auth-anim"
            style={styles.cardOuter}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div style={styles.cardHeader}>
              <span style={styles.cardHeaderLabel}>
                {isWorkerSignup ? 'Sample job request near you' : 'Workers available nearby'}
              </span>
              <div style={styles.dotsRow} aria-label="Preview slide indicators">
                {items.map((item, i) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show ${item.name}`}
                    style={{
                      ...styles.dotBtn,
                      width: i === index ? '16px' : '6px',
                      background: i === index ? 'var(--accent)' : 'var(--border-strong)',
                    }}
                  />
                ))}
              </div>
            </div>

            <div key={`${isWorkerSignup}-${index}`} className="auth-rotating-card" style={styles.previewCard}>
              <div style={styles.cardTopRow}>
                <div style={styles.workerIdentity}>
                  <div style={styles.avatar}>{current.initials}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={styles.workerName}>{current.name}</div>
                    <div style={styles.workerMeta}>
                      <span>{current.trade}</span>
                      <span>•</span>
                      <span style={styles.inlineMeta}>
                        <IconLocation size={12} color="var(--text-muted)" />
                        {current.distance}
                      </span>
                    </div>
                  </div>
                </div>
                <span style={styles.statusBadge}>{current.badge}</span>
              </div>

              <div style={styles.cardBottomRow}>
                <div style={styles.ratingWrap}>
                  {!isWorkerSignup && <IconStar size={14} color="#d97706" fill="#d97706" />}
                  <span style={styles.ratingText}>{current.rating}</span>
                  <span style={styles.jobsText}>({current.jobs})</span>
                </div>
                <span style={styles.rateText}>{current.rate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Simple, jargon-free trust strip */}
        <div className="auth-anim" style={styles.trustStrip}>
          <div style={styles.trustItem}>
            <span style={styles.trustLabel}>Nearby Search</span>
            <span style={styles.trustValue}>By town or GPS</span>
          </div>
          <div style={styles.trustItem}>
            <span style={styles.trustLabel}>Direct Contact</span>
            <span style={styles.trustValue}>Call or chat directly</span>
          </div>
          <div style={styles.trustItem}>
            <span style={styles.trustLabel}>Clear Pricing</span>
            <span style={styles.trustValue}>No hidden fees</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  brandPanel: {
    position: 'relative',
    overflow: 'hidden',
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
    borderRadius: '8px',
    background: 'var(--accent)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '19px',
    fontWeight: '700',
    letterSpacing: '-0.02em',
    color: 'var(--text-primary)',
  },
  heroWrap: {
    marginTop: 'auto',
    marginBottom: 'auto',
    padding: '32px 0',
  },
  heroTitle: {
    fontSize: 'clamp(28px, 3.4vw, 42px)',
    lineHeight: 1.12,
    marginBottom: '12px',
  },
  heroDesc: {
    fontSize: '15px',
    lineHeight: 1.6,
    color: 'var(--text-secondary)',
    maxWidth: '430px',
    marginBottom: '26px',
  },
  cardOuter: {
    maxWidth: '420px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '8px',
  },
  cardHeaderLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--text-muted)',
  },
  dotsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
  },
  dotBtn: {
    height: '6px',
    borderRadius: '999px',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    transition: 'width 0.25s ease, background-color 0.25s ease',
  },
  previewCard: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-structural)',
    borderRadius: '12px',
    padding: '16px',
    boxShadow: '0 6px 20px var(--glass-shadow)',
  },
  cardTopRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  },
  workerIdentity: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    minWidth: 0,
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'var(--accent-subtle)',
    color: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '14px',
    flexShrink: 0,
  },
  workerName: {
    fontSize: '15px',
    fontWeight: '700',
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  workerMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '2px',
  },
  inlineMeta: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '3px',
  },
  statusBadge: {
    fontSize: '12px',
    fontWeight: '600',
    padding: '4px 10px',
    borderRadius: '999px',
    background: 'var(--success-bg)',
    color: 'var(--success)',
    flexShrink: 0,
  },
  cardBottomRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: '12px',
    paddingTop: '10px',
    borderTop: '1px solid var(--border-structural)',
    fontSize: '13px',
  },
  ratingWrap: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
  },
  ratingText: {
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  jobsText: {
    color: 'var(--text-muted)',
  },
  rateText: {
    fontWeight: '700',
    color: 'var(--accent)',
  },
  trustStrip: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '12px',
    paddingTop: '18px',
    borderTop: '1px solid var(--border-structural)',
  },
  trustItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  trustLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--text-muted)',
  },
  trustValue: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
};
