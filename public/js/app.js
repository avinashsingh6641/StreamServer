
const videoList = document.getElementById('video-list');
const videoCount = document.getElementById('video-count');
const searchInput = document.getElementById('search-input');

const playerSection = document.getElementById('player-section');
const videoPlayer = document.getElementById('video-player');
const playerTitle = document.getElementById('player-title');

const seriesSection = document.getElementById('series-section');
const seriesTitle = document.getElementById('series-title');
const seriesInfo = document.getElementById('series-info');
const seasonSelect = document.getElementById('season-select');
const episodeList = document.getElementById('episode-list');

let allMovies = [];
let allSeries = [];
let currentSeries = null;
let currentVideoPath = null;

const RESUME_THRESHOLD = 5;
const SAVE_INTERVAL = 3000;
let lastSavedAt = 0;


// Playback progress uses the complete relative path
function getProgressKey(relativePath) {
    return `pocket-media-progress-${relativePath}`;
}


// Save playback position
function savePlaybackPosition() {
    if (!currentVideoPath ||
        !Number.isFinite(videoPlayer.duration)) {
        return;
    }

    const remainingTime =
        videoPlayer.duration - videoPlayer.currentTime;

    const key = getProgressKey(currentVideoPath);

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


// Restore playback position
function restorePlaybackPosition() {
    if (!currentVideoPath) return;

    const key = getProgressKey(currentVideoPath);
    const savedPosition = Number(localStorage.getItem(key));

    if (!savedPosition || !Number.isFinite(savedPosition)) {
        return;
    }

    if (videoPlayer.duration - savedPosition <= RESUME_THRESHOLD) {
        localStorage.removeItem(key);
        return;
    }

    videoPlayer.currentTime = savedPosition;

    console.log(
        `Resuming from ${savedPosition.toFixed(1)} seconds`
    );
}


// Load statistics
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


// Refresh library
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


// Fetch complete library
async function loadVideos() {
    try {
        const response = await fetch('/api/library');

        if (!response.ok) {
            throw new Error('Unable to load library');
        }

        const data = await response.json();

        allMovies = data.movies;
        allSeries = data.series;

        renderLibrary();

    } catch (error) {
        videoList.textContent = error.message;
        videoCount.textContent = 'Library unavailable';
    }
}


// Create thumbnail element
function createThumbnail(url, name) {
    const thumbnail = document.createElement('img');

    thumbnail.className = 'video-thumbnail';
    thumbnail.alt = name;

    if (url) {
        thumbnail.src = url;
    }

    return thumbnail;
}


// Render movie and series cards
function renderLibrary() {
    videoList.replaceChildren();

    const totalItems = allMovies.length + allSeries.length;

    videoCount.textContent =
        `${allMovies.length} movies · ${allSeries.length} series`;

    if (totalItems === 0) {
        videoList.textContent = 'No media found.';
        return;
    }

    // Movie cards
    allMovies.forEach(movie => {
        const card = document.createElement('div');
        card.className = 'video-card';

        const thumbnail = createThumbnail(
            movie.thumbnailUrl,
            movie.name
        );

        const title = document.createElement('h3');
        title.textContent = movie.name;

        const details = document.createElement('p');
        details.className = 'video-meta';
        details.textContent =
            `${movie.extension.toUpperCase()} · ${movie.sizeMB} MB`;

        const button = document.createElement('button');
        button.className = 'play-button';
        button.textContent = '▶ Play';

        button.addEventListener('click', () => {
            playVideo(movie);
        });

        card.append(thumbnail, title, details, button);
        videoList.appendChild(card);
    });

    // Series cards
    allSeries.forEach(series => {
        const card = document.createElement('div');
        card.className = 'video-card';

        const firstEpisode = series.seasons
            .flatMap(season => season.episodes)[0];

        const thumbnail = createThumbnail(
            firstEpisode?.thumbnailUrl,
            series.name
        );

        const totalEpisodes = series.seasons.reduce(
            (total, season) => total + season.episodeCount,
            0
        );

        const title = document.createElement('h3');
        title.textContent = series.name;

        const details = document.createElement('p');
        details.className = 'video-meta';
        details.textContent =
            `${series.seasonCount} Seasons · ${totalEpisodes} Episodes`;

        const button = document.createElement('button');
        button.className = 'play-button';
        button.textContent = 'View Series';

        button.addEventListener('click', () => {
            openSeries(series);
        });

        card.append(thumbnail, title, details, button);
        videoList.appendChild(card);
    });
}


// Open series detail view
function openSeries(series) {
    currentSeries = series;

    seriesTitle.textContent = series.name;

    const totalEpisodes = series.seasons.reduce(
        (total, season) => total + season.episodeCount,
        0
    );

    seriesInfo.textContent =
        `${series.seasonCount} Seasons · ${totalEpisodes} Episodes`;

    seasonSelect.replaceChildren();

    series.seasons.forEach((season, index) => {
        const option = document.createElement('option');

        option.value = index;
        option.textContent =
            `${season.name} (${season.episodeCount} Episodes)`;

        seasonSelect.appendChild(option);
    });

    renderEpisodes();

    document.querySelector('.library-section')
        .classList.add('hidden');

    seriesSection.classList.remove('hidden');

    seriesSection.scrollIntoView({
        behavior: 'smooth'
    });
}


// Render episodes for selected season
function renderEpisodes() {
    if (!currentSeries) return;

    const seasonIndex = Number(seasonSelect.value);

    const season = currentSeries.seasons[seasonIndex];

    episodeList.replaceChildren();

    if (!season || season.episodes.length === 0) {
        episodeList.textContent = 'No episodes found.';
        return;
    }

    season.episodes.forEach(episode => {
        const card = document.createElement('div');
        card.className = 'video-card';

        const thumbnail = createThumbnail(
            episode.thumbnailUrl,
            episode.name
        );

        const title = document.createElement('h3');
        title.textContent = episode.name;

        const details = document.createElement('p');
        details.className = 'video-meta';
        details.textContent =
            `${episode.extension.toUpperCase()} · ${episode.sizeMB} MB`;

        const button = document.createElement('button');
        button.className = 'play-button';
        button.textContent = '▶ Play Episode';

        button.addEventListener('click', () => {
            playVideo(episode);
        });

        card.append(thumbnail, title, details, button);
        episodeList.appendChild(card);
    });
}


// Change season
seasonSelect.addEventListener('change', renderEpisodes);


// Back to main library
document.getElementById('back-to-library')
    .addEventListener('click', () => {
        seriesSection.classList.add('hidden');

        document.querySelector('.library-section')
            .classList.remove('hidden');

        currentSeries = null;
    });


// Play movie or episode
function playVideo(video) {
    savePlaybackPosition();

    currentVideoPath = video.relativePath;
    lastSavedAt = 0;

    const streamUrl =
        `/api/stream?path=${encodeURIComponent(video.relativePath)}`;

    videoPlayer.src = streamUrl;

    playerTitle.textContent = video.name;

    playerSection.classList.remove('hidden');

    playerSection.scrollIntoView({
        behavior: 'smooth'
    });

    videoPlayer.play().catch(error => {
        console.log(
            'Playback requires user interaction:',
            error
        );
    });
}


// Restore progress after metadata loads
videoPlayer.addEventListener('loadedmetadata', () => {
    restorePlaybackPosition();
});


// Save progress periodically
videoPlayer.addEventListener('timeupdate', () => {
    if (Date.now() - lastSavedAt >= SAVE_INTERVAL) {
        savePlaybackPosition();
    }
});


// Save when paused
videoPlayer.addEventListener('pause', savePlaybackPosition);


// Clear progress when finished
videoPlayer.addEventListener('ended', () => {
    if (currentVideoPath) {
        localStorage.removeItem(
            getProgressKey(currentVideoPath)
        );
    }
});


// Search movies and series
searchInput.addEventListener('input', () => {
    const searchText = searchInput.value.toLowerCase();

    const filteredMovies = allMovies.filter(movie =>
        movie.name.toLowerCase().includes(searchText)
    );

    const filteredSeries = allSeries.filter(series =>
        series.name.toLowerCase().includes(searchText)
    );

    videoList.replaceChildren();

    const previousMovies = allMovies;
    const previousSeries = allSeries;

    allMovies = filteredMovies;
    allSeries = filteredSeries;

    renderLibrary();

    allMovies = previousMovies;
    allSeries = previousSeries;
});


// Close player
document.getElementById('close-player')
    .addEventListener('click', () => {
        savePlaybackPosition();

        videoPlayer.pause();
        videoPlayer.removeAttribute('src');
        videoPlayer.load();

        currentVideoPath = null;

        playerSection.classList.add('hidden');
    });


// Save progress before page closes
window.addEventListener('beforeunload', savePlaybackPosition);


// Initial loading
loadVideos();
loadStats();

