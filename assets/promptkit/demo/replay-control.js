window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'promptkit-replay') return;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }));
});
