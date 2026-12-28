import { useState, useEffect } from 'react';
import { getResults, getPositions, getCandidates } from '../api';
import { Trophy, ArrowLeft, BarChart2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const Results = () => {
  const [positions, setPositions] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const [pData, cData, rData] = await Promise.all([
          getPositions(),
          getCandidates(),
          getResults()
        ]);
        
        setPositions(Array.isArray(pData) ? pData : pData.data || []);
        setCandidates(Array.isArray(cData) ? cData : cData.data || []);
        setResults(Array.isArray(rData) ? rData : rData.data || []);
      } catch (error) {
        console.error('Error fetching results:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, []);

  if (loading) {
    return <div className="container flex-center" style={{ height: '80vh' }}>Loading live results...</div>;
  }

  // Calculate votes per candidate
  const getVoteCount = (candidateId) => {
    // Some backends return array of objects like { candidate_id: 1, votes: 5 }
    // or array of raw votes { vote_id: 1, candidate_id: 1, ... }
    const candidateResults = results.find(r => r.candidate_id === candidateId);
    if (candidateResults && candidateResults.votes !== undefined) {
      return parseInt(candidateResults.votes, 10);
    }
    
    // Fallback if results is an array of individual votes
    const count = results.filter(r => r.candidate_id === candidateId).length;
    return count;
  };

  // Process data for display
  const positionResults = positions.map(pos => {
    const posCandidates = candidates.filter(c => c.position_id === pos.id).map(c => ({
      ...c,
      votes: getVoteCount(c.id)
    }));

    // Sort by votes descending
    posCandidates.sort((a, b) => b.votes - a.votes);

    // Find max votes for percentage calculation
    const totalVotes = posCandidates.reduce((sum, c) => sum + c.votes, 0);
    const maxVotes = posCandidates.length > 0 ? posCandidates[0].votes : 0;
    
    // Determine winners (could be tie)
    const winners = posCandidates.filter(c => c.votes === maxVotes && maxVotes > 0);

    return {
      ...pos,
      candidates: posCandidates,
      totalVotes,
      maxVotes,
      winners
    };
  });

  return (
    <div className="container" style={{ paddingBottom: '5rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart2 color="var(--secondary-color)" /> Live Election Results
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>Real-time vote counts and winners</p>
        </div>
        <Link to="/admin-dashboard" className="btn btn-outline">
          <ArrowLeft size={18} /> Back to Dashboard
        </Link>
      </header>

      {positionResults.length === 0 ? (
        <div className="glass-panel flex-center" style={{ padding: '3rem' }}>
          No election data available.
        </div>
      ) : (
        <div className="grid grid-cols-1" style={{ gap: '2rem' }}>
          {positionResults.map(pos => (
            <div key={pos.id} className="glass-panel" style={{ padding: '2rem', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                <h2 style={{ margin: 0 }}>{pos.description}</h2>
                <span style={{ backgroundColor: 'rgba(255,255,255,0.1)', padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.85rem' }}>
                  Total Votes: {pos.totalVotes}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {pos.candidates.length > 0 ? pos.candidates.map((candidate, idx) => {
                  const isWinner = pos.winners.some(w => w.id === candidate.id);
                  // Calculate width percentage relative to max votes, minimum 5% to show bar
                  const percentWidth = pos.maxVotes > 0 ? Math.max((candidate.votes / pos.maxVotes) * 100, 5) : 5;
                  
                  return (
                    <div key={candidate.id} style={{ position: 'relative' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', zIndex: 2, position: 'relative' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>
                            {candidate.firstname} {candidate.lastname}
                          </span>
                          {isWinner && (
                            <span style={{ color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.8rem', fontWeight: 'bold' }}>
                              <Trophy size={14} /> Winner
                            </span>
                          )}
                        </div>
                        <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: isWinner ? 'var(--secondary-color)' : 'var(--text-main)' }}>
                          {candidate.votes}
                        </span>
                      </div>
                      
                      {/* Progress Bar Background */}
                      <div style={{ width: '100%', height: '12px', backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: '6px', overflow: 'hidden' }}>
                        {/* Progress Bar Fill */}
                        <div style={{ 
                          width: `${percentWidth}%`, 
                          height: '100%', 
                          backgroundColor: isWinner ? 'var(--secondary-color)' : 'var(--primary-color)',
                          borderRadius: '6px',
                          transition: 'width 1s ease-out'
                        }} />
                      </div>
                    </div>
                  );
                }) : (
                  <p style={{ color: 'var(--text-muted)' }}>No candidates for this position.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Results;
