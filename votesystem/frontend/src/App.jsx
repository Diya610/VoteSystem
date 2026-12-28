import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import VoterDashboard from './pages/VoterDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Results from './pages/Results';
import './index.css';

function App() {
  const [user, setUser] = useState(null);

  // Check local storage for existing session on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('voterUser');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('voterUser');
      }
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('voterUser', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('voterUser');
  };

  return (
    <Router>
      <div className="app-container">
        {user && (
          <nav className="glass-panel" style={{ margin: '1rem 2rem', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>
              Election System
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                Welcome, {user.firstname || user.username || 'User'} ({user.role})
              </span>
              <button className="btn btn-outline" onClick={handleLogout} style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}>
                Logout
              </button>
            </div>
          </nav>
        )}
        
        <Routes>
          <Route 
            path="/" 
            element={!user ? <Login onLogin={handleLogin} /> : <Navigate to={user.role === 'admin' ? '/admin-dashboard' : '/voter-dashboard'} />} 
          />
          <Route 
            path="/voter-dashboard" 
            element={user?.role === 'voter' ? <VoterDashboard user={user} /> : <Navigate to="/" />} 
          />
          <Route 
            path="/admin-dashboard" 
            element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/" />} 
          />
          <Route 
            path="/results" 
            element={user?.role === 'admin' ? <Results /> : <Navigate to="/" />} 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
