// Go back using browser history to avoid reloading the page.
export function goBack(fallbackUrl = '/index.html') {
  if (document.referrer && document.referrer.includes(window.location.host)) {
    window.history.back();
  } else {
    window.location.href = fallbackUrl;
  }
}
