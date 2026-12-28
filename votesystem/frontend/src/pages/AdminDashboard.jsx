import { useState, useEffect } from 'react';
import { getCandidates, getPositions, addCandidate, deleteCandidate, getVoters } from '../api';
import { Users, UserPlus, Trash2, BarChart3, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('candidates'); // 'candidates' or 'voters'
  
  // Data State
  const [candidates, setCandidates] = useState([]);
  const [positions, setPositions] = useState([]);
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [newCandidate, setNewCandidate] = useState({ firstname: '', lastname: '', platform: '', position_id: '' });
  const [newVoter, setNewVoter] = useState({ voters_id: '', firstname: '', lastname: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'candidates') {
        const [cData, pData] = await Promise.all([getCandidates(), getPositions()]);
        setCandidates(Array.isArray(cData) ? cData : cData.data || []);
        setPositions(Array.isArray(pData) ? pData : pData.data || []);
      } else {
        const vData = await getVoters();
        setVoters(Array.isArray(vData) ? vData : vData.data || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setMessage({ type: 'error', text: 'Failed to load data from server.' });
    } finally {
      setLoading(false);
    }
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      await addCandidate({
        ...newCandidate,
        position_id: parseInt(newCandidate.position_id, 10)
      });
      setMessage({ type: 'success', text: 'Candidate added successfully!' });
      setNewCandidate({ firstname: '', lastname: '', platform: '', position_id: '' });
      // Refresh candidates
      const cData = await getCandidates();
      setCandidates(Array.isArray(cData) ? cData : cData.data || []);
    } catch (error) {
      console.error('Error adding candidate:', error);
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to add candidate.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddVoter = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      // addVoter needs to be imported
      const { addVoter } = await import('../api');
      await addVoter(newVoter);
      setMessage({ type: 'success', text: 'Voter created successfully!' });
      setNewVoter({ voters_id: '', firstname: '', lastname: '', password: '' });
      // Refresh voters
      const vData = await getVoters();
      setVoters(Array.isArray(vData) ? vData : vData.data || []);
    } catch (error) {
      console.error('Error adding voter:', error);
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to add voter.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCandidate = async (id) => {
    if (!window.confirm('Are you sure you want to delete this candidate?')) return;
    try {
      await deleteCandidate(id);
      setCandidates(candidates.filter(c => c.id !== id));
      setMessage({ type: 'success', text: 'Candidate deleted successfully.' });
    } catch (error) {
      console.error('Error deleting candidate:', error);
      setMessage({ type: 'error', text: 'Failed to delete candidate.' });
    }
  };

  const getPositionName = (id) => {
    const pos = positions.find(p => p.id === id);
    return pos ? pos.description : 'Unknown Position';
  };

  return (
    <div className="container">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1>Admin Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage election configurations</p>
        </div>
        <Link to="/results" className="btn btn-primary" style={{ background: 'var(--secondary-color)' }}>
          <BarChart3 size={18} /> View Live Results
        </Link>
      </header>

      {message && (
        <div className={`alert alert-${message.type}`} style={{ marginBottom: '2rem' }}>
          {message.type === 'success' ? <CheckCircle2 /> : <AlertCircle />}
          {message.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button 
          className={`btn ${activeTab === 'candidates' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('candidates')}
        >
          <UserPlus size={18} /> Manage Candidates
        </button>
        <button 
          className={`btn ${activeTab === 'voters' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('voters')}
        >
          <Users size={18} /> View Voters
        </button>
      </div>

      {loading ? (
        <div className="flex-center" style={{ padding: '3rem' }}>Loading data...</div>
      ) : (
        <>
          {activeTab === 'candidates' && (
            <div className="grid grid-cols-3" style={{ gap: '2rem', alignItems: 'start' }}>
              {/* Add Candidate Form */}
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Add New Candidate</h3>
                <form onSubmit={handleAddCandidate}>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={newCandidate.firstname}
                      onChange={(e) => setNewCandidate({...newCandidate, firstname: e.target.value})}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={newCandidate.lastname}
                      onChange={(e) => setNewCandidate({...newCandidate, lastname: e.target.value})}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Position</label>
                    <select 
                      className="form-control"
                      value={newCandidate.position_id}
                      onChange={(e) => setNewCandidate({...newCandidate, position_id: e.target.value})}
                      required
                    >
                      <option value="">Select Position...</option>
                      {positions.map(p => (
                        <option key={p.id} value={p.id}>{p.description}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Platform (Optional)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={newCandidate.platform}
                      onChange={(e) => setNewCandidate({...newCandidate, platform: e.target.value})}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                    {submitting ? 'Adding...' : 'Add Candidate'}
                  </button>
                </form>
              </div>

              {/* Candidates List */}
              <div className="glass-panel" style={{ padding: '1.5rem', gridColumn: 'span 2' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Candidates List</h3>
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Position</th>
                        <th>Platform</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {candidates.length > 0 ? candidates.map(candidate => (
                        <tr key={candidate.id}>
                          <td>{candidate.firstname} {candidate.lastname}</td>
                          <td>{getPositionName(candidate.position_id)}</td>
                          <td style={{ color: 'var(--text-muted)' }}>{candidate.platform || '-'}</td>
                          <td>
                            <button 
                              className="btn btn-danger" 
                              style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                              onClick={() => handleDeleteCandidate(candidate.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '2rem' }}>No candidates found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'voters' && (
            <div className="grid grid-cols-3" style={{ gap: '2rem', alignItems: 'start' }}>
              {/* Add Voter Form */}
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Create New Voter</h3>
                <form onSubmit={handleAddVoter}>
                  <div className="form-group">
                    <label className="form-label">Voter ID</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={newVoter.voters_id}
                      onChange={(e) => setNewVoter({...newVoter, voters_id: e.target.value})}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={newVoter.firstname}
                      onChange={(e) => setNewVoter({...newVoter, firstname: e.target.value})}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={newVoter.lastname}
                      onChange={(e) => setNewVoter({...newVoter, lastname: e.target.value})}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input 
                      type="password" 
                      className="form-control" 
                      value={newVoter.password}
                      onChange={(e) => setNewVoter({...newVoter, password: e.target.value})}
                      required 
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
                    {submitting ? 'Creating...' : 'Create Voter'}
                  </button>
                </form>
              </div>

              {/* Voters List */}
              <div className="glass-panel" style={{ padding: '1.5rem', gridColumn: 'span 2' }}>
                <h3 style={{ marginBottom: '1.5rem' }}>Registered Voters</h3>
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Voter ID</th>
                        <th>First Name</th>
                        <th>Last Name</th>
                      </tr>
                    </thead>
                    <tbody>
                      {voters.length > 0 ? voters.map(voter => (
                        <tr key={voter.id}>
                          <td>{voter.voters_id}</td>
                          <td>{voter.firstname}</td>
                          <td>{voter.lastname}</td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan="3" style={{ textAlign: 'center', padding: '2rem' }}>No voters found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
