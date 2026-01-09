import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import './App.css';
import Login from './pages/Login';
import Register from './pages/Register';
import TestsList from './pages/TestsList';
import TestCreation from './pages/TestCreation';
import Dashboard from './pages/Dashboard';



function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setAuthChecked(true);
        return;
      }

      try {
        const res = await fetch('http://localhost:5000/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        } else {
          const data = await res.json();
          setUser(data);
        }
      } catch (err) {
        console.error(err);
        setUser(null);
      } finally {
        setAuthChecked(true);
      }
    };

    fetchUser();
  }, [token]);

  const handleLogin = (newToken, userData) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  if (!authChecked) {
    return <div style={{ padding: '20px' }}>Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={!token ? <Login onLogin={handleLogin} /> : <Navigate to="/" />}
        />

        <Route
          path="/register"
          element={!token ? <Register onRegister={handleLogin} /> : <Navigate to="/" />}
        />

        <Route
          path="/"
          element={
            token && user?.role === 'teacher'
              ? <TestsList token={token} user={user} onLogout={handleLogout} />
              : <Navigate to="/login" />
          }
        />

        <Route
          path="/create-test"
          element={
            token && user?.role === 'teacher'
              ? <TestCreation token={token} user={user} onLogout={handleLogout} />
              : <Navigate to="/login" />
          }
        />

        <Route
          path="/dashboard/:testId"
          element={
            token && user?.role === 'teacher'
              ? <Dashboard token={token} user={user} onLogout={handleLogout} />
              : <Navigate to="/login" />
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
