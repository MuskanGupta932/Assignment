const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');

const MODELS_DIR = path.join(__dirname, 'models');
const app = express();
app.use(cors());
app.use(bodyParser.json());

// In-memory store
const dataStore = {}; // { modelName: [{id, ...}, ...] }

// -----------------------------------------------------------
// Load model definition files safely
// -----------------------------------------------------------
function loadModelFiles() {
  if (!fs.existsSync(MODELS_DIR)) fs.mkdirSync(MODELS_DIR, { recursive: true });

  const files = fs
    .readdirSync(MODELS_DIR)
    .filter(f => f.endsWith('.json') && !f.endsWith('.data.json'));

  const models = [];
  files.forEach(f => {
    try {
      const json = JSON.parse(fs.readFileSync(path.join(MODELS_DIR, f), 'utf8'));
      if (json && json.name) models.push(json);
      else console.warn(` Skipped invalid model file: ${f}`);
    } catch (e) {
      console.warn(` Error reading model file ${f}:`, e.message);
    }
  });
  return models;
}

// -----------------------------------------------------------
// RBAC Permission Middleware
// -----------------------------------------------------------
function checkPermission(model, action) {
  return (req, res, next) => {
    const role = req.header('x-role') || 'Viewer';
    const perms = (model.rbac && model.rbac[role]) || [];

    if (perms.includes('all') || perms.includes(action)) {
      // ownership check
      if ((action === 'update' || action === 'delete') && model.ownerField) {
        const ownerIdHeader = req.header('x-userid');
        if (!ownerIdHeader)
          return res.status(401).json({ error: 'Missing x-userid header for ownership check' });

        const id = req.params.id;
        const list = dataStore[model.name] || [];
        const item = list.find(it => String(it.id) === String(id));

        if (item) {
          if (String(item[model.ownerField]) === String(ownerIdHeader) || role === 'Admin') return next();
          else return res.status(403).json({ error: 'Not owner' });
        } else {
          return res.status(404).json({ error: 'Not found' });
        }
      } else return next();
    } else {
      return res.status(403).json({ error: 'Access denied for role: ' + role });
    }
  };
}

// -----------------------------------------------------------
// Dynamic CRUD route generator
// -----------------------------------------------------------
function registerDynamicRoutes(app) {
  const models = loadModelFiles();
  const apiRouter = express.Router();

  models.forEach(model => {
    const base = '/api/' + model.name.toLowerCase() + 's';

    if (!dataStore[model.name]) dataStore[model.name] = [];

    // CREATE
    apiRouter.post(base, checkPermission(model, 'create'), (req, res) => {
      const body = req.body;
      const id = Date.now() + Math.floor(Math.random() * 1000);
      const record = Object.assign({ id }, body);
      dataStore[model.name].push(record);
      fs.writeFileSync(
        path.join(MODELS_DIR, model.name + '.data.json'),
        JSON.stringify(dataStore[model.name], null, 2)
      );
      res.json(record);
    });

    // READ all
    apiRouter.get(base, checkPermission(model, 'read'), (req, res) => {
      res.json(dataStore[model.name] || []);
    });

    // READ one
    apiRouter.get(base + '/:id', checkPermission(model, 'read'), (req, res) => {
      const item = (dataStore[model.name] || []).find(it => String(it.id) === String(req.params.id));
      if (!item) return res.status(404).json({ error: 'Not found' });
      res.json(item);
    });

    // UPDATE
    apiRouter.put(base + '/:id', checkPermission(model, 'update'), (req, res) => {
      const list = dataStore[model.name] || [];
      const idx = list.findIndex(it => String(it.id) === String(req.params.id));
      if (idx === -1) return res.status(404).json({ error: 'Not found' });
      list[idx] = Object.assign({}, list[idx], req.body);
      fs.writeFileSync(
        path.join(MODELS_DIR, model.name + '.data.json'),
        JSON.stringify(list, null, 2)
      );
      res.json(list[idx]);
    });

    // DELETE
    apiRouter.delete(base + '/:id', checkPermission(model, 'delete'), (req, res) => {
      let list = dataStore[model.name] || [];
      const idx = list.findIndex(it => String(it.id) === String(req.params.id));
      if (idx === -1) return res.status(404).json({ error: 'Not found' });
      const removed = list.splice(idx, 1)[0];
      fs.writeFileSync(
        path.join(MODELS_DIR, model.name + '.data.json'),
        JSON.stringify(list, null, 2)
      );
      res.json(removed);
    });
  });

  app.use('/', apiRouter);
}

// -----------------------------------------------------------
// Model publishing and listing endpoints
// -----------------------------------------------------------
app.post('/api/publishModel', (req, res) => {
  const model = req.body;
  if (!model || !model.name) return res.status(400).json({ error: 'model.name required' });

  const file = path.join(MODELS_DIR, model.name + '.json');
  fs.writeFileSync(file, JSON.stringify(model, null, 2), 'utf8');

  const dataFile = path.join(MODELS_DIR, model.name + '.data.json');
  if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, JSON.stringify([], null, 2), 'utf8');

  registerDynamicRoutes(app);
  res.json({ ok: true, model });
});

app.get('/api/models', (req, res) => {
  const models = loadModelFiles();
  res.json(models);
});

app.get('/models/:name', (req, res) => {
  const file = path.join(MODELS_DIR, req.params.name);
  if (fs.existsSync(file)) return res.sendFile(file);
  res.status(404).json({ error: 'not found' });
});

// -----------------------------------------------------------
// Load existing data
// -----------------------------------------------------------
function loadDataStore() {
  if (!fs.existsSync(MODELS_DIR)) return;
  const files = fs.readdirSync(MODELS_DIR).filter(f => f.endsWith('.data.json'));
  files.forEach(f => {
    try {
      const mname = f.replace('.data.json', '');
      dataStore[mname] = JSON.parse(fs.readFileSync(path.join(MODELS_DIR, f), 'utf8'));
    } catch (e) {
      console.error(' Error loading data file', f, e.message);
    }
  });
}

// -----------------------------------------------------------
// Startup
// -----------------------------------------------------------
loadDataStore();
registerDynamicRoutes(app);

app.get('/', (req, res) => res.send(' SDE CRUD + RBAC backend running'));

const PORT = process.env.PORT || 5005;
app.listen(PORT, () => console.log(' Server running on port', PORT));
