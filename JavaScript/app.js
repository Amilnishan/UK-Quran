import { signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ref, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { auth, database } from "./firebase-config.js";
import { showToast, toAuthPassword } from "./core/utils.js";
import {
    buildStudentAuthEmail,
    isAdminEmail,
    resolveStudentTeacher,
    resolveTeacherLogin
} from "./core/auth.js";

const landingContent = document.getElementById('landing-content');
const loginForm = document.getElementById('login-form');
const loginFooter = document.getElementById('login-footer');

const btnShowLogin = document.getElementById('btn-show-login');
const btnGuestLogin = document.getElementById('btn-guest-login');
const btnBackToLanding = document.getElementById('btn-back-to-landing');
const togglePassword = document.getElementById('togglePassword');

const inputId = document.getElementById('input-id');
const inputPassword = document.getElementById('input-password');

// Handle Account Removed Error
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('error') === 'account_removed') {
    showToast("This account no longer exists. Please contact your administrator.", "error");
    window.history.replaceState({}, document.title, window.location.pathname);
}

// Landing Navigation
btnShowLogin?.addEventListener('click', () => {
    landingContent?.classList.add('hidden');
    loginForm?.classList.remove('hidden');
    loginFooter?.classList.remove('hidden');
});

btnBackToLanding?.addEventListener('click', () => {
    loginForm?.classList.add('hidden');
    loginFooter?.classList.add('hidden');
    landingContent?.classList.remove('hidden');
});

// Guest Access Handler
btnGuestLogin?.addEventListener('click', () => {
    btnGuestLogin.disabled = true;
    btnGuestLogin.innerHTML = '<span class="loader-inline1" aria-hidden="true"></span>';
    sessionStorage.setItem('isGuest', 'true');
    window.location.href = 'Components/Guest/guest.html';
});

// Password Visibility Toggle
togglePassword?.addEventListener('click', () => {
    const isHidden = inputPassword.getAttribute('type') === 'password';
    inputPassword.setAttribute('type', isHidden ? 'text' : 'password');
    togglePassword.classList.toggle('is-visible', isHidden);
    togglePassword.setAttribute('aria-pressed', String(isHidden));
    togglePassword.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
});

function resetLoginButton(submitBtn) {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Login ➔';
}

async function handleTeacherLogin(userInput, userPass, submitBtn) {
    if (isAdminEmail(userInput)) {
        await signInWithEmailAndPassword(auth, userInput, userPass);
        window.location.href = 'Components/Admin/admin.html';
        return;
    }

    const { exists, targetAuthEmail } = await resolveTeacherLogin(userInput);
    if (!exists) {
        resetLoginButton(submitBtn);
        showToast("This teacher account no longer exists. Contact Administrator.", "error");
        return;
    }

    let userCredential;
    try {
        userCredential = await signInWithEmailAndPassword(auth, targetAuthEmail, userPass);
    } catch (err) {
        if (targetAuthEmail.toLowerCase() === userInput.toLowerCase()) throw err;
        userCredential = await signInWithEmailAndPassword(auth, userInput, userPass);
    }

    const teacherSnap = await get(ref(database, `teachers/${userCredential.user.uid}`));
    if (teacherSnap.exists()) {
        window.location.href = 'Components/Teacher/teacher.html';
    } else {
        await signOut(auth);
        resetLoginButton(submitBtn);
        showToast("This teacher account no longer exists. Contact Administrator.", "error");
    }
}

async function handleStudentLogin(userInput, userPass, submitBtn) {
    const studentId = userInput.toLowerCase();
    const studentEmail = buildStudentAuthEmail(studentId);
    const authPassword = toAuthPassword(userPass);

    await signInWithEmailAndPassword(auth, studentEmail, authPassword);
    const resolved = await resolveStudentTeacher(studentId);

    if (resolved) {
        window.location.href = 'Components/Student/student.html';
    } else {
        await signOut(auth);
        resetLoginButton(submitBtn);
        showToast("This account no longer exists. Please contact your teacher.", "error");
    }
}

loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const userInput = inputId.value.trim();
    const userPass = inputPassword.value.trim();
    const submitBtn = document.getElementById('btn');

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loader-inline1" aria-hidden="true"></span>';

    sessionStorage.removeItem('isGuest');
    const isTeacher = userInput.includes('@');

    try {
        if (isTeacher) {
            await handleTeacherLogin(userInput, userPass, submitBtn);
        } else {
            await handleStudentLogin(userInput, userPass, submitBtn);
        }
    } catch (err) {
        console.error('Login error:', err);
        resetLoginButton(submitBtn);
        showToast(
            isTeacher ? 'Login Failed: Invalid Email or Password.' : 'Invalid Student ID or PIN.',
            'error'
        );
    }
});

// PWA Install Logic
const a2hsPrompt = document.getElementById('a2hs-prompt');
const btnAddHome = document.getElementById('btn-add-home');
const btnDismissA2HS = document.getElementById('btn-dismiss-a2hs');
const iosA2HSTip = document.getElementById('ios-a2hs-tip');
let deferredPrompt = null;

function isIos() { return /iphone|ipad|ipod/i.test(window.navigator.userAgent); }
function isInStandaloneMode() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
function shouldShowPrompt() { return !localStorage.getItem('ukquran_a2hs_added') && !localStorage.getItem('ukquran_a2hs_dismissed'); }

window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    if (shouldShowPrompt() && a2hsPrompt) {
        a2hsPrompt.classList.remove('hidden');
        iosA2HSTip?.classList.add('hidden');
    }
});

btnAddHome?.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === 'accepted') {
        localStorage.setItem('ukquran_a2hs_added', 'true');
    } else {
        localStorage.setItem('ukquran_a2hs_dismissed', 'true');
    }
    a2hsPrompt?.classList.add('hidden');
    deferredPrompt = null;
});

btnDismissA2HS?.addEventListener('click', () => {
    localStorage.setItem('ukquran_a2hs_dismissed', 'true');
    a2hsPrompt?.classList.add('hidden');
});

window.addEventListener('load', () => {
    if (isIos() && !isInStandaloneMode() && shouldShowPrompt() && a2hsPrompt) {
        a2hsPrompt.classList.remove('hidden');
        iosA2HSTip?.classList.remove('hidden');
    }
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/JavaScript/sw.js').catch(() => {});
    }
});
