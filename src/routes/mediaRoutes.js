const express = require('express');
const router = express.Router();

const mediaController = require('../controllers/mediaController');
const streamController = require('../controllers/streamController');

router.get('/videos', mediaController.getVideos);
router.get('/stats', mediaController.getStats);
router.get('/videos/:filename/stream', streamController.streamVideo);
router.post('/library/refresh', mediaController.refreshLibrary);
module.exports = router;
