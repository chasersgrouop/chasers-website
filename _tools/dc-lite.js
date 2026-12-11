/* Chasers Group – tiny renderer for the two interactive pages (Results, Challenges). */
(function () {
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  function lookup(expr, scope) {
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var parts = expr.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return ''; v = v[parts[i]]; }
    return v;
  }
  function fill(str, scope) {
    return str.replace(HOLE, function (_, e) { var v = lookup(e, scope); return v == null ? '' : String(v); });
  }
  function single(str) { var m = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/.exec(str); return m ? m[1] : null; }
  var EVENTS = { onclick: 'click', onchange: 'input', oninput: 'input', onsubmit: 'submit' };

  function proc(node, scope, out) {
    if (node.nodeType === 3) { out.push(document.createTextNode(fill(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.tagName.toLowerCase(), i;
    if (tag === 'template' && node.getAttribute('data-sc')) {
      var kind = node.getAttribute('data-sc'), c = node.content;
      if (kind === 'if') {
        var ce = single(node.getAttribute('value') || '');
        if (ce && lookup(ce, scope)) for (i = 0; i < c.childNodes.length; i++) proc(c.childNodes[i], scope, out);
        return;
      }
      var lst = lookup(single(node.getAttribute('list') || '') || '', scope) || [], nm = node.getAttribute('as') || 'item';
      lst.forEach(function (item) { var sub = Object.create(scope); sub[nm] = item; for (var j = 0; j < c.childNodes.length; j++) proc(c.childNodes[j], sub, out); });
      return;
    }
    if (tag === 'sc-if') {
      var e = single(node.getAttribute('value') || '');
      if (e && lookup(e, scope)) for (i = 0; i < node.childNodes.length; i++) proc(node.childNodes[i], scope, out);
      return;
    }
    if (tag === 'sc-for') {
      var list = lookup(single(node.getAttribute('list') || '') || '', scope) || [];
      var as = node.getAttribute('as') || 'item';
      list.forEach(function (item) {
        var sub = Object.create(scope); sub[as] = item;
        for (var j = 0; j < node.childNodes.length; j++) proc(node.childNodes[j], sub, out);
      });
      return;
    }
    var el = document.importNode(node, false);
    for (i = el.attributes.length - 1; i >= 0; i--) el.removeAttribute(el.attributes[i].name);
    for (i = 0; i < node.attributes.length; i++) {
      var a = node.attributes[i], n = a.name;
      if (n.indexOf('hint-') === 0) continue;
      if (EVENTS[n]) { var f = lookup(single(a.value) || '', scope); if (typeof f === 'function') el.addEventListener(EVENTS[n], f); continue; }
      el.setAttribute(n, fill(a.value, scope));
      if (n === 'value' && 'value' in el) el.value = fill(a.value, scope);
    }
    var kids = [];
    var src = tag === 'template' ? node.content : node;
    for (i = 0; i < src.childNodes.length; i++) proc(src.childNodes[i], scope, kids);
    kids.forEach(function (k) { el.appendChild(k); });
    out.push(el);
  }

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    var s = {}, k;
    for (k in this.state) s[k] = this.state[k];
    for (k in p) s[k] = p[k];
    this.state = s;
    if (this._render) this._render();
  };
  window.DCLogic = DCLogic;

  window.DCMount = function (Comp, props) {
    var tpl = document.getElementById('dc-tpl'), root = document.getElementById('dc-root');
    var c = new Comp(props);
    c._render = function () {
      var act = document.activeElement, id = act && act.id, s0 = null, s1 = null;
      try { s0 = act.selectionStart; s1 = act.selectionEnd; } catch (e) {}
      var out = [];
      for (var i = 0; i < tpl.content.childNodes.length; i++) proc(tpl.content.childNodes[i], c.renderVals(), out);
      root.replaceChildren.apply(root, out);
      if (id) { var el = document.getElementById(id); if (el) { el.focus(); try { if (s0 != null) el.setSelectionRange(s0, s1); } catch (e) {} } }
    };
    c._render();
  };
})();
