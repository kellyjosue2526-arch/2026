const router = require('express').Router();
const auth = require('../middleware/auth');
const upload = require('../utils/upload');
const ctrl = require('../controllers/upload.controller');

router.post('/', auth, upload.single('image'), ctrl.uploadImage);

module.exports = router;
