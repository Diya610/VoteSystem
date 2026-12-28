import { useState, useEffect } from 'react';
import { getPositions, getCandidates, castVote } from '../api';
import { CheckCircle2, AlertCircle } from 'lucide-react';

const VoterDashboard = ({ user }) => {
  const [positions, setPositions] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [selections, setSelections] = useState({});
  const [userVotes, setUserVotes] = useState([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text: '' }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { getVoterVotes } = await import('../api');
        const [positionsData, candidatesData, votesData] = await Promise.all([
          getPositions(),
          getCandidates(),
          getVoterVotes(user.id)
        ]);
        
        const fetchedPositions = Array.isArray(positionsData) ? positionsData : positionsData.data || [];
        const fetchedCandidates = Array.isArray(candidatesData) ? candidatesData : candidatesData.data || [];
        const fetchedVotes = Array.isArray(votesData) ? votesData : votesData.data || [];

        setPositions(fetchedPositions);
        setCandidates(fetchedCandidates);
        
        if (fetchedVotes.length > 0) {
          setHasVoted(true);
          setUserVotes(fetchedVotes);
        }
      } catch (err) {
        console.error('Failed to load election data', err);
        setMessage({ type: 'error', text: 'Failed to load election data. Please try refreshing.' });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelect = (positionId, candidateId) => {
    setSelections(prev => ({
      ...prev,
      [positionId]: candidateId
    }));
  };

  const handleSubmit = async () => {
    // Validate that at least one vote is made (or all, depending on rules)
    if (Object.keys(selections).length === 0) {
      setMessage({ type: 'error', text: 'Please select at least one candidate before submitting.' });
      return;
    }

    setSubmitting(true);
    setMessage(null);
    let successCount = 0;
    let errorCount = 0;

    // The backend endpoint POST /vote expects a single vote according to requirements:
    // "Votes (vote_id, voter_id, candidate_id, position_id)"
    // We'll submit them one by one or as an array if backend supports it.
    // Assuming backend takes single object: { voter_id, candidate_id, position_id }
    
    for (const [positionId, candidateId] of Object.entries(selections)) {
      try {
        await castVote({
          voter_id: user.voter_id || user.id, // accommodate different user object structures
          position_id: parseInt(positionId, 10),
          candidate_id: candidateId
        });
        successCount++;
      } catch (err) {
        console.error('Vote submission error', err);
        errorCount++;
      }
    }

    setSubmitting(false);

    if (errorCount > 0 && successCount === 0) {
      setMessage({ type: 'error', text: 'Failed to submit your votes. You might have already voted for these positions.' });
    } else if (errorCount > 0) {
      setMessage({ type: 'success', text: `Submitted ${successCount} votes successfully. Some votes failed (possibly duplicate).` });
      // Fetch votes to show receipt
      const { getVoterVotes } = await import('../api');
      const updatedVotes = await getVoterVotes(user.id);
      setUserVotes(updatedVotes);
      setHasVoted(true);
    } else {
      setMessage({ type: 'success', text: 'Your votes have been successfully submitted!' });
      // Fetch votes to show receipt
      const { getVoterVotes } = await import('../api');
      const updatedVotes = await getVoterVotes(user.id);
      setUserVotes(updatedVotes);
      setHasVoted(true);
    }
  };

  if (loading) {
    return <div className="container flex-center" style={{ height: '80vh' }}>Loading election data...</div>;
  }

  // Group candidates by position
  const candidatesByPosition = {};
  positions.forEach(p => {
    candidatesByPosition[p.id] = candidates.filter(c => c.position_id === p.id);
  });

  return (
    <div className="container" style={{ paddingBottom: '5rem' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1>Election Ballot</h1>
        <p style={{ color: 'var(--text-muted)' }}>Please select one candidate for each position.</p>
      </header>

      {message && (
        <div className={`alert alert-${message.type}`} style={{ marginBottom: '2rem' }}>
          {message.type === 'success' ? <CheckCircle2 /> : <AlertCircle />}
          {message.text}
        </div>
      )}

      {hasVoted ? (
        <div className="glass-panel" style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
            <CheckCircle2 size={48} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
            <h2 style={{ margin: 0 }}>Vote Cast Successfully</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Here is a receipt of your selections. Your votes are final.</p>
          </div>
          
          <div className="receipt-list" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {userVotes.map(vote => (
              <div key={vote.vote_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px' }}>
                <div style={{ fontWeight: '600', color: 'var(--text-muted)' }}>{vote.position_name}</div>
                <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{vote.firstname} {vote.lastname}</div>
              </div>
            ))}
          </div>
        </div>
      ) : positions.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
          No positions available for this election yet.
        </div>
      ) : (
        <div className="grid grid-cols-1">
          {positions.map(position => (
            <div key={position.id} className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                {position.description}
              </h3>
              
              <div className="grid grid-cols-2">
                {candidatesByPosition[position.id]?.length > 0 ? (
                  candidatesByPosition[position.id].map(candidate => {
                    const isSelected = selections[position.id] === candidate.id;
                    return (
                      <div 
                        key={candidate.id}
                        onClick={() => handleSelect(position.id, candidate.id)}
                        style={{
                          padding: '1rem',
                          borderRadius: '8px',
                          border: `2px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          backgroundColor: isSelected ? 'rgba(79, 70, 229, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div>
                            <h4 style={{ margin: 0 }}>{candidate.firstname} {candidate.lastname}</h4>
                            {candidate.platform && (
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem', margin: 0 }}>
                                "{candidate.platform}"
                              </p>
                            )}
                          </div>
                          <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            border: `2px solid ${isSelected ? 'var(--primary-color)' : 'var(--text-muted)'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            {isSelected && <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--primary-color)' }} />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p style={{ color: 'var(--text-muted)' }}>No candidates for this position.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!hasVoted && positions.length > 0 && (
        <div style={{ marginTop: '3rem', textAlign: 'center', position: 'sticky', bottom: '2rem' }}>
          <div className="glass-panel" style={{ display: 'inline-block', padding: '1rem 2rem', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
            <button 
              className="btn btn-primary" 
              onClick={handleSubmit} 
              disabled={submitting}
              style={{ fontSize: '1.1rem', padding: '0.75rem 3rem' }}
            >
              {submitting ? 'Submitting Votes...' : 'Submit Ballot'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoterDashboard;
