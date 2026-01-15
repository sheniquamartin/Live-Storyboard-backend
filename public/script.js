console.log('script.js loaded successfully');

// API base URL
const API_BASE = window.location.origin;

// Centralized state management
const appState = {
  currentView: "worlds",
  currentWorld: null,
  currentStory: null,
  currentScenes: [],
  uploadedScript: null,
  uploadedScenes: []
};

document.addEventListener('DOMContentLoaded', function() {
  console.log('DOMContentLoaded fired - initializing app');
  console.log('DOM elements check:');
  console.log('- content element:', document.getElementById('content') ? 'EXISTS' : 'MISSING');
  console.log('- breadcrumb element:', document.getElementById('breadcrumbText') ? 'EXISTS' : 'MISSING');
  console.log('- fileInput element:', document.getElementById('fileInput') ? 'EXISTS' : 'MISSING');
  loadWorlds();
  console.log('Initial page load complete');
});

// Upload workflow functions
function showUploadInterface() {
  appState.currentView = "upload";
  updateBreadcrumb();

  const uploadInterface = `
    <div class="upload-section">
      <h2>📄 Upload Script Draft</h2>
      <p style="color: rgba(255,255,255,0.8); margin-bottom: 20px; text-align: center;">
        Upload a screenplay or script draft to automatically generate an interactive storyboard
      </p>
      <div class="upload-area" id="uploadArea">
        <div class="upload-icon">📄</div>
        <div class="upload-text">Drag & drop your script file here</div>
        <div class="upload-hint">Supports .txt files • PDF support coming soon</div>
        <div style="margin-top: 15px; font-size: 0.9em; color: #999;">
          Script will be parsed into scenes automatically
        </div>
      </div>
      <div class="upload-actions">
        <button onclick="document.getElementById('fileInput').click()">Choose File</button>
        <button class="secondary" onclick="loadWorlds()">Cancel</button>
      </div>
    </div>
  `;

  document.getElementById("content").innerHTML = uploadInterface;
  setupFileUpload();
}

function setupFileUpload() {
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');

  // Click to select file
  uploadArea.addEventListener('click', () => fileInput.click());

  // Drag and drop functionality
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  });

  // File input change
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileUpload(e.target.files[0]);
    }
  });
}

function handleFileUpload(file) {
  if (!file.name.toLowerCase().endsWith('.txt')) {
    showError("Please upload a .txt file. PDF support coming soon!");
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const content = e.target.result;
    appState.uploadedScript = content;
    parseScriptIntoScenes(content);
  };
  reader.readAsText(file);
}

function parseScriptIntoScenes(scriptText) {
  // Enhanced scene parsing - handles various script formats
  const sceneMarkers = [
    /\bINT\.?\s+[A-Z\s]+\s*-?\s*DAY|NIGHT\b/gi,
    /\bEXT\.?\s+[A-Z\s]+\s*-?\s*DAY|NIGHT\b/gi,
    /\bSCENE\s+\d+\b/gi,
    /\bFADE\s+IN\b/gi,
    /\bCUT\s+TO\b/gi,
    /\bDISSOLVE\s+TO\b/gi,
    /\bTRANSITION\b/gi
  ];

  let scenes = [];
  let currentScene = null;
  let sceneId = 1;

  // Split by double line breaks to get paragraphs
  const paragraphs = scriptText.split(/\n\s*\n/).filter(p => p.trim());

  paragraphs.forEach((paragraph, index) => {
    const trimmed = paragraph.trim();

    // Check if this paragraph starts a new scene
    const isSceneStart = sceneMarkers.some(marker => marker.test(trimmed));

    if (isSceneStart || !currentScene) {
      // Save previous scene if it exists
      if (currentScene) {
        scenes.push(currentScene);
      }

      // Start new scene
      const title = trimmed.length > 60 ? trimmed.substring(0, 60) + "..." : trimmed;
      currentScene = {
        id: sceneId++,
        title: title,
        content: trimmed,
        description: trimmed,
        sequenceNumber: scenes.length + 1,
        nextSceneIds: []
      };
    } else if (currentScene) {
      // Add to current scene content
      currentScene.content += "\n\n" + trimmed;
      currentScene.description += "\n\n" + trimmed;
    }
  });

  // Add the last scene
  if (currentScene) {
    scenes.push(currentScene);
  }

  // If no scenes were found, create one big scene
  if (scenes.length === 0) {
    scenes.push({
      id: 1,
      title: "Script Content",
      content: scriptText,
      description: scriptText.length > 200 ? scriptText.substring(0, 200) + "..." : scriptText,
      sequenceNumber: 1,
      nextSceneIds: []
    });
  }

  // Link scenes sequentially for now
  scenes.forEach((scene, index) => {
    if (index < scenes.length - 1) {
      scene.nextSceneIds = [scenes[index + 1].id];
    }
  });

  appState.uploadedScenes = scenes;
  displayUploadedScenes(scenes);
}

function displayUploadedScenes(scenes) {
  if (scenes.length === 0) {
    showEmptyState("❌ No scenes found in the uploaded script. Please check the format.");
    return;
  }

  const sceneCards = scenes.map(scene => {
    const nextScenes = scene.nextSceneIds && scene.nextSceneIds.length > 0
      ? `<div class="scene-branches">↳ Leads to ${scene.nextSceneIds.length} branch(es)</div>`
      : '';

    return `
      <div class="scene-node" data-scene-id="${scene.id}" data-scene-title="${scene.title.replace(/"/g, '&quot;')}">
        <div class="scene-header">
          <div class="scene-number">Scene ${scene.sequenceNumber}</div>
          <h3>${scene.title}</h3>
        </div>
        <p>${scene.description.length > 200 ? scene.description.substring(0, 200) + "..." : scene.description}</p>
        ${nextScenes}
      </div>
    `;
  }).join("");

  document.getElementById("content").innerHTML = `
    <div class="back-button">
      <button class="secondary" onclick="showUploadInterface()">← Back to Upload</button>
    </div>
    <div style="text-align: center; margin-bottom: 20px;">
      <h2 style="color: white;">📖 Parsed Script: ${scenes.length} Scenes Found</h2>
      <p style="color: rgba(255,255,255,0.8);">Click on any scene to start interacting</p>
    </div>
    <div class="scenes-container">${sceneCards}</div>
  `;

  // Attach event listeners
  document.querySelectorAll('.scene-node').forEach(card => {
    card.addEventListener('click', () => {
      const sceneId = parseInt(card.dataset.sceneId);
      const sceneTitle = card.dataset.sceneTitle;
      console.log('Uploaded scene clicked:', sceneId, sceneTitle);
      selectUploadedScene(sceneId, sceneTitle);
    });
  });
}

function selectUploadedScene(sceneId, sceneName) {
  appState.currentView = "interact";
  updateBreadcrumb();
  displayUploadedInteractionPanel(sceneId, sceneName);
}

function displayUploadedInteractionPanel(sceneId, sceneName) {
  const scene = appState.uploadedScenes.find(s => s.id === sceneId);

  const panel = `
    <div class="back-button">
      <button class="secondary" onclick="displayUploadedScenes(appState.uploadedScenes)">← Back to Scenes</button>
    </div>

    <div class="interaction-panel">
      <h2>${sceneName}</h2>
      <div class="scene-description">
        ${scene ? scene.description : 'Loading scene...'}
      </div>

      <div class="input-section">
        <label for="userInput">What do you do in this scene?</label>
        <div class="input-group">
          <input
            type="text"
            id="userInput"
            placeholder="Type your action or dialogue..."
            onkeypress="if(event.key === 'Enter') sendUploadedInteraction(${sceneId})"
          >
          <button onclick="sendUploadedInteraction(${sceneId})">Send</button>
        </div>
      </div>

      <div id="responseArea"></div>
    </div>
  `;

  document.getElementById("content").innerHTML = panel;
  setTimeout(() => document.getElementById("userInput").focus(), 100);
}

async function sendUploadedInteraction(sceneId) {
  console.log('Sending uploaded interaction for scene:', sceneId);
  const input = document.getElementById("userInput").value.trim();

  if (!input) {
    alert("Please type something before sending.");
    return;
  }

  const responseArea = document.getElementById("responseArea");
  responseArea.innerHTML = '<div class="loading">🤔 Generating response...</div>';

  try {
    const response = await fetch(`${API_BASE}/interact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sceneId, input })
    });

    const result = await response.json();

    if (response.ok) {
      responseArea.innerHTML = `
        <div class="response-box">
          <div class="response-label">✨ Scene Response:</div>
          <div class="response-text">${result.response}</div>
          <div class="timestamp">${new Date(result.timestamp).toLocaleTimeString()}</div>
        </div>
      `;
      document.getElementById("userInput").value = "";
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError("Failed to send interaction: " + error.message);
  }
}

async function loadWorlds() {
  console.log('Loading worlds...');
  appState.currentView = "worlds";
  updateBreadcrumb();

  try {
    const response = await fetch(`${API_BASE}/worlds`);
    const worlds = await response.json();

    if (worlds.length === 0) {
      showEmptyState("📭 No story worlds yet. Create one to get started!");
      return;
    }

    displayWorlds(worlds);
  } catch (error) {
    showError("Failed to load worlds: " + error.message);
  }
}

async function loadStories(worldId) {
  appState.currentView = "stories";
  appState.currentWorld = worldId;
  updateBreadcrumb();

  try {
    const response = await fetch(`${API_BASE}/stories?worldId=${worldId}`);
    const stories = await response.json();

    if (stories.length === 0) {
      showEmptyState("📖 No stories in this world yet.");
      return;
    }

    displayStories(stories);
  } catch (error) {
    showError("Failed to load stories: " + error.message);
  }
}

async function loadScenes(storyId) {
  appState.currentView = "scenes";
  appState.currentStory = storyId;
  updateBreadcrumb();

  try {
    const response = await fetch(`${API_BASE}/scenes?storyId=${storyId}`);
    appState.currentScenes = await response.json();

    if (appState.currentScenes.length === 0) {
      showEmptyState("🎞️ No scenes in this story yet.");
      return;
    }

    displayScenes(appState.currentScenes);
  } catch (error) {
    showError("Failed to load scenes: " + error.message);
  }
}

function selectScene(sceneId, sceneName) {
  appState.currentView = "interact";
  updateBreadcrumb();
  displayInteractionPanel(sceneId, sceneName);
}

function displayWorlds(worlds) {
  const grid = worlds.map(world => `
    <div class="world-card" data-world-id="${world.id}">
      <h2>${world.genre}</h2>
      <p>${world.description}</p>
      <div class="card-meta">Created: ${world.createdAt.split('T')[0]}</div>
    </div>
  `).join("");

  document.getElementById("content").innerHTML = `<div class="worlds-grid">${grid}</div>`;

  // Attach event listeners
  document.querySelectorAll('.world-card').forEach(card => {
    card.addEventListener('click', () => {
      const worldId = parseInt(card.dataset.worldId);
      console.log('World card clicked, loading stories for world:', worldId);
      loadStories(worldId);
    });
  });
}

function displayStories(stories) {
  const grid = stories.map(story => `
    <div class="story-card" data-story-id="${story.id}">
      <h3>${story.title}</h3>
      <p>${story.description || "No description provided"}</p>
      <div class="card-meta">Created: ${story.createdAt.split('T')[0]}</div>
    </div>
  `).join("");

  document.getElementById("content").innerHTML = `
    <div class="back-button">
      <button class="secondary" onclick="loadWorlds()">← Back to Worlds</button>
    </div>
    <div class="stories-grid">${grid}</div>
  `;

  // Attach event listeners
  document.querySelectorAll('.story-card').forEach(card => {
    card.addEventListener('click', () => {
      const storyId = parseInt(card.dataset.storyId);
      console.log('Story card clicked, loading scenes for story:', storyId);
      loadScenes(storyId);
    });
  });
}

function displayScenes(scenes) {
  const sceneCards = scenes.map(scene => {
    const nextScenes = scene.nextSceneIds && scene.nextSceneIds.length > 0
      ? `<div class="scene-branches">↳ Leads to ${scene.nextSceneIds.length} branch(es)</div>`
      : '';

    return `
      <div class="scene-node" data-scene-id="${scene.id}" data-scene-title="${scene.title.replace(/"/g, '&quot;')}">
        <div class="scene-header">
          <div class="scene-number">Scene ${scene.sequenceNumber}</div>
          <h3>${scene.title}</h3>
        </div>
        <p>${scene.description || scene.content || "No description"}</p>
        ${nextScenes}
      </div>
    `;
  }).join("");

  document.getElementById("content").innerHTML = `
    <div class="back-button">
      <button class="secondary" onclick="loadStories(${appState.currentStory})">← Back to Stories</button>
    </div>
    <div class="scenes-container">${sceneCards}</div>
  `;

  // Attach event listeners
  document.querySelectorAll('.scene-node').forEach(card => {
    card.addEventListener('click', () => {
      const sceneId = parseInt(card.dataset.sceneId);
      const sceneTitle = card.dataset.sceneTitle;
      console.log('Scene node clicked, selecting scene:', sceneId, sceneTitle);
      selectScene(sceneId, sceneTitle);
    });
  });
}

function displayInteractionPanel(sceneId, sceneName) {
  const scene = appState.currentScenes.find(s => s.id === sceneId);
  const nextScenesInfo = scene && scene.nextSceneIds && scene.nextSceneIds.length > 0
    ? `<p style="color: #999; margin-top: 10px;">This scene has ${scene.nextSceneIds.length} possible continuation(s)</p>`
    : '';

  const panel = `
    <div class="back-button">
      <button class="secondary" onclick="loadScenes(${appState.currentStory})">← Back to Scenes</button>
    </div>

    <div class="interaction-panel">
      <h2>${sceneName}</h2>
      <div class="scene-description">
        ${scene ? scene.description || scene.content : 'Loading scene...'}
        ${nextScenesInfo}
      </div>

      <div class="input-section">
        <label for="userInput">What do you do in this scene?</label>
        <div class="input-group">
          <input
            type="text"
            id="userInput"
            placeholder="Type your action or dialogue..."
            onkeypress="if(event.key === 'Enter') sendInteraction(${sceneId})"
          >
          <button onclick="sendInteraction(${sceneId})">Send</button>
        </div>
      </div>

      <div id="responseArea"></div>
    </div>
  `;

  document.getElementById("content").innerHTML = panel;
  setTimeout(() => document.getElementById("userInput").focus(), 100);
}

async function sendInteraction(sceneId) {
  console.log('Sending interaction for scene:', sceneId);
  const input = document.getElementById("userInput").value.trim();

  if (!input) {
    alert("Please type something before sending.");
    return;
  }

  const responseArea = document.getElementById("responseArea");
  responseArea.innerHTML = '<div class="loading">🤔 Generating response...</div>';

  try {
    const response = await fetch(`${API_BASE}/interact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sceneId, input })
    });

    const result = await response.json();

    if (response.ok) {
      responseArea.innerHTML = `
        <div class="response-box">
          <div class="response-label">✨ Scene Response:</div>
          <div class="response-text">${result.response}</div>
          <div class="timestamp">${new Date(result.timestamp).toLocaleTimeString()}</div>
        </div>
      `;
      document.getElementById("userInput").value = "";
    } else {
      showError(result.error);
    }
  } catch (error) {
    showError("Failed to send interaction: " + error.message);
  }
}

function updateBreadcrumb() {
  let breadcrumb = "Story Worlds";
  if (appState.currentView === "stories") {
    breadcrumb = `<button onclick="loadWorlds()" style="background:none;border:none;color:white;cursor:pointer;text-decoration:underline;">Story Worlds</button> <span>/</span> Stories`;
  } else if (appState.currentView === "scenes") {
    breadcrumb = `<button onclick="loadWorlds()" style="background:none;border:none;color:white;cursor:pointer;text-decoration:underline;">Story Worlds</button> <span>/</span> <button onclick="loadStories(${appState.currentWorld})" style="background:none;border:none;color:white;cursor:pointer;text-decoration:underline;">Stories</button> <span>/</span> Scenes`;
  } else if (appState.currentView === "interact") {
    breadcrumb = `<button onclick="loadWorlds()" style="background:none;border:none;color:white;cursor:pointer;text-decoration:underline;">Worlds</button> <span>/</span> <button onclick="loadStories(${appState.currentWorld})" style="background:none;border:none;color:white;cursor:pointer;text-decoration:underline;">Stories</button> <span>/</span> <button onclick="loadScenes(${appState.currentStory})" style="background:none;border:none;color:white;cursor:pointer;text-decoration:underline;">Scenes</button> <span>/</span> Interact`;
  } else if (appState.currentView === "upload") {
    breadcrumb = `<button onclick="loadWorlds()" style="background:none;border:none;color:white;cursor:pointer;text-decoration:underline;">Story Worlds</button> <span>/</span> Upload Script`;
  }
  document.getElementById("breadcrumbText").innerHTML = breadcrumb;
}

function showEmptyState(message) {
  document.getElementById("content").innerHTML = `
    <div class="empty-state">
      <h2>${message}</h2>
      <button onclick="loadWorlds()" style="margin-top: 30px;">← Back to Worlds</button>
    </div>
  `;
}

function showError(message) {
  const errorDiv = `<div class="error">❌ ${message}</div>`;
  const content = document.getElementById("content");
  content.innerHTML = errorDiv + content.innerHTML;
}

// Debug function to test event listeners and state
window.testEventListeners = function() {
  console.log('Testing event listeners and state...');
  console.log('Current view:', appState.currentView);
  console.log('Current world:', appState.currentWorld);
  console.log('Current story:', appState.currentStory);
  console.log('Current scenes count:', appState.currentScenes.length);
  console.log('Uploaded script:', appState.uploadedScript ? 'Present' : 'None');
  console.log('Uploaded scenes count:', appState.uploadedScenes.length);
  console.log('World cards:', document.querySelectorAll('.world-card').length);
  console.log('Story cards:', document.querySelectorAll('.story-card').length);
  console.log('Scene nodes:', document.querySelectorAll('.scene-node').length);
};

// Test API connectivity
window.testAPI = async function() {
  console.log('Testing API connectivity...');
  try {
    const response = await fetch(`${API_BASE}/worlds`);
    const data = await response.json();
    console.log('API test successful:', data);
  } catch (error) {
    console.error('API test failed:', error);
  }
};