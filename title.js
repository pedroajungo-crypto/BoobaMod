const title = 'Xoul Sprite';
document.title = title;
new MutationObserver(() => {
  if (document.title !== title) document.title = title;
}).observe(document.querySelector('title'), {childList: true});
