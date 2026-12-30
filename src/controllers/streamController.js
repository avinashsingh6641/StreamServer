
const streamService = require('../services/streamService');

function streamVideo(req, res) {
    const filename = req.params.filename;
    const range = req.headers.range;

    streamService.streamVideo(filename, range, res);
}

function streamEpisode(req, res) {
    const relativePath = req.query.path;
    const range = req.headers.range;

    streamService.streamVideo(relativePath, range, res);
}

module.exports = {
    streamVideo,
    streamEpisode
};

