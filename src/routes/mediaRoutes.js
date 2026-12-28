const express = require('express');
const router = express.Router();

const mediaController = require('../controllers/mediaController');
const streamController = require('../controllers/streamController');

router.get('/videos', mediaController.getVideos);

router.get('/videos/:filename/stream', streamController.streamVideo);

module.exports = router;
