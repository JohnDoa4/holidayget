export default (root = document) => {
  const elements = root.querySelectorAll('[data-video-renderer]');
  if (!elements.length) return;

  const getEmbedIframe = (url) => {
    try {
      const parsedUrl = new URL(url, window.location.origin);
      const iframe = document.createElement('iframe');

      parsedUrl.searchParams.set('autoplay', '1');
      parsedUrl.searchParams.set('playsinline', '1');

      iframe.src = parsedUrl.toString();
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write');
      iframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');

      return iframe;
    } catch {
      return null;
    }
  };

  const getHTMLVideo = (url) => {
    if (!url) return null;

    const video = document.createElement('video');

    video.setAttribute('controls', '');
    video.setAttribute('preload', 'metadata');
    video.setAttribute('controlslist', 'nodownload');
    video.setAttribute('autoplay', '');
    video.setAttribute('muted', '');
    video.setAttribute('src', url);

    return video;
  };

  elements.forEach((element) => {
    element.addEventListener('click', (e) => {
      e.preventDefault();

      const decodedOptions = element.dataset.options;
      if (!decodedOptions) {
        return;
      }

      let video = '';
      const { videoType, url } = JSON.parse(decodedOptions);

      if (videoType === 'youtube' || videoType === 'vimeo') {
        video = getEmbedIframe(url);
      } else if (videoType === 'hosted') {
        video = getHTMLVideo(url);
      }

      if (video) {
        video.classList.add(...element.classList);

        element.replaceWith(video);
      }
    });
  });
};
