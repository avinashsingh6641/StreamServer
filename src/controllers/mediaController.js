const mediaService = require('../services/mediaService');
const thumbnailService = require('../services/thumbnailService');

async function getVideos(req, res) {
    try {
        const videos = mediaService.getAllVideos();

        const videosWithThumbnails = await Promise.all(
            videos.map(async (video) => {
                try {
                    const thumbnail =
                        await thumbnailService.generateThumbnail(video.name);

                    return {
                        ...video,
                        thumbnailUrl: `/thumbnails/${encodeURIComponent(thumbnail)}`
                    };

                } catch (error) {
                    console.error(
                        `Thumbnail failed for ${video.name}:`,
                        error.message
                    );

                    return {
                        ...video,
                        thumbnailUrl: null
                    };
                }
            })
        );

        res.status(200).json({
            count: videosWithThumbnails.length,
            videos: videosWithThumbnails
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
}

function getStats(req, res) {
    try {
        const stats = mediaService.getLibraryStats();
        res.status(200).json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

function refreshLibrary(req, res) {
    try {
        const videos = mediaService.getAllVideos();
        const stats = mediaService.getLibraryStats();

        res.status(200).json({
            message: 'Media library refreshed successfully',
            refreshedAt: new Date().toISOString(),
            totalVideos: videos.length,
            stats
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

module.exports = {
    getVideos,
    getStats,
    refreshLibrary
};
