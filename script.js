const form = document.getElementById("chat-form");
const messageInput = document.getElementById("message");
const sendButton = document.getElementById("send-button");
const messagesArea = document.getElementById("messages");
const statusEl = document.getElementById("status");
const historyList = document.getElementById("history-list");
const profileModal = document.getElementById("profileModal");
const userProfileBtn = document.getElementById("user-profile-btn");
const newChatBtn = document.getElementById("newChatBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const logoutBtn = document.getElementById("logoutBtn");
const closeModalBtn = document.getElementById("closeModal");
const cancelBtn = document.getElementById("cancelBtn");
const profileForm = document.getElementById("profileForm");
const dashboardBtn = document.getElementById("dashboardBtn");
const openTicketBtn = document.getElementById("openTicketBtn");
const ticketModal = document.getElementById("ticketModal");
const closeTicketModalBtn = document.getElementById("closeTicketModal");
const cancelTicketBtn = document.getElementById("cancelTicketBtn");
const ticketForm = document.getElementById("ticketForm");
const backendBaseUrl =
  window.location.port === "8000"
    ? ""
    : `${window.location.protocol}//${window.location.hostname || "127.0.0.1"}:8000`;

// Generate or retrieve user ID from session storage
function getUserId() {
  let userId = sessionStorage.getItem('userId');
  if (!userId) {
    // Generate a unique user ID for this session
    userId = 'user_' + Math.random().toString(36).substr(2, 9);
    sessionStorage.setItem('userId', userId);
  }
  return userId;
}

// Load user profile from localStorage
function loadUserProfile() {
  const defaultProfile = {
    name: '',
    email: '',
    phone: '',
    company: '',
    role: 'customer',
  };

  const rawProfile = localStorage.getItem('userProfile');
  if (!rawProfile) {
    return defaultProfile;
  }

  try {
    const parsed = JSON.parse(rawProfile);
    return {
      ...defaultProfile,
      ...parsed,
    };
  } catch (error) {
    console.warn('Unable to parse saved user profile, resetting profile data:', error);
    localStorage.removeItem('userProfile');
    return defaultProfile;
  }
}

// Save user profile to localStorage
function saveUserProfile(profile) {
  localStorage.setItem('userProfile', JSON.stringify(profile));
}

function getDeviceInfo() {
  return {
    platform: navigator.platform || 'unknown',
    userAgent: navigator.userAgent || 'unknown',
    language: navigator.language || 'unknown',
  };
}

// Open profile modal
function openProfileModal() {
  const profile = loadUserProfile();
  document.getElementById('userName').value = profile.name || '';
  document.getElementById('userEmail').value = profile.email || '';
  document.getElementById('userPhone').value = profile.phone || '';
  document.getElementById('userCompany').value = profile.company || '';
  document.getElementById('userRole').value = profile.role || 'customer';
  profileModal.classList.add('active');
}

// Close profile modal
function closeProfileModal() {
  profileModal.classList.remove('active');
}

// Profile form submission
function handleProfileSubmit(e) {
  e.preventDefault();
  
  const profile = {
    name: document.getElementById('userName').value.trim(),
    email: document.getElementById('userEmail').value.trim(),
    phone: document.getElementById('userPhone').value.trim(),
    company: document.getElementById('userCompany').value.trim(),
    role: document.getElementById('userRole').value,
  };
  
  saveUserProfile(profile);
  closeProfileModal();
  displayUserProfile();
  
  // Show success message
  statusEl.textContent = '✅ Profile updated successfully!';
  statusEl.className = 'status-msg';
  setTimeout(() => {
    statusEl.textContent = '';
  }, 3000);
}

function logout() {
  sessionStorage.removeItem('userId');
  window.location.href = '/login';
}

function newChat() {
  messagesArea.innerHTML = `
    <div class="message-wrapper">
      <div class="message agent">
        👋 Hello! I'm your support agent. Please describe any issue you're experiencing, and I'll help you resolve it. I'll remember our conversation for future interactions.
      </div>
    </div>
  `;
  statusEl.textContent = '';
  setBusy(false);
}

function clearChatHistory() {
  if (confirm('Are you sure you want to clear all conversation history? This cannot be undone.')) {
    localStorage.removeItem('chatHistory');
    loadChatHistory();
    statusEl.textContent = '✅ Chat history cleared!';
    statusEl.className = 'status-msg';
    setTimeout(() => {
      statusEl.textContent = '';
    }, 3000);
  }
}

// Load and display chat history from localStorage
function loadChatHistory() {
  const history = JSON.parse(localStorage.getItem('chatHistory')) || [];
  historyList.innerHTML = '';
  
  if (history.length === 0) {
    historyList.innerHTML = '<p style="font-size: 12px; color: #999; padding: 10px;">No previous conversations</p>';
    return;
  }

  history.forEach((item, index) => {
    const historyItem = document.createElement('div');
    historyItem.className = 'history-item';
    historyItem.textContent = item.preview;
    historyItem.title = item.preview;
    historyItem.onclick = () => loadConversation(index);
    historyList.appendChild(historyItem);
  });
}

// Save conversation to localStorage
function saveChatToHistory() {
  const history = JSON.parse(localStorage.getItem('chatHistory')) || [];
  const messages = Array.from(messagesArea.querySelectorAll('.message'));
  
  if (messages.length > 0) {
    const firstMessage = messages[0].textContent;
    const preview = firstMessage.substring(0, 40) + (firstMessage.length > 40 ? '...' : '');
    
    history.unshift({
      preview: preview,
      messages: messages.map(msg => ({
        role: msg.classList.contains('user') ? 'user' : 'agent',
        content: msg.textContent
      })),
      timestamp: new Date().toLocaleString()
    });

    // Keep only last 10 conversations
    if (history.length > 10) {
      history.pop();
    }

    localStorage.setItem('chatHistory', JSON.stringify(history));
    loadChatHistory();
  }
}

// Load a previous conversation
function loadConversation(index) {
  const history = JSON.parse(localStorage.getItem('chatHistory')) || [];
  const conversation = history[index];
  
  if (conversation) {
    messagesArea.innerHTML = '';
    conversation.messages.forEach(msg => {
      addMessage(msg.role, msg.content);
    });
  }
}

function addMessage(role, content) {
  const wrapper = document.createElement("div");
  wrapper.className = `message-wrapper ${role}`;
  
  const msgEl = document.createElement("div");
  msgEl.className = `message ${role}`;
  msgEl.textContent = cleanMarkdown(content);
  
  wrapper.appendChild(msgEl);
  messagesArea.appendChild(wrapper);
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Show agent thinking indicator
function showThinking() {
  const wrapper = document.createElement("div");
  wrapper.className = "message-wrapper agent";
  wrapper.id = "thinking-indicator";
  
  const thinkingEl = document.createElement("div");
  thinkingEl.className = "agent-thinking";
  
  const text = document.createElement("span");
  text.textContent = "🤔 Agent thinking";
  
  const dotsContainer = document.createElement("div");
  dotsContainer.className = "agent-thinking-dots";
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement("div");
    dot.className = "typing-dot";
    dotsContainer.appendChild(dot);
  }
  
  thinkingEl.appendChild(text);
  thinkingEl.appendChild(dotsContainer);
  wrapper.appendChild(thinkingEl);
  messagesArea.appendChild(wrapper);
  messagesArea.scrollTop = messagesArea.scrollHeight;
}

// Remove thinking indicator
function removeThinking() {
  const thinking = document.getElementById("thinking-indicator");
  if (thinking) {
    thinking.remove();
  }
}

function setBusy(isBusy, statusText = "") {
  sendButton.disabled = isBusy;
  sendButton.textContent = isBusy ? "Sending..." : "Send";
  if (statusText) {
    statusEl.textContent = statusText;
    statusEl.className = isBusy ? "status-msg loading" : "status-msg";
  } else {
    statusEl.textContent = "";
  }
}

async function readJsonSafely(response) {
  const rawText = await response.text();

  if (!rawText.trim()) {
    throw new Error(
      "Backend is not responding. Make sure FastAPI is running on http://127.0.0.1:8000."
    );
  }

  try {
    return JSON.parse(rawText);
  } catch (error) {
    const preview = rawText.slice(0, 120).replace(/\s+/g, " ").trim();
    throw new Error(
      `Backend error. Response: ${preview}`
    );
  }
}

function cleanMarkdown(text) {
  // Remove markdown formatting symbols and convert to emoji-friendly text
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold **text**
    .replace(/\*(.*?)\*/g, '$1')     // Remove italic *text*
    .replace(/#+ /g, '')             // Remove heading symbols
    .replace(/- /g, '• ')            // Convert dashes to bullets
    .trim();
}

// Remove quick button listeners since buttons are removed
// promptButtons event listeners removed

async function handleChatSubmit(event) {
  event.preventDefault();

  const userId = getUserId();
  const message = messageInput.value.trim();

  if (!message) {
    setBusy(false, "❌ Please enter a message");
    return;
  }

  addMessage("user", message);
  messageInput.value = "";
  showThinking();
  setBusy(true, "Connecting to support agent...");

  try {
    const profile = loadUserProfile();
    const response = await fetch(`${backendBaseUrl}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_id: userId,
        message,
        device_info: getDeviceInfo(),
        user_name: profile.name || undefined,
      }),
    });

    const payload = await readJsonSafely(response);

    if (!response.ok) {
      const errorText = payload.detail || "Request failed";
      throw new Error(errorText);
    }

    removeThinking();
    addMessage("agent", payload.response);
    
    // Create detailed status message
    const memoryCount = Array.isArray(payload.memories_used) ? payload.memories_used.length : 0;
    const warningText = payload.warning ? ` ⚠️ ${payload.warning}` : "";
    const storedText = payload.stored ? "✓ Memory saved" : "⊘ Memory not saved";
    const statusMsg = `📌 Used ${memoryCount} memory item${memoryCount === 1 ? "" : "s"} | ${storedText}${warningText}`;
    
    setBusy(false, statusMsg);
    
    // Save to history
    saveChatToHistory();
  } catch (error) {
    removeThinking();
    addMessage("agent", `❌ Error: ${error.message}`);
    statusEl.className = "status-msg error";
    setBusy(false, "Failed to get response. Check your connection and try again.");
  }
}

// Display logged-in user profile in sidebar
function displayUserProfile() {
  const profile = loadUserProfile();
  const displayName = document.getElementById('displayUserName');
  const displayEmail = document.getElementById('displayUserEmail');

  if (displayName) {
    displayName.textContent = profile.name || 'Guest';
  }
  if (displayEmail) {
    displayEmail.textContent = profile.email || 'Not set';
  }
}

function openTicketModal() {
  ticketModal.classList.add('active');
}

function closeTicketModal() {
  ticketModal.classList.remove('active');
}

async function handleTicketSubmit(event) {
  event.preventDefault();

  const userId = getUserId();
  const title = document.getElementById('ticketTitle').value.trim();
  const description = document.getElementById('ticketDescription').value.trim();
  const priority = document.getElementById('ticketPriority').value;

  if (!title || !description) {
    setBusy(false, '❌ Ticket title and description are required.');
    return;
  }

  try {
    const response = await fetch(`${backendBaseUrl}/api/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_id: userId,
        title,
        description,
        priority,
      }),
    });

    const payload = await readJsonSafely(response);
    if (!response.ok) {
      throw new Error(payload.detail || 'Unable to create ticket');
    }

    closeTicketModal();
    statusEl.textContent = '✅ Ticket created successfully!';
    statusEl.className = 'status-msg';
    setTimeout(() => {
      statusEl.textContent = '';
    }, 3000);
  } catch (error) {
    statusEl.textContent = `❌ ${error.message}`;
    statusEl.className = 'status-msg error';
  }
}

function navigateToDashboard() {
  window.location.href = '/dashboard';
}

function initApp() {
  loadChatHistory();
  displayUserProfile();

  if (userProfileBtn) userProfileBtn.addEventListener('click', openProfileModal);
  if (dashboardBtn) dashboardBtn.addEventListener('click', navigateToDashboard);
  if (openTicketBtn) openTicketBtn.addEventListener('click', openTicketModal);
  if (newChatBtn) newChatBtn.addEventListener('click', newChat);
  if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', clearChatHistory);
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
  if (closeModalBtn) closeModalBtn.addEventListener('click', closeProfileModal);
  if (closeTicketModalBtn) closeTicketModalBtn.addEventListener('click', closeTicketModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeProfileModal);
  if (cancelTicketBtn) cancelTicketBtn.addEventListener('click', closeTicketModal);
  if (form) form.addEventListener('submit', handleChatSubmit);
  if (profileForm) profileForm.addEventListener('submit', handleProfileSubmit);
  if (ticketForm) ticketForm.addEventListener('submit', handleTicketSubmit);

  if (profileModal) {
    profileModal.addEventListener('click', (event) => {
      if (event.target === profileModal) {
        closeProfileModal();
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', initApp);
