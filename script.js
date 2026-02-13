// Configuration
const CONFIG = {
  siteId: 'bleu',
  storageKeys: {
    messages: 'messages_valentine_bleu',
    dessins: 'dessins_valentine_bleu',
    desirs: 'desirs_valentine_bleu',
    photosRecto: 'photos_recto_bleu',
    photosVerso: 'photos_verso_bleu'
  }
};

const AppState = {
  messages: [], dessins: [], desirs: [], photosRecto: [], photosVerso: [],
  messageIdCounter: 1, dessinIdCounter: 1, desirIdCounter: 1, photoIdCounter: 1,
  canvas: null, ctx: null, isDrawing: false,
  currentTool: 'brush', currentColor: '#2874a6', currentSize: 5,
  modalOuverte: null, modeEdition: false, itemEnEdition: null,
  ongletGalerieActif: 'recto', indexLightbox: 0, photosLightbox: []
};

// Playlist prédéfinie
const PLAYLIST = [
  { id: 1, titre: 'Ocean Eyes - Billie Eilish', pensee: 'Tes yeux me font penser à l\'océan, profonds et mystérieux... 💙' },
  { id: 2, titre: 'La Mer - Charles Trenet', pensee: 'Comme les vagues éternelles, mon amour pour toi est infini 🌊' },
  { id: 3, titre: 'Beyond - Léon', pensee: 'Tu es au-delà de tout ce que j\'ai pu imaginer...' },
  { id: 4, titre: 'Perfect - Ed Sheeran', pensee: 'Parce que tu es parfait(e) à mes yeux 💙' },
  { id: 5, titre: 'La Vie en Rose - Edith Piaf', pensee: 'Depuis que tu es là, je vois tout en bleu océan !' },
  { id: 6, titre: 'Make You Feel My Love - Adele', pensee: 'Je ferais n\'importe quoi pour que tu ressentes mon amour' },
  { id: 7, titre: 'Somewhere Only We Know - Keane', pensee: 'Notre endroit secret, nos moments rien qu\'à nous 🌊💙' },
  { id: 8, titre: 'A Thousand Years - Christina Perri', pensee: 'Je t\'aimerai pour mille ans de plus...' }
];

// Init
document.addEventListener('DOMContentLoaded', function() {
  init();
});

function init() {
  initCanvas();
  chargerDonnees();
  initEvenements();
  afficherTout();
  demarrerAnimations();
  afficherPlaylist();
}

function initCanvas() {
  const canvas = document.getElementById('canvas-dessin');
  if (canvas) {
    AppState.canvas = canvas;
    AppState.ctx = canvas.getContext('2d');
    AppState.ctx.lineJoin = 'round';
    AppState.ctx.lineCap = 'round';
    AppState.ctx.fillStyle = 'white';
    AppState.ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

// LocalStorage
function chargerDonnees() {
  ['messages', 'dessins', 'desirs'].forEach(type => {
    const stored = localStorage.getItem(CONFIG.storageKeys[type]);
    if (stored) {
      try {
        AppState[type] = JSON.parse(stored);
        if (AppState[type].length > 0) {
          AppState[type + 'IdCounter'] = Math.max(...AppState[type].map(i => i.id)) + 1;
        }
      } catch(e) {}
    }
  });
  
  ['Recto', 'Verso'].forEach(type => {
    const stored = localStorage.getItem(CONFIG.storageKeys['photos' + type]);
    if (stored) {
      try { AppState['photos' + type] = JSON.parse(stored); } catch(e) {}
    }
  });
  
  const allPhotos = [...AppState.photosRecto, ...AppState.photosVerso];
  if (allPhotos.length > 0) {
    AppState.photoIdCounter = Math.max(...allPhotos.map(p => p.id)) + 1;
  }
}

function sauver(type) {
  try {
    localStorage.setItem(CONFIG.storageKeys[type], JSON.stringify(AppState[type]));
    return true;
  } catch(e) {
    alert('Erreur de sauvegarde');
    return false;
  }
}

// Événements
function initEvenements() {
  // Messages
  document.getElementById('btn-nouveau-message')?.addEventListener('click', () => {
    AppState.modeEdition = false;
    AppState.itemEnEdition = null;
    document.getElementById('titre-modal-message').textContent = 'Nouveau Message';
    ouvrirModal('modal-message');
  });
  
  document.getElementById('input-message')?.addEventListener('input', function() {
    document.getElementById('count-chars').textContent = this.value.length;
  });
  
  document.getElementById('form-message')?.addEventListener('submit', function(e) {
    e.preventDefault();
    sauvegarderMessage();
  });
  
  // Canvas
  if (AppState.canvas) {
    ['mousedown', 'mousemove', 'mouseup', 'mouseout'].forEach(evt => {
      AppState.canvas.addEventListener(evt, gererDessin);
    });
    
    ['touchstart', 'touchmove', 'touchend'].forEach(evt => {
      AppState.canvas.addEventListener(evt, gererTouchDessin);
    });
  }
  
  document.querySelectorAll('.btn-outil').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.btn-outil').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      AppState.currentTool = this.dataset.outil;
    });
  });
  
  document.querySelectorAll('.btn-couleur').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.btn-couleur').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      AppState.currentColor = this.dataset.couleur;
    });
  });
  
  document.getElementById('color-picker')?.addEventListener('change', function() {
    AppState.currentColor = this.value;
  });
  
  document.getElementById('brush-size')?.addEventListener('input', function() {
    AppState.currentSize = parseInt(this.value);
    document.getElementById('taille-display').textContent = this.value;
  });
  
  document.getElementById('btn-sauvegarder-dessin')?.addEventListener('click', sauvegarderDessin);
  document.getElementById('btn-telecharger-dessin')?.addEventListener('click', telechargerDessin);
  document.getElementById('btn-effacer-canvas')?.addEventListener('click', effacerCanvas);
  
  // Désirs
  document.getElementById('btn-nouveau-desir')?.addEventListener('click', () => {
    AppState.modeEdition = false;
    document.getElementById('titre-modal-desir').textContent = 'Nouveau Désir';
    ouvrirModal('modal-desir');
  });
  
  document.getElementById('form-desir')?.addEventListener('submit', function(e) {
    e.preventDefault();
    sauvegarderDesir();
  });
  
  document.getElementById('filtre-categorie')?.addEventListener('change', afficherDesirs);
  document.getElementById('filtre-statut')?.addEventListener('change', afficherDesirs);
  
  // Galerie
  document.getElementById('upload-recto')?.addEventListener('change', e => ajouterPhotos(e, 'recto'));
  document.getElementById('upload-verso')?.addEventListener('change', e => ajouterPhotos(e, 'verso'));
  document.getElementById('form-photo')?.addEventListener('submit', function(e) {
    e.preventDefault();
    sauvegarderInfoPhoto();
  });
  
  // Modals
  document.querySelectorAll('.modal-overlay, .btn-fermer-modal, .btn-annuler-modal').forEach(el => {
    el.addEventListener('click', function() {
      const modal = this.closest('.modal');
      if (modal) fermerModal(modal.id);
    });
  });
  
  document.querySelector('.btn-fermer-lightbox')?.addEventListener('click', fermerLightbox);
  document.querySelector('.btn-prev')?.addEventListener('click', () => naviguerPhoto(-1));
  document.querySelector('.btn-next')?.addEventListener('click', () => naviguerPhoto(1));
  
  document.getElementById('lightbox')?.addEventListener('click', function(e) {
    if (e.target === this) fermerLightbox();
  });
  
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (document.getElementById('lightbox')?.classList.contains('active')) {
        fermerLightbox();
      } else if (AppState.modalOuverte) {
        fermerModal(AppState.modalOuverte);
      }
    }
  });
  
  // Navigation
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function(e) {
      e.preventDefault();
      document.querySelector(this.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

// Modals
function ouvrirModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    AppState.modalOuverte = id;
  }
}

function fermerModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
    AppState.modalOuverte = null;
    modal.querySelector('form')?.reset();
    if (id === 'modal-message') document.getElementById('count-chars').textContent = '0';
  }
}

// Messages
function sauvegarderMessage() {
  const texte = document.getElementById('input-message').value.trim();
  if (!texte) return alert('Veuillez écrire un message');
  
  const tags = document.getElementById('input-tags').value.trim()
    .split(',').map(t => t.trim()).filter(t => t);
  const humeur = document.querySelector('input[name="humeur"]:checked')?.value || 'heureux';
  
  if (AppState.modeEdition && AppState.itemEnEdition) {
    const msg = AppState.messages.find(m => m.id === AppState.itemEnEdition);
    if (msg) { msg.texte = texte; msg.tags = tags; msg.humeur = humeur; }
  } else {
    AppState.messages.unshift({
      id: AppState.messageIdCounter++, texte, tags, humeur,
      dateCreation: new Date().toISOString(), likes: 0
    });
  }
  
  if (sauver('messages')) {
    afficherMessages();
    fermerModal('modal-message');
    notif('💙 Message sauvegardé !');
  }
}

function afficherMessages() {
  const liste = document.getElementById('liste-messages');
  const vide = document.getElementById('messages-vide');
  
  if (AppState.messages.length === 0) {
    liste.innerHTML = '';
    vide.style.display = 'block';
    return;
  }
  
  vide.style.display = 'none';
  liste.innerHTML = AppState.messages.map((m, i) => `
    <article class="carte-message">
      <div class="header-carte">
        <span class="numero-message">📝 Message #${AppState.messages.length - i}</span>
      </div>
      <div class="texte-message">${m.texte}</div>
      ${m.tags?.length ? `<div class="tags-message">${m.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>` : ''}
      <div class="footer-carte">
        <div class="meta-info">
          <span>⏰ ${formatDate(m.dateCreation)}</span>
          <span>💙 ${m.likes || 0}</span>
        </div>
        <div class="actions-message">
          <button class="btn-action" onclick="editerMessage(${m.id})">✏️ Modifier</button>
          <button class="btn-action" onclick="supprimerMessage(${m.id})">🗑️ Supprimer</button>
          <button class="btn-action" onclick="likerMessage(${m.id})">💙 J'aime</button>
        </div>
      </div>
    </article>
  `).join('');
}

window.editerMessage = function(id) {
  const m = AppState.messages.find(msg => msg.id === id);
  if (!m) return;
  AppState.modeEdition = true;
  AppState.itemEnEdition = id;
  document.getElementById('titre-modal-message').textContent = 'Modifier Message';
  document.getElementById('input-message').value = m.texte;
  document.getElementById('input-tags').value = m.tags?.join(', ') || '';
  document.getElementById('count-chars').textContent = m.texte.length;
  document.querySelector(`input[name="humeur"][value="${m.humeur}"]`)?.click();
  ouvrirModal('modal-message');
};

window.supprimerMessage = function(id) {
  if (!confirm('Supprimer ce message ?')) return;
  AppState.messages = AppState.messages.filter(m => m.id !== id);
  if (sauver('messages')) { afficherMessages(); notif('Message supprimé'); }
};

window.likerMessage = function(id) {
  const m = AppState.messages.find(msg => msg.id === id);
  if (m) {
    m.likes = (m.likes || 0) + 1;
    if (sauver('messages')) afficherMessages();
  }
};

// Canvas
function gererDessin(e) {
  if (e.type === 'mousedown') {
    AppState.isDrawing = true;
    const coords = getMousePos(e);
    AppState.ctx.beginPath();
    AppState.ctx.moveTo(coords.x, coords.y);
    document.getElementById('overlay-canvas').style.display = 'none';
  } else if (e.type === 'mousemove' && AppState.isDrawing) {
    dessiner(getMousePos(e));
  } else if (e.type === 'mouseup' || e.type === 'mouseout') {
    AppState.isDrawing = false;
  }
}

function gererTouchDessin(e) {
  e.preventDefault();
  if (e.type === 'touchstart') {
    const touch = e.touches[0];
    AppState.canvas.dispatchEvent(new MouseEvent('mousedown', {
      clientX: touch.clientX, clientY: touch.clientY
    }));
  } else if (e.type === 'touchmove') {
    const touch = e.touches[0];
    AppState.canvas.dispatchEvent(new MouseEvent('mousemove', {
      clientX: touch.clientX, clientY: touch.clientY
    }));
  } else if (e.type === 'touchend') {
    AppState.canvas.dispatchEvent(new MouseEvent('mouseup', {}));
  }
}

function getMousePos(e) {
  const rect = AppState.canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (AppState.canvas.width / rect.width),
    y: (e.clientY - rect.top) * (AppState.canvas.height / rect.height)
  };
}

function dessiner(coords) {
  const ctx = AppState.ctx;
  
  if (AppState.currentTool === 'eraser') {
    ctx.clearRect(coords.x - AppState.currentSize/2, coords.y - AppState.currentSize/2,
                  AppState.currentSize, AppState.currentSize);
  } else if (AppState.currentTool === 'spray') {
    ctx.fillStyle = AppState.currentColor;
    for (let i = 0; i < 50; i++) {
      const offsetX = (Math.random() - 0.5) * AppState.currentSize * 2;
      const offsetY = (Math.random() - 0.5) * AppState.currentSize * 2;
      ctx.fillRect(coords.x + offsetX, coords.y + offsetY, 1, 1);
    }
  } else {
    ctx.strokeStyle = AppState.currentColor;
    ctx.lineWidth = AppState.currentTool === 'pencil' ? AppState.currentSize/2 : AppState.currentSize;
    ctx.globalAlpha = AppState.currentTool === 'pencil' ? 0.7 : 1;
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function sauvegarderDessin() {
  AppState.dessins.unshift({
    id: AppState.dessinIdCounter++,
    dataURL: AppState.canvas.toDataURL('image/png'),
    dateCreation: new Date().toISOString()
  });
  if (sauver('dessins')) { afficherDessins(); notif('💙 Dessin sauvegardé !'); }
}

function telechargerDessin() {
  const link = document.createElement('a');
  link.download = `dessin_${Date.now()}.png`;
  link.href = AppState.canvas.toDataURL('image/png');
  link.click();
  notif('Dessin téléchargé !');
}

function effacerCanvas() {
  if (!confirm('Effacer tout le dessin ?')) return;
  AppState.ctx.fillStyle = 'white';
  AppState.ctx.fillRect(0, 0, AppState.canvas.width, AppState.canvas.height);
}

function afficherDessins() {
  const liste = document.getElementById('liste-dessins-sauvegardes');
  const vide = document.getElementById('dessins-vide');
  
  if (AppState.dessins.length === 0) {
    liste.innerHTML = '';
    vide.style.display = 'block';
    return;
  }
  
  vide.style.display = 'none';
  liste.innerHTML = AppState.dessins.map(d => `
    <div class="carte-dessin-miniature">
      <div class="preview-dessin"><img src="${d.dataURL}" class="image-dessin"></div>
      <div class="info-dessin"><p class="date-dessin">${formatDateCourte(d.dateCreation)}</p></div>
      <div class="actions-dessin">
        <button class="btn-mini" onclick="chargerDessin(${d.id})">📂 Charger</button>
        <button class="btn-mini" onclick="supprimerDessin(${d.id})">🗑️</button>
      </div>
    </div>
  `).join('');
}

window.chargerDessin = function(id) {
  const d = AppState.dessins.find(dessin => dessin.id === id);
  if (!d) return;
  const img = new Image();
  img.onload = () => {
    AppState.ctx.clearRect(0, 0, AppState.canvas.width, AppState.canvas.height);
    AppState.ctx.drawImage(img, 0, 0);
    notif('Dessin chargé !');
  };
  img.src = d.dataURL;
};

window.supprimerDessin = function(id) {
  if (!confirm('Supprimer ce dessin ?')) return;
  AppState.dessins = AppState.dessins.filter(d => d.id !== id);
  if (sauver('dessins')) { afficherDessins(); notif('Dessin supprimé'); }
};

// Désirs
function sauvegarderDesir() {
  const titre = document.getElementById('input-titre-desir').value.trim();
  const description = document.getElementById('input-description-desir').value.trim();
  if (!titre || !description) return alert('Remplissez tous les champs');
  
  const priorite = parseInt(document.querySelector('input[name="priorite"]:checked')?.value || 3);
  const categorie = document.getElementById('select-categorie-desir').value;
  
  if (AppState.modeEdition && AppState.itemEnEdition) {
    const d = AppState.desirs.find(desir => desir.id === AppState.itemEnEdition);
    if (d) { d.titre = titre; d.description = description; d.priorite = priorite; d.categorie = categorie; }
  } else {
    AppState.desirs.unshift({
      id: AppState.desirIdCounter++, titre, description, priorite, categorie,
      realise: false, dateCreation: new Date().toISOString()
    });
  }
  
  if (sauver('desirs')) {
    afficherDesirs();
    majStatsDesirs();
    fermerModal('modal-desir');
    notif('💙 Désir sauvegardé !');
  }
}

function afficherDesirs() {
  const liste = document.getElementById('liste-desirs');
  const vide = document.getElementById('desirs-vide');
  const cat = document.getElementById('filtre-categorie')?.value || 'tous';
  const stat = document.getElementById('filtre-statut')?.value || 'tous';
  
  let desirs = AppState.desirs;
  if (cat !== 'tous') desirs = desirs.filter(d => d.categorie === cat);
  if (stat === 'en-attente') desirs = desirs.filter(d => !d.realise);
  if (stat === 'realise') desirs = desirs.filter(d => d.realise);
  
  if (desirs.length === 0) {
    liste.innerHTML = '';
    vide.style.display = 'block';
    return;
  }
  
  const catLabels = {
    voyage: '🌍 Voyage', romantique: '💐 Romantique',
    moments: '😴 Moments Intimes', cadeaux: '🎁 Cadeaux', experiences: '✨ Expériences'
  };
  
  vide.style.display = 'none';
  liste.innerHTML = desirs.map(d => `
    <article class="carte-desir ${d.realise ? 'realise' : ''}">
      <div class="header-carte-desir">
        <div class="titre-desir-groupe">
          <span class="icone-desir">🎁</span>
          <h3 class="titre-desir">${d.titre}</h3>
        </div>
        <input type="checkbox" class="input-realise" ${d.realise ? 'checked' : ''} onchange="toggleDesir(${d.id})">
      </div>
      <div class="description-desir">${d.description}</div>
      <div class="meta-desir">
        <div><span class="label-meta">💎 Priorité:</span> <span class="etoiles-priorite">${'★'.repeat(d.priorite)}${'☆'.repeat(5-d.priorite)}</span></div>
        <div><span class="label-meta">🏷️</span> <span class="badge-categorie">${catLabels[d.categorie]}</span></div>
      </div>
      <div class="footer-carte-desir">
        <button class="btn-action-desir" onclick="editerDesir(${d.id})">✏️</button>
        <button class="btn-action-desir" onclick="supprimerDesir(${d.id})">🗑️</button>
      </div>
    </article>
  `).join('');
}

window.editerDesir = function(id) {
  const d = AppState.desirs.find(desir => desir.id === id);
  if (!d) return;
  AppState.modeEdition = true;
  AppState.itemEnEdition = id;
  document.getElementById('titre-modal-desir').textContent = 'Modifier Désir';
  document.getElementById('input-titre-desir').value = d.titre;
  document.getElementById('input-description-desir').value = d.description;
  document.getElementById('select-categorie-desir').value = d.categorie;
  document.querySelector(`input[name="priorite"][value="${d.priorite}"]`)?.click();
  ouvrirModal('modal-desir');
};

window.supprimerDesir = function(id) {
  if (!confirm('Supprimer ce désir ?')) return;
  AppState.desirs = AppState.desirs.filter(d => d.id !== id);
  if (sauver('desirs')) { afficherDesirs(); majStatsDesirs(); notif('Désir supprimé'); }
};

window.toggleDesir = function(id) {
  const d = AppState.desirs.find(desir => desir.id === id);
  if (d) {
    d.realise = !d.realise;
    if (sauver('desirs')) { afficherDesirs(); majStatsDesirs(); }
  }
};

function majStatsDesirs() {
  document.getElementById('stat-total').textContent = AppState.desirs.length;
  document.getElementById('stat-realise').textContent = AppState.desirs.filter(d => d.realise).length;
  document.getElementById('stat-attente').textContent = AppState.desirs.filter(d => !d.realise).length;
}

// Playlist
function afficherPlaylist() {
  const container = document.getElementById('playlist');
  if (!container) return;
  container.innerHTML = PLAYLIST.map((c, i) => `
    <article class="carte-chanson">
      <div class="header-carte-chanson">
        <div class="numero-track"><span class="icone">🎵</span> Track #${i+1}</div>
      </div>
      <h3 class="titre-chanson"><span class="icone">🎤</span> ${c.titre}</h3>
      <div class="pensee-chanson">
        <span class="icone">💭</span>
        <p class="texte-pensee">${c.pensee}</p>
      </div>
    </article>
  `).join('');
}

// Galerie
window.changerOngletGalerie = function(onglet) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-contenu').forEach(c => c.classList.remove('active'));
  document.querySelector(`.tab-btn[data-tab="${onglet}"]`)?.classList.add('active');
  document.getElementById(`tab-${onglet}`)?.classList.add('active');
  AppState.ongletGalerieActif = onglet;
};

function ajouterPhotos(event, type) {
  const files = event.target.files;
  if (!files || files.length === 0) return;
  
  Array.from(files).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      AppState.itemEnEdition = {
        id: AppState.photoIdCounter++, dataURL: e.target.result, type,
        legende: '', dateSouvenir: new Date().toISOString().split('T')[0]
      };
      document.getElementById('preview-modal-photo').src = e.target.result;
      document.getElementById('input-legende-photo').value = '';
      document.getElementById('input-date-photo').value = new Date().toISOString().split('T')[0];
      ouvrirModal('modal-photo');
    };
    reader.readAsDataURL(file);
  });
  event.target.value = '';
}

function sauvegarderInfoPhoto() {
  if (!AppState.itemEnEdition) return;
  const legende = document.getElementById('input-legende-photo').value.trim();
  const dateSouvenir = document.getElementById('input-date-photo').value;
  if (!legende) return alert('Ajoutez une légende');
  
  const photo = { ...AppState.itemEnEdition, legende, dateSouvenir, dateAjout: new Date().toISOString() };
  
  if (photo.type === 'recto') AppState.photosRecto.unshift(photo);
  else AppState.photosVerso.unshift(photo);
  
  if (sauver('photos' + (photo.type === 'recto' ? 'Recto' : 'Verso'))) {
    afficherPhotos(photo.type);
    fermerModal('modal-photo');
    AppState.itemEnEdition = null;
    notif('💙 Photo ajoutée !');
  }
}

function afficherPhotos(type) {
  const grille = document.getElementById(`grille-${type}`);
  const vide = document.getElementById(`${type}-vide`);
  const photos = type === 'recto' ? AppState.photosRecto : AppState.photosVerso;
  
  if (photos.length === 0) {
    grille.innerHTML = '';
    vide.style.display = 'block';
    return;
  }
  
  vide.style.display = 'none';
  grille.innerHTML = photos.map(p => `
    <div class="carte-photo">
      <div class="conteneur-image" onclick="ouvrirLightbox(${p.id}, '${type}')">
        <img src="${p.dataURL}" alt="${p.legende}" class="image-photo">
        <div class="overlay-photo"><span class="icone-zoom">🔍</span></div>
      </div>
      <div class="info-photo">
        <p class="date-photo">${formatDateCourte(p.dateSouvenir)}</p>
        <p class="legende-photo">${p.legende}</p>
      </div>
      <div class="actions-photo">
        <button class="btn-mini" onclick="supprimerPhoto(${p.id}, '${type}')">🗑️</button>
      </div>
    </div>
  `).join('');
}

window.supprimerPhoto = function(id, type) {
  if (!confirm('Supprimer cette photo ?')) return;
  if (type === 'recto') AppState.photosRecto = AppState.photosRecto.filter(p => p.id !== id);
  else AppState.photosVerso = AppState.photosVerso.filter(p => p.id !== id);
  if (sauver('photos' + (type === 'recto' ? 'Recto' : 'Verso'))) {
    afficherPhotos(type);
    notif('Photo supprimée');
  }
};

window.ouvrirLightbox = function(id, type) {
  const photos = type === 'recto' ? AppState.photosRecto : AppState.photosVerso;
  const index = photos.findIndex(p => p.id === id);
  if (index === -1) return;
  AppState.photosLightbox = photos;
  AppState.indexLightbox = index;
  afficherPhotoLightbox();
  document.getElementById('lightbox').classList.add('active');
};

function fermerLightbox() {
  document.getElementById('lightbox').classList.remove('active');
}

function afficherPhotoLightbox() {
  const p = AppState.photosLightbox[AppState.indexLightbox];
  if (!p) return;
  document.getElementById('lightbox-image').src = p.dataURL;
  document.getElementById('lightbox-date').textContent = formatDateCourte(p.dateSouvenir);
  document.getElementById('lightbox-legende').textContent = p.legende;
}

function naviguerPhoto(dir) {
  AppState.indexLightbox += dir;
  if (AppState.indexLightbox < 0) AppState.indexLightbox = AppState.photosLightbox.length - 1;
  if (AppState.indexLightbox >= AppState.photosLightbox.length) AppState.indexLightbox = 0;
  afficherPhotoLightbox();
}

// Utils
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

function formatDateCourte(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function notif(texte) {
  const n = document.createElement('div');
  n.textContent = texte;
  Object.assign(n.style, {
    position: 'fixed', top: '20px', right: '20px', background: '#2874a6',
    color: 'white', padding: '15px 25px', borderRadius: '10px',
    boxShadow: '0 5px 20px rgba(0,0,0,0.3)', zIndex: '10000', animation: 'slideIn 0.3s'
  });
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 3000);
}

function afficherTout() {
  afficherMessages();
  afficherDessins();
  afficherDesirs();
  afficherPhotos('recto');
  afficherPhotos('verso');
  majStatsDesirs();
}

function demarrerAnimations() {
  const container = document.getElementById('particules-ocean');
  if (!container) return;
  setInterval(() => {
    if (container.children.length < 20) {
      const bulle = document.createElement('div');
      bulle.style.cssText = `
        position:absolute; bottom:-50px; left:${Math.random()*100}%;
        width:${5+Math.random()*15}px; height:${5+Math.random()*15}px;
        background:radial-gradient(circle at 30% 30%, rgba(93,173,226,0.6), rgba(174,214,241,0.3));
        border-radius:50%; animation:monterBulle ${5+Math.random()*5}s linear forwards;
        pointer-events:none;
      `;
      container.appendChild(bulle);
      bulle.addEventListener('animationend', () => bulle.remove());
    }
  }, 500);
  
  if (!document.getElementById('bulle-anim')) {
    const style = document.createElement('style');
    style.id = 'bulle-anim';
    style.textContent = `
      @keyframes monterBulle {
        0% { bottom:-50px; opacity:0; }
        10% { opacity:0.6; }
        90% { opacity:0.3; }
        100% { bottom:110%; opacity:0; }
      }
      @keyframes slideIn {
        from { transform:translateX(400px); opacity:0; }
        to { transform:translateX(0); opacity:1; }
      }
    `;
    document.head.appendChild(style);
  }
}

window.scrollToSection = function(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};
