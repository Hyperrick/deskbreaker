const button = document.querySelector('#stamp-preview');
const imprint = document.querySelector('#imprint');
const stamps = ['NO BUDGET', 'PER MY EMAIL', 'CIRCLE BACK', 'APPROVED'];
let index = 0;

button.addEventListener('click', () => {
  imprint.textContent = stamps[index % stamps.length];
  imprint.classList.toggle('tilt', index % 2 === 0);
  index += 1;
});

const video = document.querySelector('#gameplay-preview');
const fallback = document.querySelector('#stamp-fallback');

async function loadGameplay() {
  try {
    const response = await fetch('gameplay.webm', { method: 'HEAD' });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('video/')) return;
    video.src = 'gameplay.webm';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.controls = true;
      video.hidden = false;
      fallback.hidden = true;
      return;
    }
    await video.play();
    video.hidden = false;
    fallback.hidden = true;
  } catch {
    // The interactive stamp stays available until the clip can play.
  }
}

video.addEventListener('error', () => {
  video.hidden = true;
  fallback.hidden = false;
});
void loadGameplay();
