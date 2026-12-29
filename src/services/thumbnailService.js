const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const VIDEO_DIR = path.join(
    process.env.HOME,
    'storage/shared/Movies'
);

const THUMBNAIL_DIR = path.join(
    process.env.HOME,
    'media-server/public/thumbnails'
);

function generateThumbnail(filename) {

    return new Promise((resolve, reject) => {

        const videoPath = path.join(VIDEO_DIR, filename);

        const thumbnailName = `${filename}.jpg`;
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
