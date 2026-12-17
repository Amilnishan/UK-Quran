import { initSideMenu } from "../../JavaScript/core/ui-shell.js";

const isGuest = sessionStorage.getItem('isGuest') === 'true';

initSideMenu({
    role: isGuest ? 'guest' : 'student',
    activeKey: 'btn-menu-qiraat'
});

const audioFolder = '../../audios/JUZ-30/';
const audioFiles = [
    '100 - Adiyat.mp3', "101 - Qari'ah.mp3", '102 - Takathur.mp3', '103 - Asr.mp3',
    '104 - Humazah.mp3', '105 - Fil.mp3', '106 - Quraysh.mp3', "107 - Ma'un.mp3",
    '108 - Kawthar.mp3', '109 - Kafirun.mp3', '110 - Nasr.mp3', '111 - Masad.mp3',
    '112 - Ikhlas.mp3', '113 - Falaq.mp3', '114 - Nas.mp3', '78 - Naba.mp3',
    "79 - Nazi'at.mp3", '80 - Abasa.mp3', '81 - Takwir.mp3', '82 - Infitar.mp3',
    '83 - Mutaffifin.mp3', '84 - Inshiqaq.mp3', '85 - Buruj.mp3', '86 - Tariq.mp3',
    "87 - A'la.mp3", '88 - Ghashiyah.mp3', '89 - Fajar.mp3', '90 - Balad.mp3',
    '91 - Shams.mp3', '92 - Layl.mp3', '93 - Duhaa.mp3', '94 - Sharh.mp3',
    '95 - Tin.mp3', '96 - Alaq.mp3', '97 - Qadar.mp3', '98 - Bayyinah.mp3',
    '99 - Zalzalah.mp3'
];

function extractAudioNumber(name) {
    const match = name.match(/^(\d+)/);
    return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

audioFiles.sort((a, b) => extractAudioNumber(a) - extractAudioNumber(b) || a.localeCompare(b, undefined, { sensitivity: 'base' }));

const audioList = document.getElementById('audio-list');
const searchInput = document.getElementById('audio-search-input');
let currentAudioData = null;

function stopPreviousAudio(exceptAudio) {
    if (!currentAudioData || currentAudioData.audio === exceptAudio) return;
    const { audio: prevAudio, button: prevBtn, container: prevContainer } = currentAudioData;
    prevAudio.pause();
    if (prevContainer.contains(prevAudio)) {
        prevContainer.removeChild(prevAudio);
    }
    prevBtn.classList.remove('hidden');
    currentAudioData = null;
}

function renderAudioCards(filter = '') {
    audioList.querySelectorAll('.audio-card, .no-results').forEach((node) => node.remove());

    const normalizedFilter = filter.trim().toLowerCase();
    const filteredFiles = audioFiles.filter((fileName) => fileName.toLowerCase().includes(normalizedFilter));

    if (filteredFiles.length === 0) {
        const noResults = document.createElement('div');
        noResults.className = 'no-results';
        noResults.textContent = 'No audio files match your search.';
        noResults.style.color = '#666';
        noResults.style.padding = '12px 8px';
        audioList.appendChild(noResults);
        return;
    }

    const fragment = document.createDocumentFragment();
    filteredFiles.forEach((fileName) => {
        const card = document.createElement('div');
        card.className = 'audio-card';
        card.dataset.filename = fileName.toLowerCase();

        const row = document.createElement('div');
        row.className = 'audio-row';

        const playButton = document.createElement('button');
        playButton.className = 'audio-play-button';
        playButton.type = 'button';
        playButton.setAttribute('aria-label', `Play ${fileName.replace(/\.mp3$/i, '')}`);
        playButton.innerHTML = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M8 5v14l11-7z"/></svg>';

        const title = document.createElement('div');
        title.className = 'audio-title';
        title.textContent = fileName.replace(/\.mp3$/i, '');

        row.append(playButton, title);

        const audioContainer = document.createElement('div');
        audioContainer.className = 'audio-container';

        let audio = null;

        function createAudioElement() {
            audio = document.createElement('audio');
            audio.className = 'audio-controls';
            audio.controls = true;
            audio.preload = 'none';
            audio.src = audioFolder + encodeURIComponent(fileName);

            audio.addEventListener('play', () => {
                stopPreviousAudio(audio);
                currentAudioData = { audio, button: playButton, container: audioContainer };
                playButton.classList.add('hidden');
            });

            audio.addEventListener('ended', () => {
                if (currentAudioData && currentAudioData.audio === audio) {
                    currentAudioData = null;
                }
            });
        }

        playButton.addEventListener('click', () => {
            stopPreviousAudio(audio);
            if (!audio) createAudioElement();
            if (!audioContainer.contains(audio)) audioContainer.appendChild(audio);
            if (audio.paused) audio.play();
            else audio.pause();
        });

        card.append(row, audioContainer);
        fragment.appendChild(card);
    });
    audioList.appendChild(fragment);
}

renderAudioCards();
searchInput?.addEventListener('input', (event) => renderAudioCards(event.target.value));

const juz30Card = document.getElementById('juz30-card');
juz30Card?.addEventListener('click', (event) => {
    if (event.target.closest('.audio-list, .audio-search, input, audio, button')) return;
    juz30Card.classList.toggle('open');
});

document.getElementById('btn-back')?.addEventListener('click', () => {
    if (document.referrer && document.referrer.includes(window.location.host)) {
        history.back();
    } else {
        window.location.href = isGuest ? '../Guest/guest.html' : '../Student/student.html';
    }
});

// Surah Video Section
const surahVideoFiles = [
    {
        fileName: 'Surah al-fathiha.mp4',
        title: 'Surah al-Fatiha',
        thumb: '../../images/quran/Surah al-fathiha.webp'
    }
];

const surahCard = document.getElementById('surah-card');
const surahVideoList = document.getElementById('surah-video-list');
const surahVideoModal = document.getElementById('video-modal');
const surahVideoWrapper = document.getElementById('video-player-wrapper');
const surahVideoDownload = document.getElementById('video-modal-download');
const surahVideoFullscreen = document.getElementById('video-modal-fullscreen');
const surahVideoClose = document.getElementById('video-modal-close');

surahCard?.querySelector('h3')?.addEventListener('click', () => {
    surahCard.classList.toggle('open');
});

function getSurahVideoUrl(fileName) {
    return '../../videos/Surah al-fathiha/' + encodeURIComponent(fileName);
}

function openSurahModal(fileName) {
    surahVideoWrapper.innerHTML = '';
    const video = document.createElement('video');
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.src = getSurahVideoUrl(fileName);
    surahVideoWrapper.appendChild(video);

    if (surahVideoDownload) {
        surahVideoDownload.href = getSurahVideoUrl(fileName);
        surahVideoDownload.download = fileName;
    }

    surahVideoModal.classList.add('open');
    document.body.classList.add('modal-open');
}

function closeSurahModal() {
    const video = surahVideoWrapper.querySelector('video');
    if (video) {
        try { video.pause(); } catch {}
        surahVideoWrapper.innerHTML = '';
    }
    surahVideoModal.classList.remove('open');
    document.body.classList.remove('modal-open');
}

surahVideoFiles.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'video-card';

    const row = document.createElement('div');
    row.className = 'video-card-row';

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'thumb-wrap';

    const thumb = document.createElement('img');
    thumb.className = 'video-thumb';
    thumb.src = item.thumb;
    thumb.alt = item.title;
    thumb.onerror = () => {
        thumb.onerror = null;
        thumb.src = '../../images/arabic-letters/PART- 2.webp';
    };

    const playButton = document.createElement('button');
    playButton.className = 'play-overlay';
    playButton.type = 'button';
    playButton.setAttribute('aria-label', 'Play video');
    playButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5L8 5.5z"/></svg>';

    thumbWrap.append(thumb, playButton);

    const title = document.createElement('div');
    title.className = 'video-title';
    title.textContent = item.title;

    playButton.addEventListener('click', (e) => {
        e.stopPropagation();
        openSurahModal(item.fileName);
    });
    card.addEventListener('click', () => openSurahModal(item.fileName));

    row.append(thumbWrap, title);
    card.appendChild(row);
    surahVideoList.appendChild(card);
});

surahVideoClose?.addEventListener('click', closeSurahModal);
surahVideoModal?.addEventListener('click', (e) => {
    if (e.target === surahVideoModal) closeSurahModal();
});
surahVideoFullscreen?.addEventListener('click', () => {
    const video = surahVideoWrapper.querySelector('video');
    if (!video) return;
    if (video.requestFullscreen) video.requestFullscreen();
    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
});
