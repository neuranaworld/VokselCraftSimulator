import { App } from './app/App.js';

const app = new App({
  mount: document.body
});

// start can be async (recipe pack load)
app.start();
