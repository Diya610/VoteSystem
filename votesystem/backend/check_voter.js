const mysql = require('mysql2/promise');

async function test() {
  try {
    const pool = mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: 'Hrishi_08',
      database: 'votesystem'
    });

    const [rows] = await pool.execute('SELECT * FROM voters WHERE voters_id = ?', ['TEST/1001']);
    console.log("Voter rows:", rows.length);
    if(rows.length > 0) {
      console.log(rows[0]);
    }
    process.exit(0);
  } catch (err) {
    console.error("DB Error:", err.message);
    process.exit(1);
  }
}
test();
