import { useState, useEffect } from 'react';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell';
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


export default function Home() {
  const [workers, setWorkers] = useState([]);
  const [skill, setSkill] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [requestingId, setRequestingId] = useState(null);
  const [useGps, setUseGps] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [radius, setRadius] = useState(25);
  const [locatingUser, setLocatingUser] = useState(false);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const [expandedWorkerId, setExpandedWorkerId] = useState(null);
  const [workerReviews, setWorkerReviews] = useState({});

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
    fetchWorkers(false, null, 25);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchWorkers = async (isGps = useGps, coords = gpsCoords, rad = radius) => {
    setLoading(true);
    try {
      let url = `/workers?skill=${encodeURIComponent(skill)}`;
      if (isGps && coords?.lat && coords?.lng) {
        url += `&lat=${coords.lat}&lng=${coords.lng}&radius=${rad}`;
      } else if (city) {
        url += `&city=${encodeURIComponent(city)}`;
      }
      const { data } = await API.get(url);
      setWorkers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setTimeout(() => setLoading(false), 500);
    }
  };

  const toggleGpsSearch = () => {
    if (useGps) {
      setUseGps(false);
      setGpsCoords(null);
      fetchWorkers(false, null, radius);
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
    if (useGps && gpsCoords) {
      fetchWorkers(true, gpsCoords, newRad);
    }
  };


  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const requestJob = async (workerId, skill, amount) => {
    setRequestingId(workerId);
    try {
      await API.post('/jobs/request', {
        workerId,
        skill,
        description: 'Need service',
        amount: amount || 500
      });
      alert('Job request sent successfully!');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to send request');
    } finally {
      setRequestingId(null);
    }
  };

  const getAvatarGradient = (name) => {
    const gradients = [
      'linear-gradient(135deg, #27272a 0%, #09090b 100%)',
      'linear-gradient(135deg, #3f3f46 0%, #18181b 100%)',
      'linear-gradient(135deg, #52525b 0%, #27272a 100%)',
      'linear-gradient(135deg, #71717a 0%, #3f3f46 100%)',
      'linear-gradient(135deg, #18181b 0%, #09090b 100%)',
    ];
    if (!name) return gradients[0];
    const charCodeSum = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return gradients[charCodeSum % gradients.length];
  };

  return (
    <div style={styles.container} className="fade-in">
      {/* Navbar */}
      <header className="glass-card" style={styles.navbar}>
        <div style={styles.logoGroup}>
          <div style={styles.logoIcon}>SH</div>
          <span style={styles.logoText}>SkillHire</span>
        </div>

        <div style={styles.navActions}>
          {user?.role === 'customer' && (
            <button className="btn-secondary" onClick={() => navigate('/my-requests')} style={styles.navBtn}>
              <IconClipboard size={15} color="#e4e4e7" />
              <span>My Requests</span>
            </button>
          )}

          {user?.role === 'worker' && (
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-secondary" onClick={() => navigate('/worker-profile')} style={styles.navBtn}>
                <IconUser size={15} color="#e4e4e7" />
                <span>My Profile</span>
              </button>
              <button className="btn-secondary" onClick={() => navigate('/dashboard')} style={styles.navBtn}>
                <IconDashboard size={15} color="#e4e4e7" />
                <span>Dashboard</span>
              </button>
            </div>
          )}

          {user?.role === 'admin' && (
            <button className="btn-primary" onClick={() => navigate('/admin')} style={styles.adminNavBtn}>
              <IconShield size={15} color="#09090b" />
              <span>Admin Panel</span>
            </button>
          )}


          <NotificationBell />

          <div style={styles.profileBadge}>
            <span style={styles.userInitial}>{(user?.name?.[0] || 'U').toUpperCase()}</span>
            <span style={styles.userName}>Hi, {user?.name}</span>
          </div>

          <button className="btn-secondary" onClick={logout} style={styles.logoutBtn}>
            Logout <IconArrowRight size={14} color="#e4e4e7" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section style={styles.heroSection}>
        <div style={styles.heroGlow}></div>
        <h1 style={styles.heroTitle}>Find & Book Skilled Workers Near You</h1>
        <p style={styles.heroSubtitle}>Connect with trusted electricians, plumbers, carpenters & local service providers in seconds.</p>

        {/* Search widget */}
        <div className="glass-card" style={styles.searchBar}>
          <div style={styles.searchField}>
            <span style={styles.fieldIcon}>
              <IconTool size={18} color="#a1a1aa" />
            </span>
            <input
              type="text"
              style={styles.searchInput}
              placeholder="What skill do you need? (e.g. electrician)"
              value={skill}
              onChange={e => setSkill(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && fetchWorkers()}
            />
          </div>
          
          <div style={styles.searchDivider}></div>

          {useGps ? (
            <div style={styles.gpsActiveField}>
              <span style={styles.fieldIcon}>
                <IconLocation size={18} color="#ffffff" />
              </span>
              <span style={styles.gpsActiveText}>
                GPS Active ({gpsCoords ? `${gpsCoords.lat.toFixed(2)}, ${gpsCoords.lng.toFixed(2)}` : 'Locating...'})
              </span>
              <div style={styles.radiusPills}>
                {[5, 10, 25, 50].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRadiusChange(r)}
                    style={{
                      ...styles.radiusPill,
                      background: radius === r ? '#ffffff' : 'rgba(255, 255, 255, 0.08)',
                      color: radius === r ? '#09090b' : '#a1a1aa'
                    }}
                  >
                    {r}km
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div style={styles.searchField}>
              <span style={styles.fieldIcon}>
                <IconLocation size={18} color="#a1a1aa" />
              </span>
              <input
                type="text"
                style={styles.searchInput}
                placeholder="City or location? (e.g. Mumbai)"
                value={city}
                onChange={e => setCity(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchWorkers()}
              />
            </div>
          )}

          <button
            type="button"
            className="btn-secondary"
            onClick={toggleGpsSearch}
            disabled={locatingUser}
            style={{
              ...styles.gpsToggleBtn,
              background: useGps ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
              border: useGps ? '1px solid rgba(255, 255, 255, 0.35)' : '1px solid rgba(255, 255, 255, 0.1)'
            }}
            title="Search using your current GPS coordinates"
          >
            <IconLocation size={15} color={useGps ? "#ffffff" : "#a1a1aa"} />
            <span>{locatingUser ? 'Locating...' : useGps ? 'GPS On' : 'Near Me'}</span>
          </button>

          <button className="btn-primary" onClick={() => fetchWorkers()} style={styles.searchBtn}>
            <IconSearch size={16} color="#09090b" />
            <span>Search</span>
          </button>
        </div>
      </section>

      {/* Main Content Area */}
      <main style={styles.mainContent}>
        {(() => {
          const currentUserId = user?.id || user?._id;
          const filteredWorkers = workers.filter(w => !currentUserId || String(w.user?._id) !== String(currentUserId));

          return (
            <>
              <div style={styles.sectionHeader}>
                <h2 style={styles.resultsHeading}>
                  {loading ? 'Searching Workers' : `${filteredWorkers.length} Available Workers`}
                </h2>
                <div style={styles.headingUnderline}></div>
              </div>

              {loading ? (
                <div style={styles.grid}>
                  {[1, 2, 3].map(i => (
                    <div key={i} className="glass-card skeleton-box" style={styles.skeletonCard}>
                      <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                        <div style={styles.skeletonAvatar} className="skeleton-box"></div>
                        <div style={{ flex: 1 }}>
                          <div style={styles.skeletonTitle} className="skeleton-box"></div>
                          <div style={styles.skeletonSubtitle} className="skeleton-box"></div>
                        </div>
                      </div>
                      <div style={styles.skeletonText} className="skeleton-box"></div>
                      <div style={styles.skeletonText} className="skeleton-box"></div>
                      <div style={styles.skeletonFooter} className="skeleton-box"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={styles.grid}>
                  {filteredWorkers.map(w => {
              const bgGradient = getAvatarGradient(w.user?.name);
              return (
                <div key={w._id} className="glass-card" style={styles.workerCard}>
                  {/* Card Header */}
                  <div style={styles.cardHeader}>
                    <div style={{ ...styles.avatar, background: bgGradient }}>
                      {(w.user?.name?.[0] || 'W').toUpperCase()}
                    </div>
                    <div style={styles.workerInfo}>
                      <h3 style={styles.workerName}>{w.user?.name}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <p style={styles.workerCity}>
                          <IconLocation size={14} color="#a1a1aa" /> {w.city}
                        </p>
                        {w.distanceKm !== undefined && (
                          <span style={styles.distanceBadge}>
                            📍 {w.distanceKm} km away
                          </span>
                        )}
                      </div>
                      <div style={styles.cardRating}>
                        {w.numReviews > 0 ? (
                          <>
                            <IconStar size={13} color="#ffffff" fill="#ffffff" />
                            <span style={styles.ratingVal}>{w.averageRating}</span>
                            <span style={styles.ratingCount}>({w.numReviews})</span>
                          </>
                        ) : (
                          <span style={styles.noRating}>
                            <IconStar size={13} color="#71717a" /> No ratings yet
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Skills tags */}
                  <div style={styles.skillsRow}>
                    {w.skills.map(s => (
                      <span key={s} style={styles.skillTag}>{s}</span>
                    ))}
                  </div>

                  {/* Experience and Rate */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <p style={{ ...styles.exp, margin: 0 }}>
                      <IconStar size={13} color="#a1a1aa" fill="#a1a1aa" /> <strong>{w.experience} years</strong> exp
                    </p>
                    <span style={styles.rateBadge}>₹{w.hourlyRate || 350}/hr</span>
                  </div>
                  <p style={styles.bio}>{w.bio || 'Professional skilled worker offering quality services at reasonable rates.'}</p>

                  {/* Footer status & details */}
                  <div style={styles.cardFooter}>
                    <div style={styles.statusBlock}>
                      <span
                        style={{
                          ...styles.statusPulse,
                          background: w.available ? '#ffffff' : '#52525b'
                        }}
                        className={w.available ? 'pulse-active' : ''}
                      ></span>
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: '600',
                          color: w.available ? '#ffffff' : '#a1a1aa'
                        }}
                      >
                        {w.available ? 'Available' : 'Busy'}
                      </span>
                    </div>

                    <span style={styles.phone}>
                      <IconPhone size={13} color="#a1a1aa" /> {w.phone}
                    </span>
                  </div>

                  {/* Customer Booking Option */}
                  {user?.role === 'customer' && user?.id !== w.user?._id && (
                    <button
                      className="btn-primary"
                      style={styles.bookBtn}
                      onClick={() => requestJob(w._id, w.skills[0], w.hourlyRate)}
                      disabled={requestingId === w._id}
                    >
                      {requestingId === w._id ? (
                        <span style={styles.btnSpinner}></span>
                      ) : (
                        `Hire (${w.skills[0] || 'Service'})`
                      )}
                    </button>
                  )}

                  {/* Reviews Toggle Button */}
                  <button
                    className="btn-secondary"
                    style={styles.toggleReviewsBtn}
                    onClick={() => toggleReviews(w._id)}
                  >
                    {expandedWorkerId === w._id ? 'Hide Reviews ▴' : `Read Reviews (${w.numReviews}) ▾`}
                  </button>

                  {/* Expanded Reviews list */}
                  {expandedWorkerId === w._id && (
                    <div style={styles.reviewsListContainer} className="slide-up">
                      <h4 style={styles.reviewsListTitle}>Customer Feedback</h4>
                      {!workerReviews[w._id] ? (
                        <div style={styles.reviewsLoader}>
                          <span style={styles.btnSpinner}></span>
                        </div>
                      ) : workerReviews[w._id].length === 0 ? (
                        <p style={styles.noReviewsText}>No feedback comments written yet.</p>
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
                                      size={11}
                                      color={idx < rev.rating ? '#ffffff' : '#3f3f46'}
                                      fill={idx < rev.rating ? '#ffffff' : 'none'}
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
                </div>
              );
            })}
          </div>
        )}

        {filteredWorkers.length === 0 && !loading && (
          <div className="glass-card" style={styles.emptyContainer}>
            <div style={styles.emptyIcon}>
              <IconSearch size={48} color="#71717a" />
            </div>
            <h3 style={styles.emptyTitle}>No Matching Workers Found</h3>
            <p style={styles.emptySubtitle}>Try adjusting your search filters or inputting a different skill or city.</p>
            <button className="btn-secondary" onClick={() => { setSkill(''); setCity(''); fetchWorkers(); }} style={{ marginTop: '16px' }}>
              Clear Search Filters
            </button>
          </div>
        )}
            </>
          );
        })()}
      </main>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'var(--bg-primary)',
    paddingBottom: '80px'
  },
  navbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 30px',
    margin: '20px auto',
    maxWidth: '1200px',
    width: 'calc(100% - 40px)',
    borderRadius: '16px',
    position: 'relative',
    zIndex: 1000
  },
  logoGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  logoIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    background: 'linear-gradient(135deg, #ffffff 0%, #52525b 100%)',
    color: '#09090b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '16px',
    fontWeight: '800',
    fontFamily: 'var(--font-heading)'
  },
  logoText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '20px',
    fontWeight: '800',
    background: 'linear-gradient(135deg, #fff 40%, var(--text-secondary) 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    letterSpacing: '-0.02em'
  },
  navActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  navBtn: {
    padding: '8px 16px',
    fontSize: '13px',
    height: '36px',
    borderRadius: '8px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px'
  },
  adminNavBtn: {
    padding: '8px 16px',
    fontSize: '13px',
    height: '36px',
    borderRadius: '8px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    boxShadow: '0 2px 10px rgba(255, 255, 255, 0.2)'
  },
  profileBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    padding: '4px 12px 4px 6px',
    borderRadius: '30px',
    height: '36px'
  },
  userInitial: {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    background: '#ffffff',
    color: '#09090b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '12px',
    fontWeight: '700'
  },
  userName: {
    fontSize: '13px',
    fontWeight: '500',
    color: 'var(--text-primary)'
  },
  logoutBtn: {
    padding: '8px 16px',
    fontSize: '13px',
    height: '36px',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    color: '#e4e4e7',
    background: 'rgba(255, 255, 255, 0.04)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px'
  },
  heroSection: {
    textAlign: 'center',
    padding: '60px 20px 80px',
    position: 'relative',
    maxWidth: '900px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  },
  heroGlow: {
    position: 'absolute',
    width: '500px',
    height: '200px',
    background: 'radial-gradient(ellipse, rgba(255, 255, 255, 0.08) 0%, transparent 60%)',
    top: '20%',
    zIndex: -1
  },
  heroTitle: {
    fontSize: '42px',
    fontWeight: '800',
    lineHeight: '1.2',
    background: 'linear-gradient(135deg, #ffffff 40%, #a1a1aa 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    marginBottom: '14px',
    fontFamily: 'var(--font-heading)'
  },
  heroSubtitle: {
    color: 'var(--text-secondary)',
    fontSize: '16px',
    maxWidth: '600px',
    lineHeight: '1.6',
    marginBottom: '40px'
  },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    padding: '8px 10px',
    borderRadius: '50px',
    background: 'rgba(18, 18, 21, 0.85)',
    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
    border: '1px solid rgba(255, 255, 255, 0.1)'
  },
  searchField: {
    display: 'flex',
    alignItems: 'center',
    flex: 1,
    padding: '0 16px',
    gap: '10px'
  },
  fieldIcon: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.9
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    fontSize: '14px',
    width: '100%',
    outline: 'none',
    fontFamily: 'var(--font-body)'
  },
  searchDivider: {
    width: '1px',
    height: '30px',
    background: 'rgba(255, 255, 255, 0.1)'
  },
  gpsActiveField: {
    display: 'flex',
    alignItems: 'center',
    flex: 1,
    padding: '0 16px',
    gap: '10px',
    flexWrap: 'nowrap'
  },
  gpsActiveText: {
    fontSize: '13px',
    color: '#ffffff',
    fontWeight: '600',
    whiteSpace: 'nowrap'
  },
  radiusPills: {
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
    marginLeft: 'auto'
  },
  radiusPill: {
    padding: '4px 10px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '700',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  gpsToggleBtn: {
    borderRadius: '30px',
    padding: '10px 18px',
    height: '42px',
    fontSize: '13px',
    marginRight: '6px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  searchBtn: {
    borderRadius: '30px',
    padding: '12px 28px',
    height: '46px',
    fontSize: '14px'
  },
  mainContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px'
  },
  sectionHeader: {
    marginBottom: '32px'
  },
  resultsHeading: {
    fontSize: '22px',
    fontFamily: 'var(--font-heading)',
    fontWeight: '700',
    color: 'var(--text-primary)'
  },
  headingUnderline: {
    width: '40px',
    height: '3px',
    background: '#ffffff',
    borderRadius: '2px',
    marginTop: '6px'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
    gap: '24px'
  },
  workerCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '280px',
    borderRadius: '16px'
  },
  cardHeader: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
    marginBottom: '16px'
  },
  avatar: {
    width: '56px',
    height: '56px',
    borderRadius: '14px',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '22px',
    fontWeight: '800',
    fontFamily: 'var(--font-heading)',
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
    border: '1px solid rgba(255, 255, 255, 0.1)'
  },
  workerInfo: {
    flex: 1
  },
  workerName: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#fff',
    marginBottom: '2px'
  },
  workerCity: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  distanceBadge: {
    fontSize: '11px',
    fontWeight: '700',
    color: '#09090b',
    background: '#ffffff',
    borderRadius: '12px',
    padding: '2px 8px',
    boxShadow: '0 2px 8px rgba(255, 255, 255, 0.2)'
  },
  skillsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '16px'
  },
  skillTag: {
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    color: '#e4e4e7',
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '600',
    letterSpacing: '0.02em'
  },
  exp: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginBottom: '10px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  bio: {
    fontSize: '13px',
    color: 'var(--text-muted)',
    lineHeight: '1.5',
    marginBottom: '20px',
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden'
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
    paddingTop: '16px',
    marginTop: 'auto'
  },
  statusBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  statusPulse: {
    width: '8px',
    height: '8px',
    borderRadius: '50%'
  },
  phone: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  bookBtn: {
    width: '100%',
    marginTop: '16px',
    height: '40px',
    fontSize: '13px',
    borderRadius: '8px'
  },
  rateBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '4px 10px',
    borderRadius: '12px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: '600'
  },
  emptyContainer: {
    padding: '60px 40px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    borderRadius: '16px',
    maxWidth: '500px',
    margin: '40px auto 0'
  },
  emptyIcon: {
    marginBottom: '16px',
    opacity: 0.9,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyTitle: {
    fontSize: '20px',
    fontWeight: '700',
    marginBottom: '6px'
  },
  emptySubtitle: {
    color: 'var(--text-secondary)',
    fontSize: '14px',
    lineHeight: '1.5'
  },
  skeletonCard: {
    padding: '24px',
    minHeight: '280px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    borderRadius: '16px'
  },
  skeletonAvatar: {
    width: '56px',
    height: '56px',
    borderRadius: '14px'
  },
  skeletonTitle: {
    height: '18px',
    width: '120px',
    marginBottom: '6px'
  },
  skeletonSubtitle: {
    height: '12px',
    width: '80px'
  },
  skeletonText: {
    height: '14px',
    width: '100%',
    marginTop: '16px'
  },
  skeletonFooter: {
    height: '24px',
    width: '100%',
    marginTop: '20px'
  },
  btnSpinner: {
    display: 'inline-block',
    width: '16px',
    height: '16px',
    border: '2px solid rgba(0,0,0,0.3)',
    borderTopColor: '#000',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite'
  },
  cardRating: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    marginTop: '4px',
    fontSize: '13px'
  },
  ratingVal: {
    fontWeight: '700',
    color: '#fff'
  },
  ratingCount: {
    color: 'var(--text-muted)',
    fontSize: '11px'
  },
  noRating: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  toggleReviewsBtn: {
    width: '100%',
    height: '36px',
    fontSize: '13px',
    borderRadius: '8px',
    marginTop: '12px',
    background: 'rgba(255,255,255,0.03)',
    border: '1px solid rgba(255,255,255,0.06)',
    color: 'var(--text-secondary)'
  },
  reviewsListContainer: {
    marginTop: '16px',
    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
    paddingTop: '16px',
    textAlign: 'left'
  },
  reviewsListTitle: {
    fontSize: '11px',
    fontWeight: '700',
    color: 'var(--text-muted)',
    marginBottom: '10px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  reviewsLoader: {
    display: 'flex',
    justifyContent: 'center',
    padding: '10px 0'
  },
  noReviewsText: {
    fontSize: '13px',
    color: 'var(--text-muted)',
    fontStyle: 'italic'
  },
  reviewsScroll: {
    maxHeight: '150px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    paddingRight: '6px'
  },
  reviewItem: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.04)',
    borderRadius: '6px',
    padding: '8px 10px'
  },
  reviewItemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px'
  },
  reviewItemAuthor: {
    fontSize: '12px',
    fontWeight: '600',
    color: 'var(--text-primary)'
  },
  reviewItemStars: {
    display: 'flex',
    gap: '2px'
  },
  reviewItemComment: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
    lineHeight: '1.4'
  }
};