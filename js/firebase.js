// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-app.js";
import { getAuth,GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.12.0/firebase-firestore.js"
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDA3CYgxLycdVAC10KGGYV-ylq_R9UtswA",

  authDomain: "ghrewind-8219d.firebaseapp.com",

  projectId: "ghrewind-8219d",

  storageBucket: "ghrewind-8219d.firebasestorage.app",

  messagingSenderId: "724019232894",

  appId: "1:724019232894:web:7326ce1a6f5b8dfa89d82f",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const db = getFirestore(app);

export { auth, db , provider }