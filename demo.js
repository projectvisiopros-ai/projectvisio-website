// Demo page: sends access requests to the ProjectVisio server, and opens the encrypted demo with a
// personal access code. The demo (demo/demo.bin) is encrypted with AES-256-GCM under a key derived
// through PBKDF2-SHA256 (600,000 iterations) from the demo key, matching tools/encrypt-demo.mjs.
// The server (POST /api/demo/open) gives the demo key only for a valid, switched-on personal code,
// so each organisation's code can be switched off without affecting the others.
(function () {
  var c = window.PV_SITE || {};

  // Request access: sent to the ProjectVisio server, which emails the team for approval.
  var req = document.getElementById("request-form");
  var reqErr = document.getElementById("request-error");
  var reqStatus = document.getElementById("request-status");
  var fallback = document.getElementById("request-fallback");
  var reqBtn = document.getElementById("request-submit");
  function emailInstead(message) {
    fallback.innerHTML = "";
    fallback.append(message + " ");
    if (c.contactEmail) {
      var a = document.createElement("a");
      a.href = "mailto:" + c.contactEmail + "?subject=" + encodeURIComponent("ProjectVisio demo access request");
      a.textContent = c.contactEmail;
      fallback.append("Please email your details to ", a, ".");
    }
    fallback.hidden = false;
  }
  if (req) {
    if (!c.appUrl) {
      reqBtn.disabled = true;
      reqBtn.textContent = "Requests open soon";
    }
    req.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!c.appUrl) return;
      var f = req.elements;
      var missing = [];
      [["name", "your full name"], ["position", "your position"], ["organisation", "your organisation"], ["email", "your work email"]].forEach(function (pair) {
        var input = f[pair[0]];
        var bad = !input.value.trim() || (pair[0] === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim()));
        input.setAttribute("aria-invalid", bad ? "true" : "false");
        if (bad) missing.push(pair[1]);
      });
      if (missing.length) {
        reqErr.textContent = "Please enter " + missing.join(", ") + ".";
        reqErr.hidden = false;
        req.querySelector('[aria-invalid="true"]').focus();
        return;
      }
      reqErr.hidden = true;
      fallback.hidden = true;
      reqBtn.disabled = true;
      reqStatus.textContent = "Sending your request…";
      var payload = {
        name: f.name.value.trim(),
        position: f.position.value.trim(),
        organisation: f.organisation.value.trim(),
        email: f.email.value.trim(),
        phone: f.phone.value.trim(),
        interest: f.notes.value.trim(),
        website: f.website.value,
      };
      try {
        var res = await fetch(c.appUrl + "/api/demo/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          req.reset();
          reqStatus.textContent = "";
          reqErr.hidden = true;
          fallback.innerHTML = "";
          fallback.append("Thank you. Your request has been sent, and a confirmation is on its way to " + payload.email + ". We email your access code, usually within one working day.");
          fallback.hidden = false;
          reqBtn.disabled = false;
          return;
        }
        var body = {};
        try { body = await res.json(); } catch (x) {}
        reqStatus.textContent = "";
        reqBtn.disabled = false;
        if (res.status === 429 || res.status === 422) {
          reqErr.textContent = (body.error && body.error.message) || "Please check your details and try again.";
          reqErr.hidden = false;
          return;
        }
        emailInstead("Your request could not be sent just now.");
      } catch (x) {
        reqStatus.textContent = "";
        reqBtn.disabled = false;
        emailInstead("Your request could not be sent. Check your connection and try again.");
      }
    });
  }

  // Open the demo with an access code.
  var form = document.getElementById("open");
  if (!form) return;
  var err = document.getElementById("open-error");
  var status = document.getElementById("open-status");
  var submit = document.getElementById("open-submit");
  var input = document.getElementById("code");

  function fail(msg) {
    err.textContent = msg;
    err.hidden = false;
    status.textContent = "";
    submit.disabled = false;
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    err.hidden = true;
    input.setAttribute("aria-invalid", "false");
    var code = input.value.toUpperCase().replace(/\s+/g, "");
    if (!code) return fail("Enter the access code from our email.");
    if (!c.appUrl) return fail("The demo cannot be opened right now. Please try again later.");
    if (!window.crypto || !window.crypto.subtle) return fail("This browser cannot open the demo. Use a current version of Chrome, Edge, Firefox or Safari.");
    submit.disabled = true;
    status.textContent = "Checking your code…";
    var demoKey;
    try {
      var check = await fetch(c.appUrl + "/api/demo/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code }),
      });
      var answer = {};
      try { answer = await check.json(); } catch (x) {}
      var key = answer.data && answer.data.key;
      if (!check.ok || !key) return fail((answer.error && answer.error.message) || "That access code did not work. Check it against our email, or request a new one.");
      demoKey = key;
    } catch (x) {
      return fail("Your code could not be checked. Check your connection and try again.");
    }
    status.textContent = "Opening the demo…";
    var data;
    try {
      var res = await fetch("demo/demo.bin", { cache: "no-cache" });
      if (!res.ok) throw new Error(String(res.status));
      data = new Uint8Array(await res.arrayBuffer());
    } catch (x) {
      return fail("The demo could not be downloaded. Check your connection and try again.");
    }
    if (String.fromCharCode(data[0], data[1], data[2], data[3]) !== "PVD1") return fail("The demo file is damaged. Please contact us.");
    try {
      var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(demoKey), "PBKDF2", false, ["deriveKey"]);
      var key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", hash: "SHA-256", salt: data.slice(4, 20), iterations: 600000 },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        ["decrypt"]
      );
      var plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(20, 32) }, key, data.slice(32));
    } catch (x) {
      return fail("The demo could not be opened. Please contact us.");
    }
    var url = URL.createObjectURL(new Blob([plain], { type: "text/html" }));
    window.location.assign(url);
  });

  if (location.hash === "#open") input.focus();
})();
