// Only a live document can use the guest token. A fresh QR navigation starts locked.
let token: string | null = null;
let deadline = 0;
let timer: number | undefined;
localStorage.removeItem("wish-session");
function lock() {
  token = null;
  location.reload();
}
export function unlock(value: string) {
  token = value;
  deadline = Date.now() + 3600000;
  window.clearTimeout(timer);
  timer = window.setTimeout(lock, 3600000);
}
export function guestToken() {
  if (token && Date.now() >= deadline) lock();
  return token;
}
window.addEventListener("pageshow", (e) => {
  if (token && e.persisted) lock();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) guestToken();
});
