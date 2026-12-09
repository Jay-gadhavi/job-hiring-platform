import { useEffect, useState, useRef } from 'react';
import gsap from 'gsap';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell';
import ThemeToggle from '../components/ThemeToggle';
import {
  IconUser,
  IconClipboard,
  IconStatusDot,
  IconMessage,
  IconAlertTriangle,
  IconCreditCard,
  IconDollarSign,
  IconCheckCircle,
  IconReceipt
} from '../components/Icons';
import { useSocket } from '../context/SocketContext';
import ChatModal from '../components/ChatModal';
import DisputeModal from '../components/DisputeModal';
import PaymentModal from '../components/PaymentModal';

export default function WorkerDashboard() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [available, setAvailable] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [noProfile, setNoProfile] = useState(false);
  const [activeChatJob, setActiveChatJob] = useState(null);
  const [activeDisputeJob, setActiveDisputeJob] = useState(null);
  const [activeReceiptJob, setActiveReceiptJob] = useState(null);
  const [earningsData, setEarningsData] = useState(null);
  const navigate = useNavigate();

  const { socket } = useSocket();
  const listRef = useRef(null);

  useEffect(() => {
    fetchJobs();
    fetchProfile();
    fetchEarnings();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleJobUpdated = () => {
      fetchJobs();
      fetchEarnings();
    };
    socket.on('job_updated', handleJobUpdated);
    return () => socket.off('job_updated', handleJobUpdated);
  }, [socket]);

  useEffect(() => {
    if (loading || jobs.length === 0 || !listRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.job-row-anim', {
        y: 16,
        opacity: 0,
        duration: 0.42,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, listRef);
    return () => ctx.revert();
  }, [jobs, loading]);

  const fetchEarnings = async () => {
    try {
      const { data } = await API.get('/payments/worker-earnings');
      setEarningsData(data);
    } catch (err) {
      console.error('Failed to load earnings', err);
    }
  };

  const fetchProfile = async () => {
    try {
      const { data } = await API.get('/workers/my-profile');
      if (data) {
        setAvailable(data.available);
        setNoProfile(false);
      }
    } catch (err) {
      console.error('Failed to load profile details', err);
      if (err.response?.status === 404) {
        setNoProfile(true);
      }
    }
  };

  const toggleAvailability = async () => {
    setToggling(true);
    try {
      const { data } = await API.put('/workers/profile', { available: !available });
      if (data && data.worker) {
        setAvailable(data.worker.available);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update availability status');
    } finally {
      setToggling(false);
    }
  };

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/jobs/worker');
      setJobs(data);
      setNoProfile(false);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 404) {
        setNoProfile(true);
      } else {
        alert('Failed to load jobs');
      }
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    setActionId(id);
    try {
      await API.patch(`/jobs/${id}`, { status });
      fetchJobs();
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    } finally {
      setActionId(null);
    }
  };

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'accepted':
        return {
          background: 'var(--accent-subtle)',
          color: 'var(--accent)',
          border: '1px solid var(--accent)'
        };
      case 'rejected':
        return {
          background: '#0d0f12',
          color: '#6b7280',
          border: '1px solid #242933'
        };
      case 'completed':
        return {
          background: 'rgba(34, 197, 94, 0.12)',
          color: '#22c55e',
          border: '1px solid rgba(34, 197, 94, 0.4)'
        };
      default:
        return {
          background: 'var(--bg-inset)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)'
        };
    }
  };

  return (
    <div style={styles.container}>
      {/* Sticky Top Header */}
      <header style={styles.topBarWrap}>
        <div style={styles.topBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }} onClick={() => navigate('/')}>
              ← Back to Directory
            </button>
            <span className="hide-mobile" style={{ color: 'var(--text-secondary)', fontSize: '13.5px', fontWeight: 500 }}>
              Worker Dashboard
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }} onClick={() => navigate('/worker-profile')}>
              Edit Profile
            </button>
            <ThemeToggle />
            <NotificationBell />
          </div>
        </div>
      </header>

      <main style={styles.wrapper}>
        <div style={styles.header}>
          <div>
            <span style={{ color: 'var(--accent)', fontSize: '13px', fontWeight: 700 }}>INCOMING WORK</span>
            <h1 style={styles.title}>Job Requests</h1>
            <p style={styles.subtitle}>Turn on your availability, check earnings, and respond to customer bookings.</p>
          </div>

          {!noProfile && (
            <div className="glass-card" style={styles.statusPillBox}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconStatusDot active={available} size={9} />
                <span style={{ color: available ? '#16a34a' : 'var(--text-secondary)', fontSize: '14px', fontWeight: 600 }}>
                  {available ? 'Available for Work' : 'Currently Busy'}
                </span>
              </div>
              <button
                onClick={toggleAvailability}
                className={available ? 'btn-secondary' : 'btn-primary'}
                style={{ padding: '10px 16px', fontSize: '14px' }}
                disabled={toggling}
              >
                {toggling ? <span style={styles.btnSpinner} /> : (available ? 'Set Busy' : 'Go Online')}
              </button>
            </div>
          )}
        </div>

        {noProfile ? (
          <div className="glass-card" style={styles.emptyCard}>
            <IconUser size={42} color="#6b7280" />
            <h3 style={{ fontSize: '18px', marginTop: '12px' }}>Worker Profile Required</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '8px 0 20px' }}>
              Create your worker profile first to start receiving job requests and managing availability.
            </p>
            <button className="btn-primary" onClick={() => navigate('/worker-profile')}>
              Create Profile Now
            </button>
          </div>
        ) : (
          <>
            {/* 3-Column KPI Strip */}
            <div className="kpi-grid-3" style={{ marginBottom: '26px' }}>
              <div className="glass-card" style={styles.earningsCard}>
                <div style={styles.earningsIconCircle}>
                  <IconDollarSign size={18} color="var(--accent)" />
                </div>
                <div>
                  <span className="mono-label" style={styles.earningsLabel}>TOTAL EARNED</span>
                  <h3 style={styles.earningsValue}>₹{earningsData?.totalEarnings || 0}</h3>
                </div>
              </div>

              <div className="glass-card" style={styles.earningsCard}>
                <div style={styles.earningsIconCircle}>
                  <IconCreditCard size={18} color="var(--accent)" />
                </div>
                <div>
                  <span className="mono-label" style={styles.earningsLabel}>PENDING PAYOUTS</span>
                  <h3 style={styles.earningsValue}>₹{earningsData?.pendingEarnings || 0}</h3>
                </div>
              </div>

              <div className="glass-card" style={styles.earningsCard}>
                <div style={{ ...styles.earningsIconCircle, background: 'var(--success-bg)', borderColor: 'rgba(22, 163, 74, 0.25)' }}>
                  <IconCheckCircle size={18} color="var(--success)" />
                </div>
                <div>
                  <span className="mono-label" style={styles.earningsLabel}>PAID ORDERS</span>
                  <h3 style={styles.earningsValue}>{earningsData?.paidCount || 0} Settled</h3>
                </div>
              </div>
            </div>

            {/* Job Requests List */}
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[1, 2, 3].map(i => (
                  <div key={i} className="glass-card skeleton-box" style={{ height: '104px' }} />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="glass-card" style={styles.emptyCard}>
                <IconClipboard size={40} color="#6b7280" />
                <h3 style={{ fontSize: '18px', marginTop: '12px' }}>No Job Requests Yet</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>
                  When customers near your city request your skills, their dispatches will appear here.
                </p>
              </div>
            ) : (
              <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {jobs.map(job => (
                  <article key={job._id} className="glass-card job-row-anim" style={styles.jobRow}>
                    <div className="worker-row-grid">
                      {/* Col 1: Customer */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                        <div style={styles.customerAvatar}>
                          {(job.customer?.name?.[0] || 'C').toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <h3 style={styles.customerName}>{job.customer?.name}</h3>
                          <p style={styles.customerEmail}>{job.customer?.email}</p>
                        </div>
                      </div>

                      {/* Col 2: Job Details */}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="mono-label" style={styles.skillTag}>{job.skill}</span>
                          <span className="mono-label" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                            ₹{job.amount || 500}
                          </span>
                        </div>
                        <p style={styles.descText}>
                          {job.description || 'No description provided'}
                        </p>
                      </div>

                      {/* Col 3: Statuses */}
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="mono-label" style={{ ...styles.statusBadge, ...getStatusBadgeStyle(job.status) }}>
                          {job.status.toUpperCase()}
                        </span>
                        <span
                          className="mono-label"
                          style={{
                            ...styles.statusBadge,
                            background: job.paymentStatus === 'paid' ? 'var(--success-bg)' : 'var(--bg-inset)',
                            color: job.paymentStatus === 'paid' ? 'var(--success)' : 'var(--text-secondary)',
                            border: job.paymentStatus === 'paid' ? '1px solid rgba(22, 163, 74, 0.35)' : '1px solid var(--border-structural)',
                          }}
                        >
                          {job.paymentStatus === 'paid' ? 'PAID' : 'UNPAID'}
                        </span>
                      </div>

                      {/* Col 4: Actions */}
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                          className="btn-secondary"
                          style={styles.actionBtn}
                          onClick={() => setActiveChatJob(job)}
                        >
                          <IconMessage size={14} color="var(--text-primary)" />
                          <span>Chat</span>
                        </button>

                        <button
                          className="btn-secondary"
                          style={styles.actionBtn}
                          onClick={() => setActiveDisputeJob(job)}
                          title="Report an issue or dispute on this job"
                        >
                          <IconAlertTriangle size={14} color="#9ca3af" />
                          <span>Dispute</span>
                        </button>

                        {job.paymentStatus === 'paid' && (
                          <button
                            className="btn-secondary"
                            style={styles.actionBtn}
                            onClick={() => setActiveReceiptJob(job)}
                          >
                            <IconReceipt size={14} color="var(--text-primary)" />
                            <span>Receipt</span>
                          </button>
                        )}

                        {job.status === 'pending' && (
                          <>
                            <button
                              className="btn-primary"
                              style={styles.actionBtn}
                              onClick={() => updateStatus(job._id, 'accepted')}
                              disabled={actionId === job._id}
                            >
                              {actionId === job._id ? <span style={styles.btnSpinner} /> : 'Accept'}
                            </button>
                            <button
                              className="btn-secondary"
                              style={styles.actionBtn}
                              onClick={() => updateStatus(job._id, 'rejected')}
                              disabled={actionId === job._id}
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {job.status === 'accepted' && (
                          <button
                            className="btn-primary"
                            style={styles.actionBtn}
                            onClick={() => updateStatus(job._id, 'completed')}
                            disabled={actionId === job._id}
                          >
                            {actionId === job._id ? <span style={styles.btnSpinner} /> : 'Complete'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        <ChatModal
          isOpen={!!activeChatJob}
          onClose={() => setActiveChatJob(null)}
          job={activeChatJob}
          recipientName={activeChatJob?.customer?.name}
          recipientRole="Customer"
        />

        <DisputeModal
          isOpen={!!activeDisputeJob}
          onClose={() => setActiveDisputeJob(null)}
          job={activeDisputeJob}
        />

        {activeReceiptJob && (
          <PaymentModal
            job={activeReceiptJob}
            onClose={() => setActiveReceiptJob(null)}
          />
        )}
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
    maxWidth: '1320px',
    margin: '0 auto',
    padding: '12px 24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  wrapper: {
    maxWidth: '1320px',
    margin: '0 auto',
    padding: '32px 24px 0',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '26px',
    paddingBottom: '18px',
    borderBottom: '1px solid var(--border-structural)',
  },
  title: {
    fontSize: '28px',
    marginTop: '4px',
    marginBottom: '4px',
  },
  subtitle: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
  },
  statusPillBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '10px 14px',
  },
  earningsCard: {
    padding: '18px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  earningsIconCircle: {
    width: '42px',
    height: '42px',
    borderRadius: '10px',
    background: 'var(--accent-subtle)',
    border: '1px solid var(--border-structural)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  earningsLabel: {
    color: '#9ca3af',
    fontSize: '10.5px',
  },
  earningsValue: {
    fontFamily: 'var(--font-mono)',
    fontSize: '22px',
    marginTop: '2px',
  },
  jobRow: {
    padding: '16px 20px',
  },
  customerAvatar: {
    width: '42px',
    height: '42px',
    borderRadius: '4px',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-strong)',
    color: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '16px',
    fontFamily: 'var(--font-heading)',
    flexShrink: 0,
  },
  customerName: {
    fontSize: '16px',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  customerEmail: {
    fontSize: '12.5px',
    color: 'var(--text-secondary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  skillTag: {
    padding: '3px 8px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '3px',
    color: 'var(--text-primary)',
    fontSize: '10.5px',
  },
  descText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '6px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  statusBadge: {
    padding: '4px 9px',
    borderRadius: '3px',
    fontSize: '10.5px',
  },
  actionBtn: {
    padding: '10px 14px',
    fontSize: '14px',
  },
  emptyCard: {
    padding: '48px 24px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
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
};
