CREATE DATABASE IF NOT EXISTS votesystem;
USE votesystem;

-- Admins Table
CREATE TABLE IF NOT EXISTS admin (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    firstname VARCHAR(50) NOT NULL,
    lastname VARCHAR(50) NOT NULL
);

-- Voters Table
CREATE TABLE IF NOT EXISTS voters (
    id INT AUTO_INCREMENT PRIMARY KEY,
    voters_id VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    firstname VARCHAR(50) NOT NULL,
    lastname VARCHAR(50) NOT NULL,
    photo VARCHAR(255) DEFAULT '',
    vpass VARCHAR(255) DEFAULT ''
);

-- Positions Table
CREATE TABLE IF NOT EXISTS positions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    description VARCHAR(100) NOT NULL,
    priority INT NOT NULL DEFAULT 0
);

-- Candidates Table
CREATE TABLE IF NOT EXISTS candidates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    firstname VARCHAR(50) NOT NULL,
    lastname VARCHAR(50) NOT NULL,
    platform TEXT,
    position_id INT,
    photo VARCHAR(255) DEFAULT 'default.png',
    FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE
);

-- Votes Table
CREATE TABLE IF NOT EXISTS votes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    voters_id VARCHAR(50),
    candidate_id INT,
    position_id INT,
    FOREIGN KEY (voters_id) REFERENCES voters(voters_id) ON DELETE CASCADE,
    FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
    FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE
);

-- Insert Default Admin (password: admin123, stored as MD5 hash)
-- MD5 of 'admin123' = 0192023a7bbd73250516f069df18b500
INSERT IGNORE INTO admin (username, password, firstname, lastname) 
VALUES ('admin', '0192023a7bbd73250516f069df18b500', 'System', 'Administrator');

-- Insert Sample Positions
INSERT IGNORE INTO positions (id, description, priority) VALUES (1, 'President', 1);
INSERT IGNORE INTO positions (id, description, priority) VALUES (2, 'Vice President', 2);

-- Insert Sample Candidates
INSERT IGNORE INTO candidates (id, firstname, lastname, platform, position_id) 
VALUES (1, 'Alice', 'Johnson', 'Better future!', 1);
INSERT IGNORE INTO candidates (id, firstname, lastname, platform, position_id) 
VALUES (2, 'Bob', 'Williams', 'Action now!', 1);
INSERT IGNORE INTO candidates (id, firstname, lastname, platform, position_id) 
VALUES (3, 'Charlie', 'Brown', 'Transparency!', 2);
