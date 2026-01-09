import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api';
import '../pages/TestCreation.css';

export default function TestCreation({ token, user, onLogout }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    duration: 60,
    settings: {
      allowTabSwitch: false,
      allowCopyPaste: false,
      requireCamera: true,
      requireFaceDetection: true,
    },
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('settings_')) {
      const settingName = name.replace('settings_', '');
      setFormData(prev => ({
        ...prev,
        settings: { ...prev.settings, [settingName]: checked },
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'number' ? parseInt(value) : value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await apiClient.createTest(token, formData);
      if (response.test) {
        navigate('/');
      } else {
        setError(response.message || 'Failed to create test');
      }
    } catch (err) {
      setError('Failed to create test. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="test-creation-container">
      <nav className="navbar">
        <h1>SentinelAI Proctor</h1>
        <div className="nav-actions">
          <span>{user.name}</span>
          <button onClick={() => { onLogout(); navigate('/login'); }}>Logout</button>
        </div>
      </nav>

      <div className="creation-form-wrapper">
        <div className="form-container">
          <div className="form-header">
            <h2>Create New Test</h2>
            <p>Configure your exam with security settings</p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Test Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Midterm Exam - Biology 101"
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Provide test details, instructions, or any relevant information"
                rows="4"
              />
            </div>

            <div className="form-group">
              <label>Duration (minutes) *</label>
              <input
                type="number"
                name="duration"
                value={formData.duration}
                onChange={handleInputChange}
                min="1"
                max="480"
                required
              />
              <small>Maximum 8 hours (480 minutes)</small>
            </div>

            <div className="settings-section">
              <h3>Security Settings</h3>

              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="settings_allowTabSwitch"
                    checked={formData.settings.allowTabSwitch}
                    onChange={handleInputChange}
                  />
                  <span>Allow Tab Switching</span>
                </label>
                <small>If disabled, students cannot switch to other tabs</small>
              </div>

              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="settings_allowCopyPaste"
                    checked={formData.settings.allowCopyPaste}
                    onChange={handleInputChange}
                  />
                  <span>Allow Copy/Paste</span>
                </label>
                <small>If disabled, copy and paste operations are blocked</small>
              </div>

              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="settings_requireCamera"
                    checked={formData.settings.requireCamera}
                    onChange={handleInputChange}
                  />
                  <span>Require Camera</span>
                </label>
                <small>Students must have a camera connected</small>
              </div>

              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="settings_requireFaceDetection"
                    checked={formData.settings.requireFaceDetection}
                    onChange={handleInputChange}
                  />
                  <span>Require Face Detection</span>
                </label>
                <small>Continuously monitor student's face during exam</small>
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating Test...' : 'Create Test'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
