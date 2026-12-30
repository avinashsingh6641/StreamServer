
const fs = require('fs');
const path = require('path');

const VIDEO_DIR = path.join(
    process.env.HOME,
    'storage/shared/Movies'
);

const SUPPORTED_FORMATS = [
    '.mp4',
    '.mkv',
    '.avi',
    '.mov',
    '.webm'
];

// Check supported video formats
function isSupportedVideo(filename) {
    return SUPPORTED_FORMATS.includes(
        path.extname(filename).toLowerCase()
    );
}

// Get video metadata
function getVideoDetails(filePath, relativePath) {
    const stats = fs.statSync(filePath);

    return {
        name: path.basename(filePath),
        relativePath: relativePath.split(path.sep).join('/'),
        size: stats.size,
        sizeMB: Number(
            (stats.size / (1024 * 1024)).toFixed(2)
        ),
        extension: path.extname(filePath).toLowerCase()
    };
}

// Existing function: root-level videos
function getAllVideos() {
    if (!fs.existsSync(VIDEO_DIR)) {
        throw new Error('Movies directory not found');
    }

    const files = fs.readdirSync(VIDEO_DIR, {
        withFileTypes: true
    });

    return files
        .filter(file =>
            file.isFile() && isSupportedVideo(file.name)
        )
        .map(file => {
            const filePath = path.join(VIDEO_DIR, file.name);

            return getVideoDetails(filePath, file.name);
        });
}

// Discover movies and series
function getLibraryContents() {
    if (!fs.existsSync(VIDEO_DIR)) {
        throw new Error('Movies directory not found');
    }

    const items = fs.readdirSync(VIDEO_DIR, {
        withFileTypes: true
    });

    const movies = [];
    const series = [];

    for (const item of items) {

        const itemPath = path.join(VIDEO_DIR, item.name);

        // Root-level video = Movie
        if (item.isFile() && isSupportedVideo(item.name)) {

            movies.push({
                type: 'movie',
                ...getVideoDetails(itemPath, item.name)
            });

        }

        // Root-level directory = Series
        else if (item.isDirectory()) {

            const seasonFolders = fs.readdirSync(itemPath, {
                withFileTypes: true
            });

            const seasons = [];

            for (const seasonFolder of seasonFolders) {

                if (!seasonFolder.isDirectory()) {
                    continue;
                }

                const seasonPath = path.join(
                    itemPath,
                    seasonFolder.name
                );

                const episodeFiles = fs.readdirSync(seasonPath, {
                    withFileTypes: true
                });

                const episodes = episodeFiles
                    .filter(file =>
                        file.isFile() &&
                        isSupportedVideo(file.name)
                    )
                    .map(file => {

                        const episodePath = path.join(
                            seasonPath,
                            file.name
                        );

                        const relativePath = path.relative(
                            VIDEO_DIR,
                            episodePath
                        );

                        return getVideoDetails(
                            episodePath,
                            relativePath
                        );
                    })
                    .sort((a, b) =>
                        a.name.localeCompare(
                            b.name,
                            undefined,
                            { numeric: true }
                        )
                    );

                seasons.push({
                    name: seasonFolder.name,
                    episodeCount: episodes.length,
                    episodes
                });
            }

            seasons.sort((a, b) =>
                a.name.localeCompare(
                    b.name,
                    undefined,
                    { numeric: true }
                )
            );

            series.push({
                type: 'series',
                name: item.name,
                seasonCount: seasons.length,
                seasons
            });
        }
    }

    return {
        movies,
        series,
        totalMovies: movies.length,
        totalSeries: series.length
    };
}

// Existing statistics function
function getLibraryStats() {
    const videos = getAllVideos();

    const totalSize = videos.reduce(
        (total, video) => total + video.size,
        0
    );

    const formats = [
        ...new Set(videos.map(video => video.extension))
    ];

    return {
        totalVideos: videos.length,

        totalSizeBytes: totalSize,

        totalSizeMB: Number(
            (totalSize / (1024 * 1024)).toFixed(2)
        ),

        totalSizeGB: Number(
            (totalSize / (1024 * 1024 * 1024)).toFixed(2)
        ),

        supportedFormats: formats
    };
}

module.exports = {
    getAllVideos,
    getLibraryStats,
    getLibraryContents
};

