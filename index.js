const express = require('express')
const app = express()
const cors = require('cors')
require('dotenv').config()
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGO_URI, { dbName: 'exercisetracker'});

app.use(cors())
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'))
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

const userSchema = new mongoose.Schema(
  {
    username: String
  }
)
//mongoose.Schema.Types.ObjectId | ref: 'User'
const exerciseSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true
    },
    description: String,
    duration: Number,
    date: Date
  }
)

let User = mongoose.model('User', userSchema);
let Exercise = mongoose.model('Exercise', exerciseSchema);


app.post('/api/users', async function(req, res) {
  try {
    console.log(req.body);
    const newUser = await User.create({ username: req.body.username });
    res.json({username: newUser.username, _id: newUser._id});
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error'})
  }
  
});

app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}, '_id username'); // Only return _id and username fields
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/users/:_id/exercises', async function(req, res) {
  const id = req.params._id;
  const { description, duration, date } = req.body; 
  try {
    const user = await User.findById(id);
    if (!user) {
      res.send("Could not find user")
    } else {
      const newExercise = await Exercise.create({ 
        userId: user._id,
        description,
        duration,
        date: date ? new Date(date) : new Date()
      });
      res.json({
        _id: user._id,
        username: user.username,
        description: newExercise.description,
        duration: newExercise.duration,
        date: new Date(newExercise.date).toDateString()
      })
    }
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error'})
  }
  
});

app.get("/api/users/:_id/logs", async function(req, res) {
  const { from, to, limit } = req.query;
  const id = req.params._id;
  const user = await User.findById(id);
  if (!user) {
    res.send("Could not find user")
    return;
  } 
  let dateObj = {}
  if (from) {
    dateObj["$gte"] = new Date(from)
  }
  if (to) {
    dateObj["$lte"] = new Date(to)
  }
  let filter = {
    userId: id
  }
  if (from || to) {
    filter.date = dateObj
  }
  
  const exercises = await Exercise.find(filter).limit(+limit ?? 500);
  
  const log = exercises.map(e => ({
    description: e.description,
    duration: e.duration,
    date: e.date.toDateString()
  }))

  res.json({
    username: user.username,
    count: exercises.length,
    _id: user._id,
    log
  })
    
    
})

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
