// Simple logout script to test direct approach
// This directly clears the cookie without relying on the server

function directLogout() {
  document.cookie = "connect.sid=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=." + window.location.hostname;
  document.cookie = "connect.sid=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
  localStorage.clear();
  sessionStorage.clear();
  console.log("Cookie cleared, redirecting to login");
  window.location.href = '/auth';
}

// Test this in the browser console with: directLogout()
