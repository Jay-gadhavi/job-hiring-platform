import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import API from '../api/axios';
import { IconLocation, IconTool } from './Icons';

export default function BookingModal({ worker, onClose, onBooked }) {
  const [selectedSkill, setSelectedSkill] = useState(worker?.skills?.[0] || '');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const cardRef = useRef(null);

  useEffect(() => {
    if (!worker) return;
    setSelectedSkill(worker.skills?.[0] || '');
    setDescription('');
    setAddress('');
    setError('');

    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { y: 20, opacity: 0, scale: 0.97 },
        { y: 0, opacity: 1, scale: 1, duration: 0.25, ease: 'power2.out' }
      );
    }
  }, [worker]);

  if (!worker) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please describe the work you need done.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await API.post('/jobs/request', {
        workerId: worker._id,
        skill: selectedSkill || worker.skills?.[0] || 'Service',
        description: description.trim(),
        address: address.trim(),
      });

      onBooked?.(worker);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send booking request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div ref={cardRef} className="glass-card" style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent)' }}>
              BOOKING REQUEST
            </span>
            <h2 style={styles.title}>Book {worker.user?.name?.trim() || 'Local Worker'}</h2>
            <p style={styles.subtitle}>
              <IconLocation size={13} color="var(--text-secondary)" /> {worker.city} · ₹{worker.hourlyRate || 350}/hour
            </p>
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn} aria-label="Close booking modal">
            ×
          </button>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          {worker.skills?.length > 1 ? (
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Select Service</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {worker.skills.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSkill(s)}
                    style={{
                      ...styles.skillChip,
                      background: selectedSkill === s ? 'var(--accent)' : 'var(--bg-inset)',
                      color: selectedSkill === s ? '#ffffff' : 'var(--text-primary)',
                      borderColor: selectedSkill === s ? 'var(--accent)' : 'var(--border-structural)',
                    }}
                  >
                    <IconTool size={13} color={selectedSkill === s ? '#ffffff' : 'var(--text-secondary)'} />
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div style={styles.selectedInfo}>
              <IconTool size={15} color="var(--accent)" />
              <span style={{ fontSize: '14px', fontWeight: 600 }}>
                Service: {selectedSkill || 'General Service'}
              </span>
            </div>
          )}

          <div style={styles.fieldGroup}>
            <label style={styles.label}>What work needs to be done? *</label>
            <textarea
              className="modern-input"
              style={{ height: '90px', resize: 'vertical' }}
              placeholder="e.g. Ceiling fan not spinning, kitchen tap leaking..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>Address / Landmark (Optional)</label>
            <input
              type="text"
              className="modern-input"
              placeholder="e.g. Near Gandhi Chowk, House No. 14"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          <div style={styles.footer}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting} style={{ flex: 1 }}>
              {submitting ? 'Sending Request...' : `Send Booking Request (₹${worker.hourlyRate || 350}/hr)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0, 0, 0, 0.55)',
    backdropFilter: 'blur(4px)',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
  },
  modal: {
    width: '100%',
    maxWidth: '480px',
    padding: '24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: '14px',
    marginBottom: '16px',
    borderBottom: '1px solid var(--border-structural)',
  },
  title: {
    fontSize: '21px',
    marginTop: '2px',
  },
  subtitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '13.5px',
    color: 'var(--text-secondary)',
    marginTop: '4px',
  },
  closeBtn: {
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '8px',
    width: '32px',
    height: '32px',
    fontSize: '18px',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    padding: '10px 12px',
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid #ef4444',
    borderRadius: '8px',
    color: '#ef4444',
    fontSize: '13.5px',
    marginBottom: '14px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '13.5px',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
  skillChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 12px',
    border: '1px solid',
    borderRadius: '8px',
    fontSize: '13.5px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  selectedInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 12px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '8px',
  },
  footer: {
    display: 'flex',
    gap: '10px',
    marginTop: '6px',
  },
};
