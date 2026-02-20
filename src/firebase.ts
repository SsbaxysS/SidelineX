import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBvfwZYmOI9LUMzmPC0JrtGNFUl9PI-_SA",
  authDomain: "sideline-x.firebaseapp.com",
  projectId: "sideline-x",
  storageBucket: "sideline-x.firebasestorage.app",
  messagingSenderId: "891122099067",
  appId: "1:891122099067:web:ac5e3505f3c5b1cb6c53de",
  measurementId: "G-CYGKYRG78V",
  databaseURL: "https://sideline-x-default-rtdb.europe-west1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);
