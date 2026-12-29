
const videoList = document.getElementById('video-list');
const videoCount = document.getElementById('video-count');
const searchInput = document.getElementById('search-input');

const playerSection = document.getElementById('player-section');
const videoPlayer = document.getElementById('video-player');
const playerTitle = document.getElementById('player-title');


let allVideos = [];
let currentVideoName = null;

const RESUME_THRESHOLD = 5;
const SAVE_INTERVAL = 3000;
let lastSavedAt = 0;

function getProgressKey(videoName) {
    return `pocket-media-progress-${videoName}`;
}

// Save current playback position
function savePlaybackPosition() {
    if (!currentVideoName || !Number.isFinite(videoPlayer.duration)) {
        return;
    }

    const remainingTime =
        videoPlayer.duration - videoPlayer.currentTime;

    const key = getProgressKey(currentVideoName);

    if (remainingTime <= RESUME_THRESHOLD) {
        localStorage.removeItem(key);
        return;
    }

    localStorage.setItem(
        key,
        videoPlayer.currentTime.toString()
    );

    lastSavedAt = Date.now();
}

// Restore previously saved position
function restorePlaybackPosition() {
    if (!currentVideoName) return;

    const key = getProgressKey(currentVideoName);
    const savedPosition = Number(localStorage.getItem(key));

    if (!savedPosition || !Number.isFinite(savedPosition)) {
        return;
    }

    if (videoPlayer.duration - savedPosition <= RESUME_THRESHOLD) {
        localStorage.removeItem(key);
        return;
    }

    videoPlayer.currentTime = savedPosition;

    console.log(`Resuming from ${savedPosition.toFixed(1)} seconds`);
}
// Fetch and display library statistics
async function loadStats() {

    try {
        const response = await fetch('/api/stats');

        if (!response.ok) {
            throw new Error('Unable to load statistics');
        }

        const stats = await response.json();

        document.getElementById('total-videos')
            .textContent = stats.totalVideos;

        document.getElementById('total-storage')
            .textContent = stats.totalSizeGB >= 1
                ? `${stats.totalSizeGB} GB`
                : `${stats.totalSizeMB} MB`;

        document.getElementById('total-formats')
            .textContent = stats.supportedFormats.length;

    } catch (error) {
        console.error('Statistics error:', error);
    }
}
async function refreshLibrary() {

    const refreshButton =
        document.getElementById('refresh-button');

    refreshButton.disabled = true;
    refreshButton.textContent = 'Refreshing...';

    try {
        const response = await fetch('/api/library/refresh', {
            method: 'POST'
        });

        if (!response.ok) {
            throw new Error('Library refresh failed');
        }

        await loadVideos();
	await loadStats();
        refreshButton.textContent = '✓ Refreshed';

    } catch (error) {
        alert(error.message);
        refreshButton.textContent = '↻ Refresh Library';

    } finally {
        refreshButton.disabled = false;
    }
}

document.getElementById('refresh-button')
    .addEventListener('click', refreshLibrary);
// Fetch videos from backend
async function loadVideos() {
    try {
        const response = await fetch('/api/videos');

        if (!response.ok) {
            throw new Error('Unable to load videos');
        }

        const data = await response.json();

        allVideos = data.videos;

        renderVideos(allVideos);

    } catch (error) {
        videoList.textContent = error.message;
        videoCount.textContent = 'Library unavailable';
    }
}

// Display video cards
function renderVideos(videos) {

    videoList.replaceChildren();

    videoCount.textContent =
        `${videos.length} videos available`;

    if (videos.length === 0) {
        videoList.textContent = 'No videos found.';
        return;
    }

    videos.forEach(video => {

        const card = document.createElement('div');
        card.className = 'video-card';
	const thumbnail = document.createElement('img');
thumbnail.className = 'video-thumbnail';

if (video.thumbnailUrl) {
    thumbnail.src = video.thumbnailUrl;
    thumbnail.alt = video.name;

} else {
    thumbnail.alt = 'Thumbnail unavailable';
}
        const title = document.createElement('h3');
        title.textContent = video.name;

        const details = document.createElement('p');
        details.className = 'video-meta';
        details.textContent =
            `${video.extension.toUpperCase()} · ${video.sizeMB} MB`;

        const button = document.createElement('button');
        button.className = 'play-button';
        button.textContent = '▶ Play';

        button.addEventListener('click', () => {
            playVideo(video);
        });

        card.append(thumbnail, title, details, button);

        videoList.appendChild(card);
    });
}

// Play selected video in browser
function playVideo(video) {

    // Save previous video's progress before switching
    savePlaybackPosition();

    currentVideoName = video.name;
    lastSavedAt = 0;

    const streamUrl =
        `/api/videos/${encodeURIComponent(video.name)}/stream`;

    videoPlayer.src = streamUrl;

    playerTitle.textContent = video.name;

    playerSection.classList.remove('hidden');

    playerSection.scrollIntoView({
        behavior: 'smooth'
    });

    videoPlayer.play().catch(error => {
        console.log('Playback requires user interaction:', error);
    });
}
// Restore position when video metadata becomes available
videoPlayer.addEventListener('loadedmetadata', () => {
    restorePlaybackPosition();
});

// Save progress periodically
videoPlayer.addEventListener('timeupdate', () => {
    if (Date.now() - lastSavedAt >= SAVE_INTERVAL) {
        savePlaybackPosition();
    }
});

// Save when video is paused
videoPlayer.addEventListener('pause', savePlaybackPosition);

// Clear progress when video finishes
videoPlayer.addEventListener('ended', () => {
    if (currentVideoName) {
        localStorage.removeItem(
            getProgressKey(currentVideoName)
        );
    }
});

// Search videos
searchInput.addEventListener('input', () => {

    const searchText = searchInput.value.toLowerCase();

    const filteredVideos = allVideos.filter(video =>
        video.name.toLowerCase().includes(searchText)
    );

    renderVideos(filteredVideos);
});

// Close player
document.getElementById('close-player')
    .addEventListener('click', () => {
	savePlaybackPosition();
        videoPlayer.pause();
        videoPlayer.removeAttribute('src');
        videoPlayer.load();
	currentVideoName = null;
        playerSection.classList.add('hidden');
    });
window.addEventListener('beforeunload', savePlaybackPosition);
// Load library on page startup
loadVideos();
loadStats();

