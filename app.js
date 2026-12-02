const $ = id => document.getElementById(id);

const safeLoad = (key, fallback) => {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch (_) { return fallback; }
};
const safeSave = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
};

const aliases = {
  'bell pepper': 'capsicum', capsicum: 'capsicum', cilantro: 'coriander', coriander: 'coriander',
  yogurt: 'curd', curd: 'curd', 'gram flour': 'besan', besan: 'besan',
  'all-purpose flour': 'maida', 'all purpose flour': 'maida', maida: 'maida'
};

const state = {
  recipes: [],
  ingredients: safeLoad('pantrypal-ingredients', []),
  category: 'All',
  diet: safeLoad('pantrypal-diet', 'All'),
  time: 0,
  difficulty: 'All',
  sort: 'match',
  search: '',
  favorites: new Set(safeLoad('pantrypal-favorites', [])),
  favoritesOnly: false,
  matchMode: false
};

const normalize = value => {
  const clean = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return aliases[clean] || clean;
};
const pretty = value => String(value).split(' ').map(word => word ? word[0].toUpperCase() + word.slice(1) : '').join(' ');
const ingredientNames = recipe => recipe.ingredients.map(item => typeof item === 'string' ? item : item.name);

function getMatchingRecipe(recipe) {
  const available = new Set(state.ingredients.map(normalize));
  const matched = [];
  const missing = [];
  const required = ingredientNames(recipe);
  required.forEach(name => (available.has(normalize(name)) ? matched : missing).push(name));
  const score = required.length ? Math.round(matched.length / required.length * 100) : 0;
  return { score, matched, missing, matchedCount: matched.length };
}

function matchLabel(score) {
  if (score >= 100) return 'Perfect Match';
  if (score >= 80) return 'Excellent Match';
  if (score >= 60) return 'Good Match';
  if (score >= 40) return 'Partial Match';
  return 'Low Match';
}

function savePreferences() {
  safeSave('pantrypal-favorites', [...state.favorites]);
  safeSave('pantrypal-ingredients', state.ingredients);
  safeSave('pantrypal-diet', state.diet);
  $('favCount').textContent = state.favorites.size;
}

function addIngredient(raw) {
  const name = normalize(raw);
  if (!name) { $('ingredientInput').focus(); return; }
  if (state.ingredients.includes(name)) return;
  state.ingredients.push(name);
  $('ingredientInput').value = '';
  hideSuggestions();
  savePreferences();
  renderChips();
  renderWasteSection();
  if (state.matchMode) renderRecipes();
}

function removeIngredient(name) {
  state.ingredients = state.ingredients.filter(item => item !== name);
  savePreferences();
  renderChips();
  renderWasteSection();
  if (state.matchMode) renderRecipes();
}

function renderChips() {
  const holder = $('ingredientChips');
  holder.innerHTML = '';
  if (!state.ingredients.length) holder.innerHTML = '<span class="empty-hint">Your ingredients will appear here</span>';
  state.ingredients.forEach(name => {
    const chip = document.createElement('span');
    chip.className = 'ingredient-chip';
    chip.innerHTML = `<span>${pretty(name)}</span><button aria-label="Remove ${pretty(name)}">×</button>`;
    chip.querySelector('button').addEventListener('click', () => removeIngredient(name));
    holder.appendChild(chip);
  });
  $('ingredientCount').textContent = `${state.ingredients.length} ingredient${state.ingredients.length === 1 ? '' : 's'} selected`;
}

function hideSuggestions() { $('suggestions').classList.add('hidden'); }

function showSuggestions() {
  const term = normalize($('ingredientInput').value);
  const all = [...new Set(state.recipes.flatMap(ingredientNames))].map(normalize).sort();
  const choices = all.filter(name => !state.ingredients.includes(name) && (!term || name.includes(term))).slice(0, 7);
  const box = $('suggestions');
  box.innerHTML = '';
  if (!choices.length) { hideSuggestions(); return; }
  choices.forEach(name => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = pretty(name);
    button.addEventListener('click', () => addIngredient(name));
    box.appendChild(button);
  });
  box.classList.remove('hidden');
}

function filteredRecipes() {
  let list = state.recipes.map(recipe => ({ ...recipe, match: getMatchingRecipe(recipe) }));
  if (state.favoritesOnly) list = list.filter(recipe => state.favorites.has(String(recipe.id)));
  if (state.category !== 'All') list = list.filter(recipe => recipe.category === state.category);
  if (state.diet !== 'All') list = list.filter(recipe => recipe.diet === state.diet);
  if (state.time > 0) list = list.filter(recipe => recipe.totalTime <= state.time);
  if (state.difficulty !== 'All') list = list.filter(recipe => recipe.difficulty === state.difficulty);
  if (state.search) {
    list = list.filter(recipe => {
      const haystack = [recipe.name, recipe.category, recipe.description, ...ingredientNames(recipe), ...(recipe.tags || [])].join(' ').toLowerCase();
      return haystack.includes(state.search);
    });
  }
  if (state.matchMode && state.ingredients.length) list = list.filter(recipe => recipe.match.matchedCount > 0);
  if (state.sort === 'time') list.sort((a, b) => a.totalTime - b.totalTime);
  else if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
  else if (state.ingredients.length) list.sort((a, b) => b.match.score - a.match.score || b.match.matchedCount - a.match.matchedCount);
  return list;
}

function recipeImage(recipe) {
  return recipe.image || '';
}

function renderRecipes() {
  savePreferences();
  const list = filteredRecipes();
  const grid = $('recipeGrid');
  grid.innerHTML = '';
  $('noResults').classList.toggle('hidden', list.length !== 0);
  $('resultCount').textContent = `${list.length} recipe${list.length === 1 ? '' : 's'}`;
  $('resultsHeading').textContent = state.favoritesOnly ? 'Your favorite recipes' : state.matchMode && state.ingredients.length ? 'Recipes matched to your pantry' : 'Recipes to get you inspired';
  $('resultsSub').textContent = state.matchMode && state.ingredients.length ? 'Sorted by ingredient match, so the best fit appears first.' : 'Explore the collection or add ingredients for a real match.';

  list.forEach(recipe => {
    const card = document.createElement('article');
    card.className = 'recipe-card';
    card.tabIndex = 0;
    const match = recipe.match;
    const favorite = state.favorites.has(String(recipe.id));
    card.innerHTML = `
      <div class="card-visual">
        ${recipeImage(recipe) ? `<img src="${recipeImage(recipe)}" alt="${recipe.name}" />` : `<span class="card-emoji">${recipe.emoji || '🍽️'}</span>`}
        <span class="category-tag">${recipe.category}</span>
        <button class="favorite-btn ${favorite ? 'saved' : ''}" aria-label="${favorite ? 'Remove favorite' : 'Add favorite'}">${favorite ? '♥' : '♡'}</button>
      </div>
      <div class="card-body">
        <div class="card-title-row"><h3>${recipe.name}</h3>${state.ingredients.length ? `<span class="match-badge">${match.score}% · ${matchLabel(match.score)}</span>` : ''}</div>
        <div class="card-meta"><span>⏱ ${recipe.totalTime} min</span><span>◉ ${recipe.difficulty}</span><span>${recipe.diet === 'Vegetarian' ? '🌱' : '🍗'} ${recipe.diet}</span></div>
        ${state.ingredients.length ? `<p class="missing-line">${match.missing.length ? `Missing: ${match.missing.slice(0, 3).map(pretty).join(', ')}${match.missing.length > 3 ? ' +' + (match.missing.length - 3) : ''}` : 'Perfect pantry match — no missing ingredients.'}</p>` : `<p class="card-description">${recipe.description}</p>`}
        <div class="card-footer"><span class="match-bar"><i style="width:${state.ingredients.length ? match.score : 100}%"></i></span><button class="view-btn">View Recipe →</button></div>
      </div>`;
    card.querySelector('.favorite-btn').addEventListener('click', event => { event.stopPropagation(); toggleFavorite(recipe.id); });
    card.querySelector('.view-btn').addEventListener('click', () => openRecipe(recipe));
    card.addEventListener('keydown', event => { if (event.key === 'Enter') openRecipe(recipe); });
    grid.appendChild(card);
  });
}

function toggleFavorite(id) {
  id = String(id);
  state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id);
  savePreferences();
  renderRecipes();
}

function formatQuantity(quantity, servings, originalServings) {
  const scaled = quantity * servings / originalServings;
  const rounded = Math.round(scaled * 4) / 4;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/\.25$/, '¼').replace(/\.5$/, '½').replace(/\.75$/, '¾');
}

function openRecipe(recipe, servings = recipe.servings || 2) {
  const match = getMatchingRecipe(recipe);
  const ingredientsHtml = recipe.ingredients.map(item => {
    if (typeof item === 'string') return `<div class="modal-ingredient"><span>• ${pretty(item)}</span></div>`;
    const isMissing = state.ingredients.length > 0 && !state.ingredients.includes(normalize(item.name));
    return `<div class="modal-ingredient ${isMissing ? 'missing' : 'available'}"><span>${isMissing ? 'Missing' : '✓'} ${pretty(item.name)}</span><b>${formatQuantity(item.quantity, servings, recipe.servings || 2)} ${item.unit}</b></div>`;
  }).join('');

  $('modalContent').innerHTML = `
    <div class="modal-hero">${recipe.image ? `<img src="${recipe.image}" alt="${recipe.name}" />` : `<span>${recipe.emoji || '🍽️'}</span>`}</div>
    <div class="modal-info">
      <div class="modal-eyebrow">${recipe.category} · ${recipe.diet}</div>
      <h2 id="modalTitle">${recipe.name}</h2>
      <p class="modal-description">${recipe.description}</p>
      <div class="modal-stats"><div><span>Prep</span><b>${recipe.prepTime} min</b></div><div><span>Cook</span><b>${recipe.cookTime} min</b></div><div><span>Total</span><b>${recipe.totalTime} min</b></div><div><span>Difficulty</span><b>${recipe.difficulty}</b></div></div>
      ${state.ingredients.length ? `<div class="modal-match"><b>${match.score}% match</b><span>${matchLabel(match.score)}</span></div>` : ''}
      <div class="serving-row"><label>Servings</label><div><button data-servings="${servings - 1}" ${servings <= 1 ? 'disabled' : ''}>−</button><b id="servingCount">${servings}</b><button data-servings="${servings + 1}">+</button></div><input id="customServings" type="number" min="1" max="20" value="${servings}" aria-label="Custom servings"></div>
      <h3>Ingredients</h3><div class="modal-ingredient-list">${ingredientsHtml}</div>
      ${match.missing.length && state.ingredients.length ? `<p class="modal-note">You have ${match.matchedCount} of ${recipe.ingredients.length} ingredients. Missing: ${match.missing.map(pretty).join(', ')}.</p>` : ''}
      <div class="modal-actions"><button class="favorite-modal ${state.favorites.has(String(recipe.id)) ? 'saved' : ''}" id="modalFavorite">${state.favorites.has(String(recipe.id)) ? '♥ Saved' : '♡ Save recipe'}</button><button class="primary-btn" id="startCooking">Start Cooking →</button></div>
      <h3>Let's cook</h3><ol class="modal-steps">${recipe.instructions.map(step => `<li>${step}</li>`).join('')}</ol>
      <div class="cook-tip"><b>Cook's tip</b><p>${recipe.tips}</p></div>
    </div>`;

  $('recipeModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  $('modalFavorite').addEventListener('click', () => { toggleFavorite(recipe.id); openRecipe(recipe, servings); });
  $('startCooking').addEventListener('click', () => startCooking(recipe));
  document.querySelectorAll('[data-servings]').forEach(button => button.addEventListener('click', () => openRecipe(recipe, Number(button.dataset.servings))));
  $('customServings').addEventListener('change', event => openRecipe(recipe, Math.max(1, Math.min(20, Number(event.target.value) || 1))));
}

function closeModal() {
  $('recipeModal').classList.add('hidden');
  document.body.style.overflow = '';
}

function renderWasteSection() {
  if (!state.ingredients.length) { $('wasteSection').classList.add('hidden'); return; }
  const candidates = filteredRecipes().filter(recipe => recipe.match && recipe.match.matchedCount > 0).sort((a, b) => b.match.score - a.match.score);
  if (!candidates.length) { $('wasteSection').classList.add('hidden'); return; }
  const recipe = candidates[0];
  $('wasteSection').classList.remove('hidden');
  $('wasteTitle').textContent = `Try ${recipe.name}`;
  $('wasteText').textContent = `You already have ${recipe.match.matchedCount} of ${recipe.ingredients.length} ingredients${recipe.match.missing.length ? ` — only ${recipe.match.missing.map(pretty).join(', ')} are missing.` : ' — a perfect pantry match.'}`;
}

let cooking = { recipe: null, index: 0, completed: new Set() };

function startCooking(recipe) {
  closeModal();
  cooking = { recipe, index: 0, completed: new Set() };
  $('cookingRecipeName').textContent = recipe.name;
  $('cookingMode').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  renderCookingStep();
}

function renderCookingStep() {
  const { recipe, index, completed } = cooking;
  const total = recipe.instructions.length;
  $('cookingStepCounter').textContent = `Step ${index + 1} of ${total}`;
  $('cookStepKicker').textContent = `STEP ${index + 1} OF ${total}`;
  $('cookStepText').textContent = recipe.instructions[index];
  $('cookProgress').style.width = `${((index + 1) / total) * 100}%`;
  $('cookingStatus').textContent = `${completed.size} of ${total} complete`;
  $('previousStep').disabled = index === 0;
  $('nextStep').textContent = index === total - 1 ? 'Finish ✓' : 'Next Step →';
  $('completeStep').classList.toggle('done', completed.has(index));
  $('completeStep').textContent = completed.has(index) ? '✓ Step completed' : '✓ Mark step complete';
}

function resetFilters() {
  state.category = 'All';
  state.search = '';
  state.diet = 'All';
  state.time = 0;
  state.difficulty = 'All';
  state.sort = 'match';
  state.favoritesOnly = false;
  state.matchMode = false;
  $('recipeSearch').value = '';
  $('dietFilter').value = 'All';
  $('timeFilter').value = '0';
  $('difficultyFilter').value = 'All';
  $('sortFilter').value = 'match';
  document.querySelectorAll('.filter').forEach(button => button.classList.toggle('active', button.dataset.category === 'All'));
  renderRecipes();
}

fetch('./data/recipes.json')
  .then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
  .then(data => {
    state.recipes = data;
    $('recipeStat').textContent = `${data.length}+`;
    renderChips();
    renderWasteSection();
    renderRecipes();
  })
  .catch(error => {
    console.error(error);
    $('recipeGrid').innerHTML = '<div class="no-results"><h3>Couldn’t load recipes</h3><p>Please run PantryPal through a local web server.</p></div>';
  });

$('addIngredient').addEventListener('click', () => addIngredient($('ingredientInput').value));
$('ingredientInput').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); addIngredient($('ingredientInput').value); } });
$('ingredientInput').addEventListener('input', showSuggestions);
$('ingredientInput').addEventListener('focus', showSuggestions);
document.addEventListener('click', event => { if (!event.target.closest('.ingredient-entry')) hideSuggestions(); });
$('clearIngredients').addEventListener('click', () => { state.ingredients = []; state.matchMode = false; savePreferences(); renderChips(); renderWasteSection(); renderRecipes(); });
$('findRecipes').addEventListener('click', () => { state.matchMode = true; state.favoritesOnly = false; renderWasteSection(); renderRecipes(); $('recipeResults').scrollIntoView({ behavior: 'smooth' }); });
$('heroFind').addEventListener('click', () => $('discover').scrollIntoView({ behavior: 'smooth' }));
$('heroExplore').addEventListener('click', () => $('recipeResults').scrollIntoView({ behavior: 'smooth' }));
$('showFavorites').addEventListener('click', () => { state.favoritesOnly = !state.favoritesOnly; state.matchMode = false; renderRecipes(); $('recipeResults').scrollIntoView({ behavior: 'smooth' }); });
$('footerFavorites').addEventListener('click', () => { state.favoritesOnly = true; state.matchMode = false; renderRecipes(); $('recipeResults').scrollIntoView({ behavior: 'smooth' }); });
$('categoryFilters').addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  state.category = button.dataset.category;
  document.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item === button));
  renderRecipes();
});
$('recipeSearch').addEventListener('input', event => { state.search = normalize(event.target.value); renderRecipes(); });
$('dietFilter').value = state.diet;
$('dietFilter').addEventListener('change', event => { state.diet = event.target.value; savePreferences(); renderRecipes(); });
$('timeFilter').addEventListener('change', event => { state.time = Number(event.target.value); renderRecipes(); });
$('difficultyFilter').addEventListener('change', event => { state.difficulty = event.target.value; renderRecipes(); });
$('sortFilter').addEventListener('change', event => { state.sort = event.target.value; renderRecipes(); });
$('randomRecipe').addEventListener('click', () => {
  const list = filteredRecipes();
  if (!list.length) { alert('No recipes match the current filters.'); return; }
  openRecipe(list[Math.floor(Math.random() * list.length)]);
});
$('resetFilters').addEventListener('click', resetFilters);
$('closeModal').addEventListener('click', closeModal);
$('modalBackdrop').addEventListener('click', closeModal);
document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeModal(); } });
$('menuButton').addEventListener('click', () => {
  const open = $('mainNav').classList.toggle('open');
  $('menuButton').setAttribute('aria-expanded', String(open));
});
$('exitCooking').addEventListener('click', () => { $('cookingMode').classList.add('hidden'); document.body.style.overflow = ''; });
$('previousStep').addEventListener('click', () => { if (cooking.index > 0) { cooking.index--; renderCookingStep(); } });
$('nextStep').addEventListener('click', () => {
  if (cooking.index < cooking.recipe.instructions.length - 1) { cooking.index++; renderCookingStep(); }
  else { $('cookingMode').classList.add('hidden'); document.body.style.overflow = ''; openRecipe(cooking.recipe); }
});
$('completeStep').addEventListener('click', () => {
  cooking.completed.has(cooking.index) ? cooking.completed.delete(cooking.index) : cooking.completed.add(cooking.index);
  renderCookingStep();
});
