const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// MySQL Connection Pool to 'votesystem'
const pool = mysql.createPool({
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
});

pool.getConnection()
  .then(connection => {
    console.log('Connected to existing MySQL Database (votesystem)!');
    connection.release();
  })
  .catch(err => {
    console.error('Error connecting to MySQL:', err.message);
  });

// --- API ENDPOINTS ---

app.post('/login', async (req, res) => {
  try {
    const { username, voter_id, password, role } = req.body;

    if (role === 'admin' || username) {
      const [rows] = await pool.execute('SELECT * FROM admin WHERE username = ?', [username]);
      if (rows.length > 0) {
        const admin = rows[0];
        // Hash the input password using MD5 to compare with DB
        const hashedInput = crypto.createHash('md5').update(password).digest('hex');
        if (hashedInput === admin.password) {
          return res.json({ message: 'Login successful', user: admin, role: 'admin' });
        }
      }
    } else if (role === 'voter' || voter_id) {
      const [rows] = await pool.execute('SELECT * FROM voters WHERE voters_id = ?', [voter_id]);
      if (rows.length > 0) {
        const voter = rows[0];
        // Compare bcrypt password
        const isMatch = await bcrypt.compare(password, voter.password);
        if (isMatch) {
          return res.json({ message: 'Login successful', user: voter, role: 'voter' });
        }
      }
    }

    res.status(401).json({ message: 'Invalid credentials' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error during login: ' + error.message });
  }
});

app.get('/candidates', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM candidates');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch candidates' });
  }
});

app.get('/positions', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM positions ORDER BY priority ASC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch positions' });
  }
});

app.get('/results', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT candidate_id, COUNT(*) as votes 
      FROM votes 
      GROUP BY candidate_id
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch results' });
  }
});

app.post('/vote', async (req, res) => {
  try {
    const { voter_id, candidate_id, position_id } = req.body;

    if (!voter_id || !candidate_id || !position_id) {
      return res.status(400).json({ message: 'Missing voting details' });
    }

    // Check for duplicate vote manually since the schema doesn't have a unique constraint
    const [existing] = await pool.execute(
      'SELECT id FROM votes WHERE voters_id = ? AND position_id = ?',
      [voter_id, position_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'You have already voted for this position' });
    }

    await pool.execute(
      'INSERT INTO votes (voters_id, candidate_id, position_id) VALUES (?, ?, ?)',
      [voter_id, candidate_id, position_id]
    );

    res.json({ message: 'Vote successfully cast' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while voting' });
  }
});

app.post('/voters', async (req, res) => {
  try {
    const { voters_id, password, firstname, lastname } = req.body;
    
    if (!voters_id || !password || !firstname || !lastname) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check if voter ID already exists
    const [existing] = await pool.execute('SELECT id FROM voters WHERE voters_id = ?', [voters_id]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Voter ID already exists' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert new voter
    const [result] = await pool.execute(
      "INSERT INTO voters (voters_id, password, firstname, lastname, photo, vpass) VALUES (?, ?, ?, ?, '', '')",
      [voters_id, hashedPassword, firstname, lastname]
    );

    res.json({ message: 'Voter created successfully', id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to create voter: ' + error.message });
  }
});

app.get('/voters', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT id, voters_id, firstname, lastname FROM voters');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch voters' });
  }
});

app.get('/voters/:id/votes', async (req, res) => {
  try {
    const voterId = req.params.id;
    const [rows] = await pool.execute(`
      SELECT v.id as vote_id, p.description as position_name, c.firstname, c.lastname, p.id as position_id, c.id as candidate_id
      FROM votes v
      JOIN positions p ON v.position_id = p.id
      JOIN candidates c ON v.candidate_id = c.id
      WHERE v.voters_id = ?
    `, [voterId]);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch voter votes' });
  }
});

app.post('/candidates', async (req, res) => {
  try {
    const { firstname, lastname, platform, position_id } = req.body;

    // photo is required by schema, provide a default
    const [result] = await pool.execute(
      "INSERT INTO candidates (firstname, lastname, platform, position_id, photo) VALUES (?, ?, ?, ?, 'default.png')",
      [firstname, lastname, platform || '', position_id]
    );

    res.json({ message: 'Candidate added successfully', candidate_id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to add candidate' });
  }
});

app.delete('/candidates/:id', async (req, res) => {
  try {
    const candidateId = req.params.id;
    await pool.execute('DELETE FROM candidates WHERE id = ?', [candidateId]);
    res.json({ message: 'Candidate deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete candidate' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
