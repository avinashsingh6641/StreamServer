const express = require('express');
const router = express.Router();

const mediaController = require('../controllers/mediaController');
const streamController = require('../controllers/streamController');

router.get('/videos', mediaController.getVideos);
router.get('/library', mediaController.getLibrary);
router.get('/stats', mediaController.getStats);
router.get('/videos/:filename/stream', streamController.streamVideo);
router.get('/stream', streamController.streamEpisode);
router.post('/library/refresh', mediaController.refreshLibrary);
module.exports = router;
