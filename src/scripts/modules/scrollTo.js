const scrollTo = () => {
  const anchors = document.querySelectorAll('a[href*="#"]');

  anchors.forEach((item) => {
    item.addEventListener('click', (e) => {
      const block = document.getElementById(item.getAttribute('href')
        .split('#')[1]);

      if (!block) {
        return;
      }

      e.preventDefault();
      const blockY = block.getBoundingClientRect().top;
      const header = document.getElementById('header');
      const headerHeight = header ? header.offsetHeight : '';

      window.scrollTo({
        top: blockY + window.scrollY - headerHeight,
        behavior: 'smooth',
      });
    });
  });
};

export default scrollTo;
