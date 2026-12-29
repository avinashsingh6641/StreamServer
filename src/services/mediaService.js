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

function getAllVideos() {
    if (!fs.existsSync(VIDEO_DIR)) {
        throw new Error('Movies directory not found');
    }

    const files = fs.readdirSync(VIDEO_DIR, {
        withFileTypes: true
    });

    return files
        .filter(file => {
            return file.isFile() &&
                SUPPORTED_FORMATS.includes(
                    path.extname(file.name).toLowerCase()
                );
        })
        .map(file => {
            const filePath = path.join(VIDEO_DIR, file.name);
            const stats = fs.statSync(filePath);

            return {
                name: file.name,
                size: stats.size,
                sizeMB: Number(
                    (stats.size / (1024 * 1024)).toFixed(2)
                ),
                extension: path.extname(file.name).toLowerCase()
            };
        });
}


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
    getLibraryStats
};
