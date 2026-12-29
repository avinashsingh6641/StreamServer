
const videoList = document.getElementById('video-list');
const videoCount = document.getElementById('video-count');
const searchInput = document.getElementById('search-input');

const playerSection = document.getElementById('player-section');
const videoPlayer = document.getElementById('video-player');
const playerTitle = document.getElementById('player-title');

let allVideos = [];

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

        const icon = document.createElement('div');
        icon.className = 'video-icon';
        icon.textContent = '🎬';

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

        card.append(icon, title, details, button);

        videoList.appendChild(card);
    });
}

// Play selected video in browser
function playVideo(video) {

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

        videoPlayer.pause();
        videoPlayer.removeAttribute('src');
        videoPlayer.load();

        playerSection.classList.add('hidden');
    });

// Load library on page startup
loadVideos();

