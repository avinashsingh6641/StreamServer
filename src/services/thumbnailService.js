
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const VIDEO_DIR = path.join(
    process.env.HOME,
    'storage/shared/Movies'
);

const THUMBNAIL_DIR = path.join(
    process.env.HOME,
    'media-server/public/thumbnails'
);

function generateThumbnail(relativePath) {
    return new Promise((resolve, reject) => {
        const normalizedPath = relativePath.split('/').join(path.sep);

        const videoPath = path.resolve(VIDEO_DIR, normalizedPath);
        const rootPath = path.resolve(VIDEO_DIR) + path.sep;

        // Prevent directory traversal
        if (!videoPath.startsWith(rootPath)) {
            return reject(new Error('Invalid video path'));
        }

        if (!fs.existsSync(videoPath) ||
            !fs.statSync(videoPath).isFile()) {
            return reject(new Error('Video not found'));
        }

        // Unique thumbnail name based on relative path
        const thumbnailName =
            crypto.createHash('sha256')
                .update(relativePath)
                .digest('hex') + '.jpg';

        const thumbnailPath = path.join(
            THUMBNAIL_DIR,
            thumbnailName
        );

        if (fs.existsSync(thumbnailPath)) {
            return resolve(thumbnailName);
        }

        const args = [
            '-y',
            '-ss', '00:00:10',
            '-i', videoPath,
            '-frames:v', '1',
            '-q:v', '3',
            thumbnailPath
        ];

        execFile('ffmpeg', args, (error) => {
            if (error) {
                return reject(error);
            }

            resolve(thumbnailName);
        });
    });
}

module.exports = {
    generateThumbnail
};

