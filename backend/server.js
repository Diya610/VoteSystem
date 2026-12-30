
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// MySQL Connection Pool
const pool = mysql.createPool({
  host: process.env.MYSQLHOST,
  user: process.env.MYSQLUSER,
  password: process.env.MYSQLPASSWORD,
  database: process.env.MYSQLDATABASE,
  port: Number(process.env.MYSQLPORT),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test MySQL Connection
pool.getConnection()
  .then(connection => {
    console.log('Connected to Railway MySQL Database!');
    connection.release();
  })
  .catch(err => {
    console.error('Error connecting to MySQL:', err.message);
  });

// --- API ENDPOINTS ---

// Login
app.post('/login', async (req, res) => {
  try {
    const { username, voter_id, password, role } = req.body;

    if (role === 'admin' || username) {
      const [rows] = await pool.execute(
        'SELECT * FROM admin WHERE username = ?',
        [username]
      );

      if (rows.length > 0) {
        const admin = rows[0];
        const hashedInput = crypto.createHash('md5').update(password).digest('hex');

        if (hashedInput === admin.password) {
          return res.json({
            message: 'Login successful',
            user: admin,
            role: 'admin'
          });
        }
      }
    } else if (role === 'voter' || voter_id) {
      const [rows] = await pool.execute(
        'SELECT * FROM voters WHERE voters_id = ?',
        [voter_id]
      );

      if (rows.length > 0) {
        const voter = rows[0];
        const isMatch = await bcrypt.compare(password, voter.password);

        if (isMatch) {
          return res.json({
            message: 'Login successful',
            user: voter,
            role: 'voter'
          });
        }
      }
    }

    res.status(401).json({ message: 'Invalid credentials' });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Server error during login: ' + error.message
    });
  }
});

// Get Candidates
app.get('/candidates', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM candidates');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch candidates' });
  }
});

// Get Positions
app.get('/positions', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM positions ORDER BY priority ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch positions' });
  }
});

// Get Results
app.get('/results', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT candidate_id, COUNT(*) AS votes FROM votes GROUP BY candidate_id'
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch results' });
  }
});


 // Cast Vote
app.post('/vote', async (req, res) => {
  try {
    const { voter_id, candidate_id, position_id } = req.body;

    if (!voter_id || !candidate_id || !position_id) {
      return res.status(400).json({
        message: 'Missing voting details'
      });
    }

    // Convert database row ID to the actual voter ID (e.g. 1 -> V101)
    const [voters] = await pool.execute(
      'SELECT voters_id FROM voters WHERE id = ? OR voters_id = ? LIMIT 1',
      [voter_id, String(voter_id)]
    );

    if (voters.length === 0) {
      return res.status(404).json({
        message: 'Voter not found'
      });
    }

    const actualVoterId = voters[0].voters_id;

    const [existing] = await pool.execute(
      'SELECT id FROM votes WHERE voters_id = ? AND position_id = ?',
      [actualVoterId, position_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: 'You have already voted for this position'
      });
    }

    await pool.execute(
      'INSERT INTO votes (voters_id, candidate_id, position_id) VALUES (?, ?, ?)',
      [actualVoterId, candidate_id, position_id]
    );

    res.json({ message: 'Vote successfully cast' });

  } catch (error) {
    console.error('Voting error:', error);
    res.status(500).json({
      message: 'Server error while voting'
    });
  }
});


// Create Voter
app.post('/voters', async (req, res) => {
  try {
    const { voters_id, password, firstname, lastname } = req.body;

    if (!voters_id || !password || !firstname || !lastname) {
      return res.status(400).json({
        message: 'All fields are required'
      });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM voters WHERE voters_id = ?',
      [voters_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: 'Voter ID already exists'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.execute(
      "INSERT INTO voters (voters_id, password, firstname, lastname, photo, vpass) VALUES (?, ?, ?, ?, '', '')",
      [voters_id, hashedPassword, firstname, lastname]
    );

    res.json({
      message: 'Voter created successfully',
      id: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Failed to create voter: ' + error.message
    });
  }
});

// Get Voters
app.get('/voters', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, voters_id, firstname, lastname FROM voters'
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch voters' });
  }
});

// Get Votes by Voter
app.get('/voters/:id/votes', async (req, res) => {
  try {
    const voterId = req.params.id;

    const [rows] = await pool.execute(
      'SELECT v.id AS vote_id, p.description AS position_name, c.firstname, c.lastname, p.id AS position_id, c.id AS candidate_id FROM votes v JOIN positions p ON v.position_id = p.id JOIN candidates c ON v.candidate_id = c.id WHERE v.voters_id = ?',
      [voterId]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Failed to fetch voter votes'
    });
  }
});

// Add Candidate
app.post('/candidates', async (req, res) => {
  try {
    const { firstname, lastname, platform, position_id } = req.body;

    const [result] = await pool.execute(
      "INSERT INTO candidates (firstname, lastname, platform, position_id, photo) VALUES (?, ?, ?, ?, 'default.png')",
      [firstname, lastname, platform || '', position_id]
    );

    res.json({
      message: 'Candidate added successfully',
      candidate_id: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Failed to add candidate'
    });
  }
});

// Delete Candidate
app.delete('/candidates/:id', async (req, res) => {
  try {
    const candidateId = req.params.id;

    await pool.execute(
      'DELETE FROM candidates WHERE id = ?',
      [candidateId]
    );

    res.json({ message: 'Candidate deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Failed to delete candidate'
    });
  }
});

// Start Server
app.listen(PORT, () => {
  
  console.log("Backend server is running on port " + PORT);
});
