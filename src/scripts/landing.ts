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
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) video.play().catch(() => undefined);
        else video.pause();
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
