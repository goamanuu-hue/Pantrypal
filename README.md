# PantryPal — Smart Recipe & Ingredient Finder

PantryPal is a responsive, client-side recipe finder that matches available kitchen ingredients with 54 complete Indian and international recipes. It prioritizes real ingredient matches, reduces food waste, and provides a distraction-free cooking experience.

## Features

- 54 complete recipes stored in a JSON database
- Autocomplete pantry ingredient suggestions
- Removable ingredient chips and duplicate prevention
- Real match percentages, missing ingredients, and match rankings
- Common ingredient aliases such as yogurt/curd and capsicum/bell pepper
- Category, diet, time, difficulty, and search filters
- Fastest, alphabetical, and best-match sorting
- Persistent favorites and last selected ingredients
- Dedicated favorites view
- "Use it before you lose it" recommendations
- Recipe details with quantities, times, calories, tips, and instructions
- Adjustable 1–20 serving quantities
- Step-by-step cooking mode
- Responsive desktop, tablet, and mobile layouts
- Emoji and image fallbacks

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- JSON
- Browser LocalStorage

No API keys, accounts, frameworks, or backend are required.

## Run locally

Because the app loads JSON with `fetch`, serve it from a local web server.

```bash
cd smart-recipe-finder
python -m http.server 8000
```

Open:

http://localhost:8000

The app can also be opened with the VS Code Live Server extension.

## Ingredient matching

For each recipe:

```text
Match % = available required ingredients / total required ingredients × 100
```

The app identifies matched and missing ingredients, applies aliases, is case-insensitive, and sorts matching recipes from highest to lowest percentage.

## Project structure

```text
PantryPal/
├── index.html
├── style.css
├── app.js
├── README.md
├── LICENSE
├── .gitignore
├── data/
│   └── recipes.json
└── assets/
```

## Add or edit recipes

Edit `data/recipes.json`. Each recipe should include an ID, name, category, description, diet, ingredients with quantities and units, preparation/cooking/total times, difficulty, servings, calories, instructions, tips, tags, and an optional image and emoji.

## Future improvements

- Real recipe photography
- Shopping-list export
- Ingredient substitution suggestions
- Nutrition tracking
- Weekly meal planning

## License

MIT — see `LICENSE`.
