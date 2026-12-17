import { ref, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { database } from "../../JavaScript/firebase-config.js";
import { requireStudent } from "../../JavaScript/core/auth.js";
import { initSideMenu } from "../../JavaScript/core/ui-shell.js";
import { escapeHtml } from "../../JavaScript/core/utils.js";

const btnBack = document.getElementById('btn-back');
const certificatesList = document.getElementById('certificates-list');

initSideMenu({ role: 'student', activeKey: 'btn-menu-certificates' });
btnBack?.addEventListener('click', () => { window.location.href = '../Student/student.html'; });

requireStudent(({ studentId, teacherUid }) => {
    loadCertificates(teacherUid, studentId);
});

function loadCertificates(teacherUid, studentId) {
    get(ref(database, `teachers/${teacherUid}/certificates/${studentId}`)).then((snap) => {
        certificatesList.innerHTML = '';
        if (!snap.exists()) {
            certificatesList.innerHTML = '<p style="color:#888; font-size:13px;">No certificates uploaded yet.</p>';
            return;
        }

        const fragment = document.createDocumentFragment();
        snap.forEach((child) => {
            const item = child.val() || {};
            const card = document.createElement('div');
            card.style.cssText = 'background:#fff; border-radius:12px; padding:15px; margin-bottom:15px; box-shadow:0 2px 10px rgba(0,0,0,0.03);';
            const dateStr = item.uploadedAt ? new Date(item.uploadedAt).toLocaleDateString() : '';
            card.innerHTML = `
                <h4 style="margin:0 0 10px; color:#5C4B37;">${escapeHtml(item.title || 'Certificate')}</h4>
                <img src="${escapeHtml(item.dataUrl || '')}" alt="${escapeHtml(item.title || 'Certificate')}" style="max-width:100%; border-radius:8px;">
                <p style="margin:8px 0 0; font-size:11px; color:#888;">${escapeHtml(dateStr)}</p>
            `;
            fragment.appendChild(card);
        });
        certificatesList.appendChild(fragment);
    }).catch((err) => {
        console.error(err);
        certificatesList.innerHTML = '<p style="color:#888; font-size:13px;">Could not load certificates.</p>';
    });
}
