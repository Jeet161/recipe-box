import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { initDB, getAllSaved, insertRecipe, deleteRecipe } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* ============ Database (Postgres via Neon, using the pg package) ============
   Every recipe the user explicitly "saves" ends up as a row in the `recipes`
   table on Neon. This persists across restarts and deployments, unlike a
   local JSON file. See db.js for the actual queries. */

/* ============ Built-in starter recipes (not stored in the DB, always available) ============ */
const defaultRecipes = [
  {
    id: 'd1', category: 'breakfast', name: 'Masala Omelette',
    time: '10 min · Serves 1',
    desc: 'A quick spiced egg omelette with onion, tomato and green chilli.',
    ingredients: [
      ['2', 'Eggs'], ['1/4 cup', 'Onion, chopped'], ['1/4 cup', 'Tomato, chopped'],
      ['1', 'Green chilli, chopped'], ['2 tbsp', 'Coriander leaves'], ['1/4 tsp', 'Turmeric powder'],
      ['To taste', 'Salt & pepper'], ['1 tbsp', 'Oil or butter']
    ],
    steps: [
      'Crack the eggs into a bowl and whisk well.',
      'Add onion, tomato, chilli, coriander, turmeric, salt and pepper. Mix.',
      'Heat oil in a pan on medium flame.',
      'Pour the mixture in and spread evenly.',
      'Cook for 2 minutes, flip carefully, and cook the other side until golden.',
      'Serve hot with toast.'
    ]
  },
  {
    id: 'd2', category: 'breakfast', name: 'Vegetable Poha',
    time: '15 min · Serves 2',
    desc: 'Flattened rice tossed with mustard seeds, peanuts and vegetables.',
    ingredients: [
      ['2 cups', 'Poha (flattened rice)'], ['1', 'Onion, sliced'], ['1', 'Potato, diced'],
      ['2 tbsp', 'Peanuts'], ['1 tsp', 'Mustard seeds'], ['1 sprig', 'Curry leaves'],
      ['1/4 tsp', 'Turmeric powder'], ['To taste', 'Salt'], ['1', 'Lemon']
    ],
    steps: [
      'Rinse the poha in water for a few seconds and drain. Set aside to soften.',
      'Heat oil, add mustard seeds and let them splutter.',
      'Add curry leaves, peanuts and onion. Sauté until onion softens.',
      'Add diced potato and cook until tender, stirring occasionally.',
      'Add turmeric and salt, then fold in the softened poha gently.',
      'Cook for 2–3 minutes, squeeze lemon on top, and serve warm.'
    ]
  },
  {
    id: 'd3', category: 'breakfast', name: 'Banana Pancakes',
    time: '20 min · Serves 2',
    desc: 'Fluffy pancakes sweetened naturally with ripe banana.',
    ingredients: [
      ['1', 'Ripe banana, mashed'], ['1 cup', 'Flour'], ['1', 'Egg'],
      ['3/4 cup', 'Milk'], ['1 tsp', 'Baking powder'], ['1 tbsp', 'Sugar'],
      ['1 tbsp', 'Butter, melted']
    ],
    steps: [
      'Mash the banana in a large bowl until smooth.',
      'Whisk in the egg, milk and melted butter.',
      'In a separate bowl, mix flour, baking powder and sugar.',
      'Fold the dry ingredients into the wet mixture until just combined.',
      'Pour small rounds of batter onto a hot, lightly greased pan.',
      'Cook until bubbles form, flip, and cook until golden. Serve with honey.'
    ]
  },
  {
    id: 'd4', category: 'lunch', name: 'Dal Tadka with Rice',
    time: '35 min · Serves 3',
    desc: 'Yellow lentils simmered and finished with a hot ghee tempering.',
    ingredients: [
      ['1 cup', 'Toor dal (yellow lentils)'], ['1', 'Onion, chopped'], ['1', 'Tomato, chopped'],
      ['3', 'Garlic cloves'], ['1 tsp', 'Cumin seeds'], ['2', 'Dried red chillies'],
      ['1/4 tsp', 'Turmeric powder'], ['2 tbsp', 'Ghee'], ['To taste', 'Salt']
    ],
    steps: [
      'Wash the dal and pressure-cook with turmeric, salt and 3 cups water until soft.',
      'Mash the cooked dal lightly and keep on low heat.',
      'In a separate pan, heat ghee and add cumin seeds, garlic and dried chillies.',
      'Add onion and sauté until golden, then add tomato and cook until soft.',
      'Pour this tempering over the simmering dal and mix well.',
      'Simmer for 5 minutes and serve hot with steamed rice.'
    ]
  },
  {
    id: 'd5', category: 'lunch', name: 'Paneer Butter Masala',
    time: '30 min · Serves 3',
    desc: 'Paneer cubes in a rich, buttery tomato gravy.',
    ingredients: [
      ['200 g', 'Paneer, cubed'], ['3', 'Tomatoes'], ['1', 'Onion'], ['10', 'Cashews'],
      ['1 tbsp', 'Ginger-garlic paste'], ['2 tbsp', 'Butter'], ['2 tbsp', 'Fresh cream'],
      ['1 tsp', 'Kashmiri chilli powder'], ['To taste', 'Salt']
    ],
    steps: [
      'Boil tomatoes, onion and cashews together until soft, then blend into a smooth paste.',
      'Heat butter in a pan and add ginger-garlic paste, sautéing briefly.',
      'Pour in the blended paste and cook until it thickens and the oil separates.',
      'Add chilli powder and salt, and simmer for 5 minutes.',
      'Add paneer cubes and simmer for another 4–5 minutes.',
      'Stir in fresh cream and serve hot with naan or rice.'
    ]
  },
  {
    id: 'd6', category: 'lunch', name: 'Vegetable Pulao',
    time: '30 min · Serves 3',
    desc: 'Fragrant rice cooked with mixed vegetables and whole spices.',
    ingredients: [
      ['1.5 cups', 'Basmati rice'], ['1 cup', 'Mixed vegetables (peas, carrot, beans)'],
      ['1', 'Onion, sliced'], ['1', 'Bay leaf'], ['4', 'Cloves'], ['2', 'Green cardamom'],
      ['1', 'Cinnamon stick'], ['2 tbsp', 'Ghee'], ['To taste', 'Salt']
    ],
    steps: [
      'Wash the rice and soak for 20 minutes, then drain.',
      'Heat ghee in a pot and add bay leaf, cloves, cardamom and cinnamon.',
      'Add sliced onion and sauté until translucent.',
      'Add the mixed vegetables and sauté for 2–3 minutes.',
      'Add the drained rice, salt, and 2.5 cups water. Stir gently.',
      'Cover and cook on low heat for 15 minutes, then fluff and serve.'
    ]
  },
  {
    id: 'd7', category: 'snacks', name: 'Aloo Tikki',
    time: '25 min · Serves 4',
    desc: 'Crisp shallow-fried potato patties spiced with herbs.',
    ingredients: [
      ['3', 'Potatoes, boiled & mashed'], ['2 tbsp', 'Cornflour'], ['1', 'Green chilli, chopped'],
      ['2 tbsp', 'Coriander leaves'], ['1/2 tsp', 'Garam masala'], ['To taste', 'Salt'],
      ['As needed', 'Oil for shallow frying']
    ],
    steps: [
      'Mix mashed potato with cornflour, chilli, coriander, garam masala and salt.',
      'Shape the mixture into small round patties.',
      'Heat oil in a flat pan over medium heat.',
      'Place the patties in the pan without overcrowding.',
      'Fry until golden and crisp on one side, then flip and repeat.',
      'Serve hot with mint or tamarind chutney.'
    ]
  },
  {
    id: 'd8', category: 'snacks', name: 'Fruit Chaat',
    time: '10 min · Serves 2',
    desc: 'A refreshing mix of seasonal fruits with a tangy spiced dressing.',
    ingredients: [
      ['1', 'Apple, diced'], ['1', 'Banana, sliced'], ['1 cup', 'Pomegranate seeds'],
      ['1', 'Orange, segmented'], ['1/2 tsp', 'Chaat masala'], ['1', 'Lemon, juiced'],
      ['A pinch', 'Black salt']
    ],
    steps: [
      'Chop all the fruits into bite-sized pieces and place in a large bowl.',
      'Sprinkle chaat masala and black salt over the fruits.',
      'Squeeze fresh lemon juice on top.',
      "Toss everything gently so the fruits don't mash.",
      'Chill for 10 minutes before serving for the best flavour.'
    ]
  },
  {
    id: 'd9', category: 'snacks', name: 'Peanut Chikki',
    time: '20 min · Makes 12 pieces',
    desc: 'A crunchy jaggery-peanut brittle, ready in minutes.',
    ingredients: [
      ['1 cup', 'Roasted peanuts, crushed'], ['1 cup', 'Jaggery, grated'],
      ['1 tsp', 'Ghee'], ['A pinch', 'Cardamom powder']
    ],
    steps: [
      'Grease a flat plate or tray with a little ghee and set aside.',
      'Melt the jaggery in a heavy pan on low heat, stirring constantly.',
      'Once it turns into a thick syrup, add the crushed peanuts and cardamom powder.',
      'Mix quickly and evenly on low heat for about a minute.',
      'Pour the mixture onto the greased tray and flatten with a spatula.',
      'Let it cool for 10 minutes, then break or cut into pieces.'
    ]
  }
];

const CATEGORIES = ['breakfast', 'lunch', 'snacks'];

async function allRecipesFlat() {
  const saved = await getAllSaved();
  return [...defaultRecipes, ...saved];
}

async function groupedByCategory() {
  const grouped = { breakfast: [], lunch: [], snacks: [] };
  for (const r of await allRecipesFlat()) {
    if (grouped[r.category]) grouped[r.category].push(r);
  }
  return grouped;
}

/* ============ Routes ============ */

// All recipes, grouped by category (defaults + everything saved in the DB)
app.get('/api/recipes', async (req, res) => {
  try {
    res.json(await groupedByCategory());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Live search-as-you-type suggestions
app.get('/api/suggest', async (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim();
  if (!q) return res.json([]);
  try {
    const matches = (await allRecipesFlat())
      .filter(r => r.name.toLowerCase().includes(q))
      .slice(0, 6)
      .map(r => ({ id: r.id, name: r.name, category: r.category }));
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// The AI asking agent — proxies to Groq using the server-side key. Does NOT save anything.
app.post('/api/ask', async (req, res) => {
  const query = String(req.body?.query || '').trim();
  if (!query) return res.status(400).json({ error: 'A query is required.' });

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server is missing GROQ_API_KEY. Add it to your .env file and restart the server.' });
  }

  const systemPrompt =
    'You are a recipe-writing assistant for a home cookbook app. ' +
    'Given the user message (a dish name, or a description of ingredients they have), respond with ONE JSON object only — ' +
    'no markdown, no code fences, no explanation before or after it. Schema:\n' +
    '{"name": "Dish Name", "category": "breakfast" | "lunch" | "snacks", ' +
    '"time": "e.g. 20 min · Serves 2", "desc": "one short sentence", ' +
    '"ingredients": [["quantity","ingredient name"], ...], "steps": ["step 1", "step 2", ...]}\n' +
    'Pick whichever category fits best. Keep ingredients realistic and steps concise (5-7 steps). ' +
    'If the user describes ingredients they have rather than naming a dish, invent a suitable dish using mainly those ingredients.';

  try {
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.6,
        max_tokens: 900,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query }
        ]
      })
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return res.status(502).json({ error: `Groq error (${groqRes.status}): ${errText.slice(0, 300)}` });
    }

    const data = await groqRes.json();
    const raw = data.choices?.[0]?.message?.content || '';
    const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('The model did not return JSON.');

    const recipe = JSON.parse(cleaned.slice(start, end + 1));
    if (!recipe.name || !recipe.ingredients || !recipe.steps) {
      throw new Error('The AI response was missing required recipe fields.');
    }
    if (!CATEGORIES.includes(recipe.category)) recipe.category = 'lunch';

    res.json({ recipe });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save a recipe the user approved — this is the only place that writes to the database.
app.post('/api/recipes', async (req, res) => {
  const r = req.body?.recipe;
  if (!r || !r.name || !Array.isArray(r.ingredients) || !Array.isArray(r.steps)) {
    return res.status(400).json({ error: 'Invalid recipe payload.' });
  }
  const record = {
    id: randomUUID(),
    category: CATEGORIES.includes(r.category) ? r.category : 'lunch',
    name: r.name,
    time: r.time || '',
    desc: r.desc || '',
    ingredients: r.ingredients,
    steps: r.steps,
    isCustom: true
  };
  try {
    await insertRecipe(record);
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a saved (non-default) recipe from the database
app.delete('/api/recipes/:id', async (req, res) => {
  try {
    const ok = await deleteRecipe(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Not found.' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;

initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Recipe Box server running at http://localhost:${PORT}`);
      if (!process.env.GROQ_API_KEY) {
        console.log('⚠️  No GROQ_API_KEY found in .env — the AI Chef will not work until you add one.');
      }
    });
  })
  .catch(err => {
    console.error('❌ Failed to connect to the database:', err.message);
    process.exit(1);
  });