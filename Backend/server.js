const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const app = express();
const port = process.env.PORT || 3000;
const helmet = require('helmet');
const http=require('http').createServer(app);
const {server}=require('socket.io');

server(http);

app.use(helmet());
app.use(cookieParser());


connectDB();

const server=http.createServer(app);
const io=new server(server,{
  cors:{
    origin:'*',
    methods:['GET','POST']
  }
});

io.on("connection",(socket)=>{
  console.log("A user connected");
  console.log("socket id:",socket.id);
  socket.on("disconnect",()=>{
    console.log("A user disconnected");
  })
})



io.PORT=process.env.PORT||3000;

app.use(cors());
app.use(express.json());
app.use('/tasks', require('./routes/Taskroutes'));
app.use('/auth', require('./routes/authRounter'));
app.use('/ai', require('./routes/aiRounter'));
app.use('/api', require('./routes/uploadRounter'));

app.get('/api', (req, res) => {
  res.send('Get api working');
});

app.listen(port, () => {
  console.log(`Server running on ${port}`);
});
