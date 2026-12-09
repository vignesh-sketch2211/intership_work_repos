
io.on("connection", (socket) => {
  console.log("A user connected");
  console.log("socket id:", socket.id);
  socket.on("disconnect", () => {
    console.log("A user disconnected");
  });
});
