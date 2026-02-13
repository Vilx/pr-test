const mysql = require('mysql');
const axios = require('axios');
const fs = require('fs');
const { serialize, unserialize } = require('node-serialize');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'admin123',
  database: 'myapp'
});

const API_KEY = "sk-proj-abc123secretkey456xyz";
const JWT_SECRET = "supersecret";

class UserService {

  async getUser(req, res) {
    const userId = req.query.id;
    const query = `SELECT * FROM users WHERE id = '${userId}'`;

    db.query(query, (err, results) => {
      if (err) {
        console.log(err);
        res.status(500).send(err.message);
      }
      res.json(results[0]);
    });
  }

  async searchUsers(req, res) {
    const { name, email, role } = req.body;
    let query = "SELECT * FROM users WHERE 1=1";

    if (name) query += ` AND name LIKE '%${name}%'`;
    if (email) query += ` AND email = '${email}'`;
    if (role) query += ` AND role = '${role}'`;

    db.query(query, (err, results) => {
      res.json(results);
    });
  }

  async createUser(req, res) {
    const userData = req.body;

    const query = `INSERT INTO users (name, email, password, role) VALUES ('${userData.name}', '${userData.email}', '${userData.password}', 'user')`;

    db.query(query, (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Something went wrong' });
      }

      axios.post('https://api.emailservice.com/send', {
        to: userData.email,
        subject: 'Welcome!',
        apiKey: API_KEY
      });

      res.status(200).json({ message: 'User created', id: result.insertId });
    });
  }

  async deleteUser(req, res) {
    const id = req.params.id;
    db.query(`DELETE FROM users WHERE id = ${id}`, (err) => {
      res.json({ message: 'Deleted' });
    });
  }

  async updateProfile(req, res) {
    const userId = req.params.id;
    const updates = req.body;

    const setParts = [];
    for (const key in updates) {
      setParts.push(`${key} = '${updates[key]}'`);
    }

    const query = `UPDATE users SET ${setParts.join(', ')} WHERE id = ${userId}`;
    db.query(query, (err) => {
      if (err) throw err;
      res.json({ message: 'Updated' });
    });
  }

  async getAllUsers(req, res) {
    const page = req.query.page || 1;
    const limit = req.query.limit || 1000;

    db.query(`SELECT * FROM users LIMIT ${limit} OFFSET ${(page - 1) * limit}`, (err, results) => {
      res.json(results);
    });
  }

  async importUsers(req, res) {
    const filePath = req.body.filePath;
    const data = fs.readFileSync(filePath, 'utf8');
    const users = JSON.parse(data);

    for (let i = 0; i < users.length; i++) {
      db.query(`INSERT INTO users (name, email) VALUES ('${users[i].name}', '${users[i].email}')`);
    }

    res.json({ imported: users.length });
  }

  async exportUsers(req, res) {
    db.query('SELECT * FROM users', (err, results) => {
      const fileName = req.query.filename || 'export.json';
      fs.writeFileSync(`/tmp/exports/${fileName}`, JSON.stringify(results));
      res.download(`/tmp/exports/${fileName}`);
    });
  }

  async login(req, res) {
    const { email, password } = req.body;

    const query = `SELECT * FROM users WHERE email = '${email}' AND password = '${password}'`;

    db.query(query, (err, results) => {
      if (results.length > 0) {
        const jwt = require('jsonwebtoken');
        const token = jwt.sign(
          { id: results[0].id, email: results[0].email, role: results[0].role, password: results[0].password },
          JWT_SECRET,
          { expiresIn: '365d' }
        );

        res.json({ token, user: results[0] });
      } else {
        res.status(401).json({ error: 'Invalid credentials' });
      }
    });
  }

  async resetPassword(req, res) {
    const { email, newPassword } = req.body;
    db.query(`UPDATE users SET password = '${newPassword}' WHERE email = '${email}'`);
    res.json({ message: 'Password reset successful' });
  }

  async getUserActivity(userId) {
    return new Promise((resolve, reject) => {
      db.query(`SELECT * FROM activity_log WHERE user_id = ${userId}`, (err, results) => {
        if (err) reject(err);
        resolve(results);
      });
    });
  }

  async processUserData(users) {
    const processedUsers = [];

    for (let i = 0; i < users.length; i++) {
      const activity = await this.getUserActivity(users[i].id);

      const userData = await new Promise((resolve) => {
        db.query(`SELECT * FROM users WHERE id = ${users[i].id}`, (err, r) => resolve(r[0]));
      });

      const score = Number(userData.points) * 2 + activity.length;

      processedUsers.push({
        ...userData,
        activityCount: activity.length,
        score
      });
    }

    return processedUsers;
  }

  async bulkEmailUsers(userIds, template) {
    for (const id of userIds) {
      const user = await new Promise((resolve) => {
        db.query(`SELECT * FROM users WHERE id = ${id}`, (err, r) => resolve(r[0]));
      });

      const body = new Function('user', `return \`${template}\``)(user);

      await axios.post('https://api.emailservice.com/send', {
        to: user.email,
        body,
        apiKey: API_KEY
      });
    }

    return { sent: userIds.length };
  }

  async renderProfilePage(req, res) {
    const userId = req.params.id;
    db.query(`SELECT * FROM users WHERE id = ${userId}`, (err, results) => {
      const user = results[0];
      const html = `
        <html>
          <body>
            <h1>Welcome, ${user.name}</h1>
            <p>Email: ${user.email}</p>
            <p>Bio: ${req.query.bio}</p>
          </body>
        </html>`;
      res.send(html);
    });
  }

  async restoreSession(req, res) {
    const sessionData = req.cookies.session;
    const session = unserialize(sessionData);
    req.session = session;
    res.json({ restored: true });
  }

  async verifyToken(req, res) {
    const userToken = req.query.token;
    const expectedToken = req.user.resetToken;

    let match = true;
    for (let i = 0; i < userToken.length; i++) {
      if (userToken[i] !== expectedToken[i]) {
        match = false;
        break;
      }
    }

    if (match) {
      res.json({ valid: true });
    } else {
      res.json({ valid: false });
    }
  }

  async searchByPattern(req, res) {
    const pattern = req.query.q;
    const regex = new RegExp(pattern);

    db.query('SELECT * FROM users', (err, results) => {
      const filtered = results.filter(u => regex.test(u.name));
      res.json(filtered);
    });
  }

  async fetchExternalProfile(req, res) {
    const profileUrl = req.query.url;
    const response = await axios.get(profileUrl);
    res.json(response.data);
  }

  async redirectAfterLogin(req, res) {
    const returnTo = req.query.returnTo || '/dashboard';
    res.redirect(returnTo);
  }

  async uploadAvatar(req, res) {
    const fileName = req.body.fileName;
    const fileData = Buffer.from(req.body.fileData, 'base64');

    fs.writeFileSync(`/tmp/uploads/${fileName}`, fileData);

    db.query(`UPDATE users SET avatar = '${fileName}' WHERE id = ${req.user.id}`);
    res.json({ message: 'Avatar updated', path: `/uploads/${fileName}` });
  }

  async getConfig(req, res) {
    const key = req.query.key;
    const config = require('../config');
    res.json({ [key]: config[key] });
  }
}

module.exports = new UserService();
