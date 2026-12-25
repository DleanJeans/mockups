// Small renderer for mockup boards that use {{ }}, <sc-if> and <sc-for>.
(() => {
  const root = document.querySelector('x-dc');
  const code = document.querySelector('script[data-dc-script]');
  if (!root || !code) return;
  root.querySelectorAll('helmet').forEach((h) => { document.head.append(...h.childNodes); h.remove(); });
  const template = [...root.childNodes].map((n) => n.cloneNode(true));
  let pending = false, app;
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(next) {
      Object.assign(this.state, typeof next === 'function' ? next(this.state) : next);
      if (!pending) { pending = true; queueMicrotask(draw); }
    }
    forceUpdate() { this.setState({}); }
  }
  const lookup = (path, scope) => {
    const p = path.trim();
    if (p === 'true' || p === 'false') return p === 'true';
    if (/^-?\d+(\.\d+)?$/.test(p)) return Number(p);
    return p.split('.').reduce((v, k) => (v == null ? v : v[k]), scope);
  };
  const whole = /^\s*\{\{([^}]*)\}\}\s*$/;
  const text = (s, scope) => s.replace(/\{\{([^}]*)\}\}/g, (_, p) => lookup(p, scope) ?? '');
  const events = { onchange: 'input', ondoubleclick: 'dblclick' };

  function build(node, scope, out) {
    if (node.nodeType === 3) return out.push(document.createTextNode(text(node.data, scope)));
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    const attr = (name) => { const m = whole.exec(node.getAttribute(name) || ''); return m ? lookup(m[1], scope) : node.getAttribute(name); };
    if (tag === 'sc-if') { if (attr('value')) node.childNodes.forEach((c) => build(c, scope, out)); return; }
    if (tag === 'sc-for') {
      (attr('list') || []).forEach((item, i) => node.childNodes.forEach((c) => build(c, { ...scope, [node.getAttribute('as')]: item, $index: i }, out)));
      return;
    }
    const el = tag.startsWith('t-') ? document.createElement(tag.slice(2)) : node.cloneNode(false);
    if (tag.startsWith('t-')) [...node.attributes].forEach((a) => el.setAttribute(a.name, a.value));
    el.on_ = {}; el.props_ = {};
    for (const a of [...node.attributes]) {
      if (!a.value.includes('{{')) continue;
      const m = whole.exec(a.value);
      const v = m ? lookup(m[1], scope) : text(a.value, scope);
      el.removeAttribute(a.name);
      if (a.name.startsWith('on')) { if (typeof v === 'function') el.on_[events[a.name] || a.name.slice(2)] = v; }
      else if (a.name === 'ref') el.ref_ = v;
      else if (a.name === 'value' || a.name === 'checked') el.props_[a.name] = v ?? '';
      else if (v !== false && v != null) el.setAttribute(a.name, v === true ? '' : v);
    }
    const kids = [];
    node.childNodes.forEach((c) => build(c, scope, kids));
    el.append(...kids);
    out.push(el);
  }

  // Update the page in place so focus, scrolling and transitions survive a redraw.
  function patch(parent, next) {
    next.forEach((n, i) => {
      const old = parent.childNodes[i];
      if (!old) { parent.append(n); return wire(n); }
      if (old.nodeName !== n.nodeName) { parent.replaceChild(n, old); return wire(n); }
      if (n.nodeType === 3) { if (old.data !== n.data) old.data = n.data; return; }
      [...old.attributes].forEach((a) => { if (!n.hasAttribute(a.name)) old.removeAttribute(a.name); });
      [...n.attributes].forEach((a) => { if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value); });
      old.on_ = n.on_; old.props_ = n.props_; old.ref_ = n.ref_;
      patch(old, [...n.childNodes]);
      listen(old);
    });
    while (parent.childNodes.length > next.length) parent.lastChild.remove();
  }
  function listen(el) {
    el.heard_ = el.heard_ || {};
    for (const type in el.on_ || {}) {
      if (el.heard_[type]) continue;
      el.heard_[type] = true;
      el.addEventListener(type, (e) => el.on_[type] && el.on_[type](e));
    }
    for (const k in el.props_ || {}) if (el[k] !== el.props_[k]) el[k] = el.props_[k];
    if (el.ref_) { if (typeof el.ref_ === 'function') el.ref_(el); else el.ref_.current = el; }
  }
  function wire(n) { if (n.nodeType === 1) { n.childNodes.forEach(wire); listen(n); } }

  function draw() {
    pending = false;
    const scope = app.renderVals ? app.renderVals() : {};
    const next = [];
    template.forEach((n) => build(n, { ...app.props, ...scope }, next));
    patch(root, next);
  }

  let defaults = {};
  try {
    const spec = JSON.parse(code.getAttribute('data-props') || '{}');
    for (const k in spec) if (!k.startsWith('$') && spec[k] && 'default' in spec[k]) defaults[k] = spec[k].default;
  } catch {}
  const Component = new Function('DCLogic', 'React', code.textContent + '\nreturn Component;')(DCLogic, { createRef: () => ({ current: null }) });
  app = new Component(defaults);
  root.textContent = '';
  draw();
  if (app.componentDidMount) app.componentDidMount();
})();
