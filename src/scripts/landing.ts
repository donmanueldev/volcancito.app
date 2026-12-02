function initPosters() {
  const videos = [...document.querySelectorAll<HTMLVideoElement>('video[data-poster]')];
  const show = (video: HTMLVideoElement) => {
    video.poster = video.dataset.poster ?? '';
    delete video.dataset.poster;
  };
  if (!('IntersectionObserver' in window)) {
    videos.forEach(show);
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        show(entry.target as HTMLVideoElement);
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '800px 0px' },
  );
  videos.forEach((video) => observer.observe(video));
}

function initClips() {
  const clips = [...document.querySelectorAll<HTMLVideoElement>('video[data-clip]')];
  if (clips.length === 0 || !('IntersectionObserver' in window)) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pausedByUser = new WeakSet<HTMLVideoElement>();

  for (const video of clips) {
    const toggle = video.parentElement?.querySelector<HTMLButtonElement>('[data-clip-toggle]');
    if (reducedMotion) pausedByUser.add(video);
    if (!toggle) continue;
    const sync = () => {
      toggle.dataset.state = video.paused ? 'paused' : 'playing';
      toggle.setAttribute('aria-label', video.paused ? 'Reproducir video' : 'Pausar video');
    };
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    toggle.addEventListener('click', () => {
      if (video.paused) {
        pausedByUser.delete(video);
        video.play().catch(() => undefined);
      } else {
        pausedByUser.add(video);
        video.pause();
      }
    });
    sync();
    toggle.hidden = false;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (!entry.isIntersecting) video.pause();
        else if (!pausedByUser.has(video)) video.play().catch(() => undefined);
      }
    },
    { threshold: 0.25 },
  );
  clips.forEach((clip) => observer.observe(clip));
}

function initReveal() {
  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  targets.forEach((target) => observer.observe(target));
}

export function initLanding() {
  initReveal();
  initPosters();
  initClips();
}
