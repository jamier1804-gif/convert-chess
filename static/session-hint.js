try {
  var hasConvertChessSession =
    /access_token=/.test(location.hash) || /[?&]code=/.test(location.search);
  for (var i = 0; !hasConvertChessSession && i < localStorage.length; i++) {
    hasConvertChessSession = /^sb-.+-auth-token$/.test(
      localStorage.key(i) || "",
    );
  }
  if (hasConvertChessSession)
    document.documentElement.classList.add("cc-session");
} catch (_error) {
  // Storage can be unavailable in hardened/private browsing contexts. The
  // hydrated auth store remains the source of truth in that case.
}
