const socket = io(); // Connects to the server automatically via Socket.IO

// currentUser is defined globally in chat.ejs
let currentRoom = null;
let currentChatUser = null;
let currentOnlineUsers = [];

// Display current user name
document.addEventListener("DOMContentLoaded", () => {
    const myNameDisplay = document.getElementById("myNameDisplay");
    if (myNameDisplay) myNameDisplay.innerText = currentUser + " (You)";
});

socket.emit("registerUser", currentUser);

socket.on("updateUserList", (data) => {
    currentOnlineUsers = data.onlineUsers;
    
    // Update header dynamically if someone drops off or logs in
    if (currentChatUser) {
        updateChatHeaderStatus(currentChatUser);
    } else {
        // Automatically restore the last chat on page reload
        const lastChat = localStorage.getItem("lastChatUser");
        if (lastChat && data.allUsers.includes(lastChat)) {
            openChat(lastChat);
        }
    }

    const userListContainer = document.getElementById("userListContainer");
    if (!userListContainer) return;

    userListContainer.innerHTML = "";
    
    data.allUsers.forEach(user => {
        if (user === currentUser) return; // Hide self from sidebar
        
        const isOnline = data.onlineUsers.includes(user);
        const initial = user.charAt(0).toUpperCase();

        const div = document.createElement("div");
        div.className = "user";
        if (user === currentChatUser) div.classList.add("active");
        
        div.onclick = (e) => openChat(user, e);

        div.innerHTML = `
            <div class="avatar-wrap">
              <div class="avatar">${initial}</div>
              ${isOnline ? '<div class="online-dot"></div>' : ''}
            </div>
            <div class="user-info">
              <h4>${user}</h4>
              <p class="${isOnline ? 'is-online' : ''}">${isOnline ? 'Online' : 'Offline'}</p>
            </div>
        `;
        
        userListContainer.appendChild(div);
    });
});

// --- Send Message ---
function sendMessage() {
    const input = document.querySelector(".chat-input input");
    const text = input.value.trim();
    if (text === "" || !currentRoom) return;

    const msgData = {
        room: currentRoom,
        sender: currentUser,
        text: text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Show the message immediately on sender's screen with "me" class
    appendMessage(msgData.text, msgData.time, "me");

    // Emit to server
    socket.emit("sendMessage", msgData);

    input.value = "";
}

// --- Append a message bubble to the chat ---
function appendMessage(text, time, type) {
    const messages = document.querySelector(".chat-messages");

    const message = document.createElement("div");
    message.classList.add("message", type); // type = "me" or "other"

    message.innerHTML = `${text}<span class="time">${time}</span>`;

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight; // Auto-scroll to latest
}

// --- Receive message from another user ---
socket.on("receiveMessage", (data) => {
    if (data.room === currentRoom) {
        appendMessage(data.text, data.time, "other");
    }
});

// --- Receive chat history on joining room ---
socket.on("chatHistory", (history) => {
    history.forEach(msg => {
        const type = msg.sender === currentUser ? "me" : "other";
        appendMessage(msg.text, msg.time, type);
    });
});

// --- Button click ---
document.querySelector(".chat-input button")
    ?.addEventListener("click", sendMessage);

// --- Enter key support ---
document.querySelector(".chat-input input")
    ?.addEventListener("keypress", function (e) {
        if (e.key === "Enter") {
            sendMessage();
        }
    });

// --- Switch active chat user in sidebar ---
function updateChatHeaderStatus(name) {
    const isOnline = currentOnlineUsers.includes(name);
    
    const statusEl = document.getElementById("chatUserStatus");
    if (statusEl) {
        statusEl.innerText = isOnline ? "Online" : "Offline";
        statusEl.className = isOnline ? "status" : "status away"; // Use existing CSS for muted status
    }

    const dotEl = document.getElementById("chatUserOnlineDot");
    if (dotEl) {
        dotEl.style.display = isOnline ? "block" : "none";
    }
}

function openChat(name, event) {
    currentChatUser = name;
    localStorage.setItem("lastChatUser", name); // Remember for page reloads
    
    currentRoom = [currentUser, currentChatUser].sort().join("_");
    socket.emit("joinRoom", currentRoom);

    const messages = document.querySelector(".chat-messages");
    if (messages) messages.innerHTML = `<div class="date-divider"><span>Today</span></div>`;

    const chatUserName = document.getElementById("chatUserName");
    if (chatUserName) chatUserName.innerText = name;

    const chatUserAvatar = document.getElementById("chatUserAvatar");
    if (chatUserAvatar) chatUserAvatar.innerText = name.charAt(0).toUpperCase();

    // Update their online/offline state right away
    updateChatHeaderStatus(name);

    document.querySelectorAll(".user").forEach(u => {
        u.classList.remove("active");
    });
    if (event && event.currentTarget) {
        event.currentTarget.classList.add("active");
    } else if (event && event.target) {
        let node = event.target;
        while(node && !node.classList.contains('user')) {
            node = node.parentNode;
        }
        if(node) node.classList.add("active");
    }

    const welcome = document.getElementById("welcomeScreen");
    if (welcome) welcome.classList.add("hidden");

    const chat = document.getElementById("chatScreen");
    if (chat) chat.classList.remove("hidden");
}

function toggleSidebar() {
    const sidebar = document.querySelector(".sidebar");
    if (sidebar) {
        sidebar.classList.toggle("closed");
    }
}
