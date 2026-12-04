(() => {
  const key = 'my-fitness-theme';
  const choices = new Set(['teal', 'ocean', 'plum', 'dark']);
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let selected = 'teal';

  function apply(theme) {
    selected = choices.has(theme) ? theme : 'teal';
    root.dataset.theme = selected;
    themeColor.content = getComputedStyle(root).getPropertyValue('--canvas').trim();
  }

  try {
    apply(localStorage.getItem(key));
  } catch {
    apply('teal');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const options = document.getElementById('themeOptions');
    const status = document.getElementById('themeStatus');
    options.querySelector('input[value="' + selected + '"]').checked = true;
    options.addEventListener('change', event => {
      const choice = event.target.value;
      if (!choices.has(choice)) return;
      apply(choice);
      try {
        localStorage.setItem(key, selected);
        status.textContent = '';
      } catch {
        status.textContent = 'Theme applied for this visit.';
      }
    });
  });
})();
