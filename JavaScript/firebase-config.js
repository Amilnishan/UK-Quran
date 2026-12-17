import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// Production Firebase project (used on live Netlify deployment)
const prodFirebaseConfig = {
  apiKey: "AIzaSyDXk4lFffc5KydG7rgTV-nwJkw0GJtArR4",
  authDomain: "uk-quran-lms.firebaseapp.com",
  databaseURL: "https://uk-quran-lms-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "uk-quran-lms",
  storageBucket: "uk-quran-lms.firebasestorage.app",
  messagingSenderId: "1017438089574",
  appId: "1:1017438089574:web:681f40110377da777d18a7"
};

// Isolated test Firebase project (used automatically on localhost / 127.0.0.1)
const testFirebaseConfig = {
  apiKey: "AIzaSyBcVGsOcm0utpnjFpfTTMZf8VWXBRlB0nI",
  authDomain: "uk-quran-lms-test.firebaseapp.com",
  databaseURL: "https://uk-quran-lms-test-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "uk-quran-lms-test",
  storageBucket: "uk-quran-lms-test.firebasestorage.app",
  messagingSenderId: "116511764918",
  appId: "1:116511764918:web:06313a437fca752f111117"
};

// On the "test" branch, force all environments (local + branch deploys) to use uk-quran-lms-test.
// Set to false when promoting to main so production uses prodFirebaseConfig.
const FORCE_TEST_DB = true;

const hostname = typeof window !== "undefined" ? window.location.hostname : "";
export const isTestEnvironment =
  FORCE_TEST_DB ||
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname === "0.0.0.0" ||
  hostname === "" ||
  hostname.endsWith(".local");

const activeConfig = isTestEnvironment ? testFirebaseConfig : prodFirebaseConfig;
export const activeFirebaseProjectId = activeConfig.projectId;

if (isTestEnvironment && typeof console !== "undefined") {
  console.info(`[UK Quran] Connected to TEST Firebase project: ${activeFirebaseProjectId}`);
}

export const app = initializeApp(activeConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);

// Secondary app — used only when creating student/teacher Auth accounts without signing out the active user.
const secondaryApp = initializeApp(activeConfig, "Secondary");
export const secondaryAuth = getAuth(secondaryApp);
