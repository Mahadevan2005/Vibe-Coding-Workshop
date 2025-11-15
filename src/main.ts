import './styles.css';
import { App } from './app';

(async () => {
  const app = new App({
    canvasId: 'three-canvas',
    uiRoot: document.getElementById('ui-root')!
  });
  await app.init();
  app.start();
})();
