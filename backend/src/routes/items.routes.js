const router = require('express').Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/items.controller');

router.post('/lost', auth, ctrl.createLost);
router.post('/found', auth, ctrl.createFound);
router.get('/', ctrl.listItems);       // publico: ver items en el mapa
router.get('/:id', ctrl.getItem);      // publico: ver detalle

module.exports = router;
