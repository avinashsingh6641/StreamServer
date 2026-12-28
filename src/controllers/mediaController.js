const mediaService = require('../services/mediaService');

function getVideos(req, res) {
    try {
        const videos = mediaService.getAllVideos();

        res.status(200).json({
            count: videos.length,
            videos
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
}

module.exports = {
    getVideos
};
