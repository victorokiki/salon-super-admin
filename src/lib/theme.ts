// Dark unless you choose white. The choice is saved in the browser.
export function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('super-admin-theme', next);
  } catch {
    // Private browsing can block saving. The switch still works until the page is left.
  }
}
// Runs before the page shows, so it never flashes the wrong theme.
export const themeScript = `(function(){var t;try{t=localStorage.getItem('super-admin-theme')}catch(e){}document.documentElement.dataset.theme=t==='light'?'light':'dark'})()`;
