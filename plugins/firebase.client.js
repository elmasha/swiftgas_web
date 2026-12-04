// plugins/firebase.client.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCNgMAQZ5h85iROzb_kksNaf0Qbx176nUo",
  authDomain: "swift-d70ee.firebaseapp.com",
  projectId: "swift-d70ee",
  storageBucket: "swift-d70ee.appspot.com",
  messagingSenderId: "701672716923",
  appId: "1:701672716923:web:02c4f03a04aa3ff37900de",
  measurementId: "G-JQRP81PPJK"
};



const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export default (context, inject) => {
  inject('firebaseAuth', auth);
}