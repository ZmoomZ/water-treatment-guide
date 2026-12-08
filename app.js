const equipment = [
  ['inlet', 'Подача', 'Ввод холодной воды', '', 'Вода входит в помещение через заднюю стену и поступает в линию водоподготовки.', 'Ввод расположен в стороне от дверного проёма.'],
  ['bypass', 'Подача', 'Сервисный байпас', '', 'Соединяет ввод с выходом в обход ступеней очистки. В штатном режиме верхний кран закрыт.', 'Байпас и два отсечных крана позволяют изолировать оборудование для обслуживания. При обходе вода проходит без обработки.'],
  ['prefilter', 'Очистка', 'Механический предфильтр', 'Гейзер Тайфун 10 BB', 'Задерживает взвешенные частицы на входе и защищает клапаны и загрузку следующих ступеней.', 'Под колбой оставлено место для снятия и замены картриджа.'],
  ['carbon', 'Очистка', 'Угольная колонна', 'Экодар EMS F-1054 X5 Carbon', 'Вода проходит через слой активированного угля. Он снижает содержание остаточного хлора и части веществ, влияющих на запах и привкус воды.', 'В этой компоновке угольная ступень стоит перед умягчителем.'],
  ['softener', 'Умягчение', 'Колонна умягчения', 'Экодар EMS S-1054 X7', 'Ионообменная смола снижает содержание кальция и магния, которые образуют накипь при нагреве воды.', 'Для восстановления смолы клапан периодически подаёт рассол из соседнего бака.'],
  ['controller', 'Автоматика', 'Управляющий клапан', 'Экодар X7', 'Переключает колонну между рабочим потоком и стадиями регенерации.', 'Дисплей и кнопки доступны спереди. Солевая трубка подключена с тыльной стороны.'],
  ['brine', 'Умягчение', 'Солевой бак', '', 'Хранит таблетированную соль и раствор для регенерации ионообменной смолы.', 'Тонкая трубка идёт к клапану умягчителя. Отдельная линия отводит перелив.'],
  ['manometer', 'Контроль', 'Манометр на выходе', '', 'Показывает давление после ступеней очистки. Входной манометр на той же линии даёт точку сравнения.', 'Разница показаний при одинаковом расходе помогает заметить рост сопротивления фильтров.'],
  ['heater', 'Горячая вода', 'Накопительный водонагреватель', 'Thermex IF 100 V (pro)', 'Часть умягчённой воды поступает в бак с электрическим нагревателем, откуда уходит на разводку ГВС.', 'Ветка холодной воды в дом проходит отдельно от подключения водонагревателя.'],
  ['safety', 'Горячая вода', 'Предохранительный клапан', '', 'Сбрасывает избыток давления в водонагревателе. Линия сброса выведена к открытому приёмному лотку.', 'В модели клапан расположен на холодном входе в бак.'],
  ['drain', 'Водоотведение', 'Приёмный лоток', '', 'Принимает воду после промывки колонн и сброса с отдельных линий.', 'Концы труб находятся над лотком. Воздушный разрыв отделяет оборудование от канализации.'],
  ['floor', 'Водоотведение', 'Напольный трап', '', 'Собирает воду с пола техпомещения при обслуживании оборудования или протечке.', 'Трап показан отдельно от лотка, который принимает штатные сбросы.'],
  ['electric', 'Электрика', 'Электрощит', '', 'Представляет точку распределения питания автоматики, водонагревателя и освещения.', 'Кабель-канал проходит выше мокрых узлов. Параметры защит определяются проектом электрики.'],
  ['vent', 'Помещение', 'Вентиляционная решётка', '', 'Обозначает вентиляционный канал техпомещения и помогает понять компоновку верхней зоны.', 'Воздухообмен определяют по проекту помещения.'],
].map(([id, category, title, model, description, note], index) => ({
  id, category, title, model, description, note, number: String(index + 1).padStart(2, '0'),
}));

const byId = document.getElementById.bind(document);
const viewer = byId('viewer');
const status = byId('viewer-status');
const popup = byId('item-popup');
const closePopupButton = byId('close-popup');
const tabs = Array.from(document.querySelectorAll('[data-mode]'));
const layers = { model: byId('model'), pano: byId('pano'), photo: byId('photo') };
const help = {
  model: 'Перетаскивайте, чтобы вращать. Прокрутка — масштаб.',
  pano: 'Оглядывайтесь вокруг. Коснитесь точки, чтобы открыть описание.',
  photo: 'Три ракурса с интерактивными точками.',
};
const cameraOrbit = '26deg 73deg 7.1m';
const cameraTarget = '0.49m 1.20m -0.07m';
const initialPanorama = { pitch: -3, yaw: 0, hfov: 91 };
const modeFromHash = () => {
  const name = decodeURIComponentSafe(location.hash.slice(1));
  return Object.hasOwn(layers, name) ? name : 'model';
};
let selected = 2;
let mode = '';
let model;
let modelLoaded = false;
let modelFailed = false;
let pano;
let panoLoaded = false;
let panoFailed = false;
let changeId = 0;
let hiddenPoints = false;
let popupTrigger;

function decodeURIComponentSafe(value) {
  try { return decodeURIComponent(value); } catch { return ''; }
}
function message(text = '') {
  status.textContent = text;
  status.hidden = !text;
}
function makePin(item) {
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = 'pin';
  pin.textContent = item.number;
  pin.dataset.item = item.id;
  pin.title = item.title;
  pin.setAttribute('aria-label', item.title);
  pin.addEventListener('pointerdown', (event) => event.stopPropagation());
  pin.addEventListener('click', (event) => {
    event.stopPropagation();
    showItem(equipment.indexOf(item));
    openPopup(pin, event.detail === 0);
  });
  return pin;
}
function openPopup(trigger, keyboard = false) {
  popupTrigger = trigger;
  const nearViewer = viewer.contains(trigger);
  const marker = nearViewer ? trigger.getBoundingClientRect() : null;
  const bounds = viewer.getBoundingClientRect();
  popup.dataset.side = marker && marker.left + marker.width / 2 > bounds.left + bounds.width / 2 ? 'left' : 'right';
  popup.hidden = false;
  if (keyboard) closePopupButton.focus({ preventScroll: true });
}

function closePopup(restoreFocus = false) {
  if (popup.hidden) return;
  popup.hidden = true;
  if (restoreFocus && popupTrigger?.getClientRects().length) popupTrigger.focus({ preventScroll: true });
  popupTrigger = undefined;
}

closePopupButton.addEventListener('click', () => closePopup(true));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !popup.hidden) {
    closePopup(true);
    event.stopPropagation();
  }
});

function showItem(index, focusView = false) {
  selected = (index + equipment.length) % equipment.length;
  const item = equipment[selected];
  byId('item-number').textContent = item.number;
  byId('item-category').textContent = item.category;
  byId('item-title').textContent = item.title;
  byId('item-model').textContent = item.model;
  byId('item-model').hidden = !item.model;
  byId('item-description').textContent = item.description;
  byId('item-note').textContent = item.note;
  byId('item-count').textContent = `${selected + 1} / ${equipment.length}`;
  for (const control of document.querySelectorAll('[data-item]')) {
    const active = control.dataset.item === item.id;
    control.classList.toggle('active', active);
    control.setAttribute('aria-pressed', String(active));
  }
  if (focusView && panoLoaded && mode === 'pano') {
    const { pitch, yaw } = locations[item.id];
    pano.lookAt(pitch, yaw, pano.getHfov(), false);
  }
  if (focusView && modelLoaded && mode === 'model') {
    if (item.id === 'electric' || item.id === 'vent') {
      model.cameraTarget = locations[item.id].model.map((n) => `${n}m`).join(' ');
    } else {
      model.cameraTarget = cameraTarget;
    }
  }
}

function createCatalog() {
  const catalog = byId('catalog');
  for (const [index, item] of equipment.entries()) {
    const button = document.createElement('button');
    const number = document.createElement('span');
    number.className = 'num';
    number.textContent = item.number;
    button.type = 'button';
    button.dataset.item = item.id;
    button.append(number, document.createTextNode(item.title));
    button.addEventListener('click', (event) => {
      showItem(index, true);
      byId('explore').scrollIntoView({ block: 'start', behavior: 'instant' });
      openPopup(button, event.detail === 0);
    });
    catalog.append(button);
  }
}
function createPhotoPins() {
  for (const item of equipment) byId('photo-markers').append(makePin(item));
  locatePhotoPins('overview');
}
function locatePhotoPins(angle) {
  for (const pin of byId('photo-markers').children) {
    const placement = locations[pin.dataset.item];
    const [x,y] = angle === 'overview' ? placement.photo : placement.angles[angle];
    pin.style.left = `${x}%`;
    pin.style.top = `${y}%`;
  }
}
let angleRequest = 0;
async function switchAngle(angle) {
  const request = ++angleRequest;
  const source = `./assets/${angle}.jpg?v=materials-2`;
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
    if (request !== angleRequest) return;
    byId('photo-image').src = source;
    locatePhotoPins(angle);
  } catch {
    if (request === angleRequest) message('Этот ракурс пока недоступен.');
  }
}
async function createModel(current) {
  try {
    await import('./vendor/model-viewer.min.js');
    if (current !== changeId || model) return;
    const viewerClass = customElements.get('model-viewer');
    viewerClass.meshoptDecoderLocation = new URL('./vendor/meshopt_decoder.js', import.meta.url).href;
    model = document.createElement('model-viewer');
    model.setAttribute('alt', 'Трёхмерная модель техпомещения частного дома');
    model.setAttribute('camera-controls', '');
    model.setAttribute('touch-action', 'pan-y');
    model.setAttribute('interaction-prompt', 'none');
    model.setAttribute('loading', 'eager');
    model.setAttribute('reveal', 'auto');
    model.setAttribute('camera-orbit', cameraOrbit);
    model.setAttribute('camera-target', cameraTarget);
    model.setAttribute('field-of-view', '37deg');
    model.setAttribute('min-camera-orbit', 'auto 5deg 2m');
    model.setAttribute('max-camera-orbit', 'auto 88deg 13m');
    model.setAttribute('shadow-intensity', '.55');
    model.setAttribute('tone-mapping', 'neutral');
    model.setAttribute('exposure', '1');
    model.setAttribute('poster', './assets/overview.jpg?v=materials-2');
    for (const item of equipment) {
      const pin = makePin(item);
      pin.slot = `hotspot-${item.id}`;
      pin.setAttribute('data-position', locations[item.id].model.map((x) => `${x}m`).join(' '));
      pin.setAttribute('data-normal', item.id === 'electric' ? '1 0 0' : item.id === 'floor' ? '0 1 0' : '0 0 1');
      pin.setAttribute('data-visibility-attribute', 'visible');
      model.append(pin);
      if (item.id === equipment[selected].id) pin.classList.add('active');
    }
    model.addEventListener('load', () => { modelLoaded = true; if (mode === 'model') message(); showItem(selected); });
    model.addEventListener('error', () => {
      modelFailed = true;
      if (mode === 'model') fallback('3D-модель');
    });
    layers.model.append(model);
    model.setAttribute('src', './assets/room.glb?v=materials-2');
  } catch {
    modelFailed = true;
    if (mode === 'model') fallback('3D-модель');
  }
}
function createPanorama() {
  try {
    if (!window.pannellum?.viewer) throw new Error('Panorama library unavailable');
    pano = window.pannellum.viewer('pano', {
      type: 'equirectangular',
      panorama: './assets/panorama.jpg?v=materials-2',
      ...initialPanorama,
      autoLoad: true,
      showFullscreenCtrl: false,
      showZoomCtrl: true,
      hotSpotDebug: false,
      strings: { loadingLabel: 'Загрузка панорамы…', bylineLabel: '' },
      hotSpots: equipment.map((item) => ({
        pitch: locations[item.id].pitch,
        yaw: locations[item.id].yaw,
        type: 'info',
        cssClass: 'pano-pin',
        createTooltipFunc: (host) => {
          const pin = makePin(item);
          if (item.id === equipment[selected].id) pin.classList.add('active');
          host.append(pin);
        },
      })),
    });
    pano.on('load', () => { panoLoaded = true; if (mode === 'pano') message(); showItem(selected); });
    pano.on('error', () => {
      panoFailed = true;
      if (mode === 'pano') fallback('Панорама');
    });
  } catch {
    panoFailed = true;
    fallback('Панорама');
  }
}
function fallback(label) {
  setMode('photo');
  message(`${label} недоступна на этом устройстве. Открыта лёгкая схема.`);
}
function setMode(next, updateHash = true) {
  if (next === 'model' && modelFailed) { fallback('3D-модель'); return; }
  if (next === 'pano' && panoFailed) { fallback('Панорама'); return; }
  if (mode !== next) closePopup();
  const current = ++changeId;
  mode = next;
  for (const button of tabs) {
    const active = button.dataset.mode === mode;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  }
  viewer.setAttribute('aria-labelledby', `tab-${mode}`);
  for (const [key, element] of Object.entries(layers)) element.hidden = key !== mode;
  byId('mode-help').textContent = help[mode];
  byId('reset').hidden = mode === 'photo';
  byId('angle-picker').hidden = mode !== 'photo';
  message();
  if (updateHash) history.replaceState(null, '', `#${mode}`);
  if (mode === 'model' && !modelLoaded) {
    message('Загрузка 3D-модели…');
    if (!model) createModel(current);
  }
  if (mode === 'pano') {
    if (!panoLoaded) message('Загрузка панорамы…');
    if (!pano) createPanorama();
    else requestAnimationFrame(() => { if (mode === 'pano') pano.resize(); });
  }
}
let locations;
createCatalog();
showItem(selected);
try {
  const response = await fetch('./assets/locations.json');
  if (!response.ok) throw new Error('Location data unavailable');
  locations = await response.json();
  createPhotoPins();
  showItem(selected);
  for (const [index, button] of tabs.entries()) {
    button.addEventListener('click', () => setMode(button.dataset.mode));
    button.addEventListener('keydown', (event) => {
      const target = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      tabs[target].focus();
      setMode(tabs[target].dataset.mode);
    });
  }
  byId('angle').addEventListener('change', (event) => switchAngle(event.currentTarget.value));
  byId('reset').addEventListener('click', () => {
    if (mode === 'model' && modelLoaded) {
      model.cameraTarget = cameraTarget;
      model.cameraOrbit = cameraOrbit;
      model.fieldOfView = '37deg';
      model.jumpCameraToGoal();
    } else if (mode === 'pano' && panoLoaded) {
      const { pitch, yaw, hfov } = initialPanorama;
      pano.lookAt(pitch, yaw, hfov, false);
    }
  });
  byId('points-toggle').addEventListener('click', () => {
    hiddenPoints = !hiddenPoints;
    byId('points-toggle').setAttribute('aria-pressed', String(!hiddenPoints));
    viewer.classList.toggle('points-hidden', hiddenPoints);
  });
  byId('prev').addEventListener('click', () => showItem(selected - 1, true));
  byId('next').addEventListener('click', () => showItem(selected + 1, true));
  window.addEventListener('hashchange', () => setMode(modeFromHash(), false));
  setMode(modeFromHash(), false);
} catch {
  byId('reset').hidden = true;
  message('Точки недоступны. Оборудование можно выбрать в списке ниже.');
}
