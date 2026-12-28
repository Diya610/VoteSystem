import { useState } from 'react';
import { login } from '../api';
import { Lock, User, ShieldCheck } from 'lucide-react';

const Login = ({ onLogin }) => {
  const [role, setRole] = useState('voter'); // 'voter' or 'admin'
  const [identifier, setIdentifier] = useState(''); // voter_id or username
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Build payload based on role
      const payload = role === 'admin' 
        ? { username: identifier, password } 
        : { voter_id: identifier, password };
        
      // Optionally add role if backend needs it
      payload.role = role;

      const data = await login(payload);
      
      // Assume backend returns { user: {...}, role: 'admin'|'voter', token?: '...' }
      // If it doesn't return role, we inject it based on login selection
      const userData = {
        ...data,
        ...data.user,
        role: data.role || role // fallback to selected role
      };
      
      onLogin(userData);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.response?.data?.error || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container flex-center" style={{ minHeight: '100vh', padding: '1rem' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <ShieldCheck size={48} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
          <h2>Welcome Back</h2>
          <p style={{ color: 'var(--text-muted)' }}>Sign in to manage elections</p>
        </div>

        {/* Role Toggle */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.25rem', borderRadius: '8px' }}>
          <button 
            type="button"
            style={{ 
              flex: 1, 
              padding: '0.5rem', 
              borderRadius: '6px', 
              background: role === 'voter' ? 'var(--primary-color)' : 'transparent',
              color: role === 'voter' ? '#fff' : 'var(--text-muted)',
              fontWeight: role === 'voter' ? '600' : '400'
            }}
            onClick={() => setRole('voter')}
          >
            Voter
          </button>
          <button 
            type="button"
            style={{ 
              flex: 1, 
              padding: '0.5rem', 
              borderRadius: '6px', 
              background: role === 'admin' ? 'var(--primary-color)' : 'transparent',
              color: role === 'admin' ? '#fff' : 'var(--text-muted)',
              fontWeight: role === 'admin' ? '600' : '400'
            }}
            onClick={() => setRole('admin')}
          >
            Administrator
          </button>
        </div>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">{role === 'admin' ? 'Username' : 'Voter ID'}</label>
            <div style={{ position: 'relative' }}>
              <User size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                className="form-control" 
                style={{ paddingLeft: '2.5rem' }}
                placeholder={role === 'admin' ? 'Enter admin username' : 'Enter your voter ID'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="password" 
                className="form-control" 
                style={{ paddingLeft: '2.5rem' }}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
