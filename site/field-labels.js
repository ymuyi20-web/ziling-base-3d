const fields = [
  { code: 'A', purpose: '中微量搭配长期定位区', anchor: [22, 13, .35] },
  { code: 'B', purpose: '洋丰硫升级试验区', anchor: [68, 19, .35] },
  { code: 'C', purpose: '磷增效试验区', anchor: [22, 62, .35] },
  { code: 'D', purpose: '有机无机肥试验区', anchor: [67, 65, .35] },
  { code: 'E', purpose: '百倍邦升级试验区', anchor: [22, -54, .35] },
  { code: 'F', purpose: '氮形态长期定位区', anchor: [20, -13, .35] },
  { code: 'G', purpose: '锌磷美升级试验区', anchor: [-18, 17, .35] },
  { code: 'H', purpose: '黄腐酸升级试验区', anchor: [-47, 17, .35] },
  { code: 'I', purpose: 'AZF 升级试验区', anchor: [-78, 17, .35] },
];

const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
export function projectAnchor(anchor, target, axes, width, height, pixelsPerMeter) {
  const relative = anchor.map((coordinate, i) => coordinate - target[i]);
  return [
    width / 2 + dot(relative, axes.right) * pixelsPerMeter,
    height / 2 - dot(relative, axes.up) * pixelsPerMeter,
  ];
}

const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

function makeLabel(field) {
  const type = field.code <= 'D' ? '旱田区' : '水田区';
  const container = document.createElement('li');
  container.className = 'field-label';
  container.dataset.type = field.code <= 'D' ? 'dry' : 'water';
  container.classList.toggle('field-label-strip', field.code >= 'G');

  const identifier = document.createElement('span');
  identifier.className = 'field-code';
  identifier.textContent = type + ' ' + field.code;

  const title = document.createElement('strong');
  title.className = 'field-purpose';
  title.textContent = field.purpose;
  container.setAttribute('aria-label', identifier.textContent + '，' + field.purpose);
  container.append(identifier, title);
  return { ...field, container, identifier, title };
}

export function createFieldLabels(layer) {
  const labels = fields.map(makeLabel);
  layer.replaceChildren(...labels.map(label => label.container));
  let layoutWidth;
  let layoutHeight;

  function measure() {
    // Measure the CSS text boxes only when the viewport or its typography changes.
    for (const label of labels) {
      label.container.hidden = false;
      label.container.classList.remove('is-compact');
    }
    for (const label of labels) {
      label.full = [label.container.offsetWidth, label.container.offsetHeight];
      label.compact = [label.identifier.offsetWidth + 16, label.identifier.offsetHeight + 10];
    }
  }

  return function drawLabels({ view, axes, worldWidth, shown }) {
    layer.hidden = !shown;
    if (!shown) return;
    const { clientWidth: width, clientHeight: height } = layer;
    if (width !== layoutWidth || height !== layoutHeight) {
      measure();
      layoutWidth = width;
      layoutHeight = height;
    }
    const pxPerMeter = width / worldWidth;
    const occupied = [];
    const placed = [];
    const box = (x, y, [w, h]) => ({ left: x - w / 2 - 3, right: x + w / 2 + 3, top: y - h / 2 - 3, bottom: y + h / 2 + 3 });
    const fits = rect => rect.left >= 5 && rect.top >= 5 && rect.right <= width - 5 && rect.bottom <= height - 5;
    const reserved = [{ left: 0, right: 200, top: 0, bottom: 57 }, { left: width - 67, right: width, top: height - 194, bottom: height }];
    for (const label of labels) {
      const [x, y] = projectAnchor(label.anchor, view.target, axes, width, height, pxPerMeter);
      const rect = box(x, y, label.compact);
      const visible = fits(rect) && ![...occupied, ...reserved].some(other => intersects(rect, other));
      label.container.hidden = !visible;
      if (!visible) continue;
      const placement = { label, x, y, rect };
      occupied.push(rect);
      placed.push(placement);
    }
    for (const item of placed) {
      const { label, x, y } = item;
      const rect = box(x, y, label.full);
      const compact = pxPerMeter < 2.3 || Math.abs(axes.eye[2]) < .17 || !fits(rect) ||
        [...occupied, ...reserved].some(other => other !== item.rect && intersects(rect, other));
      if (!compact) occupied[occupied.indexOf(item.rect)] = rect;
      label.container.classList.toggle('is-compact', compact);
      label.container.style.left = x + 'px';
      label.container.style.top = y + 'px';
    }
  };
}
