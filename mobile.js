const mobileEditorWidth = 1024;
const appRoot = document.querySelector('#app');

function fitMobileEditor() {
  const narrowScreen = window.innerWidth < mobileEditorWidth;
  const root = document.documentElement;

  root.classList.toggle('tw-mobile', narrowScreen);
  if (!narrowScreen) {
    appRoot.style.cssText = '';
    return;
  }

  const scale = window.innerWidth / mobileEditorWidth;
  appRoot.style.width = `${mobileEditorWidth}px`;
  appRoot.style.height = `${Math.ceil(window.innerHeight / scale)}px`;
  appRoot.style.transform = `scale(${scale})`;
}

fitMobileEditor();
window.addEventListener('resize', fitMobileEditor, {passive: true});
window.addEventListener('orientationchange', () => setTimeout(fitMobileEditor, 120), {passive: true});
