//@yqi-piece 0003
// ---------- Sign-in screen helpers ----------
function hideGate(){ gate.style.display = "none"; }
function msg(t, bad){ var m = $("yqMsg"); if(m){ m.textContent = t || ""; m.className = "msg " + (bad ? "bad" : "ok"); } }
function errTxt(e){ var c = e && e.code || "", M = {"auth/invalid-credential": "Wrong email or password.", "auth/wrong-password": "Wrong email or password.", "auth/user-not-found": "No account with this email. Create one first.", "auth/email-already-in-use": "This email already has an account. Sign in instead.", "auth/weak-password": "Password must be at least 6 characters.", "auth/invalid-email": "This email address is not valid.", "auth/too-many-requests": "Too many tries. Wait a few minutes and try again.", "permission-denied": "You do not have access to this. Ask the YQI owner."}; return M[c] || (e && e.message) || String(e); }
