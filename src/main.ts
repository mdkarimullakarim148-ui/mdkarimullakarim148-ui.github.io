import './styles/main.css';
import './styles/scenes-0-2.css';
import './styles/scenes-3-4.css';
import './styles/scene-6.css';
import './styles/scene-wide.css';
import './styles/scene-7.css';
import './styles/scene-fomo.css';
import './styles/scene-gz.css';
import './styles/scene-8.css';
import './styles/scene-9.css';
import './styles/scene-sign.css';
import './styles/scene-10.css';
import './styles/scene-book.css';
import './styles/guide.css';
import './styles/plane.css';
import './styles/glass.css';
import { buildStage, initScrollEngine, scrollToScene, getLenis, placeNow, scrollOf } from './lib/scroll';
import { renderScenes0To2, initScenes0To2 } from './scenes/scene0to2';
import { renderScenes3To4, initScenes3To4 } from './scenes/scene3to4';
import { renderScene6, initScene6 } from './scenes/scene6';
import { renderSceneWide, initSceneWide } from './scenes/sceneWide';
import { renderScene7, initScene7 } from './scenes/scene7';
import { renderSceneFomo, initSceneFomo } from './scenes/sceneFomo';
import { renderSceneGround, initSceneGround } from './scenes/sceneGround';
import { renderScene8, initScene8 } from './scenes/scene8';
import { renderScene9, initScene9 } from './scenes/scene9';
import { renderSceneSign, initSceneSign } from './scenes/sceneSign';
import { renderScene10, initScene10 } from './scenes/scene10';
import { renderSceneBook, initSceneBook } from './scenes/sceneBook';
import { initScrollGuide } from './components/ScrollGuide';
import { initPaperPlane } from './components/PaperPlane';
import { initGlass } from './lib/glass';
import { openQuickWork } from './components/QuickWork';
import './styles/quickwork.css';
import { initVideos } from './lib/videos';

function mountApp(): void {
  const app = document.querySelector<HTMLElement>('#app');
  if (!app) return;

  app.innerHTML = `
    <header class="site-nav" id="site-nav">
      <a class="site-nav__brand glass" href="#scene-0">Karimulla</a>
      <nav class="site-nav__links glass" aria-label="Primary">
        <button class="site-nav__link" type="button" data-open-work>Work</button>
        <button class="site-nav__link" type="button" data-jump="#scene-book">Contact</button>
      </nav>
    </header>
    <main class="scene-stage">
      <div class="stage-fixed" id="scene-stage"></div>
      <div class="scroll-track" aria-hidden="true"></div>
    </main>
  `;

  const stage = document.querySelector<HTMLElement>('#scene-stage')!;
  const nav = document.querySelector<HTMLElement>('#site-nav')!;

  renderScenes0To2(stage);
  renderScenes3To4(stage);
  renderScene6(stage);
  renderSceneWide(stage);
  renderScene7(stage);
  renderSceneFomo(stage);
  renderSceneGround(stage);
  renderScene8(stage);
  renderScene9(stage);
  renderSceneSign(stage);
  renderScene10(stage);
  renderSceneBook(stage);
  initVideos();
  initScrollEngine();
  initScrollGuide(nav);
  initGlass();

  // Fonts must be ready before text is split or drawn as clouds
  Promise.all([document.fonts.load('220px "Bagel Fat One"'), document.fonts.ready]).then(() => {
    // Later scenes: add their configs to this list, in order
    const scenes = [...initScenes0To2(), ...initScenes3To4(), ...initScene6(), ...initSceneWide(), ...initScene7(), ...initSceneFomo(), ...initSceneGround(), ...initScene8(), ...initScene9(), ...initSceneSign(), ...initScene10(), ...initSceneBook()];
    if (scenes.length) {
      buildStage(scenes, (isDark) => nav.classList.toggle('is-dark', isDark));
      initPaperPlane();
      resumeAfterResize();
    }
  });

  app.querySelectorAll<HTMLElement>('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.jump;
      if (target) scrollToScene(target);
    });
  });

  app.querySelectorAll<HTMLElement>('[data-open-work]').forEach((btn) => btn.addEventListener('click', () => openQuickWork(btn)));

  const brand = app.querySelector<HTMLElement>('.site-nav__brand');
  brand?.addEventListener('click', (e) => {
    e.preventDefault();
    scrollToScene('#scene-0');
  });
}

/**
 * Most scenes measure the window once, when they are built (the 3D book, the phone line-ups, the
 * road). So when the window really changes size, the page is built again at the same place.
 * On phones only a width change counts: the address bar sliding away must not reload the page.
 */
const RESUME = 'km-resume-at';
if (sessionStorage.getItem(RESUME)) history.scrollRestoration = 'manual';
else history.scrollRestoration = 'auto';

function resumeAfterResize(): void {
  const at = sessionStorage.getItem(RESUME);
  if (at === null) return;
  sessionStorage.removeItem(RESUME);
  try {
    const { id, progress } = JSON.parse(at) as { id: string; progress: number };
    const go = () => getLenis().scrollTo(scrollOf(id, progress), { immediate: true, force: true });
    go();
    // Once more after the page has finished loading, in case the browser moved it back
    if (document.readyState === 'complete') requestAnimationFrame(go);
    else window.addEventListener('load', () => requestAnimationFrame(go), { once: true });
  } catch {
    // Nothing saved that we can use: start from the top
  }
}

function rebuildOnResize(): void {
  const touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const w = window.innerWidth;
  const h = window.innerHeight;
  let wait = 0;
  // Where the visitor was at the old size. The page can scroll in the same instant the window
  // changes, so use a spot from a moment before the resize began.
  const seen: { t: number; place: ReturnType<typeof placeNow> }[] = [];
  let resizeStart = 0;
  window.addEventListener(
    'scroll',
    () => {
      if (resizeStart) return;
      seen.push({ t: performance.now(), place: placeNow() });
      if (seen.length > 40) seen.shift();
    },
    { passive: true }
  );
  window.addEventListener('resize', () => {
    if (!resizeStart) resizeStart = performance.now();
    window.clearTimeout(wait);
    wait = window.setTimeout(() => {
      const wider = Math.abs(window.innerWidth - w) > 2;
      const taller = Math.abs(window.innerHeight - h) > (touch ? h * 0.3 : 2);
      if (!wider && !taller) {
        resizeStart = 0;
        return;
      }
      const before = [...seen].reverse().find((e) => e.t < resizeStart - 200 && e.place);
      const place = before?.place ?? placeNow();
      if (place) sessionStorage.setItem(RESUME, JSON.stringify(place));
      history.scrollRestoration = 'manual'; // the old scroll position means nothing at the new size
      window.location.reload();
    }, 400);
  });
}

mountApp();
rebuildOnResize();
