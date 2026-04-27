// ─── Constants & State ───
const PROMPT_LIBRARY = [
  {
    id: 'code-refactor',
    name: 'Code Refactor',
    desc: 'Clean up logic and improve readability of a function.',
    tag: 'code',
    system: 'You are an expert software engineer. Focus on readability, performance, and best practices.',
    input: 'Refactor this code:\n\nfunction add(a, b) {\n  return a + b;\n}'
  },
  {
    id: 'creative-writer',
    name: 'Creative Storyteller',
    desc: 'Write short stories with vivid imagery.',
    tag: 'creative',
    system: 'You are a professional novelist. Your style is descriptive and atmospheric.',
    input: 'Write a 100-word opening to a story about a clockmaker who discovers a second inside a minute.'
  },
  {
    id: 'data-analyst',
    name: 'Data Analyst',
    desc: 'Extract insights from raw text or JSON.',
    tag: 'data',
    system: 'You are a meticulous data analyst. Present findings in clear tables or lists.',
    input: 'Analyze this customer feedback and categorize by sentiment:\n1. The app is too slow.\n2. I love the new dark mode!'
  },
  {
    id: 'translator',
    name: 'Polyglot Translator',
    desc: 'High-fidelity translation with cultural context.',
    tag: 'translate',
    system: 'You are a professional translator. Translate naturally, preserving the original tone.',
    input: 'Translate "The early bird catches the worm" into French and explain the nuance.'
  }
];

let state = {
  messages: [],
  history: [],
  isTyping: false
};

// ─── DOM Elements ───
const elements = {
  promptLibrary: document.getElementById('prompt-library'),
  conversation: document.getElementById('conversation'),
  userInput: document.getElementById('user-input'),
  systemPrompt: document.getElementById('system-prompt'),
  spSection: document.getElementById('sp-section'),
  spToggle: document.getElementById('sp-toggle'),
  convEmpty: document.getElementById('conv-empty'),
  tokenEstimate: document.getElementById('token-estimate'),
  runBtn: document.getElementById('run-btn'),
  runHistory: document.getElementById('run-history'),
  
  // Sliders
  tempSlider: document.getElementById('temperature'),
  tempValue: document.getElementById('temp-value'),
  tokenSlider: document.getElementById('max-tokens'),
  tokenValue: document.getElementById('tokens-value'),
  topPSlider: document.getElementById('top-p'),
  topPValue: document.getElementById('topp-value'),
  modelSelect: document.getElementById('model-select'),
  modelValue: document.getElementById('model-value')
};

// ─── Initialization ───
function init() {
  renderLibrary();
  setupListeners();
  updateTokenEstimate();
}

function renderLibrary() {
  elements.promptLibrary.innerHTML = PROMPT_LIBRARY.map(p => `
    <div class="prompt-card" onclick="loadPrompt('${p.id}')">
      <div class="pc-name">${p.name}</div>
      <div class="pc-desc">${p.desc}</div>
      <div class="pc-tag tag-${p.tag}">${p.tag}</div>
    </div>
  `).join('');
}

function setupListeners() {
  // Input auto-resize
  elements.userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
    updateTokenEstimate();
  });

  // Shift+Enter support
  elements.userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      runConversation();
    }
  });

  // Slider Listeners
  elements.tempSlider.addEventListener('input', (e) => elements.tempValue.textContent = parseFloat(e.target.value).toFixed(2));
  elements.tokenSlider.addEventListener('input', (e) => elements.tokenValue.textContent = e.target.value);
  elements.topPSlider.addEventListener('input', (e) => elements.topPValue.textContent = parseFloat(e.target.value).toFixed(2));
  elements.modelSelect.addEventListener('change', (e) => elements.modelValue.textContent = e.target.value);
}

// ─── Actions ───
window.toggleSystemPrompt = function() {
  const isCollapsed = elements.spSection.classList.toggle('sp-collapsed');
  elements.spToggle.textContent = isCollapsed ? 'Expand' : 'Collapse';
};

window.loadPrompt = function(id) {
  const prompt = PROMPT_LIBRARY.find(p => p.id === id);
  if (!prompt) return;

  elements.systemPrompt.value = prompt.system;
  elements.userInput.value = prompt.input;
  
  // Update active card UI
  document.querySelectorAll('.prompt-card').forEach(card => card.classList.remove('active'));
  event.currentTarget.classList.add('active');
  
  elements.userInput.dispatchEvent(new Event('input'));
};

window.addMessage = function(role = 'user', content = null) {
  const text = content || elements.userInput.value.trim();
  if (!text && role === 'user') return;

  if (state.messages.length === 0) {
    elements.convEmpty.classList.add('hidden');
  }

  const msg = { role, content: text, timestamp: new Date() };
  state.messages.push(msg);
  
  appendMessageToUI(msg);
  
  if (role === 'user' && !content) {
    elements.userInput.value = '';
    elements.userInput.style.height = 'auto';
  }
  
  scrollToBottom();
  updateTokenEstimate();
};

function appendMessageToUI(msg) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${msg.role}-msg`;
  
  const icon = msg.role === 'user' ? '👤' : '🤖';
  
  msgDiv.innerHTML = `
    <div class="msg-avatar ${msg.role}">${icon}</div>
    <div class="msg-body">
      <div class="msg-role ${msg.role}-role">${msg.role}</div>
      <div class="msg-content">${msg.content}</div>
      <div class="msg-actions">
        <button class="msg-action-btn">Copy</button>
        <button class="msg-action-btn">Edit</button>
      </div>
    </div>
  `;
  
  elements.conversation.appendChild(msgDiv);
}

window.runConversation = async function() {
  if (state.isTyping) return;
  
  const currentInput = elements.userInput.value.trim();
  if (!currentInput && state.messages.length === 0) return;

  if (currentInput) {
    addMessage('user', currentInput);
  }

  state.isTyping = true;
  elements.runBtn.disabled = true;
  elements.runBtn.innerHTML = '<span>⏳</span> Processing...';

  // Show typing indicator
  const indicator = document.createElement('div');
  indicator.className = 'message assistant-msg';
  indicator.innerHTML = `
    <div class="msg-avatar assistant">🤖</div>
    <div class="msg-body">
      <div class="msg-role assistant-role">assistant</div>
      <div class="typing-indicator">
        <div class="dot"></div>
        <div class="dot"></div>
        <div class="dot"></div>
      </div>
    </div>
  `;
  elements.conversation.appendChild(indicator);
  scrollToBottom();

  // Simulate API delay
  await new Promise(r => setTimeout(r, 1500));

  // Remove indicator
  elements.conversation.removeChild(indicator);

  // Generate mock response
  const response = generateMockResponse();
  addMessage('assistant', response);
  
  // Update History
  addToHistory(currentInput || state.messages[state.messages.length - 2].content);

  state.isTyping = false;
  elements.runBtn.disabled = false;
  elements.runBtn.innerHTML = '<span>▶</span> Run';
};

function generateMockResponse() {
  const responses = [
    "That's an interesting perspective. Based on the system parameters provided, I would recommend focusing on the modular aspects of the implementation.",
    "I've processed your request. Here's a refined version that follows the requested constraints while maintaining the original intent.",
    "The data points you provided suggest a clear trend. I've highlighted the key outliers in the response above.",
    "Sure, I can help with that. Here's a step-by-step breakdown of how to achieve your goal effectively."
  ];
  return responses[Math.floor(Math.random() * responses.length)];
}

function addToHistory(text) {
  const item = {
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    preview: text.substring(0, 40) + (text.length > 40 ? '...' : '')
  };
  
  state.history.unshift(item);
  if (state.history.length > 5) state.history.pop();
  
  renderHistory();
}

function renderHistory() {
  if (state.history.length === 0) return;
  
  elements.runHistory.innerHTML = state.history.map(h => `
    <div class="history-item">
      <div class="hi-time">${h.time}</div>
      <div class="hi-preview">${h.preview}</div>
    </div>
  `).join('');
}

function updateTokenEstimate() {
  const text = elements.systemPrompt.value + elements.userInput.value + state.messages.map(m => m.content).join('');
  // Very rough estimate: 1 token per 4 chars
  const tokens = Math.ceil(text.length / 4);
  elements.tokenEstimate.textContent = `~${tokens} tokens`;
}

function scrollToBottom() {
  elements.conversation.scrollTop = elements.conversation.scrollHeight;
}

// Start
init();
