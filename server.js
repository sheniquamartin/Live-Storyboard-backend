import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Middleware
app.use(express.json());
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  next();
});

// Serve static files
app.use(express.static("public"));

// In-memory storage
let worlds = [];
let stories = [];
let scenes = [];
let worldIdCounter = 1;
let storyIdCounter = 1;
let sceneIdCounter = 1;

// Routes

// Home
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Worlds endpoints
app.post("/worlds", (req, res) => {
  const { genre, description } = req.body;
  if (!genre || !description) {
    return res.status(400).json({ error: "genre and description are required" });
  }
  const world = {
    id: worldIdCounter++,
    genre,
    description,
    createdAt: new Date().toISOString()
  };
  worlds.push(world);
  res.status(201).json(world);
});

app.get("/worlds", (req, res) => {
  res.json(worlds);
});

// Stories endpoints
app.post("/stories", (req, res) => {
  const { worldId, title, scene, description } = req.body;
  if (!worldId || !title) {
    return res.status(400).json({ error: "worldId and title are required" });
  }
  const world = worlds.find(w => w.id === Number(worldId));
  if (!world) {
    return res.status(404).json({ error: "World not found" });
  }
  const story = {
    id: storyIdCounter++,
    worldId: Number(worldId),
    title,
    scene: scene || "",
    description: description || "",
    createdAt: new Date().toISOString()
  };
  stories.push(story);
  res.status(201).json(story);
});

app.get("/stories", (req, res) => {
  const { worldId } = req.query;
  if (worldId) {
    const filtered = stories.filter(s => s.worldId === Number(worldId));
    return res.json(filtered);
  }
  res.json(stories);
});

// Scenes endpoints
app.post("/scenes", (req, res) => {
  const { storyId, title, description, content, nextSceneIds } = req.body;
  if (!storyId || !title) {
    return res.status(400).json({ error: "storyId and title are required" });
  }
  const story = stories.find(s => s.id === Number(storyId));
  if (!story) {
    return res.status(404).json({ error: "Story not found" });
  }
  const scene = {
    id: sceneIdCounter++,
    storyId: Number(storyId),
    title,
    description: description || "",
    content: content || "",
    nextSceneIds: Array.isArray(nextSceneIds) ? nextSceneIds.map(Number) : [],
    sequenceNumber: scenes.filter(s => s.storyId === Number(storyId)).length + 1,
    createdAt: new Date().toISOString()
  };
  scenes.push(scene);
  res.status(201).json(scene);
});

// Update scene endpoint (to add branching)
app.put("/scenes/:sceneId", (req, res) => {
  const { nextSceneIds } = req.body;
  const sceneId = Number(req.params.sceneId);
  const scene = scenes.find(s => s.id === sceneId);
  
  if (!scene) {
    return res.status(404).json({ error: "Scene not found" });
  }
  
  if (Array.isArray(nextSceneIds)) {
    scene.nextSceneIds = nextSceneIds.map(Number);
  }
  
  res.json(scene);
});

app.get("/scenes", (req, res) => {
  const { storyId } = req.query;
  if (storyId) {
    const filtered = scenes
      .filter(s => s.storyId === Number(storyId))
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    return res.json(filtered);
  }
  res.json(scenes);
});

// Interactive scene endpoint
app.post("/interact", (req, res) => {
  const { sceneId, input } = req.body;
  if (!sceneId || !input) {
    return res.status(400).json({ error: "sceneId and input are required" });
  }
  const scene = scenes.find(s => s.id === Number(sceneId));
  if (!scene) {
    return res.status(404).json({ error: "Scene not found" });
  }
  
  // Placeholder AI response
  const aiResponses = [
    `In response to your input: "${input}" - The scene unfolds with unexpected consequences.`,
    `Your action in "${scene.title}" triggers: "${input}" - This changes the narrative direction.`,
    `Scene "${scene.title}" reacts: "${input}" - A new possibility emerges.`,
    `The scene responds to your input: "${input}" - This moment becomes pivotal.`,
    `Within "${scene.title}": "${input}" - The story takes an intriguing turn.`
  ];
  
  const randomResponse = aiResponses[Math.floor(Math.random() * aiResponses.length)];
  
  const interaction = {
    sceneId: Number(sceneId),
    sceneName: scene.title,
    input,
    response: randomResponse,
    timestamp: new Date().toISOString()
  };
  
  res.status(201).json(interaction);
});

app.listen(PORT, () => {
  console.log(`Live Storyboard backend running on port ${PORT}`);
});

