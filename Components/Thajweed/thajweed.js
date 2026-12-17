import { initSideMenu } from "../../JavaScript/core/ui-shell.js";

const isGuest = sessionStorage.getItem('isGuest') === 'true';

initSideMenu({
    role: isGuest ? 'guest' : 'student',
    activeKey: 'btn-menu-thajweed'
});

const videoFiles = Array.from({ length: 28 }, (_, i) => `PART- ${i + 1}.mp4`);
const videoList = document.getElementById('video-list');
const defaultThumb = '../../images/arabic-letters/PART- 2.webp';
const thumbSrc = (partNum) => `../../images/arabic-letters/PART- ${partNum}.webp`;

function extractPartNumber(name) {
    const match = name.match(/PART\s*-?\s*(\d+)/i);
    return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

function getVideoUrl(fileName) {
    return '../../videos/arabic-letters/' + encodeURIComponent(fileName);
}

const videoModal = document.getElementById('video-modal');
const videoWrapper = document.getElementById('video-player-wrapper');
const videoModalDownload = document.getElementById('video-modal-download');
const videoModalFullscreen = document.getElementById('video-modal-fullscreen');
const videoModalClose = document.getElementById('video-modal-close');

function openModal(fileName) {
    videoWrapper.innerHTML = '';
    const video = document.createElement('video');
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.src = getVideoUrl(fileName);
    videoWrapper.appendChild(video);

    if (videoModalDownload) {
        videoModalDownload.href = getVideoUrl(fileName);
        videoModalDownload.download = fileName;
    }

    videoModal.classList.add('open');
    document.body.classList.add('modal-open');
}

function closeModal() {
    const video = videoWrapper.querySelector('video');
    if (video) {
        try { video.pause(); } catch {}
        videoWrapper.innerHTML = '';
    }
    videoModal.classList.remove('open');
    document.body.classList.remove('modal-open');
}

const fragment = document.createDocumentFragment();
videoFiles.forEach((fileName, index) => {
    const card = document.createElement('div');
    card.className = 'video-card';

    const row = document.createElement('div');
    row.className = 'video-card-row';

    const partNum = extractPartNumber(fileName);
    const thumb = document.createElement('img');
    thumb.className = 'video-thumb';
    thumb.src = partNum !== Number.MAX_SAFE_INTEGER ? thumbSrc(partNum) : defaultThumb;
    thumb.alt = 'Thumbnail part ' + (partNum !== Number.MAX_SAFE_INTEGER ? partNum : index + 1);
    thumb.onerror = () => { thumb.onerror = null; thumb.src = defaultThumb; };

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'thumb-wrap';
    thumbWrap.appendChild(thumb);

    const playButton = document.createElement('button');
    playButton.className = 'play-overlay';
    playButton.type = 'button';
    playButton.setAttribute('aria-label', `Play Class ${partNum}`);
    playButton.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
    thumbWrap.appendChild(playButton);

    const title = document.createElement('div');
    title.className = 'video-title';
    title.textContent = partNum !== Number.MAX_SAFE_INTEGER ? `Class - ${partNum}` : `Class - ${index + 1}`;

    playButton.addEventListener('click', (e) => {
        e.stopPropagation();
        openModal(fileName);
    });
    card.addEventListener('click', () => openModal(fileName));

    row.append(thumbWrap, title);
    card.appendChild(row);
    fragment.appendChild(card);
});
videoList?.appendChild(fragment);

const actionCard = document.querySelector('.student-action-card');
actionCard?.querySelector('h3')?.addEventListener('click', () => {
    actionCard.classList.toggle('open');
});

videoModalClose?.addEventListener('click', closeModal);
videoModal?.addEventListener('click', (e) => {
    if (e.target === videoModal) closeModal();
});

videoModalFullscreen?.addEventListener('click', () => {
    const video = videoWrapper.querySelector('video');
    if (!video) return;
    if (video.requestFullscreen) video.requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
});

document.getElementById('btn-back')?.addEventListener('click', () => {
    if (document.referrer && document.referrer.includes(window.location.host)) {
        history.back();
    } else {
        window.location.href = isGuest ? '../Guest/guest.html' : '../Student/student.html';
    }
});
