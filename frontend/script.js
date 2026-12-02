
const API_URL = "";

// =========================================
// DOM ELEMENTS
// =========================================

const chatForm = document.getElementById("chatForm");
const questionInput = document.getElementById("questionInput");
const chatArea = document.getElementById("chatArea");
const sendBtn = document.getElementById("sendBtn");
const welcomeScreen = document.getElementById("welcomeScreen");
const newChatBtn = document.getElementById("newChatBtn");

const conversationList = document.getElementById("conversationList");
const historyEmpty = document.getElementById("historyEmpty");

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const sidebar = document.getElementById("sidebar");


// =========================================
// STORAGE
// =========================================

const STORAGE_KEY = "legalAssistantConversations";
const CURRENT_CHAT_KEY = "legalAssistantCurrentChat";
const THEME_KEY = "legalAssistantTheme";

let conversations = [];
let currentConversation = null;
let isSending = false;


function generateId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2);
}


function loadConversations() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        conversations = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(conversations)) {
            conversations = [];
        }

    } catch (error) {
        console.error("Could not load conversations:", error);
        conversations = [];
    }
}


function persistConversations() {
    try {
        const savedConversations = conversations.filter(
            conversation => conversation.messages.length > 0
        );

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(savedConversations)
        );

        localStorage.setItem(
            CURRENT_CHAT_KEY,
            currentConversation?.id || ""
        );

    } catch (error) {
        console.error("Could not save conversations:", error);
    }
}


function createConversation() {
    return {
        id: generateId(),
        title: "New conversation",
        messages: [],
        updatedAt: Date.now()
    };
}


function saveCurrentConversation() {
    if (!currentConversation || currentConversation.messages.length === 0) {
        return;
    }

    currentConversation.updatedAt = Date.now();

    const existingIndex = conversations.findIndex(
        conversation => conversation.id === currentConversation.id
    );

    if (existingIndex !== -1) {
        conversations[existingIndex] = currentConversation;
    } else {
        conversations.push(currentConversation);
    }

    persistConversations();
    renderConversationHistory();
}


// =========================================
// CONVERSATION TITLES
// =========================================

function generateTitle(question) {
    const title = question
        .replace(/\s+/g, " ")
        .trim();

    if (title.length <= 35) {
        return title;
    }

    return title.substring(0, 35).trim() + "...";
}


// =========================================
// CONVERSATION HISTORY SIDEBAR
// =========================================

function renderConversationHistory() {

    if (!conversationList) return;

    conversationList.innerHTML = "";

    const sortedConversations = [...conversations]
        .sort((a, b) => b.updatedAt - a.updatedAt);

    historyEmpty.style.display =
        sortedConversations.length === 0 ? "block" : "none";

    sortedConversations.forEach(conversation => {

        const item = document.createElement("div");

        item.className = "conversation-item";

        if (currentConversation?.id === conversation.id) {
            item.classList.add("active");
        }

        // Conversation icon
        const icon = document.createElement("span");
        icon.className = "conversation-icon";
        icon.textContent = "▤";

        // Conversation title
        const title = document.createElement("span");
        title.className = "conversation-title";
        title.textContent = conversation.title;

        // Action buttons
        const actions = document.createElement("div");
        actions.className = "conversation-actions";

        // Rename
        const renameButton = document.createElement("button");
        renameButton.textContent = "✎";
        renameButton.title = "Rename conversation";

        renameButton.addEventListener("click", event => {
            event.stopPropagation();

            const newTitle = prompt(
                "Enter a new conversation title:",
                conversation.title
            );

            if (newTitle && newTitle.trim()) {
                conversation.title = newTitle.trim().substring(0, 70);

                if (currentConversation?.id === conversation.id) {
                    currentConversation.title = conversation.title;
                }

                persistConversations();
                renderConversationHistory();
            }
        });

        // Delete
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "×";
        deleteButton.title = "Delete conversation";

        deleteButton.addEventListener("click", event => {
            event.stopPropagation();

            const confirmed = confirm(
                `Delete "${conversation.title}"?`
            );

            if (!confirmed) return;

            conversations = conversations.filter(
                item => item.id !== conversation.id
            );

            if (currentConversation?.id === conversation.id) {
                currentConversation = createConversation();
                renderCurrentConversation();
            }

            persistConversations();
            renderConversationHistory();
        });

        actions.appendChild(renameButton);
        actions.appendChild(deleteButton);

        item.appendChild(icon);
        item.appendChild(title);
        item.appendChild(actions);

        // Open conversation
        item.addEventListener("click", () => {
            openConversation(conversation.id);
        });

        conversationList.appendChild(item);
    });
}


// =========================================
// OPEN PREVIOUS CONVERSATION
// =========================================

function openConversation(id) {

    const conversation = conversations.find(
        item => item.id === id
    );

    if (!conversation) return;

    currentConversation = conversation;

    localStorage.setItem(CURRENT_CHAT_KEY, id);

    renderCurrentConversation();
    renderConversationHistory();

    sidebar?.classList.remove("open");

    questionInput.focus();
}


// =========================================
// NEW CONVERSATION
// =========================================

function startNewConversation() {

    // Save the previous conversation first
    saveCurrentConversation();

    // Create a completely fresh conversation
    currentConversation = createConversation();

    persistConversations();

    // Clear chat window and show welcome screen
    renderCurrentConversation();

    renderConversationHistory();

    questionInput.value = "";
    questionInput.style.height = "auto";

    questionInput.focus();

    sidebar?.classList.remove("open");
}


newChatBtn.addEventListener("click", startNewConversation);


// =========================================
// RENDER CHAT
// =========================================

function renderCurrentConversation() {

    chatArea.innerHTML = "";

    if (!currentConversation || currentConversation.messages.length === 0) {

        // Restore welcome screen
        chatArea.appendChild(welcomeScreen);

        return;
    }

    currentConversation.messages.forEach(message => {

        addMessage(
            message.role,
            message.text,
            message.sources || [],
            false
        );

    });

    chatArea.scrollTop = chatArea.scrollHeight;
}


// =========================================
// ADD MESSAGE
// =========================================

function addMessage(role, text, sources = [], save = true) {

    const message = document.createElement("div");

    const isUser = role === "user";

    message.className = `message ${isUser ? "user-message" : "bot-message"}`;

    // Avatar
    const avatar = document.createElement("div");

    avatar.className = `avatar ${
        isUser ? "user-avatar" : "bot-avatar"
    }`;

    avatar.textContent = isUser ? "U" : "§";

    // Content
    const content = document.createElement("div");
    content.className = "message-content";

    // Role
    const roleLabel = document.createElement("div");
    roleLabel.className = "message-role";

    roleLabel.textContent = isUser
        ? "You"
        : "Legal Assistant";

    // Message text
    const messageText = document.createElement("div");
    messageText.className = "message-text";
    messageText.textContent = text;

    content.appendChild(roleLabel);
    content.appendChild(messageText);

    // Sources
    if (!isUser && sources.length > 0) {

        const sourceBox = document.createElement("div");
        sourceBox.className = "sources";

        const heading = document.createElement("strong");
        heading.textContent = "Sources";

        sourceBox.appendChild(heading);

        sources.forEach(source => {

            const item = document.createElement("div");

            item.className = "source-item";

            item.textContent =
                `${source.document} — Page ${source.page}`;

            sourceBox.appendChild(item);
        });

        content.appendChild(sourceBox);
    }

    message.appendChild(avatar);
    message.appendChild(content);

    chatArea.appendChild(message);

    chatArea.scrollTop = chatArea.scrollHeight;

    // Save message to current conversation
    if (save && currentConversation) {

        currentConversation.messages.push({
            role,
            text,
            sources,
            timestamp: Date.now()
        });

        saveCurrentConversation();
    }
}


// =========================================
// TYPING INDICATOR
// =========================================

function showTyping() {

    removeTyping();

    const typing = document.createElement("div");

    typing.className = "message typing";
    typing.id = "typingIndicator";

    typing.textContent = "Legal Assistant is thinking...";

    chatArea.appendChild(typing);

    chatArea.scrollTop = chatArea.scrollHeight;
}


function removeTyping() {

    const typing = document.getElementById("typingIndicator");

    if (typing) {
        typing.remove();
    }
}


// =========================================
// SEND MESSAGE TO FASTAPI
// =========================================

async function sendMessage(question) {

    const cleanQuestion = question.trim();

    if (!cleanQuestion || isSending) {
        return;
    }

    isSending = true;

    // Start a new conversation if necessary
    if (!currentConversation) {
        currentConversation = createConversation();
    }

    // Remove welcome screen
    welcomeScreen.remove();

    // Generate title from first question
    if (currentConversation.messages.length === 0) {

        currentConversation.title = generateTitle(cleanQuestion);
    }

    // Display and save user question
    addMessage("user", cleanQuestion);

    questionInput.value = "";
    questionInput.style.height = "auto";

    sendBtn.disabled = true;

    showTyping();

    try {

        const response = await fetch(`${API_URL}/chat`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                question: cleanQuestion
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Something went wrong."
            );
        }

        removeTyping();

        // Display and save assistant response
        addMessage(
            "assistant",
            data.answer,
            data.sources || []
        );

    } catch (error) {

        removeTyping();

        addMessage(
            "assistant",
            `Unable to get a response: ${error.message}. Please check whether the backend server is running.`
        );

    } finally {

        isSending = false;

        sendBtn.disabled = false;

        questionInput.focus();

        renderConversationHistory();
    }
}


// =========================================
// FORM SUBMISSION
// =========================================

chatForm.addEventListener("submit", event => {

    event.preventDefault();

    sendMessage(questionInput.value);

});


// =========================================
// ENTER TO SEND
// =========================================

questionInput.addEventListener("keydown", event => {

    if (event.key === "Enter" && !event.shiftKey) {

        event.preventDefault();

        chatForm.requestSubmit();
    }

});


// =========================================
// AUTO-EXPAND TEXTAREA
// =========================================

questionInput.addEventListener("input", () => {

    questionInput.style.height = "auto";

    questionInput.style.height =
        Math.min(questionInput.scrollHeight, 120) + "px";

});


// =========================================
// SUGGESTED QUESTIONS
// =========================================

document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", () => {

        const question =
            button.querySelector("strong")?.textContent ||
            button.textContent;

        sendMessage(question);

    });

});


// =========================================
// LIGHT / DARK THEME
// =========================================

function applyTheme(theme) {

    document.body.classList.toggle(
        "dark-theme",
        theme === "dark"
    );

    if (themeIcon) {
        themeIcon.textContent =
            theme === "dark" ? "☀" : "☾";
    }

    localStorage.setItem(THEME_KEY, theme);
}


function initializeTheme() {

    const savedTheme = localStorage.getItem(THEME_KEY);

    applyTheme(savedTheme || "light");
}


themeToggle?.addEventListener("click", () => {

    const isDark =
        document.body.classList.contains("dark-theme");

    applyTheme(isDark ? "light" : "dark");

});


// =========================================
// MOBILE SIDEBAR
// =========================================

mobileMenuBtn?.addEventListener("click", () => {

    sidebar.classList.toggle("open");

});


// =========================================
// INITIALIZE APPLICATION
// =========================================

function initializeApp() {

    loadConversations();

    initializeTheme();

    // Restore last active conversation
    const savedCurrentId =
        localStorage.getItem(CURRENT_CHAT_KEY);

    const savedConversation = conversations.find(
        conversation => conversation.id === savedCurrentId
    );

    if (savedConversation) {

        currentConversation = savedConversation;

    } else {

        currentConversation = createConversation();
    }

    renderCurrentConversation();

    renderConversationHistory();

    console.log("Legal Assistant initialized successfully.");
}


initializeApp();
