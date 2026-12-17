import { performLogout } from "./auth.js";
import { lockBodyScroll, showToast, unlockBodyScroll } from "./utils.js";

const DEFAULT_DONATION_UPI = 'abutaubha123-3@okhdfcbank';

function getMenuItems(role, basePrefix) {
    if (role === 'teacher') {
        return [
            { id: 'btn-menu-home', label: 'HOME', href: `${basePrefix}Teacher/teacher.html` },
            { id: 'btn-menu-cert-generator', label: 'CERTIFICATE', href: `${basePrefix}Certificate-Generator/certificategenerator.html` },
            { id: 'btn-menu-upload', label: 'UPLOAD', href: `${basePrefix}Upload/upload.html` },
            { id: 'btn-menu-report', label: 'REPORT', href: `${basePrefix}Report/reports.html` },
            { id: 'btn-menu-logout', label: 'LOGOUT', action: 'logout' }
        ];
    }

    const isGuest = role === 'guest';
    const items = [
        { id: 'btn-menu-home', label: 'HOME', href: isGuest ? `${basePrefix}Guest/guest.html` : `${basePrefix}Student/student.html` },
        { id: 'btn-menu-thajweed', label: 'THAJWEED', href: `${basePrefix}Thajweed/thajweed.html` },
        { id: 'btn-menu-qiraat', label: "QIRA'AT", href: `${basePrefix}Qira'at/qiraat.html` },
        { id: 'btn-menu-learn-arabic', label: 'LEARN ARABIC', href: `${basePrefix}Learn-Arabic/learn-arabic-without-harakat.html` }
    ];

    if (!isGuest) {
        items.push({ id: 'btn-menu-certificates', label: 'CERTIFICATES', href: `${basePrefix}Certificates/certificates.html` });
    }

    items.push({
        id: 'btn-menu-logout',
        label: isGuest ? 'EXIT GUEST MODE' : 'LOGOUT',
        action: 'logout'
    });

    return items;
}

/**
 * Initializes (or binds) the shared slide-out drawer menu.
 * Replaces duplicated menu HTML and event listeners across pages.
 */
export function initSideMenu({
    role,
    activeKey = '',
    basePrefix = '../',
    rootPrefix = '../../',
    menuButtonId = 'btn-menu',
    title = 'UK QURAN',
    onNavigate = null
}) {
    const menuBtn = document.getElementById(menuButtonId);
    if (!menuBtn) return null;

    // Remove any legacy pre-existing static drawer if present, or reuse mount
    let backdrop = document.querySelector('.menu-backdrop[data-shared-menu="true"]');
    let sideMenu = document.querySelector('.side-menu[data-shared-menu="true"]');

    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'menu-backdrop';
        backdrop.dataset.sharedMenu = 'true';
        document.body.appendChild(backdrop);
    }

    if (!sideMenu) {
        sideMenu = document.createElement('aside');
        sideMenu.className = 'side-menu';
        sideMenu.dataset.sharedMenu = 'true';
        sideMenu.setAttribute('aria-hidden', 'true');
        document.body.appendChild(sideMenu);
    }

    const items = getMenuItems(role, basePrefix);
    sideMenu.innerHTML = '';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'menu-close-btn';
    closeBtn.setAttribute('aria-label', 'Close menu');
    closeBtn.textContent = '×';

    const titleEl = document.createElement('p');
    titleEl.className = 'menu-title';
    titleEl.textContent = title;

    const listEl = document.createElement('div');
    listEl.className = 'menu-list';

    const openMenu = () => {
        sideMenu.classList.add('open');
        backdrop.classList.add('open');
        sideMenu.setAttribute('aria-hidden', 'false');
    };

    const closeMenu = () => {
        sideMenu.classList.remove('open');
        backdrop.classList.remove('open');
        sideMenu.setAttribute('aria-hidden', 'true');
    };

    items.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = item.id;
        btn.textContent = item.label;
        if (activeKey && item.id === activeKey) {
            btn.classList.add('is-active');
        }
        btn.addEventListener('click', async () => {
            closeMenu();
            if (typeof onNavigate === 'function') {
                onNavigate(item);
            }
            if (item.action === 'logout') {
                await performLogout(`${rootPrefix}index.html`);
                return;
            }
            if (activeKey && item.id === activeKey) return;
            if (item.href) {
                window.location.href = item.href;
            }
        });
        listEl.appendChild(btn);
    });

    sideMenu.append(closeBtn, titleEl, listEl);

    menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openMenu();
    });
    closeBtn.addEventListener('click', closeMenu);
    backdrop.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sideMenu.classList.contains('open')) {
            closeMenu();
        }
    });

    return { openMenu, closeMenu };
}

/**
 * Initializes the shared UPI donation modal on Student and Guest dashboards.
 * Also fixes clicking the QR image directly (previously broken global handler).
 */
export function initDonateModal({ upiId = DEFAULT_DONATION_UPI, onOpen = null } = {}) {
    const donateModal = document.getElementById('modal-donate');
    if (!donateModal) return;

    const donateButtons = document.querySelectorAll('.btn-open-donate');
    const btnCloseDonate = document.getElementById('btn-close-donate');
    const btnCopyUpi = document.getElementById('btn-copy-upi');
    const btnQrPay = document.getElementById('btn-qr-pay');
    const btnQrShare = document.getElementById('btn-qr-share');
    const donationQrImage = document.getElementById('donation-qr-image');

    const openUpiApp = () => {
        const upiLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('UK Quran')}&tn=${encodeURIComponent('Donation for UK Quran')}&cu=INR`;
        window.location.href = upiLink;
    };

    const closeModal = () => {
        donateModal.classList.add('hidden');
        unlockBodyScroll();
    };

    donateButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            if (typeof onOpen === 'function') onOpen();
            donateModal.classList.remove('hidden');
            lockBodyScroll();
        });
    });

    btnCloseDonate?.addEventListener('click', closeModal);
    donateModal.addEventListener('click', (e) => {
        if (e.target === donateModal) closeModal();
    });

    btnCopyUpi?.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(upiId);
            showToast('UPI ID copied');
        } catch {
            showToast('Copy failed. Please copy manually.', 'error');
        }
    });

    btnQrPay?.addEventListener('click', openUpiApp);
    if (donationQrImage) {
        donationQrImage.style.cursor = 'pointer';
        donationQrImage.addEventListener('click', openUpiApp);
    }

    btnQrShare?.addEventListener('click', async () => {
        try {
            if (!donationQrImage) throw new Error('QR image not found');
            const res = await fetch(donationQrImage.src);
            const blob = await res.blob();
            const file = new File([blob], 'qr-code.png', { type: blob.type });

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: 'UK Quran Donation',
                    text: `Donate to UK Quran Program\nUPI: ${upiId}`
                });
                showToast('Sharing dialog opened');
            } else if (navigator.share) {
                await navigator.share({
                    title: 'UK Quran Donation',
                    text: `Donate to UK Quran Program\nUPI: ${upiId}`
                });
                showToast('Sharing dialog opened');
            } else {
                await navigator.clipboard.writeText(upiId);
                showToast('UPI copied instead');
            }
        } catch (err) {
            if (err.name !== 'AbortError') showToast('Share failed', 'error');
        }
    });
}
