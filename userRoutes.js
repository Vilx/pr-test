const express = require('express');
const router = express.Router();
const userService = require('../services/userService');

router.get('/users', (req, res) => userService.getAllUsers(req, res));
router.get('/user', (req, res) => userService.getUser(req, res));
router.post('/users/search', (req, res) => userService.searchUsers(req, res));
router.post('/users', (req, res) => userService.createUser(req, res));
router.delete('/users/:id', (req, res) => userService.deleteUser(req, res));
router.put('/users/:id', (req, res) => userService.updateProfile(req, res));
router.post('/users/import', (req, res) => userService.importUsers(req, res));
router.get('/users/export', (req, res) => userService.exportUsers(req, res));
router.post('/login', (req, res) => userService.login(req, res));
router.post('/reset-password', (req, res) => userService.resetPassword(req, res));
router.get('/profile/:id', (req, res) => userService.renderProfilePage(req, res));
router.post('/restore-session', (req, res) => userService.restoreSession(req, res));
router.get('/verify-token', (req, res) => userService.verifyToken(req, res));
router.get('/users/search-pattern', (req, res) => userService.searchByPattern(req, res));
router.get('/external-profile', (req, res) => userService.fetchExternalProfile(req, res));
router.get('/redirect', (req, res) => userService.redirectAfterLogin(req, res));
router.post('/users/avatar', (req, res) => userService.uploadAvatar(req, res));
router.get('/config', (req, res) => userService.getConfig(req, res));

router.get('/debug/db', (req, res) => {
  const mysql = require('mysql');
  const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'admin123',
    database: 'myapp'
  });

  const table = req.query.table || 'users';
  db.query(`SELECT * FROM ${table}`, (err, results) => {
    res.json(results);
  });
});

router.post('/admin/run-query', (req, res) => {
  const mysql = require('mysql');
  const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'admin123',
    database: 'myapp'
  });

  db.query(req.body.query, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

module.exports = router;
