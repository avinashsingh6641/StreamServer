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

async function getLibrary(req, res) {
    try {
        const library = mediaService.getLibraryContents();

        // Generate thumbnails for movies
        library.movies = await Promise.all(
            library.movies.map(async (movie) => {
                try {
                    const thumbnail =
                        await thumbnailService.generateThumbnail(
                            movie.relativePath
                        );

                    return {
                        ...movie,
                        thumbnailUrl: `/thumbnails/${thumbnail}`
                    };
                } catch (error) {
                    console.error(
                        `Thumbnail failed for ${movie.name}:`,
                        error.message
                    );

                    return { ...movie, thumbnailUrl: null };
                }
            })
        );

        // Generate thumbnails for series episodes
        for (const series of library.series) {
            for (const season of series.seasons) {
                season.episodes = await Promise.all(
                    season.episodes.map(async (episode) => {
                        try {
                            const thumbnail =
                                await thumbnailService.generateThumbnail(
                                    episode.relativePath
                                );

                            return {
                                ...episode,
                                thumbnailUrl: `/thumbnails/${thumbnail}`
                            };
                        } catch (error) {
                            console.error(
                                `Thumbnail failed for ${episode.name}:`,
                                error.message
                            );

                            return {
                                ...episode,
                                thumbnailUrl: null
                            };
                        }
                    })
                );
            }
        }

        res.status(200).json(library);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

module.exports = {
    getVideos,
    getStats,
    refreshLibrary,
    getLibrary
};
