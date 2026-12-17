import { ref, get, push, set, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { database } from "../../JavaScript/firebase-config.js";
import { requireTeacher } from "../../JavaScript/core/auth.js";
import { initSideMenu } from "../../JavaScript/core/ui-shell.js";
import { escapeHtml, showToast } from "../../JavaScript/core/utils.js";

const MAX_IMAGE_BYTES = 1 * 1024 * 1024; // 1MB raw file limit before compression

let currentTeacherUid = null;

const btnBack = document.getElementById('btn-back');
const studentSelect = document.getElementById('student-select');
const uploadTitle = document.getElementById('upload-title');
const certFileInput = document.getElementById('cert-file');
const btnUploadSave = document.getElementById('btn-upload-save');
const btnUploadLabel = document.getElementById('btn-upload-label');
const uploadList = document.getElementById('upload-list');

initSideMenu({ role: 'teacher', activeKey: 'btn-menu-upload', title: 'MENU' });
btnBack?.addEventListener('click', () => { window.location.href = '../Teacher/teacher.html'; });

requireTeacher((user) => {
    currentTeacherUid = user.uid;
    loadStudents();
});

function loadStudents() {
    get(ref(database, `teachers/${currentTeacherUid}/students`)).then((snap) => {
        studentSelect.innerHTML = '<option value="">Select a student...</option>';
        if (snap.exists()) {
            snap.forEach((child) => {
                const opt = document.createElement('option');
                opt.value = child.key;
                opt.innerText = child.val()?.name || child.key;
                studentSelect.appendChild(opt);
            });
        }
    });
}

studentSelect?.addEventListener('change', () => {
    if (studentSelect.value) {
        loadUploadsForStudent(studentSelect.value);
    } else {
        uploadList.innerHTML = '<p style="color:#888; font-size:13px;">Select a student to view uploads.</p>';
    }
});

function compressImageToDataUrl(file, maxWidth = 800, quality = 0.65) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();
        reader.onload = (e) => {
            img.onload = () => {
                const scale = Math.min(1, maxWidth / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                const webpUrl = canvas.toDataURL('image/webp', quality);
                if (webpUrl.startsWith('data:image/webp')) {
                    resolve(webpUrl);
                } else {
                    resolve(canvas.toDataURL('image/jpeg', 0.7));
                }
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

btnUploadSave?.addEventListener('click', async () => {
    const studentId = studentSelect.value;
    if (!studentId) {
        showToast('Please select a student first.', 'error');
        return;
    }

    const certFile = certFileInput.files[0];
    if (!certFile) {
        showToast('Choose a certificate image to upload.', 'error');
        return;
    }
    if (certFile.size > MAX_IMAGE_BYTES) {
        showToast('Image is too large (max 1MB).', 'error');
        return;
    }

    btnUploadSave.disabled = true;
    btnUploadLabel.innerText = 'Uploading...';

    try {
        const title = uploadTitle.value.trim() || 'Untitled';
        const uploadedAt = new Date().toISOString();
        const dataUrl = await compressImageToDataUrl(certFile);

        const baseRef = ref(database, `teachers/${currentTeacherUid}/certificates/${studentId}`);
        await set(push(baseRef), { type: 'certificate', title, fileName: certFile.name, dataUrl, uploadedAt });

        showToast('Uploaded successfully!', 'success');
        uploadTitle.value = '';
        certFileInput.value = '';
        loadUploadsForStudent(studentId);
    } catch (err) {
        console.error(err);
        showToast('Upload failed. Please try again.', 'error');
    } finally {
        btnUploadSave.disabled = false;
        btnUploadLabel.innerText = 'Upload';
    }
});

function loadUploadsForStudent(studentId) {
    uploadList.innerHTML = '<p style="color:#888; font-size:13px;">Loading...</p>';
    get(ref(database, `teachers/${currentTeacherUid}/certificates/${studentId}`)).then((snap) => {
        uploadList.innerHTML = '';
        if (!snap.exists()) {
            uploadList.innerHTML = '<p style="color:#888; font-size:13px;">No certificates yet for this student.</p>';
            return;
        }

        const fragment = document.createDocumentFragment();
        snap.forEach((child) => {
            const item = child.val() || {};
            const row = document.createElement('div');
            row.style.cssText = 'padding:10px; border:1px solid #eee; border-radius:8px; margin-bottom:8px;';

            const dateStr = item.uploadedAt ? new Date(item.uploadedAt).toLocaleDateString() : '';
            row.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span>📄 ${escapeHtml(item.title || 'Untitled')} <small style="color:#888;">(${escapeHtml(dateStr)})</small></span>
                    <button type="button" class="icon-btn-delete" data-key="${escapeHtml(child.key)}" title="Remove">✕</button>
                </div>
                <img src="${escapeHtml(item.dataUrl || '')}" alt="${escapeHtml(item.title || 'Certificate')}" style="max-width:100%; border-radius:8px;">
            `;
            fragment.appendChild(row);
        });
        uploadList.appendChild(fragment);
    });
}

uploadList?.addEventListener('click', async (e) => {
    const deleteBtn = e.target.closest('[data-key]');
    if (!deleteBtn || !studentSelect.value) return;
    try {
        await remove(ref(database, `teachers/${currentTeacherUid}/certificates/${studentSelect.value}/${deleteBtn.dataset.key}`));
        loadUploadsForStudent(studentSelect.value);
        showToast('Removed.', 'success');
    } catch (err) {
        console.error(err);
        showToast('Could not remove upload.', 'error');
    }
});
