import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import NotificationBell from '../components/NotificationBell';
import ThemeToggle from '../components/ThemeToggle';
import LocalRadarCanvas from '../components/LocalRadarCanvas';
import BookingModal from '../components/BookingModal';
import {
  IconClipboard,
  IconUser,
  IconDashboard,
  IconArrowRight,
  IconTool,
  IconLocation,
  IconSearch,
  IconStar,
  IconPhone,
  IconShield
} from '../components/Icons';

const QUICK_TRADES = ['All', 'Electrician', 'Plumber', 'Carpenter', 'Painter', 'AC Technician', 'Mechanic'];

export default function Home() {
  const [workers, setWorkers] = useState([]);
  const [skill, setSkill] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [useGps, setUseGps] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [manualCoords, setManualCoords] = useState(null);
  const [radius, setRadius] = useState(25);
  const [locatingUser, setLocatingUser] = useState(false);

  const activeCoords = useGps ? gpsCoords : manualCoords;
  const isRadiusActive = Boolean(activeCoords?.lat && activeCoords?.lng);
  const [viewMode, setViewMode] = useState('list');
  const [selectedWorkerId, setSelectedWorkerId] = useState(null);
  const [bookingWorker, setBookingWorker] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const navigate = useNavigate();
  const { socket } = useSocket();
  const user = JSON.parse(localStorage.getItem('user'));

  const [expandedWorkerId, setExpandedWorkerId] = useState(null);
  const [workerReviews, setWorkerReviews] = useState({});

  const pageRef = useRef(null);
  const gridRef = useRef(null);

  // GSAP Hero entrance
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-anim', {
        y: 16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  // GSAP Staggered reveal whenever worker results update
  useEffect(() => {
    if (loading || workers.length === 0 || !gridRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.worker-spec-card', {
        y: 16,
        opacity: 0,
        duration: 0.4,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, gridRef);

    return () => ctx.revert();
  }, [workers, loading, viewMode]);

  const toggleReviews = async (workerId) => {
    if (expandedWorkerId === workerId) {
      setExpandedWorkerId(null);
      return;
    }

    setExpandedWorkerId(workerId);
    if (!workerReviews[workerId]) {
      try {
        const { data } = await API.get(`/reviews/worker/${workerId}`);
        setWorkerReviews(prev => ({ ...prev, [workerId]: data }));
      } catch (err) {
        console.error('Failed to fetch reviews', err);
      }
    }
  };

  useEffect(() => {
    fetchWorkers(false, null, 25, '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live worker availability updates via Socket.io
  useEffect(() => {
    if (!socket) return;
    const handleAvailabilityChanged = ({ workerId, available }) => {
      setWorkers((prev) =>
        prev.map((w) => (String(w._id) === String(workerId) ? { ...w, available } : w))
      );
    };
    socket.on('worker_availability_changed', handleAvailabilityChanged);
    return () => socket.off('worker_availability_changed', handleAvailabilityChanged);
  }, [socket]);

  const fetchWorkers = async (
    isRadius = isRadiusActive,
    coords = activeCoords,
    rad = radius,
    skillOverride = null,
    cityOverride = null
  ) => {
    setLoading(true);
    const activeSkill = skillOverride !== null ? skillOverride : skill;
    const activeCity = cityOverride !== null ? cityOverride : city;
    try {
      let url = `/workers?skill=${encodeURIComponent(activeSkill)}`;
      if (isRadius && coords?.lat && coords?.lng) {
        url += `&lat=${coords.lat}&lng=${coords.lng}&radius=${rad}`;
        if (!useGps && activeCity.trim() && activeCity.trim() !== 'Pinned area') {
          url += `&city=${encodeURIComponent(activeCity.trim())}`;
        }
      } else if (activeCity.trim()) {
        url += `&city=${encodeURIComponent(activeCity.trim())}`;
      }
      const { data } = await API.get(url);
      setWorkers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setLoading(false), 280);
    }
  };

  const handleSearchSubmit = async () => {
    if (useGps && gpsCoords) {
      fetchWorkers(true, gpsCoords, radius);
      return;
    }

    const query = city.trim();
    if (!query) {
      setManualCoords(null);
      fetchWorkers(false, null, radius, null, '');
      return;
    }

    if (manualCoords && manualCoords.label.toLowerCase() === query.toLowerCase()) {
      fetchWorkers(true, manualCoords, radius);
      return;
    }

    setLocatingUser(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
      );
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        const coords = {
          lat: parseFloat(results[0].lat),
          lng: parseFloat(results[0].lon),
          label: query,
        };
        setManualCoords(coords);
        await fetchWorkers(true, coords, radius);
        return;
      }
    } catch (err) {
      console.error('Manual location lookup failed, falling back to city filter', err);
    } finally {
      setLocatingUser(false);
    }

    // Fallback to text city filter if geocoding had no match
    setManualCoords(null);
    fetchWorkers(false, null, radius, null, query);
  };

  const clearManualLocation = () => {
    setCity('');
    setManualCoords(null);
    fetchWorkers(false, null, radius, null, '');
  };

  const handleQuickTrade = (trade) => {
    const nextSkill = trade === 'All' ? '' : trade;
    setSkill(nextSkill);
    fetchWorkers(isRadiusActive, activeCoords, radius, nextSkill);
  };

  const handleSelectRadarWorker = (worker) => {
    if (!worker) {
      setSelectedWorkerId(null);
      return;
    }
    setSelectedWorkerId(worker._id);
    const el = document.getElementById(`worker-card-${worker._id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const toggleGpsSearch = () => {
    if (useGps) {
      setUseGps(false);
      setGpsCoords(null);
      if (manualCoords) {
        fetchWorkers(true, manualCoords, radius);
      } else {
        fetchWorkers(false, null, radius);
      }
      return;
    }

    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setGpsCoords(coords);
        setUseGps(true);
        setLocatingUser(false);
        fetchWorkers(true, coords, radius);
      },
      (err) => {
        console.error(err);
        alert('Unable to retrieve your location. Please check browser location permissions.');
        setLocatingUser(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleRadiusChange = (newRad) => {
    setRadius(newRad);
    if (isRadiusActive && activeCoords) {
      fetchWorkers(true, activeCoords, newRad);
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const openBookingModal = (worker) => {
    setBookingWorker(worker);
  };

  const currentUserId = user?.id || user?._id;
  const filteredWorkers = workers.filter(w => !currentUserId || String(w.user?._id) !== String(currentUserId));
  const onlineCount = filteredWorkers.filter(w => w.available).length;

  return (
    <div ref={pageRef} style={styles.container}>
      {/* Warm Sticky Navbar */}
      <header style={styles.navbarWrap}>
        <div style={styles.navbar}>
          <div style={styles.logoGroup}>
            <div style={styles.logoIcon}>SH</div>
            <div>
              <span style={styles.logoText}>SkillHire</span>
              <span className="hide-mobile" style={styles.logoSub}> · Local Skilled Workers</span>
            </div>
          </div>

          <div style={styles.navActions}>
            {user?.role === 'customer' && (
              <button className="btn-secondary" onClick={() => navigate('/my-requests')} style={styles.navBtn}>
                <IconClipboard size={16} color="var(--text-primary)" />
                <span>My Bookings</span>
              </button>
            )}

            {user?.role === 'worker' && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button className="btn-secondary" onClick={() => navigate('/worker-profile')} style={styles.navBtn}>
                  <IconUser size={16} color="var(--text-primary)" />
                  <span>My Profile</span>
                </button>
                <button className="btn-secondary" onClick={() => navigate('/dashboard')} style={styles.navBtn}>
                  <IconDashboard size={16} color="var(--text-primary)" />
                  <span>Dashboard</span>
                </button>
              </div>
            )}

            {user?.role === 'admin' && (
              <button className="btn-primary" onClick={() => navigate('/admin')} style={styles.navBtn}>
                <IconShield size={16} color="#ffffff" />
                <span>Admin Panel</span>
              </button>
            )}

            <ThemeToggle />
            <NotificationBell />

            <div className="hide-mobile" style={styles.profileBadge}>
              <span style={styles.userInitial}>{(user?.name?.[0] || 'U').toUpperCase()}</span>
              <span style={styles.userName}>{user?.name}</span>
            </div>

            <button className="btn-secondary" onClick={logout} style={styles.navBtn}>
              <span>Logout</span>
              <IconArrowRight size={15} color="var(--text-secondary)" />
            </button>
          </div>
        </div>
      </header>

      {/* Split Workspace: Left (Heading + Search + Interactive 3D Map) | Right (Trade Filters + Worker List/Grid) */}
      <main style={styles.mainContent}>
        <div className="split-map-workspace">
          {/* Left Sticky Column: Heading + Search + Interactive Map */}
          <aside className="sidebar-sticky" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <p className="hero-anim" style={styles.eyebrowText}>
                {onlineCount} workers available now · Direct call or booking
              </p>

              <h1 className="hero-anim" style={styles.heroTitle}>
                Find Skilled Local Workers Near You
              </h1>

              <p className="hero-anim" style={styles.heroSubtitle}>
                Check hourly rates upfront, call directly, or book in one tap.
              </p>
            </div>

            {/* Search Box */}
            <div className="hero-anim glass-card" style={styles.heroSearchBox}>
              <div style={styles.heroSearchRow}>
                <div style={styles.inputBox}>
                  <IconTool size={16} color="var(--text-secondary)" />
                  <input
                    type="text"
                    style={styles.searchInput}
                    placeholder="What work? (e.g. Electrician)"
                    value={skill}
                    onChange={e => setSkill(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSearchSubmit()}
                  />
                </div>

                {!useGps && (
                  <div style={styles.inputBox}>
                    <IconLocation size={16} color="var(--text-secondary)" />
                    <input
                      type="text"
                      style={styles.searchInput}
                      placeholder="Town or Area (e.g. Anand, Station Road)"
                      value={city}
                      onChange={e => {
                        setCity(e.target.value);
                        if (!e.target.value.trim()) setManualCoords(null);
                      }}
                      onKeyDown={e => e.key === 'Enter' && handleSearchSubmit()}
                    />
                    {(city || manualCoords) && (
                      <button
                        type="button"
                        onClick={clearManualLocation}
                        title="Clear location"
                        aria-label="Clear location"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: '16px',
                          lineHeight: 1,
                          cursor: 'pointer',
                          padding: '2px 4px',
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div style={styles.heroGpsRow}>
                <button className="btn-primary" onClick={handleSearchSubmit} disabled={locatingUser} style={{ flex: 1, whiteSpace: 'nowrap' }}>
                  <IconSearch size={16} color="#ffffff" />
                  <span>{locatingUser ? 'Finding...' : 'Find Workers'}</span>
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={toggleGpsSearch}
                  disabled={locatingUser}
                  style={{
                    padding: '10px 14px',
                    fontSize: '13.5px',
                    borderColor: useGps ? 'var(--accent)' : 'var(--border-structural)',
                    color: useGps ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  <IconLocation size={15} color={useGps ? 'var(--accent)' : 'var(--text-secondary)'} />
                  <span>{locatingUser ? 'Locating...' : useGps ? 'GPS On' : 'Near Me'}</span>
                </button>
              </div>

              {isRadiusActive && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {[5, 10, 25, 50].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRadiusChange(r)}
                      style={{
                        ...styles.radiusPill,
                        flex: 1,
                        background: radius === r ? 'var(--accent)' : 'var(--bg-inset)',
                        color: radius === r ? '#ffffff' : 'var(--text-secondary)',
                        borderColor: radius === r ? 'var(--accent)' : 'var(--border-structural)',
                      }}
                    >
                      {r} km
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Interactive 3D Map directly below the hero text & search */}
            <div className="hero-anim">
              <LocalRadarCanvas
                workers={filteredWorkers}
                radius={radius}
                useGps={isRadiusActive}
                gpsCoords={activeCoords}
                selectedWorkerId={selectedWorkerId}
                onSelectWorker={handleSelectRadarWorker}
                canBook={user?.role === 'customer'}
                onBookWorker={(w) => openBookingModal(w)}
              />
            </div>
          </aside>

          {/* Right Column: Trade Filters + Worker List/Grid */}
          <section style={{ minWidth: 0 }}>
            {/* One-Tap Visual Trade Filter Strip */}
            <div style={styles.quickFilterStrip}>
          {QUICK_TRADES.map((trade) => {
            const isActive = (trade === 'All' && !skill) || skill.toLowerCase() === trade.toLowerCase();
            return (
              <button
                key={trade}
                type="button"
                onClick={() => handleQuickTrade(trade)}
                style={{
                  ...styles.tradeChip,
                  background: isActive ? 'var(--accent)' : 'var(--bg-secondary)',
                  color: isActive ? '#ffffff' : 'var(--text-primary)',
                  borderColor: isActive ? 'var(--accent)' : 'var(--border-structural)',
                }}
              >
                {trade}
              </button>
            );
          })}
        </div>

        {/* Directory Header */}
        <div style={styles.sectionHeader}>
          <div>
            <h2 style={styles.resultsHeading}>
              {loading ? 'Searching Workers...' : `${filteredWorkers.length} Workers Available`}
            </h2>
            <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {isRadiusActive
                ? `Within ${radius} km of ${useGps ? 'your GPS location' : manualCoords?.label || 'selected area'}`
                : city
                  ? `In ${city}`
                  : 'Across all cities'}
            </p>
          </div>

          <div style={styles.viewControls}>
            {(skill || city || useGps) && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSkill('');
                  setCity('');
                  setUseGps(false);
                  setSelectedWorkerId(null);
                  fetchWorkers(false, null, radius, '');
                }}
                style={{ padding: '8px 14px', minHeight: '40px', fontSize: '13.5px' }}
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode('list')}
              style={{
                ...styles.viewBtn,
                background: viewMode === 'list' ? 'var(--accent)' : 'var(--bg-secondary)',
                color: viewMode === 'list' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              style={{
                ...styles.viewBtn,
                background: viewMode === 'grid' ? 'var(--accent)' : 'var(--bg-secondary)',
                color: viewMode === 'grid' ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              Grid
            </button>
          </div>
        </div>

        {/* Worker Results */}
        {loading ? (
          <div className="blueprint-worker-list">
            {[1, 2, 3].map(i => (
              <div key={i} className="glass-card skeleton-box" style={{ height: '120px', padding: '20px' }} />
            ))}
          </div>
        ) : (
          <div
            ref={gridRef}
            className={viewMode === 'list' ? 'blueprint-worker-list' : 'blueprint-worker-grid'}
          >
            {filteredWorkers.map((w) => {
              const isHighlighted = selectedWorkerId === w._id;
              return (
                <article
                  key={w._id}
                  id={`worker-card-${w._id}`}
                  className="glass-card worker-spec-card"
                  style={{
                    ...(viewMode === 'list' ? styles.workerRowCard : styles.workerGridCard),
                    borderColor: isHighlighted ? 'var(--accent)' : 'var(--border-structural)',
                    boxShadow: isHighlighted ? '0 0 0 2px var(--accent-glow)' : undefined,
                  }}
                >
                  {viewMode === 'list' ? (
                    <>
                      {/* Top Row: Identity on left | Availability & Rate on right */}
                      <div style={styles.listTopRow}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: 1 }}>
                          <div style={styles.avatar}>
                            {((w.user?.name?.trim() || 'W')[0]).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <h3 style={styles.workerName}>{w.user?.name?.trim() || 'Local Worker'}</h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                              <span style={styles.workerCity}>
                                <IconLocation size={14} color="var(--text-secondary)" /> {w.city}
                              </span>
                              {w.distanceKm !== undefined && (
                                <span style={styles.distanceBadge}>
                                  {w.distanceKm} km away
                                </span>
                              )}
                              <span style={{ color: 'var(--text-secondary)', fontSize: '13.5px', whiteSpace: 'nowrap' }}>
                                · {w.experience} yrs exp
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', flexShrink: 0 }}>
                          <span
                            style={{
                              ...styles.statusBadge,
                              color: w.available ? 'var(--success)' : 'var(--text-muted)',
                              background: w.available ? 'var(--success-bg)' : 'var(--bg-inset)',
                              borderColor: w.available ? 'rgba(22, 163, 74, 0.35)' : 'var(--border-structural)',
                            }}
                          >
                            ● {w.available ? 'Available' : 'Busy'}
                          </span>

                          <div style={{ textAlign: 'right' }}>
                            <div style={styles.rateValue}>
                              ₹{w.hourlyRate || 350}<small style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>/hr</small>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', marginTop: '2px' }}>
                              <IconStar size={13} color="var(--accent)" fill={w.numReviews > 0 ? 'var(--accent)' : 'none'} />
                              <span style={{ color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 600 }}>
                                {w.numReviews > 0 ? `${w.averageRating} (${w.numReviews})` : 'New'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Row: Skills & Bio on left | Actions on right */}
                      <div style={styles.listBottomRow}>
                        <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                          <div style={styles.skillsRow}>
                            {w.skills.map(s => (
                              <span key={s} style={styles.skillTag}>{s}</span>
                            ))}
                          </div>
                          <p style={{ ...styles.bio, marginTop: '6px' }}>
                            {w.bio && w.bio.trim() !== '.' ? w.bio : 'Available for local home and shop repairs.'}
                          </p>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
                          {user?.role === 'customer' && user?.id !== w.user?._id && (
                            <button
                              className="btn-primary"
                              style={{ padding: '10px 18px', fontSize: '14px', whiteSpace: 'nowrap' }}
                              onClick={() => openBookingModal(w)}
                              disabled={!w.available}
                            >
                              {w.available ? 'Book Now' : 'Busy'}
                            </button>
                          )}
                          {user?.role !== 'worker' && w.phone && (
                            <a
                              href={`tel:${w.phone}`}
                              className="btn-secondary"
                              style={{ padding: '10px 14px', fontSize: '14px', textDecoration: 'none', whiteSpace: 'nowrap' }}
                            >
                              <IconPhone size={15} color="var(--accent)" />
                              <span>Call</span>
                            </a>
                          )}
                          <button
                            className="btn-secondary"
                            style={{ padding: '10px 14px', fontSize: '14px', whiteSpace: 'nowrap' }}
                            onClick={() => toggleReviews(w._id)}
                          >
                            {expandedWorkerId === w._id ? 'Hide Reviews ▴' : `Reviews (${w.numReviews})`}
                          </button>
                        </div>
                      </div>

                      {expandedWorkerId === w._id && (
                        <div style={styles.reviewsListContainer} className="slide-up">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                            <h4 style={styles.reviewsListTitle}>Customer Reviews</h4>
                            {user?.role !== 'worker' && w.phone && (
                              <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>Phone: {w.phone}</span>
                            )}
                          </div>
                          {!workerReviews[w._id] ? (
                            <div style={styles.reviewsLoader}><span style={styles.btnSpinner} /></div>
                          ) : workerReviews[w._id].length === 0 ? (
                            <p style={styles.noReviewsText}>No reviews written yet.</p>
                          ) : (
                            <div style={styles.reviewsScroll}>
                              {workerReviews[w._id].map(rev => (
                                <div key={rev._id} style={styles.reviewItem}>
                                  <div style={styles.reviewItemHeader}>
                                    <span style={styles.reviewItemAuthor}>{rev.customer?.name}</span>
                                    <div style={styles.reviewItemStars}>
                                      {Array.from({ length: 5 }).map((_, idx) => (
                                        <IconStar
                                          key={idx}
                                          size={12}
                                          color={idx < rev.rating ? 'var(--accent)' : 'var(--border-strong)'}
                                          fill={idx < rev.rating ? 'var(--accent)' : 'none'}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                  {rev.comment && <p style={styles.reviewItemComment}>"{rev.comment}"</p>}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Grid Card Mode */}
                      <div style={styles.specTopStrip}>
                        <span
                          style={{
                            ...styles.statusBadge,
                            color: w.available ? 'var(--success)' : 'var(--text-muted)',
                            background: w.available ? 'var(--success-bg)' : 'var(--bg-inset)',
                            borderColor: w.available ? 'rgba(21, 128, 61, 0.35)' : 'var(--border-structural)',
                          }}
                        >
                          ● {w.available ? 'Available' : 'Busy'}
                        </span>
                        <span style={styles.rateValue}>₹{w.hourlyRate || 350}/hr</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={styles.avatar}>{((w.user?.name?.trim() || 'W')[0]).toUpperCase()}</div>
                        <div style={{ minWidth: 0 }}>
                          <h3 style={styles.workerName}>{w.user?.name?.trim() || 'Local Worker'}</h3>
                          <span style={styles.workerCity}>
                            <IconLocation size={14} color="var(--text-secondary)" /> {w.city}
                          </span>
                        </div>
                      </div>

                      <div style={styles.skillsRow}>
                        {w.skills.map(s => (
                          <span key={s} style={styles.skillTag}>{s}</span>
                        ))}
                      </div>

                      <p style={styles.bio}>
                        {w.bio || 'Available for local home and shop repairs.'}
                      </p>

                      <div style={styles.metricsRow}>
                        <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                          {w.experience} yrs exp
                        </span>
                        {user?.role !== 'worker' && w.phone && (
                          <a href={`tel:${w.phone}`} style={{ fontSize: '13.5px', color: 'var(--accent)', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <IconPhone size={13} color="var(--accent)" /> {w.phone}
                          </a>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', flexWrap: 'wrap' }}>
                        {user?.role === 'customer' && user?.id !== w.user?._id && (
                          <button
                            className="btn-primary"
                            style={{ flex: 1, padding: '10px 14px', fontSize: '14px' }}
                            onClick={() => openBookingModal(w)}
                            disabled={!w.available}
                          >
                            {w.available ? 'Book Now' : 'Busy'}
                          </button>
                        )}
                        <button
                          className="btn-secondary"
                          style={{ flex: user?.role === 'customer' ? '0 0 auto' : 1, padding: '10px 14px', fontSize: '14px' }}
                          onClick={() => toggleReviews(w._id)}
                        >
                          {expandedWorkerId === w._id ? 'Hide ▴' : `Reviews (${w.numReviews})`}
                        </button>
                      </div>

                      {expandedWorkerId === w._id && (
                        <div style={styles.reviewsListContainer} className="slide-up">
                          {!workerReviews[w._id] ? (
                            <div style={styles.reviewsLoader}><span style={styles.btnSpinner} /></div>
                          ) : workerReviews[w._id].length === 0 ? (
                            <p style={styles.noReviewsText}>No reviews written yet.</p>
                          ) : (
                            <div style={styles.reviewsScroll}>
                              {workerReviews[w._id].map(rev => (
                                <div key={rev._id} style={styles.reviewItem}>
                                  <div style={styles.reviewItemHeader}>
                                    <span style={styles.reviewItemAuthor}>{rev.customer?.name}</span>
                                  </div>
                                  {rev.comment && <p style={styles.reviewItemComment}>"{rev.comment}"</p>}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}

            {filteredWorkers.length === 0 && !loading && (
              <div className="glass-card" style={styles.emptyContainer}>
                <IconSearch size={38} color="var(--text-muted)" />
                <h3 style={{ fontSize: '19px' }}>No Workers Found</h3>
                <p style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
                  Try clearing your filters or searching in a nearby city.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      <BookingModal
        worker={bookingWorker}
        onClose={() => setBookingWorker(null)}
        onBooked={(w) => showToast(`Booking request sent to ${w.user?.name?.trim() || 'worker'}!`)}
      />

      {toastMsg && (
        <div style={styles.toastBanner} className="slide-up">
          <span>✓</span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    paddingBottom: '90px',
  },
  navbarWrap: {
    borderBottom: '1px solid var(--border-structural)',
    background: 'var(--nav-bg)',
    backdropFilter: 'blur(12px)',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
  },
  navbar: {
    maxWidth: '1280px',
    margin: '0 auto',
    padding: '12px 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  logoGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  logoIcon: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    background: 'var(--accent)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '15px',
    fontWeight: '800',
    fontFamily: 'var(--font-heading)',
  },
  logoText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '20px',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  logoSub: {
    color: 'var(--text-secondary)',
    fontSize: '13.5px',
  },
  navActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  navBtn: {
    padding: '8px 14px',
    fontSize: '14px',
  },
  profileBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '5px 12px 5px 5px',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-structural)',
    borderRadius: '10px',
  },
  userInitial: {
    width: '28px',
    height: '28px',
    borderRadius: '7px',
    background: 'var(--accent-subtle)',
    color: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '13px',
    fontFamily: 'var(--font-heading)',
  },
  userName: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
  heroWrap: {
    borderBottom: '1px solid var(--border-structural)',
    background: 'linear-gradient(180deg, var(--bg-tertiary) 0%, var(--bg-primary) 100%)',
    padding: '36px 20px 40px',
  },
  heroInner: {
    maxWidth: '1280px',
    margin: '0 auto',
  },
  eyebrowText: {
    color: 'var(--success)',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '10px',
  },
  heroTitle: {
    fontSize: 'clamp(26px, 3vw, 34px)',
    lineHeight: 1.15,
    marginBottom: '8px',
  },
  heroSubtitle: {
    fontSize: '15px',
    lineHeight: 1.55,
    color: 'var(--text-secondary)',
  },
  heroSearchBox: {
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  heroSearchRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  heroGpsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  inputBox: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '9px 12px',
    minHeight: '44px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '10px',
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: '15px',
    width: '100%',
    fontFamily: 'var(--font-body)',
  },
  radiusPill: {
    padding: '6px 12px',
    fontSize: '13px',
    fontWeight: 600,
    border: '1px solid',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  mainContent: {
    maxWidth: '1280px',
    margin: '0 auto',
    padding: '28px 20px 0',
  },
  stepCard: {
    padding: '16px 18px',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '14px',
  },
  stepNumber: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: 'var(--accent-subtle)',
    color: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '800',
    fontSize: '15px',
    fontFamily: 'var(--font-heading)',
    flexShrink: 0,
  },
  quickFilterStrip: {
    display: 'flex',
    gap: '8px',
    overflowX: 'auto',
    paddingBottom: '14px',
    marginBottom: '14px',
    borderBottom: '1px solid var(--border-structural)',
  },
  tradeChip: {
    padding: '10px 18px',
    minHeight: '44px',
    fontSize: '14.5px',
    fontWeight: '600',
    fontFamily: 'var(--font-body)',
    border: '1px solid',
    borderRadius: '24px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '18px',
    flexWrap: 'wrap',
    gap: '12px',
  },
  resultsHeading: {
    fontSize: '22px',
  },
  viewControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  viewBtn: {
    padding: '8px 14px',
    minHeight: '40px',
    fontSize: '13.5px',
    fontWeight: 600,
    border: '1px solid var(--border-structural)',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  workerRowCard: {
    padding: '18px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  workerGridCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  listTopRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '14px',
    flexWrap: 'wrap',
  },
  listBottomRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: '14px',
    flexWrap: 'wrap',
    paddingTop: '12px',
    borderTop: '1px solid var(--border-structural)',
  },
  specTopStrip: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '10px',
    borderBottom: '1px dashed var(--border-structural)',
  },
  statusBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    whiteSpace: 'nowrap',
    padding: '4px 10px',
    borderRadius: '20px',
    border: '1px solid',
    fontSize: '12.5px',
    fontWeight: '600',
  },
  avatar: {
    width: '48px',
    height: '48px',
    borderRadius: '12px',
    background: 'var(--accent-subtle)',
    border: '1px solid var(--border-structural)',
    color: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '19px',
    fontWeight: '800',
    fontFamily: 'var(--font-heading)',
    flexShrink: 0,
  },
  workerName: {
    fontSize: '18px',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  workerCity: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '14px',
    color: 'var(--text-secondary)',
  },
  distanceBadge: {
    padding: '2px 8px',
    background: 'var(--accent-subtle)',
    border: '1px solid var(--accent)',
    color: 'var(--accent)',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 600,
  },
  rateValue: {
    fontFamily: 'var(--font-heading)',
    fontSize: '19px',
    fontWeight: '800',
    color: 'var(--text-primary)',
  },
  skillsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  skillTag: {
    padding: '4px 10px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '8px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: '500',
  },
  bio: {
    fontSize: '14.5px',
    lineHeight: 1.55,
    color: 'var(--text-secondary)',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  metricsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '10px',
    flexWrap: 'wrap',
    gap: '8px',
  },
  btnSpinner: {
    width: '14px',
    height: '14px',
    border: '2px solid rgba(255,255,255,0.3)',
    borderTopColor: '#ffffff',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    display: 'inline-block',
  },
  reviewsListContainer: {
    marginTop: '6px',
    paddingTop: '14px',
    borderTop: '1px solid var(--border-structural)',
  },
  reviewsListTitle: {
    color: 'var(--text-primary)',
    fontSize: '14.5px',
    fontWeight: 700,
  },
  reviewsLoader: {
    display: 'flex',
    justifyContent: 'center',
    padding: '10px',
  },
  noReviewsText: {
    fontSize: '14px',
    color: 'var(--text-muted)',
  },
  reviewsScroll: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxHeight: '180px',
    overflowY: 'auto',
  },
  reviewItem: {
    padding: '12px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '10px',
  },
  reviewItemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px',
  },
  reviewItemAuthor: {
    fontSize: '13.5px',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
  reviewItemStars: {
    display: 'flex',
    gap: '2px',
  },
  reviewItemComment: {
    fontSize: '13.5px',
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
  },
  emptyContainer: {
    padding: '48px 24px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
  },
  toastBanner: {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '14px 20px',
    background: 'var(--success)',
    color: '#ffffff',
    borderRadius: '10px',
    fontWeight: '600',
    fontSize: '14.5px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
  },
};
