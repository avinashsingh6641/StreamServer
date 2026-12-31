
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

// Get root-level movies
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

        // Ignore hidden files and folders
        if (item.name.startsWith('.')) {
            continue;
        }

        // Root-level video = Movie
        if (item.isFile() && isSupportedVideo(item.name)) {
            movies.push({
                type: 'movie',
                ...getVideoDetails(itemPath, item.name)
            });

            continue;
        }

        // Root-level directory = Series
        if (!item.isDirectory()) {
            continue;
        }

        const folderItems = fs.readdirSync(itemPath, {
            withFileTypes: true
        });

        const seasons = [];

        // Find episodes directly inside the series folder
        const directEpisodes = folderItems
            .filter(file =>
                file.isFile() && isSupportedVideo(file.name)
            )
            .map(file => {
                const episodePath = path.join(
                    itemPath,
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

        // Find season folders
        const seasonFolders = folderItems.filter(
            folder =>
                folder.isDirectory() &&
                !folder.name.startsWith('.')
        );

        for (const seasonFolder of seasonFolders) {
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

            if (episodes.length > 0) {
                seasons.push({
                    name: seasonFolder.name,
                    episodeCount: episodes.length,
                    episodes
                });
            }
        }

        // Create virtual season for directly stored episodes
        if (directEpisodes.length > 0) {
            seasons.push({
                name: 'Episodes',
                episodeCount: directEpisodes.length,
                episodes: directEpisodes
            });
        }

        // Sort seasons naturally
        seasons.sort((a, b) =>
            a.name.localeCompare(
                b.name,
                undefined,
                { numeric: true }
            )
        );

        // Add series if it contains episodes
        if (seasons.length > 0) {
            const totalEpisodes = seasons.reduce(
                (total, season) =>
                    total + season.episodeCount,
                0
            );

            series.push({
                type: 'series',
                name: item.name,
                seasonCount: seasons.length,
                totalEpisodes,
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

// Get library statistics

function getLibraryStats() {
    const library = getLibraryContents();

    // Combine standalone movies and all series episodes
    const allVideos = [
        ...library.movies,

        ...library.series.flatMap(series =>
            series.seasons.flatMap(season =>
                season.episodes
            )
        )
    ];

    // Calculate total storage
    const totalSize = allVideos.reduce(
        (total, video) => total + video.size,
        0
    );

    // Find unique video formats
    const formats = [
        ...new Set(
            allVideos.map(video => video.extension)
        )
    ];

    return {
        totalVideos: allVideos.length,

        totalMovies: library.totalMovies,

        totalSeries: library.totalSeries,

        totalEpisodes: allVideos.length - library.totalMovies,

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

