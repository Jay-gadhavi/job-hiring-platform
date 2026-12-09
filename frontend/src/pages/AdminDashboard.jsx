import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell';
import ThemeToggle from '../components/ThemeToggle';
import {
  IconShield,
  IconUser,
  IconClipboard,
  IconStar,
  IconAlertTriangle,
  IconTrash,
  IconCheck,
  IconSearch
} from '../components/Icons';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('disputes');
  const [stats, setStats] = useState(null);
  const [disputes, setDisputes] = useState([]);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [disputeFilter, setDisputeFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [updatingDisputeId, setUpdatingDisputeId] = useState(null);
  const [editingDisputeId, setEditingDisputeId] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [actionMessage, setActionMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
    fetchDisputes();
    fetchUsers();
    fetchJobs();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await API.get('/admin/stats');
      setStats(data);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    }
  };

  const fetchDisputes = async () => {
    try {
      const { data } = await API.get('/disputes');
      setDisputes(data);
    } catch (err) {
      console.error('Failed to load disputes:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data } = await API.get('/admin/users');
      setUsers(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  const fetchJobs = async () => {
    try {
      const { data } = await API.get('/admin/jobs');
      setJobs(data);
    } catch (err) {
      console.error('Failed to load jobs:', err);
    }
  };

  const handleUpdateDispute = async (id, newStatus) => {
    setUpdatingDisputeId(id);
    try {
      const notes = resolutionNotes[id] || '';
      const { data } = await API.patch(`/disputes/${id}`, {
        status: newStatus,
        resolutionNotes: notes
      });
      setActionMessage(`Dispute status updated to ${newStatus.replace('_', ' ').toUpperCase()}`);
      setTimeout(() => setActionMessage(''), 3000);
      setEditingDisputeId(null);
      setDisputes(prev => prev.map(d => (d._id === id ? data : d)));
      fetchStats();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to update dispute');
    } finally {
      setUpdatingDisputeId(null);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await API.patch(`/admin/users/${userId}/role`, { role: newRole });
      setActionMessage(`User role updated to ${newRole}`);
      setTimeout(() => setActionMessage(''), 3000);
      fetchUsers();
      fetchStats();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to update role');
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete user account "${userName}"? This cannot be undone.`)) {
      return;
    }

    try {
      await API.delete(`/admin/users/${userId}`);
      setActionMessage(`User "${userName}" was removed`);
      setTimeout(() => setActionMessage(''), 3000);
      fetchUsers();
      fetchStats();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const filteredDisputes = disputes.filter(d => disputeFilter === 'all' || d.status === disputeFilter);

  const filteredUsers = users.filter(u => {
    const q = userSearch.toLowerCase();
    return u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.role?.toLowerCase().includes(q);
  });

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'resolved':
        return { background: 'rgba(34, 197, 94, 0.12)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.4)' };
      case 'under_review':
        return { background: 'var(--accent-subtle)', color: 'var(--accent)', border: '1px solid var(--accent)' };
      case 'dismissed':
        return { background: 'var(--bg-inset)', color: 'var(--text-muted)', border: '1px solid var(--border-structural)' };
      default:
        return { background: 'var(--bg-inset)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' };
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
              Admin Moderation
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.adminBadge}>
              <IconShield size={14} color="#ffffff" />
              <span className="mono-label" style={{ color: '#ffffff', fontSize: '10.5px' }}>ADMIN ACCESS</span>
            </div>
            <ThemeToggle />
            <NotificationBell />
          </div>
        </div>
      </header>

      <main style={styles.wrapper}>
        <div style={styles.header}>
          <span style={{ color: 'var(--accent)', fontSize: '13px', fontWeight: 700 }}>ADMINISTRATION</span>
          <h1 style={styles.pageTitle}>Admin &amp; Moderation Suite</h1>
          <p style={styles.pageSubtitle}>Platform analytics, user moderation, and dispute resolution.</p>
        </div>

        {actionMessage && (
          <div style={styles.alertBar} className="slide-up">
            <IconCheck size={16} color="#22c55e" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* 4-Column KPI Strip */}
        {stats && (
          <div className="kpi-grid-4" style={{ marginBottom: '26px' }}>
            <div className="glass-card" style={styles.metricCard}>
              <div style={styles.metricHeader}>
                <span className="mono-label" style={styles.metricLabel}>TOTAL USERS</span>
                <IconUser size={16} color="var(--text-secondary)" />
              </div>
              <div style={styles.metricValue}>{stats.totalUsers}</div>
              <p style={styles.metricSub}>{stats.totalCustomers} Customers • {stats.totalWorkers} Workers</p>
            </div>

            <div className="glass-card" style={styles.metricCard}>
              <div style={styles.metricHeader}>
                <span className="mono-label" style={styles.metricLabel}>TOTAL BOOKINGS</span>
                <IconClipboard size={16} color="var(--text-secondary)" />
              </div>
              <div style={styles.metricValue}>{stats.totalJobs}</div>
              <p style={styles.metricSub}>{stats.completedJobs} Completed ({stats.totalJobs ? Math.round((stats.completedJobs / stats.totalJobs) * 100) : 0}%)</p>
            </div>

            <div className="glass-card" style={styles.metricCard}>
              <div style={styles.metricHeader}>
                <span className="mono-label" style={styles.metricLabel}>OPEN DISPUTES</span>
                <IconAlertTriangle size={16} color="#ff5500" />
              </div>
              <div style={styles.metricValue}>{stats.openDisputes}</div>
              <p style={styles.metricSub}>{stats.resolvedDisputes} Resolved / Dismissed</p>
            </div>

            <div className="glass-card" style={styles.metricCard}>
              <div style={styles.metricHeader}>
                <span className="mono-label" style={styles.metricLabel}>TOTAL REVIEWS</span>
                <IconStar size={16} color="#ff5500" />
              </div>
              <div style={styles.metricValue}>{stats.totalReviews}</div>
              <p style={styles.metricSub}>Customer feedback entries</p>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div style={styles.tabBar}>
          <button
            style={{ ...styles.tabBtn, ...(activeTab === 'disputes' ? styles.activeTabBtn : {}) }}
            onClick={() => setActiveTab('disputes')}
          >
            <IconAlertTriangle size={15} color={activeTab === 'disputes' ? '#ffffff' : 'var(--text-secondary)'} />
            <span>Disputes ({disputes.filter(d => d.status === 'open' || d.status === 'under_review').length})</span>
          </button>

          <button
            style={{ ...styles.tabBtn, ...(activeTab === 'users' ? styles.activeTabBtn : {}) }}
            onClick={() => setActiveTab('users')}
          >
            <IconUser size={15} color={activeTab === 'users' ? '#ffffff' : 'var(--text-secondary)'} />
            <span>User Moderation ({users.length})</span>
          </button>

          <button
            style={{ ...styles.tabBtn, ...(activeTab === 'jobs' ? styles.activeTabBtn : {}) }}
            onClick={() => setActiveTab('jobs')}
          >
            <IconClipboard size={15} color={activeTab === 'jobs' ? '#ffffff' : 'var(--text-secondary)'} />
            <span>All Bookings ({jobs.length})</span>
          </button>
        </div>

        {/* TAB 1: DISPUTES PANEL */}
        {activeTab === 'disputes' && (
          <div className="fade-in">
            <div style={styles.filterPills}>
              {['all', 'open', 'under_review', 'resolved', 'dismissed'].map(f => (
                <button
                  key={f}
                  onClick={() => setDisputeFilter(f)}
                  className="mono-label"
                  style={{
                    ...styles.filterPill,
                    background: disputeFilter === f ? 'var(--accent)' : 'var(--bg-secondary)',
                    color: disputeFilter === f ? '#ffffff' : 'var(--text-secondary)',
                    borderColor: disputeFilter === f ? 'var(--accent)' : 'var(--border-structural)',
                  }}
                >
                  {f.replace('_', ' ')}
                </button>
              ))}
            </div>

            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[1, 2].map(i => <div key={i} className="glass-card skeleton-box" style={{ height: '140px' }} />)}
              </div>
            ) : filteredDisputes.length === 0 ? (
              <div className="glass-card" style={styles.emptyCard}>
                <IconCheck size={38} color="var(--text-muted)" />
                <h3 style={{ fontSize: '18px', marginTop: '10px' }}>No Disputes Found</h3>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  All customer and worker interactions are currently smooth and resolved.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {filteredDisputes.map(dispute => (
                  <div key={dispute._id} className="glass-card" style={styles.disputeCard}>
                    <div style={styles.disputeHeader}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <span className="mono-label" style={styles.disputeReasonBadge}>{dispute.reason}</span>
                          <span className="mono-label" style={{ ...styles.disputeStatusBadge, ...getStatusBadgeStyle(dispute.status) }}>
                            {dispute.status.replace('_', ' ')}
                          </span>
                        </div>
                        <h3 style={styles.disputeJobTitle}>
                          Job: <strong>{dispute.job?.skill || 'Service'}</strong>
                        </h3>
                      </div>
                      <span className="mono-label" style={{ color: 'var(--text-muted)' }}>
                        {new Date(dispute.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div style={styles.partiesRow}>
                      <div style={styles.partyBox}>
                        <span className="mono-label" style={styles.partyLabel}>RAISED BY</span>
                        <span style={styles.partyName}>{dispute.raisedBy?.name} ({dispute.raisedBy?.role})</span>
                        <span style={styles.partyEmail}>{dispute.raisedBy?.email}</span>
                      </div>
                      <div style={styles.partyBox}>
                        <span className="mono-label" style={styles.partyLabel}>REPORTED AGAINST</span>
                        <span style={styles.partyName}>{dispute.against?.name} ({dispute.against?.role})</span>
                        <span style={styles.partyEmail}>{dispute.against?.email}</span>
                      </div>
                    </div>

                    <div style={styles.disputeBody}>
                      <span className="mono-label" style={{ color: 'var(--text-muted)' }}>DISPUTE DETAILS</span>
                      <p style={styles.disputeDesc}>{dispute.description}</p>
                    </div>

                    {dispute.resolutionNotes && (
                      <div style={styles.resolutionBox}>
                        <span className="mono-label" style={{ color: 'var(--accent)' }}>RESOLUTION NOTES</span>
                        <p style={styles.resolutionText}>{dispute.resolutionNotes}</p>
                        {dispute.resolvedBy && (
                          <span className="mono-label" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                            Resolved by Admin: {dispute.resolvedBy.name || 'Admin'}
                          </span>
                        )}
                      </div>
                    )}

                    {(dispute.status === 'resolved' || dispute.status === 'dismissed') && editingDisputeId !== dispute._id ? (
                      <div style={styles.resolvedFooter}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <IconCheck size={15} color="#22c55e" />
                          <span className="mono-label" style={{ color: 'var(--text-primary)' }}>
                            DISPUTE IS {dispute.status.toUpperCase()}
                          </span>
                        </div>
                        <button
                          className="btn-secondary"
                          style={{ padding: '7px 12px', fontSize: '12px' }}
                          onClick={() => setEditingDisputeId(dispute._id)}
                        >
                          Modify Status
                        </button>
                      </div>
                    ) : null}

                    {(dispute.status === 'open' || dispute.status === 'under_review' || editingDisputeId === dispute._id) && (
                      <div style={styles.disputeActions}>
                        <input
                          type="text"
                          className="modern-input"
                          placeholder="Admin resolution notes / summary..."
                          value={resolutionNotes[dispute._id] || dispute.resolutionNotes || ''}
                          onChange={(e) => setResolutionNotes({ ...resolutionNotes, [dispute._id]: e.target.value })}
                          style={{ flex: 1, minWidth: '220px' }}
                        />

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {editingDisputeId === dispute._id && (
                            <button
                              className="btn-secondary"
                              onClick={() => setEditingDisputeId(null)}
                              style={{ padding: '9px 14px', fontSize: '12px' }}
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            className="btn-secondary"
                            onClick={() => handleUpdateDispute(dispute._id, 'under_review')}
                            disabled={updatingDisputeId === dispute._id || dispute.status === 'under_review'}
                            style={{ padding: '9px 14px', fontSize: '12px' }}
                          >
                            Under Review
                          </button>
                          <button
                            className="btn-primary"
                            onClick={() => handleUpdateDispute(dispute._id, 'resolved')}
                            disabled={updatingDisputeId === dispute._id || dispute.status === 'resolved'}
                            style={{ padding: '9px 16px', fontSize: '12px' }}
                          >
                            Resolve
                          </button>
                          <button
                            className="btn-secondary"
                            onClick={() => handleUpdateDispute(dispute._id, 'dismissed')}
                            disabled={updatingDisputeId === dispute._id || dispute.status === 'dismissed'}
                            style={{ padding: '9px 14px', fontSize: '12px' }}
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: USER MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="fade-in">
            <div style={styles.searchBar}>
              <IconSearch size={16} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="Search users by name, email, or role..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={styles.searchInput}
              />
            </div>

            <div className="glass-card" style={styles.tableCard}>
              <div style={styles.tableHeader}>
                <span className="mono-label" style={{ flex: 2 }}>USER</span>
                <span className="mono-label" style={{ flex: 1 }}>ROLE</span>
                <span className="mono-label" style={{ flex: 1.5 }}>DETAILS</span>
                <span className="mono-label" style={{ flex: 1 }}>JOINED</span>
                <span className="mono-label" style={{ flex: 1.5, textAlign: 'right' }}>ACTIONS</span>
              </div>

              <div>
                {filteredUsers.map(u => (
                  <div key={u._id} style={styles.tableRow}>
                    <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div style={styles.tableAvatar}>
                        {(u.name?.[0] || 'U').toUpperCase()}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={styles.tableUserName}>{u.name}</p>
                        <p style={styles.tableUserEmail}>{u.email}</p>
                      </div>
                    </div>

                    <div style={{ flex: 1 }}>
                      <span
                        className="mono-label"
                        style={{
                          ...styles.roleTag,
                          background: u.role === 'admin' ? 'var(--accent)' : 'var(--bg-inset)',
                          color: u.role === 'admin' ? '#ffffff' : 'var(--text-primary)',
                          borderColor: u.role === 'admin' ? 'var(--accent)' : 'var(--border-structural)',
                        }}
                      >
                        {u.role}
                      </span>
                    </div>

                    <div style={{ flex: 1.5, fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {u.workerProfile ? (
                        <span>{u.workerProfile.city} • {u.workerProfile.skills?.join(', ')}</span>
                      ) : (
                        <span>Standard Client</span>
                      )}
                    </div>

                    <div className="mono-label" style={{ flex: 1, color: 'var(--text-muted)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </div>

                    <div style={{ flex: 1.5, display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        style={styles.roleSelect}
                      >
                        <option value="customer">Customer</option>
                        <option value="worker">Worker</option>
                        <option value="admin">Admin</option>
                      </select>

                      <button
                        onClick={() => handleDeleteUser(u._id, u.name)}
                        style={styles.deleteUserBtn}
                        title="Delete User"
                      >
                        <IconTrash size={14} color="var(--text-secondary)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GLOBAL JOB MONITOR */}
        {activeTab === 'jobs' && (
          <div className="fade-in">
            <div className="glass-card" style={styles.tableCard}>
              <div style={styles.tableHeader}>
                <span className="mono-label" style={{ flex: 1.5 }}>SERVICE / SKILL</span>
                <span className="mono-label" style={{ flex: 1.5 }}>CUSTOMER</span>
                <span className="mono-label" style={{ flex: 1.5 }}>WORKER</span>
                <span className="mono-label" style={{ flex: 1 }}>STATUS</span>
                <span className="mono-label" style={{ flex: 1 }}>DATE</span>
              </div>

              <div>
                {jobs.map(job => (
                  <div key={job._id} style={styles.tableRow}>
                    <div style={{ flex: 1.5 }}>
                      <strong style={{ color: 'var(--text-primary)', fontSize: '14px' }}>{job.skill}</strong>
                      <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '2px' }}>
                        {job.description || 'No description'}
                      </p>
                    </div>

                    <div style={{ flex: 1.5 }}>
                      <span style={{ color: 'var(--text-primary)', fontSize: '13px' }}>{job.customer?.name || 'Customer'}</span>
                      <p style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{job.customer?.email}</p>
                    </div>

                    <div style={{ flex: 1.5 }}>
                      <span style={{ color: 'var(--text-primary)', fontSize: '13px' }}>{job.worker?.user?.name || 'Worker'}</span>
                      <p style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{job.worker?.user?.email}</p>
                    </div>

                    <div style={{ flex: 1 }}>
                      <span
                        className="mono-label"
                        style={{
                          ...styles.roleTag,
                          background: job.status === 'completed' ? 'rgba(34, 197, 94, 0.12)' : 'var(--bg-inset)',
                          color: job.status === 'completed' ? '#22c55e' : 'var(--text-primary)',
                          borderColor: job.status === 'completed' ? 'rgba(34, 197, 94, 0.4)' : 'var(--border-structural)',
                        }}
                      >
                        {job.status}
                      </span>
                    </div>

                    <div className="mono-label" style={{ flex: 1, color: 'var(--text-muted)' }}>
                      {new Date(job.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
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
  adminBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 12px',
    background: 'var(--accent)',
    borderRadius: '4px',
  },
  wrapper: {
    maxWidth: '1320px',
    margin: '0 auto',
    padding: '32px 24px 0',
  },
  header: {
    marginBottom: '26px',
    paddingBottom: '18px',
    borderBottom: '1px solid var(--border-structural)',
  },
  pageTitle: {
    fontSize: '28px',
    marginTop: '4px',
    marginBottom: '4px',
  },
  pageSubtitle: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
  },
  alertBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 16px',
    background: 'rgba(34, 197, 94, 0.1)',
    border: '1px solid #22c55e',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    marginBottom: '20px',
  },
  metricCard: {
    padding: '18px 20px',
  },
  metricHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  metricLabel: {
    color: 'var(--text-muted)',
  },
  metricValue: {
    fontFamily: 'var(--font-mono)',
    fontSize: '28px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  metricSub: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    marginTop: '4px',
  },
  tabBar: {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
    flexWrap: 'wrap',
  },
  tabBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
    color: 'var(--text-secondary)',
    fontFamily: 'var(--font-heading)',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
  },
  activeTabBtn: {
    background: 'var(--accent)',
    borderColor: 'var(--accent)',
    color: '#ffffff',
  },
  filterPills: {
    display: 'flex',
    gap: '8px',
    marginBottom: '16px',
    flexWrap: 'wrap',
  },
  filterPill: {
    padding: '6px 12px',
    border: '1px solid',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  emptyCard: {
    padding: '48px 24px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  disputeCard: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  disputeHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '12px',
    flexWrap: 'wrap',
  },
  disputeReasonBadge: {
    padding: '3px 8px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '3px',
    color: 'var(--text-primary)',
  },
  disputeStatusBadge: {
    padding: '3px 8px',
    borderRadius: '3px',
  },
  disputeJobTitle: {
    fontSize: '16px',
    marginTop: '8px',
  },
  partiesRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '12px',
  },
  partyBox: {
    padding: '12px',
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  partyLabel: {
    color: 'var(--text-muted)',
    fontSize: '10px',
  },
  partyName: {
    fontSize: '13.5px',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
  partyEmail: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  disputeBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  disputeDesc: {
    fontSize: '13.5px',
    lineHeight: 1.5,
    color: 'var(--text-secondary)',
  },
  resolutionBox: {
    padding: '12px',
    background: 'var(--accent-subtle)',
    border: '1px solid var(--accent)',
    borderRadius: '4px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  resolutionText: {
    fontSize: '13px',
    color: 'var(--text-primary)',
  },
  resolvedFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: '10px',
    borderTop: '1px dashed var(--border-structural)',
  },
  disputeActions: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingTop: '10px',
    borderTop: '1px solid var(--border-structural)',
  },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 14px',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
    marginBottom: '16px',
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: '13.5px',
    width: '100%',
    fontFamily: 'var(--font-body)',
  },
  tableCard: {
    overflowX: 'auto',
  },
  tableHeader: {
    display: 'flex',
    padding: '12px 18px',
    background: 'var(--bg-tertiary)',
    borderBottom: '1px solid var(--border-structural)',
    color: 'var(--text-muted)',
    minWidth: '720px',
  },
  tableRow: {
    display: 'flex',
    alignItems: 'center',
    padding: '14px 18px',
    borderBottom: '1px solid var(--border-structural)',
    minWidth: '720px',
    gap: '10px',
  },
  tableAvatar: {
    width: '34px',
    height: '34px',
    borderRadius: '4px',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-strong)',
    color: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '13px',
    flexShrink: 0,
  },
  tableUserName: {
    fontSize: '13.5px',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
  tableUserEmail: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  roleTag: {
    padding: '3px 8px',
    border: '1px solid',
    borderRadius: '3px',
    fontSize: '10.5px',
  },
  roleSelect: {
    background: 'var(--bg-inset)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
    padding: '6px 8px',
    fontSize: '12px',
  },
  deleteUserBtn: {
    background: 'var(--bg-inset)',
    border: '1px solid var(--border-structural)',
    borderRadius: '4px',
    padding: '6px 9px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};
