import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api';
import '../pages/TestsList.css';

export default function TestsList({ token, user, onLogout }) {
  const navigate = useNavigate();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTests = async () => {
      try {
        const data = await apiClient.getTests(token);
        setTests(data);
      } catch (err) {
        console.error('Failed to fetch tests:', err);
      }
      setLoading(false);
    };

    fetchTests();
  }, [token]);

  const copyTestId = (testId) => {
    navigator.clipboard.writeText(testId);
    alert('Test ID copied to clipboard!');
  };

  return (
    <div className="tests-list-container">
      <nav className="navbar">
        <h1>SentinelAI Proctor - Teacher Dashboard</h1>
        <div className="nav-actions">
          <span>{user.name}</span>
          <button onClick={() => { onLogout(); navigate('/login'); }}>Logout</button>
        </div>
      </nav>

      <div className="tests-list">
        <div className="list-header">
          <h2>My Tests</h2>
          <button className="btn btn-primary" onClick={() => navigate('/create-test')}>
            + Create New Test
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading tests...</div>
        ) : tests.length === 0 ? (
          <div className="empty-state">
            <p>No tests created yet</p>
            <button className="btn btn-primary" onClick={() => navigate('/create-test')}>
              Create Your First Test
            </button>
          </div>
        ) : (
          <div className="tests-grid">
            {tests.map((test) => (
              <div key={test._id} className={`test-card status-${test.status.toLowerCase()}`}>
                <div className="test-header">
                  <h3>{test.title}</h3>
                  <span className={`status-badge status-${test.status.toLowerCase()}`}>
                    {test.status}
                  </span>
                </div>
                <p className="test-description">{test.description}</p>
                <div className="test-meta">
                  <span>Duration: {test.duration} min</span>
                  <span>Students: {test.totalStudents}</span>
                </div>
                <div className="test-id-section">
                  <code>{test.testId}</code>
                  <button className="copy-btn" onClick={() => copyTestId(test.testId)} title="Copy Test ID">
                    📋
                  </button>
                </div>
                <div className="test-actions">
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => navigate(`/dashboard/${test._id}`)}
                  >
                    View Dashboard
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
