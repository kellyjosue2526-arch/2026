const router = require('express').Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/matches.controller');

router.get('/', auth, ctrl.listMine);
router.post('/:id/accept', auth, ctrl.accept);
router.post('/:id/reject', auth, ctrl.reject);

module.exports = router;
