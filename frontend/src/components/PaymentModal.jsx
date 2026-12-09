import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import { 
  IconCreditCard, 
  IconReceipt, 
  IconCheckCircle, 
  IconAlertTriangle
} from './Icons';

export default function PaymentModal({ job, onClose, onPaymentSuccess }) {
  const [gatewayMode, setGatewayMode] = useState('card'); // 'card', 'upi', 'sandbox'
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [intentData, setIntentData] = useState(null);
  const [receipt, setReceipt] = useState(null);

  // Form Fields
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardHolder, setCardHolder] = useState('JAY GADHAVI');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('789');
  const [upiId, setUpiId] = useState('jay@oksbi');

  useEffect(() => {
    if (job) {
      if (job.paymentStatus === 'paid') {
        fetchExistingReceipt();
      } else {
        initiateIntent();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job]);

  const fetchExistingReceipt = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await API.get(`/payments/receipt/${job._id}`);
      setReceipt({
        receiptNumber: data.receiptNumber,
        paidAt: data.date,
        transactionId: data.transactionId,
        gateway: data.gateway,
        cardLast4: data.cardLast4,
        amount: data.pricing.serviceAmount
      });
    } catch (err) {
      console.error('Error fetching receipt:', err);
      setError(err.response?.data?.message || 'Failed to fetch receipt');
    } finally {
      setLoading(false);
    }
  };

  const initiateIntent = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await API.post('/payments/create-intent', {
        jobId: job._id,
        gateway: gatewayMode === 'upi' ? 'razorpay' : 'sandbox'
      });
      setIntentData(data);
    } catch (err) {
      console.error('Error initiating payment intent:', err);
      setError(err.response?.data?.message || 'Failed to initialize payment gateway');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessPayment = async (e) => {
    e?.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      // Simulate gateway transaction processing time (1.2s)
      await new Promise(r => setTimeout(r, 1200));

      const cardClean = cardNumber.replace(/\D/g, '');
      const last4 = cardClean.length >= 4 ? cardClean.slice(-4) : '4242';

      const { data } = await API.post('/payments/confirm', {
        jobId: job._id,
        transactionId: intentData?.intentId || `txn_${Date.now()}`,
        gateway: gatewayMode,
        cardLast4: last4
      });

      if (data.success) {
        setReceipt(data.receipt);
        if (onPaymentSuccess) {
          onPaymentSuccess(data.job, data.receipt);
        }
      } else {
        throw new Error(data.message || 'Payment could not be verified');
      }
    } catch (err) {
      console.error('Payment processing failed:', err);
      setError(err.response?.data?.message || err.message || 'Payment processing failed');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCardInput = (val) => {
    const v = val.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return val;
    }
  };

  if (!job) return null;

  const serviceAmount = intentData?.serviceAmount || Number(job.amount) || 500;
  const platformFee = intentData?.platformFee || Math.round(serviceAmount * 0.05);
  const totalAmount = intentData?.totalAmount || (serviceAmount + platformFee);
  const currencySymbol = '₹';

  return (
    <div style={styles.overlay} className="fade-in">
      <div className="glass-card" style={styles.modal}>
        {/* Modal Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.iconCircle}>
              {receipt ? <IconReceipt size={20} color="#ffffff" /> : <IconCreditCard size={20} color="#ffffff" />}
            </div>
            <div>
              <h2 style={styles.title}>{receipt ? 'Payment Receipt' : 'Secure Checkout'}</h2>
              <p style={styles.subtitle}>
                {receipt ? `Invoice #${receipt.receiptNumber}` : `Payment for '${job.skill}'`}
              </p>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {receipt ? (
          /* SUCCESS / RECEIPT VIEW */
          <div style={styles.receiptBody} className="fade-in">
            <div style={styles.successBanner}>
              <div style={styles.successIcon}>
                <IconCheckCircle size={36} color="#ffffff" />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', margin: '10px 0 4px 0', color: '#ffffff' }}>
                Payment Confirmed
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                Transaction completed & held securely in escrow until service completion.
              </p>
            </div>

            <div style={styles.receiptCard}>
              <div style={styles.receiptRow}>
                <span style={styles.receiptLabel}>Transaction ID</span>
                <span style={styles.receiptValMono}>{receipt.transactionId}</span>
              </div>
              <div style={styles.receiptRow}>
                <span style={styles.receiptLabel}>Worker</span>
                <span style={styles.receiptVal}>{job.worker?.user?.name || 'Assigned Worker'}</span>
              </div>
              <div style={styles.receiptRow}>
                <span style={styles.receiptLabel}>Service</span>
                <span style={styles.receiptVal}>{job.skill}</span>
              </div>
              <div style={styles.receiptRow}>
                <span style={styles.receiptLabel}>Payment Method</span>
                <span style={styles.receiptVal}>
                  {receipt.gateway === 'card' ? `Card (•••• ${receipt.cardLast4})` : receipt.gateway.toUpperCase()}
                </span>
              </div>
              <div style={styles.receiptRow}>
                <span style={styles.receiptLabel}>Paid At</span>
                <span style={styles.receiptVal}>
                  {new Date(receipt.paidAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>

              <div style={styles.divider}></div>

              <div style={styles.receiptRow}>
                <span style={styles.receiptLabel}>Worker Service Fee</span>
                <span style={styles.receiptVal}>{currencySymbol}{serviceAmount}</span>
              </div>
              <div style={styles.receiptRow}>
                <span style={styles.receiptLabel}>Platform & Escrow (5%)</span>
                <span style={styles.receiptVal}>{currencySymbol}{platformFee}</span>
              </div>
              <div style={{ ...styles.receiptRow, marginTop: '10px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <strong style={{ fontSize: '16px', color: '#ffffff' }}>Total Paid</strong>
                <strong style={{ fontSize: '18px', color: '#ffffff' }}>{currencySymbol}{totalAmount}</strong>
              </div>
            </div>

            <div style={styles.receiptActions}>
              <button 
                className="btn-secondary" 
                style={{ flex: 1 }}
                onClick={() => window.print()}
              >
                Print / Save PDF
              </button>
              <button 
                className="btn-primary" 
                style={{ flex: 1 }}
                onClick={onClose}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* CHECKOUT FORM VIEW */
          <div style={styles.body}>
            {error && (
              <div style={styles.errorAlert} className="fade-in">
                <IconAlertTriangle size={18} color="#ef4444" />
                <span>{error}</span>
              </div>
            )}

            {/* Gateway Mode Switcher */}
            <div style={styles.gatewayTabs}>
              <button
                type="button"
                style={{
                  ...styles.tabBtn,
                  ...(gatewayMode === 'card' ? styles.tabBtnActive : {})
                }}
                onClick={() => setGatewayMode('card')}
              >
                <IconCreditCard size={16} /> Credit / Debit Card
              </button>
              <button
                type="button"
                style={{
                  ...styles.tabBtn,
                  ...(gatewayMode === 'upi' ? styles.tabBtnActive : {})
                }}
                onClick={() => setGatewayMode('upi')}
              >
                ⚡ UPI / Razorpay
              </button>
              <button
                type="button"
                style={{
                  ...styles.tabBtn,
                  ...(gatewayMode === 'sandbox' ? styles.tabBtnActive : {})
                }}
                onClick={() => setGatewayMode('sandbox')}
              >
                🛠️ Instant Sandbox
              </button>
            </div>

            {/* Visual Glass Card Preview for Card mode */}
            {gatewayMode === 'card' && (
              <div style={styles.cardPreview} className="fade-in">
                <div style={styles.chipRow}>
                  <div style={styles.cardChip}></div>
                  <span style={styles.cardBrand}>SkillHire Pay</span>
                </div>
                <div style={styles.cardNumDisplay}>
                  {cardNumber || '•••• •••• •••• ••••'}
                </div>
                <div style={styles.cardBottomRow}>
                  <div>
                    <span style={styles.cardSmallLabel}>CARDHOLDER</span>
                    <div style={styles.cardValDisplay}>{cardHolder || 'FULL NAME'}</div>
                  </div>
                  <div>
                    <span style={styles.cardSmallLabel}>EXPIRES</span>
                    <div style={styles.cardValDisplay}>{cardExpiry || 'MM/YY'}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Inputs based on selected mode */}
            {gatewayMode === 'card' && (
              <div style={styles.inputGroup} className="fade-in">
                <div style={{ marginBottom: '12px' }}>
                  <label style={styles.label}>Card Number</label>
                  <input
                    type="text"
                    className="input-field"
                    style={styles.input}
                    value={cardNumber}
                    placeholder="4242 4242 4242 4242"
                    maxLength="19"
                    onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                  />
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <label style={styles.label}>Cardholder Name</label>
                  <input
                    type="text"
                    className="input-field"
                    style={styles.input}
                    value={cardHolder}
                    placeholder="Name as printed on card"
                    onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>Expiry Date</label>
                    <input
                      type="text"
                      className="input-field"
                      style={styles.input}
                      value={cardExpiry}
                      placeholder="MM/YY"
                      maxLength="5"
                      onChange={(e) => setCardExpiry(e.target.value)}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={styles.label}>CVC / CVV</label>
                    <input
                      type="password"
                      className="input-field"
                      style={styles.input}
                      value={cardCvc}
                      placeholder="•••"
                      maxLength="4"
                      onChange={(e) => setCardCvc(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {gatewayMode === 'upi' && (
              <div style={styles.inputGroup} className="fade-in">
                <div style={{ marginBottom: '14px' }}>
                  <label style={styles.label}>Virtual Payment Address (UPI ID)</label>
                  <input
                    type="text"
                    className="input-field"
                    style={styles.input}
                    value={upiId}
                    placeholder="yourname@okhdfcbank"
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>
                <div style={styles.upiPillList}>
                  {['@oksbi', '@okhdfcbank', '@paytm', '@ybl'].map((handle) => (
                    <button
                      key={handle}
                      type="button"
                      style={styles.upiPill}
                      onClick={() => {
                        const base = upiId.split('@')[0] || 'customer';
                        setUpiId(base + handle);
                      }}
                    >
                      {handle}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
                  A payment request collect notification will be authorized in your UPI app.
                </p>
              </div>
            )}

            {gatewayMode === 'sandbox' && (
              <div style={styles.sandboxBox} className="fade-in">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <IconCheckCircle size={18} color="#a1a1aa" />
                  <strong style={{ fontSize: '14px', color: '#ffffff' }}>Instant Test Simulator</strong>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                  Simulates a verified 200 OK payment response without touching real banking networks. All state transitions, receipts, worker earnings, and socket alerts run identically.
                </p>
              </div>
            )}

            {/* Order Summary Breakdown */}
            <div style={styles.summaryCard}>
              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Base Service Rate ({job.skill})</span>
                <span style={styles.summaryVal}>{currencySymbol}{serviceAmount}</span>
              </div>
              <div style={styles.summaryRow}>
                <span style={styles.summaryLabel}>Platform Fee (5%)</span>
                <span style={styles.summaryVal}>{currencySymbol}{platformFee}</span>
              </div>
              <div style={styles.summaryDivider}></div>
              <div style={styles.summaryTotalRow}>
                <span style={{ fontSize: '15px', fontWeight: '700', color: '#ffffff' }}>Total Payable</span>
                <span style={{ fontSize: '18px', fontWeight: '700', color: '#ffffff' }}>
                  {currencySymbol}{totalAmount}
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              className="btn-primary"
              style={{ ...styles.payBtn, opacity: submitting ? 0.7 : 1 }}
              onClick={handleProcessPayment}
              disabled={submitting || loading}
            >
              {submitting ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                  <div style={styles.btnSpinner}></div>
                  <span>Processing ₹{totalAmount}...</span>
                </div>
              ) : (
                `Pay ₹${totalAmount} Securely`
              )}
            </button>

            <div style={styles.securityFooter}>
              <span>🔒 256-bit SSL Encrypted & Escrow Protected</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px'
  },
  modal: {
    width: '100%',
    maxWidth: '520px',
    backgroundColor: 'rgba(18, 18, 22, 0.95)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '18px',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.85)',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 24px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
  },
  iconCircle: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#ffffff',
    margin: 0
  },
  subtitle: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    margin: '2px 0 0 0'
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: '18px',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '6px',
    lineHeight: 1
  },
  body: {
    padding: '24px'
  },
  gatewayTabs: {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    padding: '4px',
    borderRadius: '10px',
    border: '1px solid rgba(255, 255, 255, 0.06)'
  },
  tabBtn: {
    flex: 1,
    padding: '8px 10px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    transition: 'all 0.2s ease'
  },
  tabBtnActive: {
    backgroundColor: '#ffffff',
    color: '#09090b',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)'
  },
  cardPreview: {
    background: 'linear-gradient(135deg, #27272a 0%, #09090b 100%)',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '14px',
    padding: '18px 20px',
    marginBottom: '20px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.6)'
  },
  chipRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px'
  },
  cardChip: {
    width: '36px',
    height: '26px',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: '4px',
    border: '1px solid rgba(255, 255, 255, 0.3)'
  },
  cardBrand: {
    fontSize: '12px',
    fontWeight: '700',
    letterSpacing: '1px',
    color: 'rgba(255, 255, 255, 0.6)',
    textTransform: 'uppercase'
  },
  cardNumDisplay: {
    fontSize: '17px',
    fontWeight: '600',
    letterSpacing: '2px',
    color: '#ffffff',
    marginBottom: '14px',
    fontFamily: 'monospace'
  },
  cardBottomRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end'
  },
  cardSmallLabel: {
    fontSize: '9px',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: '0.5px'
  },
  cardValDisplay: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#ffffff'
  },
  inputGroup: {
    marginBottom: '18px'
  },
  label: {
    display: 'block',
    fontSize: '12px',
    fontWeight: '500',
    color: 'var(--text-secondary)',
    marginBottom: '6px'
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    color: '#ffffff',
    fontSize: '14px'
  },
  upiPillList: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
    marginTop: '6px'
  },
  upiPill: {
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    color: '#a1a1aa',
    borderRadius: '6px',
    padding: '4px 8px',
    fontSize: '11px',
    cursor: 'pointer'
  },
  sandboxBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '18px'
  },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '12px',
    padding: '14px 16px',
    marginBottom: '20px'
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginBottom: '6px'
  },
  summaryLabel: {
    color: 'var(--text-secondary)'
  },
  summaryVal: {
    color: '#ffffff',
    fontWeight: '500'
  },
  summaryDivider: {
    height: '1px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    margin: '8px 0'
  },
  summaryTotalRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  payBtn: {
    width: '100%',
    padding: '12px',
    fontSize: '15px',
    fontWeight: '600',
    borderRadius: '10px',
    cursor: 'pointer'
  },
  btnSpinner: {
    width: '18px',
    height: '18px',
    border: '2px solid rgba(0, 0, 0, 0.2)',
    borderTop: '2px solid #000000',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite'
  },
  securityFooter: {
    textAlign: 'center',
    marginTop: '12px',
    fontSize: '11px',
    color: 'var(--text-muted)'
  },
  errorAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    padding: '10px 12px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '16px'
  },
  // Receipt Styles
  receiptBody: {
    padding: '24px'
  },
  successBanner: {
    textAlign: 'center',
    marginBottom: '20px'
  },
  successIcon: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  receiptCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '20px'
  },
  receiptRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
    marginBottom: '8px'
  },
  receiptLabel: {
    color: 'var(--text-secondary)'
  },
  receiptVal: {
    color: '#ffffff',
    fontWeight: '500'
  },
  receiptValMono: {
    fontFamily: 'monospace',
    color: '#a1a1aa',
    fontSize: '12px'
  },
  divider: {
    height: '1px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    margin: '10px 0'
  },
  receiptActions: {
    display: 'flex',
    gap: '12px'
  }
};
