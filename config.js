/*
 * The only file you need to edit. Every address on the site comes from here.
 * Leave a value empty ("") and the site shows "Available soon" instead of a broken link.
 */
window.PV_SITE = {
  // Your ProjectVisio server (the web app), once it is deployed, e.g. "https://app.yourcompany.com"
  appUrl: "https://projectvisio.onrender.com",

  // Download links. With the files attached to a GitHub Release of this repository, use:
  //   https://github.com/<your-account>/<this-repository>/releases/latest/download/ProjectVisio-Windows.exe
  //   https://github.com/<your-account>/<this-repository>/releases/latest/download/ProjectVisio-Android.apk
  windowsDownload: "downloads/ProjectVisio-Windows.exe",
  androidDownload: "downloads/ProjectVisio-Android.apk",
  // ProjectVisio Offline, the standalone edition (bought on the web app at /offline).
  offlineDownload: "downloads/ProjectVisio-Offline-Windows.exe",

  // Set to true once the Windows app is code-signed; until then the page explains the warning.
  windowsSigned: false,

  // How you sell the Pro plan. Shown exactly as written; leave empty to show "Contact us for pricing".
  proPrice: "",

  // Where buyers reach you.
  contactEmail: "projectvisiopros@gmail.com",

  // Your legal pages on the web app (they exist at these paths once the server is deployed).
  privacyPath: "/privacy",
  termsPath: "/terms",
};
