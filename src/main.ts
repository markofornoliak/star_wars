import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/unbounded/latin-500.css';
import './styles/main.css';

const app = document.querySelector<HTMLElement>('#app');

if (!app) {
  throw new Error('Application root not found.');
}

app.dataset.ready = 'true';
