const router = require('express').Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/account.controller');

router.get('/', auth, ctrl.getAccount);
router.patch('/settings', auth, ctrl.updateSettings);

module.exports = router;
