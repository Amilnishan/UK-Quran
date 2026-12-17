import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ref, update } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { auth, database } from "../../JavaScript/firebase-config.js";
import { extractStudentId, isStudentEmail, resolveStudentTeacher } from "../../JavaScript/core/auth.js";

const identity = {
    studentId: null,
    teacherUid: null,
    ready: false
};

let resolveIdentityReady;
const identityReadyPromise = new Promise((resolve) => {
    resolveIdentityReady = resolve;
});

onAuthStateChanged(auth, async (user) => {
    try {
        if (user && isStudentEmail(user.email)) {
            const studentId = extractStudentId(user.email);
            const match = await resolveStudentTeacher(studentId);
            if (match) {
                identity.studentId = match.studentId;
                identity.teacherUid = match.teacherUid;
            }
        }
    } catch (error) {
        console.error("Unable to resolve student identity:", error);
    } finally {
        identity.ready = true;
        resolveIdentityReady();
    }
});

/**
 * Persists a completed game level score for signed-in students (skips Guests).
 */
export async function saveGameResult({ levelKey, score, statusEl, successColor = "var(--green)", errorColor = "var(--red)" }) {
    if (sessionStorage.getItem("isGuest") === "true") {
        if (statusEl) statusEl.textContent = "";
        return;
    }

    if (statusEl) statusEl.textContent = "Saving result...";

    try {
        await identityReadyPromise;
        if (!identity.ready || !identity.teacherUid || !identity.studentId) {
            throw new Error("Student identity is not available");
        }

        const resultRef = ref(
            database,
            `teachers/${identity.teacherUid}/students/${identity.studentId}/gameResults`
        );
        await update(resultRef, { [levelKey]: score });

        if (statusEl) {
            statusEl.textContent = "Result saved";
            statusEl.style.color = successColor;
        }
    } catch (error) {
        console.error(`Unable to save ${levelKey} game result:`, error);
        if (statusEl) {
            statusEl.textContent = "Result could not be saved. Please try again.";
            statusEl.style.color = errorColor;
        }
    }
}
