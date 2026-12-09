import { useEffect, useState } from 'react';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell';
import { IconUser, IconClipboard, IconStatusDot, IconMessage, IconAlertTriangle, IconCreditCard, IconDollarSign, IconCheckCircle, IconReceipt } from '../components/Icons';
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

    return () => {
      socket.off('job_updated', handleJobUpdated);
    };
  }, [socket]);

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
          background: 'rgba(255, 255, 255, 0.12)',
          color: '#ffffff',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        };
      case 'rejected':
        return {
          background: '#18181b',
          color: '#71717a',
          border: '1px solid #3f3f46'
        };
      case 'completed':
        return {
          background: '#ffffff',
          color: '#09090b',
          border: '1px solid #ffffff'
        };
      default: // pending
        return {
          background: 'rgba(255, 255, 255, 0.05)',
          color: '#a1a1aa',
          border: '1px solid rgba(255, 255, 255, 0.15)'
        };
    }
  };

  return (
    <div style={styles.container} className="fade-in">
      <div style={styles.blob1}></div>
      <div style={styles.blob2}></div>

      <div style={styles.wrapper}>
        <div style={styles.header}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <button className="btn-secondary" style={{ ...styles.backBtn, marginBottom: 0 }} onClick={() => navigate('/')}>
              ← Back to Home
            </button>
            <NotificationBell />
          </div>
          <h2 style={styles.title}>Incoming Job Requests</h2>
          <p style={styles.subtitle}>Review and respond to customers requesting your services</p>
        </div>

        {noProfile ? (
          <div className="glass-card fade-in" style={styles.emptyCard}>
            <span style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center' }}>
              <IconUser size={48} color="#71717a" />
            </span>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '6px' }}>Profile Required</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
              Please create a worker profile first to start receiving job requests and managing availability.
            </p>
            <button className="btn-primary" onClick={() => navigate('/worker-profile')}>
              Create Profile Now
            </button>
          </div>
        ) : (
          <>
            {/* Availability Toggle Banner */}
            <div className="glass-card fade-in" style={styles.statusCard}>
              <div style={styles.statusTextGroup}>
                <h3 style={styles.statusCardTitle}>Availability Status</h3>
                <p style={styles.statusCardSubtitle}>
                  <IconStatusDot active={available} size={8} />
                  {available 
                    ? 'Active & Available: You are visible in search results and can receive requests.' 
                    : 'Offline / Busy: You are hidden from search results.'}
                </p>
              </div>
              <button 
                onClick={toggleAvailability} 
                className={available ? "btn-primary" : "btn-secondary"} 
                style={{ 
                  ...styles.toggleBtn,
                  background: available ? '#ffffff' : 'rgba(255,255,255,0.06)',
                  color: available ? '#09090b' : '#ffffff'
                }}
                disabled={toggling}
              >
                {toggling ? <span style={styles.btnSpinner}></span> : (available ? 'Set Busy (Go Offline)' : 'Set Active (Go Online)')}
              </button>
            </div>

            {/* Financial & Earnings Overview */}
            <div style={styles.earningsGrid} className="fade-in">
              <div className="glass-card" style={styles.earningsCard}>
                <div style={styles.earningsIconCircle}>
                  <IconDollarSign size={20} color="#ffffff" />
                </div>
                <div>
                  <span style={styles.earningsLabel}>Total Earned</span>
                  <h3 style={styles.earningsValue}>₹{earningsData?.totalEarnings || 0}</h3>
                </div>
              </div>

              <div className="glass-card" style={styles.earningsCard}>
                <div style={styles.earningsIconCircle}>
                  <IconCreditCard size={20} color="#ffffff" />
                </div>
                <div>
                  <span style={styles.earningsLabel}>Pending Payouts</span>
                  <h3 style={styles.earningsValue}>₹{earningsData?.pendingEarnings || 0}</h3>
                </div>
              </div>

              <div className="glass-card" style={styles.earningsCard}>
                <div style={styles.earningsIconCircle}>
                  <IconCheckCircle size={20} color="#ffffff" />
                </div>
                <div>
                  <span style={styles.earningsLabel}>Paid Orders</span>
                  <h3 style={styles.earningsValue}>{earningsData?.paidCount || 0} Settled</h3>
                </div>
              </div>
            </div>

            {loading ? (
              <div style={styles.loadingWrapper}>
                <div style={styles.spinner}></div>
                <p style={{ marginTop: '14px', color: 'var(--text-secondary)' }}>Loading requests...</p>
              </div>
            ) : jobs.length === 0 ? (
              <div className="glass-card" style={styles.emptyCard}>
                <span style={{ marginBottom: '16px', display: 'flex', justifyContent: 'center' }}>
                  <IconClipboard size={48} color="#71717a" />
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '6px' }}>No Job Requests Yet</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                  Your profile is active. When customers near your city search for your skills, their job requests will appear here.
                </p>
              </div>
            ) : (
              <div style={styles.cardList}>
                {jobs.map(job => (
                  <div key={job._id} className="glass-card" style={styles.card}>
                    <div style={styles.cardHeader}>
                      <div style={styles.customerAvatar}>
                        {(job.customer?.name?.[0] || 'C').toUpperCase()}
                      </div>
                      <div style={styles.customerInfo}>
                        <h3 style={styles.customerName}>{job.customer?.name}</h3>
                        <p style={styles.customerEmail}>{job.customer?.email}</p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{
                          ...styles.statusBadge,
                          ...getStatusBadgeStyle(job.status)
                        }}>
                          {job.status.toUpperCase()}
                        </span>
                        <span style={{
                          ...styles.statusBadge,
                          background: job.paymentStatus === 'paid' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                          color: job.paymentStatus === 'paid' ? '#ffffff' : '#a1a1aa',
                          border: job.paymentStatus === 'paid' ? '1px solid rgba(255, 255, 255, 0.35)' : '1px solid rgba(255, 255, 255, 0.12)'
                        }}>
                          {job.paymentStatus === 'paid' ? 'PAID' : 'UNPAID'}
                        </span>
                      </div>
                    </div>

                    <div style={styles.cardBody}>
                      <p style={styles.detailRow}>
                        <strong style={{ color: 'var(--text-secondary)' }}>Skill Needed:</strong>{' '}
                        <span style={styles.skillTag}>{job.skill}</span>
                      </p>
                      <p style={styles.detailRow}>
                        <strong style={{ color: 'var(--text-secondary)' }}>Service Rate:</strong>{' '}
                        <span style={{ color: '#ffffff', fontWeight: '600' }}>₹{job.amount || 500}</span>
                      </p>
                      <p style={styles.detailRow}>
                        <strong style={{ color: 'var(--text-secondary)' }}>Description:</strong>{' '}
                        <span style={{ color: 'var(--text-primary)' }}>{job.description || 'No description provided'}</span>
                      </p>
                    </div>

                    <div style={styles.cardActions}>
                      <button
                        className="btn-secondary"
                        style={styles.chatBtn}
                        onClick={() => setActiveChatJob(job)}
                      >
                        <IconMessage size={15} color="#fff" />
                        <span>Chat</span>
                      </button>

                      <button
                        className="btn-secondary"
                        style={styles.disputeBtn}
                        onClick={() => setActiveDisputeJob(job)}
                        title="Report an issue or dispute on this job"
                      >
                        <IconAlertTriangle size={14} color="#a1a1aa" />
                        <span>Dispute</span>
                      </button>

                      {job.paymentStatus === 'paid' && (
                        <button
                          className="btn-secondary"
                          style={styles.receiptBtn}
                          onClick={() => setActiveReceiptJob(job)}
                        >
                          <IconReceipt size={14} color="#ffffff" />
                          <span>Receipt</span>
                        </button>
                      )}


                      {job.status === 'pending' && (
                        <>
                          <button
                            className="btn-primary"
                            style={styles.acceptBtn}
                            onClick={() => updateStatus(job._id, 'accepted')}
                            disabled={actionId === job._id}
                          >
                            {actionId === job._id ? <span style={styles.btnSpinner}></span> : 'Accept Job'}
                          </button>

                          <button
                            className="btn-secondary"
                            style={styles.rejectBtn}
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
                          style={styles.completeBtn}
                          onClick={() => updateStatus(job._id, 'completed')}
                          disabled={actionId === job._id}
                        >
                          {actionId === job._id ? <span style={styles.btnSpinner}></span> : 'Mark as Completed'}
                        </button>
                      )}
                    </div>
                  </div>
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


      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    padding: '40px 20px',
    position: 'relative',
    overflow: 'hidden'
  },
  blob1: {
    position: 'absolute',
    width: '400px',
    height: '400px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(255, 255, 255, 0.05) 0%, transparent 70%)',
    top: '-10%',
    right: '10%',
    zIndex: 0,
    pointerEvents: 'none'
  },
  blob2: {
    position: 'absolute',
    width: '350px',
    height: '350px',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(255, 255, 255, 0.03) 0%, transparent 70%)',
    bottom: '5%',
    left: '10%',
    zIndex: 0,
    pointerEvents: 'none'
  },
  wrapper: {
    maxWidth: '700px',
    margin: '0 auto',
    position: 'relative',
    zIndex: 1
  },
  header: {
    marginBottom: '32px'
  },
  backBtn: {
    padding: '8px 16px',
    fontSize: '13px',
    borderRadius: '8px',
    marginBottom: '20px'
  },
  title: {
    fontSize: '28px',
    fontWeight: '800',
    background: 'linear-gradient(135deg, #fff 40%, var(--text-secondary) 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    marginBottom: '6px',
    fontFamily: 'var(--font-heading)'
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: '14px',
    lineHeight: '1.5'
  },
  loadingWrapper: {
    textAlign: 'center',
    padding: '60px'
  },
  spinner: {
    display: 'inline-block',
    width: '32px',
    height: '32px',
    border: '3px solid rgba(255,255,255,0.2)',
    borderTopColor: '#ffffff',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite'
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
  emptyCard: {
    padding: '60px 40px',
    textAlign: 'center',
    borderRadius: '16px'
  },
  cardList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  card: {
    padding: '24px',
    borderRadius: '16px'
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    borderBottom: '1px solid rgba(255,255,255,0.06)',
    paddingBottom: '16px',
    marginBottom: '16px'
  },
  customerAvatar: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: 'var(--text-primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '18px',
    fontWeight: '700'
  },
  customerInfo: {
    flex: 1
  },
  customerName: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#fff'
  },
  customerEmail: {
    fontSize: '12px',
    color: 'var(--text-muted)'
  },
  statusBadge: {
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.05em'
  },
  cardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginBottom: '16px'
  },
  detailRow: {
    fontSize: '14px',
    lineHeight: '1.5'
  },
  skillTag: {
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    color: '#f4f4f5',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: '600'
  },
  cardActions: {
    display: 'flex',
    gap: '12px',
    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
    paddingTop: '16px'
  },
  chatBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '0 16px',
    height: '38px',
    fontSize: '13px',
    borderRadius: '8px',
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    color: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  disputeBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '0 14px',
    height: '38px',
    fontSize: '13px',
    borderRadius: '8px',
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: '#a1a1aa',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  acceptBtn: {
    flex: 1,
    height: '38px',
    fontSize: '13px',
    background: '#ffffff',
    color: '#09090b',
    boxShadow: '0 4px 12px rgba(255, 255, 255, 0.15)'
  },
  completeBtn: {
    flex: 1,
    height: '38px',
    fontSize: '13px',
    background: '#ffffff',
    color: '#09090b',
    boxShadow: '0 4px 12px rgba(255, 255, 255, 0.15)'
  },
  rejectBtn: {
    flex: 1,
    height: '38px',
    fontSize: '13px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    background: 'rgba(255, 255, 255, 0.04)',
    color: '#a1a1aa'
  },
  statusCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 24px',
    borderRadius: '16px',
    marginBottom: '32px',
    gap: '20px'
  },
  statusTextGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    flex: 1
  },
  statusCardTitle: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#fff',
    fontFamily: 'var(--font-heading)'
  },
  statusCardSubtitle: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    display: 'flex',
    alignItems: 'center'
  },
  toggleBtn: {
    padding: '10px 20px',
    fontSize: '13px',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
    border: '1px solid rgba(255,255,255,0.15)',
    whiteSpace: 'nowrap',
    transition: 'all var(--transition-fast)'
  },
  receiptBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '0 14px',
    height: '38px',
    fontSize: '13px',
    borderRadius: '8px',
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    color: '#ffffff',
    cursor: 'pointer'
  },
  earningsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px',
    marginBottom: '32px'
  },
  earningsCard: {
    padding: '20px',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    border: '1px solid rgba(255, 255, 255, 0.1)'
  },
  earningsIconCircle: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  earningsLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    fontWeight: '500',
    display: 'block',
    marginBottom: '2px'
  },
  earningsValue: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#ffffff',
    margin: 0
  }
};