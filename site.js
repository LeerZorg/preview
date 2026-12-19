// De menuvakken en hun labels werken via CSS ook zonder JavaScript.
for (const menu of document.querySelectorAll('.element.menu')) {
  const switches = menu.querySelectorAll('input[type="checkbox"]');
  const hoofdmenu = menu.querySelector('.bar_input');
  const mobiel = matchMedia('(max-width: 1364px)');
  menu.setAttribute('role', 'navigation');
  menu.setAttribute('aria-label', 'Hoofdmenu');

  function sluitMenu() {
    for (const input of switches) input.checked = false;
    if (hoofdmenu) hoofdmenu.tabIndex = mobiel.matches ? 0 : -1;
  }

  for (const input of switches) {
    const link = input.parentElement.querySelector(':scope > a');
    input.setAttribute('aria-label', link ? 'Submenu ' + link.textContent : 'Menu');
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') input.click();
    });
  }
  menu.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (mobiel.matches) hoofdmenu?.focus();
    sluitMenu();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) sluitMenu();
  });
  mobiel.addEventListener('change', sluitMenu);
  sluitMenu();
}

function knop(element, naam, actie) {
  element.tabIndex = 0;
  element.setAttribute('role', 'button');
  element.setAttribute('aria-label', naam);
  element.addEventListener('click', actie);
  element.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      actie();
    }
  });
}

function bladertoetsen(element, verplaats) {
  element.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    verplaats(event.key === 'ArrowLeft' ? -1 : 1);
  });
}

for (const slider of document.querySelectorAll('.reviewslider')) {
  const reacties = slider.querySelectorAll('.slide');
  const stippen = slider.querySelectorAll('.dots .dot');
  let huidig = 0;

  function toon(index) {
    huidig = (index + reacties.length) % reacties.length;
    reacties.forEach((reactie, i) => {
      reactie.style.display = i === huidig ? 'block' : 'none';
    });
    stippen.forEach((stip, i) => {
      stip.classList.toggle('active', i === huidig);
      stip.setAttribute('aria-current', String(i === huidig));
    });
  }

  slider.setAttribute('aria-live', 'polite');
  knop(slider.querySelector('.prev'), 'Vorige reactie', () => toon(huidig - 1));
  knop(slider.querySelector('.next'), 'Volgende reactie', () => toon(huidig + 1));
  stippen.forEach((stip, i) => knop(stip, 'Reactie ' + (i + 1), () => toon(i)));
  bladertoetsen(slider, richting => {
    toon(huidig + richting);
    if (document.activeElement?.matches('.dot')) stippen[huidig]?.focus();
  });
  toon(0);
}

// Pijlen aan de randen en horizontaal vegen, met behoud van verticaal scrollen.
function vegen(element, verplaats, kies) {
  let start;
  element.style.touchAction = 'pan-y pinch-zoom';
  element.addEventListener('dragstart', event => event.preventDefault());
  element.addEventListener('pointermove', event => {
    const vak = element.getBoundingClientRect();
    const x = (event.clientX - vak.left) / vak.width;
    element.dataset.navigation = x < 1 / 7 ? 'left' : x > 6 / 7 ? 'right' : '';
  });
  element.addEventListener('pointerleave', () => { element.dataset.navigation = ''; });
  element.addEventListener('pointerdown', event => { start = event.clientX; });
  element.addEventListener('pointerup', event => {
    const afstand = event.clientX - start;
    if (Math.abs(afstand) > 30) verplaats(afstand < 0 ? 1 : -1);
  });
  element.addEventListener('click', event => {
    if (Math.abs(event.clientX - start) > 30) return;
    if (element.dataset.navigation === 'left') verplaats(-1);
    else if (element.dataset.navigation === 'right') verplaats(1);
    else if (event.target.matches('img')) kies(event.target);
  });
}

function verschuif(rij, foto) {
  const einde = Math.max(0, rij.scrollWidth - rij.parentElement.clientWidth);
  rij.style.left = -Math.min(einde, foto.offsetLeft) + 'px';
}

function openGalerij(fotos, index) {
  const venster = document.createElement('dialog');
  venster.id = 'lightbox';
  venster.className = 'images opened';
  venster.setAttribute('aria-label', 'Samenwerkende partijen');
  venster.innerHTML = `
    <main>
      <div class="main" data-navigation=""><img alt=""></div>
      <div class="visible"><figure class="scroller animate"></figure></div>
    </main>
    <footer><span class="title"></span><span class="close fa fa-times-circle"></span></footer>`;
  const groot = venster.querySelector('.main img');
  const rij = venster.querySelector('figure');
  for (const foto of fotos) rij.append(foto.cloneNode());

  function toon(i) {
    index = (i + fotos.length) % fotos.length;
    groot.src = fotos[index].src;
    groot.alt = fotos[index].alt;
    venster.querySelector('.title').textContent = groot.alt;
    verschuif(rij, rij.children[index]);
  }

  const verder = stap => toon(index + stap);
  knop(venster.querySelector('.close'), 'Sluiten', () => venster.close());
  bladertoetsen(venster, verder);
  vegen(groot.parentElement, verder, () => verder(1));
  vegen(rij.parentElement, verder, foto => toon([...rij.children].indexOf(foto)));
  venster.addEventListener('click', event => {
    if (event.target === venster) venster.close();
  });
  venster.addEventListener('close', () => venster.remove());
  document.body.append(venster);
  venster.showModal();
  toon(index);
}

for (const vak of document.querySelectorAll('.carrousel .visible')) {
  const rij = vak.querySelector('.scroller');
  const fotos = [...rij.querySelectorAll('img')];
  if (!fotos.length) continue;
  let index = 0;
  function toon(i) {
    index = (i + fotos.length) % fotos.length;
    verschuif(rij, fotos[index]);
    vak.setAttribute('aria-label', 'Logo ' + fotos[index].alt + ' vergroten met Enter');
  }
  const verder = stap => toon(index + stap);
  vak.tabIndex = 0;
  vak.setAttribute('role', 'group');
  vak.setAttribute('aria-roledescription', 'Carrousel');
  vak.addEventListener('keydown', event => {
    if (event.key === 'Enter') openGalerij(fotos, index);
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      toon(event.key === 'Home' ? 0 : fotos.length - 1);
    }
  });
  bladertoetsen(vak, verder);
  vegen(vak, verder, foto => openGalerij(fotos, fotos.indexOf(foto)));
  new ResizeObserver(() => toon(index)).observe(vak);
  toon(0);
}
