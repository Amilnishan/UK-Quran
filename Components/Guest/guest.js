import { initDonateModal, initSideMenu } from "../../JavaScript/core/ui-shell.js";

sessionStorage.setItem('isGuest', 'true');

const sideMenu = initSideMenu({ role: 'guest', activeKey: 'btn-menu-home' });
initDonateModal({ onOpen: () => sideMenu?.closeMenu() });

document.getElementById('btn-open-thajweed')?.addEventListener('click', () => {
    window.location.href = '../Thajweed/thajweed.html';
});
document.getElementById('btn-open-qiraat')?.addEventListener('click', () => {
    window.location.href = '../Qira\'at/qiraat.html';
});
document.getElementById('btn-open-learn-arabic')?.addEventListener('click', () => {
    window.location.href = '../Learn-Arabic/learn-arabic-without-harakat.html';
});
