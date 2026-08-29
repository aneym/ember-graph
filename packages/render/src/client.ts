/**
 * Returns the browser-side viewer as a raw JS string, meant to be inlined
 * into a <script> tag. Written as plain ES2019 (no build step) because it
 * ships as-is inside the self-contained HTML output — no CDN, no bundler.
 */
export function clientScript(): string {
  return `
(function () {
  "use strict";
  var DATA = window.__EMBER_GRAPH__;
  var svg = document.getElementById("eg-edges");
  var nodesLayer = document.getElementById("eg-nodes");
  var viewport = document.getElementById("eg-viewport");
  var panel = document.getElementById("eg-panel");
  var panelBody = document.getElementById("eg-panel-body");
  var panelClose = document.getElementById("eg-panel-close");
  var searchInput = document.getElementById("eg-search");

  var scale = 1, panX = 0, panY = 0;
  var isDragging = false, dragStartX = 0, dragStartY = 0;
  var selectedId = null;

  function personById(id) {
    return DATA.people.find(function (p) { return p.id === id; });
  }

  function applyTransform() {
    viewport.style.transform = "translate(" + panX + "px," + panY + "px) scale(" + scale + ")";
  }

  function clearSelection() {
    selectedId = null;
    var nodeEls = nodesLayer.querySelectorAll(".eg-node");
    for (var i = 0; i < nodeEls.length; i++) nodeEls[i].classList.remove("eg-node--dim", "eg-node--active");
    var edgeEls = svg.querySelectorAll(".eg-edge");
    for (var j = 0; j < edgeEls.length; j++) edgeEls[j].classList.remove("eg-edge--dim", "eg-edge--active");
    panel.classList.remove("eg-panel--open");
  }

  function selectNode(id) {
    selectedId = id;
    var connected = new Set([id]);
    var connectedEdges = [];
    DATA.edges.forEach(function (e) {
      if (e.from === id || e.to === id) {
        connected.add(e.from);
        connected.add(e.to);
        connectedEdges.push(e.id);
      }
    });

    var nodeEls = nodesLayer.querySelectorAll(".eg-node");
    for (var i = 0; i < nodeEls.length; i++) {
      var el = nodeEls[i];
      var nid = el.getAttribute("data-id");
      el.classList.toggle("eg-node--dim", !connected.has(nid));
      el.classList.toggle("eg-node--active", nid === id);
    }
    var edgeEls = svg.querySelectorAll(".eg-edge");
    for (var j = 0; j < edgeEls.length; j++) {
      var eEl = edgeEls[j];
      var eid = eEl.getAttribute("data-id");
      var active = connectedEdges.indexOf(eid) !== -1;
      eEl.classList.toggle("eg-edge--dim", !active);
      eEl.classList.toggle("eg-edge--active", active);
    }

    renderPanel(id);
  }

  function renderPanel(id) {
    var person = personById(id);
    if (!person) return;
    var edges = DATA.edges.filter(function (e) { return e.from === id || e.to === id; });
    var warm = DATA.warmPaths.find(function (w) { return w.personId === id; });

    var html = "";
    html += '<div class="eg-panel-title">' + escapeHtml(person.name) + "</div>";
    html += '<div class="eg-panel-sub">' + escapeHtml(person.role || "") + (person.company ? " &middot; " + escapeHtml(person.company) : "") + "</div>";
    if (person.linkedin) {
      html += '<a class="eg-panel-link" href="' + escapeAttr(person.linkedin) + '" target="_blank" rel="noopener">LinkedIn &rarr;</a>';
    }
    if (warm) {
      html += '<div class="eg-panel-score">Warm-path score: <strong>' + warm.score.toFixed(2) + '</strong></div>';
      html += '<div class="eg-panel-path">' + warm.path.map(function (pid) {
        var p = personById(pid);
        return p ? escapeHtml(p.name) : pid;
      }).join(" &rarr; ") + "</div>";
    }
    if (edges.length) {
      html += '<div class="eg-panel-edges-title">Connections</div><ul class="eg-panel-edges">';
      edges.forEach(function (e) {
        var otherId = e.from === id ? e.to : e.from;
        var other = personById(otherId);
        html += "<li><span class=\\"eg-badge eg-badge--" + e.state + "\\">" + e.state + "</span> " +
          escapeHtml(other ? other.name : otherId) +
          (e.basis ? '<div class="eg-panel-edge-basis">' + escapeHtml(e.basis) + "</div>" : "") +
          "</li>";
      });
      html += "</ul>";
    }
    panelBody.innerHTML = html;
    panel.classList.add("eg-panel--open");
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function escapeAttr(str) { return escapeHtml(str); }

  nodesLayer.addEventListener("click", function (event) {
    var target = event.target.closest(".eg-node");
    if (!target) return;
    var id = target.getAttribute("data-id");
    if (id === selectedId) {
      clearSelection();
    } else {
      selectNode(id);
    }
  });

  panelClose.addEventListener("click", clearSelection);

  viewport.parentElement.addEventListener("mousedown", function (event) {
    if (event.target.closest(".eg-node")) return;
    isDragging = true;
    dragStartX = event.clientX - panX;
    dragStartY = event.clientY - panY;
  });
  window.addEventListener("mousemove", function (event) {
    if (!isDragging) return;
    panX = event.clientX - dragStartX;
    panY = event.clientY - dragStartY;
    applyTransform();
  });
  window.addEventListener("mouseup", function () { isDragging = false; });

  viewport.parentElement.addEventListener(
    "wheel",
    function (event) {
      event.preventDefault();
      var delta = event.deltaY > 0 ? 0.9 : 1.1;
      scale = Math.min(4, Math.max(0.25, scale * delta));
      applyTransform();
    },
    { passive: false },
  );

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      var q = searchInput.value.trim().toLowerCase();
      if (!q) return;
      var match = DATA.people.find(function (p) { return p.name.toLowerCase().indexOf(q) !== -1; });
      if (match) selectNode(match.id);
    });
  }

  applyTransform();
})();
`;
}
