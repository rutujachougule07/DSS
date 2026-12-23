import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyCxrfPa2LeTaBl44Ldl4QEIc3sE5yxQjew',
  authDomain: 'digitals-2105f.firebaseapp.com',
  projectId: 'digitals-2105f',
  storageBucket: 'digitals-2105f.firebasestorage.app',
  messagingSenderId: '6431001261',
  appId: '1:6431001261:web:ffeefc6dd960889f191424',
  measurementId: 'G-Z3CMC7EQC3',
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
