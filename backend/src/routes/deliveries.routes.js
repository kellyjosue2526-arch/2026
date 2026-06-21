const router = require('express').Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/deliveries.controller');

router.post('/', auth, ctrl.create);
router.get('/:id', auth, ctrl.getById);
router.post('/scan', auth, ctrl.scan);

module.exports = router;
