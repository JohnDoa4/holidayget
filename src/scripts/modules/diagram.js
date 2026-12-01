// the dots of the channel diagram move only while it is on the screen
export default (root = document) => {
  const diagrams = root.querySelectorAll('[data-diagram]');

  if (!diagrams.length || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      target.querySelectorAll('svg').forEach((svg) => {
        if (isIntersecting) {
          svg.unpauseAnimations();
        } else {
          svg.pauseAnimations();
        }
      });
    });
  });

  diagrams.forEach((diagram) => observer.observe(diagram));
};
