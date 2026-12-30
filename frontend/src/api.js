import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const login = async (credentials) => {
  const response = await api.post('/login', credentials);
  return response.data;
};

export const getCandidates = async () => {
  const response = await api.get('/candidates');
  return response.data;
};

export const getPositions = async () => {
  const response = await api.get('/positions');
  return response.data;
};

export const getResults = async () => {
  const response = await api.get('/results');
  return response.data;
};

export const castVote = async (voteData) => {
  const response = await api.post('/vote', voteData);
  return response.data;
};

export const getVoters = async () => {
  const response = await api.get('/voters');
  return response.data;
};

export const getVoterVotes = async (voterId) => {
  // Use encodeURIComponent to handle special characters like / in voter IDs
  const response = await api.get(`/voters/${encodeURIComponent(voterId)}/votes`);
  return response.data;
};

export const addVoter = async (voterData) => {
  const response = await api.post('/voters', voterData);
  return response.data;
};

export const addCandidate = async (candidateData) => {
  const response = await api.post('/candidates', candidateData);
  return response.data;
};

export const deleteCandidate = async (id) => {
  const response = await api.delete(`/candidates/${id}`);
  return response.data;
};

export default api;
