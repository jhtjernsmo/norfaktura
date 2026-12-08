// Progressive enhancement only: the site works without this file.
(function () {
  // Collapse the docs menu on narrow screens so the content comes first.
  var toggle = document.querySelector(".side-toggle");
  if (toggle && window.matchMedia("(max-width: 64rem)").matches) toggle.open = false;

  // Copy buttons on code blocks.
  if (!navigator.clipboard) return;
  var lang = document.documentElement.lang === "nb" ? { copy: "Kopier", done: "Kopiert" } : { copy: "Copy", done: "Copied" };
  document.querySelectorAll(".code").forEach(function (block) {
    var pre = block.querySelector("pre");
    if (!pre) return;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "copy";
    button.textContent = lang.copy;
    button.addEventListener("click", function () {
      navigator.clipboard.writeText(pre.innerText).then(function () {
        button.textContent = lang.done;
        setTimeout(function () { button.textContent = lang.copy; }, 1500);
      });
    });
    block.appendChild(button);
  });
})();
