import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api';
import { socketManager } from '../services/socket';
import '../pages/Dashboard.css';

export default function Dashboard({ token, user, onLogout }) {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const testData = await apiClient.getTest(token, testId);
        setTest(testData);

        const statsData = await apiClient.getTestStats(token, testId);
        setStats(statsData);

        // Fetch live student sessions
        const sessionsData = await fetch(`http://localhost:5000/api/tests/${testId}/sessions`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then(res => res.json());
        setSessions(sessionsData);

        // Connect to WebSocket
        socketManager.connect(token);
        socketManager.subscribeToExam(testId, user._id);

        // Listen for activity updates
        socketManager.onActivityUpdate((activity) => {
          setActivities(prev => [activity, ...prev].slice(0, 100));
        });

        socketManager.onStudentConnected((data) => {
          setSessions(prev => [...prev, { ...data, joinedAt: new Date() }]);
        });

        // Poll for session updates every 5 seconds
        const interval = setInterval(async () => {
          try {
            const updated = await fetch(`http://localhost:5000/api/tests/${testId}/sessions`, {
              headers: { Authorization: `Bearer ${token}` },
            }).then(res => res.json());
            setSessions(updated);
          } catch (err) {
            console.error('Failed to update sessions:', err);
          }
        }, 5000);

        setLoading(false);
        return () => clearInterval(interval);
      } catch (err) {
        setError('Failed to load dashboard');
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      socketManager.removeEventListener('activity-update');
      socketManager.removeEventListener('student-connected');
    };
  }, [testId, token, user._id]);

  const handleStartTest = async () => {
    try {
      await apiClient.startTest(token, testId);
      setTest(prev => ({ ...prev, status: 'ACTIVE', startTime: new Date() }));
    } catch (err) {
      setError('Failed to start test');
    }
  };

  const handleEndTest = async () => {
    try {
      await apiClient.endTest(token, testId);
      setTest(prev => ({ ...prev, status: 'ENDED', endTime: new Date() }));
    } catch (err) {
      setError('Failed to end test');
    }
  };

  const handleGenerateReport = async () => {
    setReportLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/reports/test/${testId}/analyze`, {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      setReportData(data.report);
      // Download report as JSON
      downloadReport(data.report);
    } catch (err) {
      setError('Failed to generate report');
    } finally {
      setReportLoading(false);
    }
  };

  const downloadReport = (report) => {
    const element = document.createElement('a');
    const file = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = `Report_${test.testId}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!test) return <div className="error">Test not found</div>;

  return (
    <div className="dashboard">
      <nav className="navbar">
        <h1>SentinelAI Proctor</h1>
        <div className="nav-actions">
          <span>{user.name}</span>
          <button onClick={() => { onLogout(); navigate('/login'); }}>Logout</button>
        </div>
      </nav>

      <div className="dashboard-container">
        <div className="test-header">
          <div>
            <h2>{test.title}</h2>
            <p className="test-id">Test ID: {test.testId}</p>
            <p className="test-status">Status: <span className={`status-${test.status.toLowerCase()}`}>{test.status}</span></p>
          </div>
          <div className="test-actions">
            {test.status === 'CREATED' && (
              <button className="btn btn-primary" onClick={handleStartTest}>Start Test</button>
            )}
            {test.status === 'ACTIVE' && (
              <button className="btn btn-danger" onClick={handleEndTest}>End Test</button>
            )}
            {test.status === 'ENDED' && (
              <button className="btn btn-success" onClick={handleGenerateReport} disabled={reportLoading}>
                {reportLoading ? 'Generating Report...' : 'Generate Report with AI'}
              </button>
            )}
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="dashboard-grid">
          <div className="stats-section">
            <h3>Live Statistics</h3>
            {stats && (
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-value">{stats.activeSessions}</div>
                  <div className="stat-label">Active Sessions</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{stats.completedSessions}</div>
                  <div className="stat-label">Completed Sessions</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{stats.totalViolations}</div>
                  <div className="stat-label">Total Violations</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{stats.reportsGenerated}</div>
                  <div className="stat-label">Reports Generated</div>
                </div>
              </div>
            )}
          </div>

          <div className="sessions-section">
            <h3>Active Student Sessions ({sessions.length})</h3>
            <div className="sessions-list">
              {sessions.length === 0 ? (
                <p className="empty-message">No active sessions</p>
              ) : (
                sessions.map((session) => (
                  <div key={session._id} className={`session-item ${session.isActive ? 'active' : 'inactive'}`}>
                    <div className="session-header">
                      <div className="student-info">
                        <div className="student-name">{session.studentName || 'Guest'}</div>
                        <div className="student-prn">{session.studentPRN}</div>
                      </div>
                      <div className="session-badge">
                        <span className={`status-badge ${session.status.toLowerCase()}`}>
                          {session.status}
                        </span>
                      </div>
                    </div>
                    <div className="session-details">
                      <div className="detail">
                        <span className="label">Joined:</span>
                        <span className="value">{new Date(session.joinedAt).toLocaleTimeString()}</span>
                      </div>
                      <div className="detail">
                        <span className="label">Violations:</span>
                        <span className="value">{session.violationCount}</span>
                      </div>
                      <div className="detail">
                        <span className="label">Risk Score:</span>
                        <span className={`value risk-${session.riskScore >= 70 ? 'high' : session.riskScore >= 40 ? 'medium' : 'low'}`}>
                          {session.riskScore}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="activities-section">
            <h3>Live Activity Feed</h3>
            <div className="activities-list">
              {activities.length === 0 ? (
                <p className="empty-message">No activities yet</p>
              ) : (
                activities.map((activity, idx) => (
                  <div key={idx} className={`activity-item severity-${activity.severity.toLowerCase()}`}>
                    <div className="activity-type">{activity.eventType}</div>
                    <div className="activity-time">{new Date(activity.timestamp).toLocaleTimeString()}</div>
                    <div className="activity-score">Risk: {activity.riskScore}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
