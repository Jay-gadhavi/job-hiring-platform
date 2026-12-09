import { useEffect, useState, useRef } from 'react';
import gsap from 'gsap';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell';
import ThemeToggle from '../components/ThemeToggle';
import { IconClipboard, IconStar, IconMessage, IconAlertTriangle, IconCreditCard, IconReceipt } from '../components/Icons';
import { useSocket } from '../context/SocketContext';
import ChatModal from '../components/ChatModal';
import DisputeModal from '../components/DisputeModal';
import PaymentModal from '../components/PaymentModal';

export default function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { socket } = useSocket();

  const [activeReviewJobId, setActiveReviewJobId] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [activeChatJob, setActiveChatJob] = useState(null);
  const [activeDisputeJob, setActiveDisputeJob] = useState(null);
  const [activePaymentJob, setActivePaymentJob] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const listRef = useRef(null);

  useEffect(() => {
    if (!socket) return;
    const handleJobUpdated = () => fetchRequests();
    socket.on('job_updated', handleJobUpdated);
    return () => socket.off('job_updated', handleJobUpdated);
  }, [socket]);

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    if (loading || requests.length === 0 || !listRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.req-row-anim', {
        y: 16,
        opacity: 0,
        duration: 0.42,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, listRef);
    return () => ctx.revert();
  }, [requests, loading]);

  const handleReviewSubmit = async (e, jobId) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await API.post('/reviews', { jobId, rating, comment });
      alert('Thank you for your feedback!');
      setActiveReviewJobId(null);
      setRating(5);
      setComment('');
      fetchRequests();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const StarSelector = ({ value, onChange }) => (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map(star => (
        <span
          key={star}
          onClick={() => onChange(star)}
          style={{ cursor: 'pointer', display: 'inline-flex', opacity: star <= value ? 1 : 0.35 }}
        >
          <IconStar
            size={20}
            color={star <= value ? '#ff5500' : '#6b7280'}
            fill={star <= value ? '#ff5500' : 'none'}
          />
        </span>
      ))}
    </div>
  );

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/jobs/customer');
      setRequests(data);
    } catch (err) {
      console.error(err);
      alert('Failed to load your requests');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelJob = async (jobId) => {
    if (!window.confirm('Cancel this pending booking request?')) return;
    setCancellingId(jobId);
    try {
      await API.patch(`/jobs/${jobId}/cancel`);
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel request');
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'accepted':
        return { background: 'var(--accent-subtle)', color: 'var(--accent)', border: '1px solid var(--accent)' };
      case 'rejected':
      case 'cancelled':
        return { background: 'var(--bg-inset)', color: 'var(--text-muted)', border: '1px solid var(--border-structural)' };
      case 'completed':
        return { background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.4)' };
      default:
        return { background: 'var(--bg-inset)', color: 'var(--text-secondary)', border: '1px solid var(--border-strong)' };
    }
  };

  const getPaymentStatusStyle = (status) => {
    switch (status) {
      case 'paid':
        return { background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.4)' };
      case 'refunded':
        return { background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.35)' };
      default:
        return { background: 'var(--bg-inset)', color: 'var(--text-secondary)', border: '1px solid var(--border-structural)' };
    }
  };

  return (
    <div style={styles.container}>
      {/* Sticky Top Bar */}
      <header style={styles.topBarWrap}>
        <div style={styles.topBar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button className="btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }} onClick={() => navigate('/')}>
              ← Back to Directory
            </button>
            <span className="hide-mobile" style={{ color: 'var(--text-secondary)', fontSize: '13.5px', fontWeight: 500 }}>
              My Bookings
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ThemeToggle />
            <NotificationBell />
          </div>
        </div>
      </header>

      <main style={styles.wrapper}>
        <div style={styles.header}>
          <div>
            <span style={{ color: 'var(--accent)', fontSize: '13px', fontWeight: 700 }}>BOOKING HISTORY</span>
            <h1 style={styles.title}>My Job Requests</h1>
            <p style={styles.subtitle}>Check job status, chat with your worker, pay safely, and leave reviews.</p>
          </div>
          <span style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600 }}>
            Total: {requests.length}
          </span>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="glass-card skeleton-box" style={{ height: '110px' }} />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="glass-card" style={styles.emptyCard}>
            <IconClipboard size={42} color="var(--text-muted)" />
            <h3 style={{ fontSize: '18px', marginTop: '12px' }}>No Requests Sent Yet</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '400px', marginTop: '6px' }}>
              When you book a specialist from the directory, your live booking status will appear here.
            </p>
            <button className="btn-primary" onClick={() => navigate('/')} style={{ marginTop: '18px' }}>
              Find Specialists
            </button>
          </div>
        ) : (
          <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {requests.map(job => (
              <article key={job._id} className="glass-card req-row-anim" style={styles.card}>
                <div className="worker-row-grid">
                  {/* Col 1: Worker */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                    <div style={styles.workerAvatar}>
                      {(job.worker?.user?.name?.[0] || 'W').toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h3 style={styles.workerName}>{job.worker?.user?.name || 'Unknown Worker'}</h3>
                      <p style={styles.workerEmail}>{job.worker?.user?.email}</p>
                      <span className="mono-label" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                        {new Date(job.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  {/* Col 2: Skill & Amount */}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="mono-label" style={styles.skillTag}>{job.skill}</span>
                      <span className="mono-label" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        ₹{job.amount || 500}
                      </span>
                    </div>
                    <p style={styles.descText}>
                      {job.description || 'No additional description provided'}
                    </p>
                  </div>

                  {/* Col 3: Statuses */}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="mono-label" style={{ ...styles.statusBadge, ...getStatusStyle(job.status) }}>
                      {job.status.toUpperCase()}
                    </span>
                    <span className="mono-label" style={{ ...styles.statusBadge, ...getPaymentStatusStyle(job.paymentStatus) }}>
                      {job.paymentStatus === 'paid' ? 'PAID' : (job.paymentStatus === 'refunded' ? 'REFUNDED' : 'UNPAID')}
                    </span>
                  </div>

                  {/* Col 4: Actions */}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    {job.status === 'pending' && (
                      <button
                        className="btn-secondary"
                        style={styles.actionBtn}
                        onClick={() => handleCancelJob(job._id)}
                        disabled={cancellingId === job._id}
                      >
                        {cancellingId === job._id ? 'Cancelling...' : 'Cancel Request'}
                      </button>
                    )}
                    {job.status !== 'pending' && (
                      <button
                        className="btn-secondary"
                        style={styles.actionBtn}
                        onClick={() => setActiveChatJob(job)}
                      >
                        <IconMessage size={14} color="var(--text-primary)" />
                        <span>{job.status === 'accepted' ? 'Chat' : 'Chat History'}</span>
                      </button>
                    )}

                    <button
                      className="btn-secondary"
                      style={styles.actionBtn}
                      onClick={() => setActiveDisputeJob(job)}
                      title="Report an issue or dispute on this booking"
                    >
                      <IconAlertTriangle size={14} color="var(--text-secondary)" />
                      <span>Dispute</span>
                    </button>

                    {(job.status === 'accepted' || job.status === 'completed') && job.paymentStatus !== 'paid' && (
                      <button
                        className="btn-primary"
                        style={styles.actionBtn}
                        onClick={() => setActivePaymentJob(job)}
                      >
                        <IconCreditCard size={14} color="#ffffff" />
                        <span>Pay ₹{job.amount || 500}</span>
                      </button>
                    )}

                    {job.paymentStatus === 'paid' && (
                      <button
                        className="btn-secondary"
                        style={styles.actionBtn}
                        onClick={() => setActivePaymentJob(job)}
                      >
                        <IconReceipt size={14} color="var(--text-primary)" />
                        <span>Receipt</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Completion OTP Banner for Accepted Jobs */}
                {job.status === 'accepted' && job.completionOtp && (
                  <div style={styles.otpBanner}>
                    <div>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                        Work Completion Code:
                      </span>{' '}
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Share this 4-digit code with your worker only after the work is finished.
                      </span>
                    </div>
                    <span style={styles.otpCode}>{job.completionOtp}</span>
                  </div>
                )}

                {/* Review Section for Completed Jobs */}
                {job.status === 'completed' && (
                  <div style={styles.reviewSection}>
                    {job.review ? (
                      <div style={styles.reviewDisplay}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="mono-label" style={{ color: 'var(--accent)' }}>MY REVIEW</span>
                          <div style={{ display: 'flex', gap: '3px' }}>
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <IconStar
                                key={idx}
                                size={13}
                                color={idx < job.review.rating ? '#ff5500' : 'var(--border-strong)'}
                                fill={idx < job.review.rating ? '#ff5500' : 'none'}
                              />
                            ))}
                          </div>
                        </div>
                        {job.review.comment && <p style={styles.reviewComment}>"{job.review.comment}"</p>}
                      </div>
                    ) : activeReviewJobId === job._id ? (
                      <form onSubmit={(e) => handleReviewSubmit(e, job._id)} style={styles.reviewForm}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                          <span className="mono-label" style={{ color: 'var(--text-primary)' }}>RATE THIS SERVICE</span>
                          <StarSelector value={rating} onChange={setRating} />
                        </div>
                        <textarea
                          className="modern-input"
                          placeholder="Share your experience (optional)..."
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          style={{ height: '70px', resize: 'vertical' }}
                        />
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '8px 14px', fontSize: '12px' }}
                            onClick={() => {
                              setActiveReviewJobId(null);
                              setRating(5);
                              setComment('');
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="btn-primary"
                            style={{ padding: '8px 16px', fontSize: '12px' }}
                            disabled={submittingReview}
                          >
                            {submittingReview ? <span style={styles.btnSpinner} /> : 'Submit Review'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="btn-secondary"
                        style={{ padding: '8px 14px', fontSize: '12px' }}
                        onClick={() => {
                          setActiveReviewJobId(job._id);
                          setRating(5);
                          setComment('');
                        }}
                      >
                        <IconStar size={13} color="#ff5500" fill="#ff5500" />
                        <span>Leave a Review</span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        <ChatModal
          isOpen={!!activeChatJob}
          onClose={() => setActiveChatJob(null)}
          job={activeChatJob}
          recipientName={activeChatJob?.worker?.user?.name}
          recipientRole="Worker"
        />

        <DisputeModal
          isOpen={!!activeDisputeJob}
          onClose={() => setActiveDisputeJob(null)}
          job={activeDisputeJob}
        />

        {activePaymentJob && (
          <PaymentModal
            job={activePaymentJob}
            onClose={() => setActivePaymentJob(null)}
            onPaymentSuccess={() => fetchRequests()}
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
    gap: '12px',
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
  card: {
    padding: '18px 20px',
  },
  workerAvatar: {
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
  workerName: {
    fontSize: '16px',
    fontWeight: '700',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  workerEmail: {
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
  reviewSection: {
    marginTop: '14px',
    paddingTop: '14px',
    borderTop: '1px dashed var(--border-structural)',
  },
  reviewDisplay: {
    padding: '12px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  reviewComment: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
  },
  reviewForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    padding: '14px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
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
  otpBanner: {
    marginTop: '12px',
    padding: '10px 14px',
    borderRadius: '8px',
    background: 'var(--accent-subtle)',
    border: '1px solid var(--accent)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  otpCode: {
    fontFamily: 'var(--font-heading)',
    fontSize: '18px',
    fontWeight: '800',
    letterSpacing: '0.18em',
    color: 'var(--accent)',
    background: 'var(--bg-secondary)',
    padding: '4px 12px',
    borderRadius: '6px',
    border: '1px solid var(--accent)',
  },
};
