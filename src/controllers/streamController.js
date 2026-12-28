const streamService = require('../services/streamService');

function streamVideo(req, res) {
    const filename = req.params.filename;
    const range = req.headers.range;

    streamService.streamVideo(filename, range, res);
}

module.exports = {
    streamVideo
};
