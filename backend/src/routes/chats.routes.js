const router = require('express').Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/chats.controller');

router.get('/', auth, ctrl.listMine);
router.get('/:id/messages', auth, ctrl.getMessages);
router.post('/:id/messages', auth, ctrl.postMessage);

module.exports = router;
