import {createRoot} from 'react-dom/client';
import InstallPwa from './InstallPwa';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<><App /><InstallPwa /></>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
 window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(console.warn));
}
