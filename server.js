const express = require("express");
const app = express();
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const session = require("express-session");

const mongoose = require("mongoose");

mongoose.connect("mongodb://127.0.0.1:27017/pingbox")
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log(err));

const bcrypt = require("bcrypt");

// USER MODEL
const userSchema = new mongoose.Schema({
    username: String,
    email: String,
    password: String
});

const User = mongoose.model("User", userSchema);

// MESSAGE MODEL
const messageSchema = new mongoose.Schema({
    room: String,
    sender: String,
    text: String,
    time: String
});

const Message = mongoose.model("Message", messageSchema);

const server = http.createServer(app); //create http server
const io = new Server(server); //attaches socket.io to the server, now server can listen for websocket connections

// For keeping track of who is currently online
const onlineUsers = new Map(); // socket.id -> username

const broadcastUserList = async () => {
    try {
        const usersFromDb = await User.find({}, "username");
        const dbUsers = usersFromDb.map(u => u.username);
        // Pre-fill some default users so it never looks empty
        const allUsernames = Array.from(new Set([
            "Vaidehi", "Abhi", "Tirtha",
            ...dbUsers
        ]));

        io.emit("updateUserList", {
            allUsers: allUsernames,
            onlineUsers: Array.from(new Set(onlineUsers.values()))
        });
    } catch(err) {
        console.log("Error broadcasting user list", err);
    }
};

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

app.use(session({
    secret: "pingbox_chat_secret",
    resave: false,
    saveUninitialized: false
}));

// Routes

app.get("/", (req, res) => {
    if (req.session && req.session.user) {
        return res.redirect("/chat");
    }
    res.render("home");
});

app.post("/signup", async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.render("login", { error: "User already exists", activeTab: "signup" });

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username,
            email,
            password: hashedPassword
        });

        await newUser.save();

        res.redirect("/login");
    } catch (err) {
        console.error(err);
        res.render("login", { error: "Error signing up", activeTab: "signup" });
    }
});

app.post("/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) return res.render("login", { error: "User not found", activeTab: "login" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.render("login", { error: "Incorrect password", activeTab: "login" });

        req.session.user = user.username;
        res.redirect("/chat");
    } catch (err) {
        res.render("login", { error: "Login error", activeTab: "login" });
    }
});

app.get("/login", (req, res) => {
    if (req.session && req.session.user) return res.redirect("/chat");
    res.render("login", { error: null, activeTab: "login" });
});

app.get("/chat", (req, res) => {
    if (!req.session || !req.session.user) return res.redirect("/login");
    res.render("chat", { username: req.session.user });
});

io.on("connection", (socket) => { //socket connection listener
    console.log("User connected:", socket.id);

    // Register user right after connecting
    socket.on("registerUser", async (username) => {
        onlineUsers.set(socket.id, username);
        await broadcastUserList();
    });


    socket.on("joinRoom", async (room) => {
        Array.from(socket.rooms).forEach(r => {
            if (r !== socket.id) socket.leave(r);
        });
        socket.join(room);

        // FETCH HISTORY: Get last 50 messages for this room
        try {
            const history = await Message.find({ room }).sort({ _id: 1 }).limit(50);
            socket.emit("chatHistory", history);
        } catch (err) {
            console.log("Error fetching history:", err);
        }
    });

    socket.on("sendMessage", async (data) => {
        // SAVE TO DB
        try {
            const newMessage = new Message({
                room: data.room,
                sender: data.sender,
                text: data.text,
                time: data.time
            });
            await newMessage.save();

            // Broadcast to others in the room
            socket.to(data.room).emit("receiveMessage", data);
        } catch (err) {
            console.log("Error saving message:", err);
        }
    });


    socket.on("disconnect", async () => {
        console.log("User Disconnected:", socket.id);
        onlineUsers.delete(socket.id);
        await broadcastUserList();
    });

});

app.use((req, res) => {
    res.status(404).send("404 Error: Page Not Found");
});

server.listen(9000, () => {
    console.log("Server running on port 9000");
});