const fs = require('fs');
const path = require('path');

const VIDEO_DIR = path.join(
    process.env.HOME,
    'storage/shared/Movies'
);

function streamVideo(filename, range, res) {

    // Prevent directory traversal
    if (
        !filename ||
        filename !== path.basename(filename) ||
        filename.includes('..')
    ) {
        res.status(400).send('Invalid filename');
        return;
    }

    const videoPath = path.join(VIDEO_DIR, filename);

    if (!fs.existsSync(videoPath)) {
        res.status(404).send('Video not found');
        return;
    }

    const stat = fs.statSync(videoPath);

    if (!stat.isFile()) {
        res.status(404).send('Video not found');
        return;
    }

    const extension = path.extname(filename).toLowerCase();

    const mimeTypes = {
        '.mp4': 'video/mp4',
        '.mkv': 'video/x-matroska',
        '.avi': 'video/x-msvideo',
        '.mov': 'video/quicktime',
        '.webm': 'video/webm'
    };

    const contentType = mimeTypes[extension];

    if (!contentType) {
        res.status(415).send('Unsupported video format');
        return;
    }

    const fileSize = stat.size;

    // Normal request without Range header
    if (!range) {
        res.writeHead(200, {
            'Content-Type': contentType,
            'Content-Length': fileSize,
            'Accept-Ranges': 'bytes'
        });

        fs.createReadStream(videoPath).pipe(res);
        return;
    }

    // Parse Range header
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);

    if (!match || (!match[1] && !match[2])) {
        res.writeHead(416, {
            'Content-Range': `bytes */${fileSize}`
        });
        res.end();
        return;
    }

    let start;
    let end;

    if (!match[1]) {
        const suffixLength = Number(match[2]);

        if (!Number.isSafeInteger(suffixLength) ||
            suffixLength <= 0) {
            res.writeHead(416, {
                'Content-Range': `bytes */${fileSize}`
            });
            res.end();
            return;
        }

        start = Math.max(fileSize - suffixLength, 0);
        end = fileSize - 1;

    } else {
        start = Number(match[1]);
        end = match[2] ? Number(match[2]) : fileSize - 1;
    }

    if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        start >= fileSize ||
        end < start
    ) {
        res.writeHead(416, {
            'Content-Range': `bytes */${fileSize}`
        });
        res.end();
        return;
    }

    end = Math.min(end, fileSize - 1);

    res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType
    });

    fs.createReadStream(videoPath, {
        start,
        end
    }).pipe(res);
}

module.exports = {
    streamVideo
};
