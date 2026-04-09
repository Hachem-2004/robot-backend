require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const mqtt = require('mqtt');
const PieceStat = require('./models/PieceStat');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/auth', require('./routes/auth'));
app.use('/stats', require('./routes/stats'));
app.use('/control', require('./routes/control'));

app.get('/', (req, res) => {
  res.send('Robot API is running');
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((e) => console.error('Mongo error', e));

const mqttUrl = `mqtts://${process.env.HIVEMQ_HOST}:${process.env.HIVEMQ_PORT}`;
const mqttClient = mqtt.connect(mqttUrl, {
  username: process.env.HIVEMQ_USER,
  password: process.env.HIVEMQ_PASS,
});
app.locals.mqttClient = mqttClient;

mqttClient.on('connect', () => {
  console.log('HiveMQ connected');
  mqttClient.subscribe('robot/color', (err) => {
    if (err) {
      console.error('MQTT subscribe error (robot/color):', err.message);
      return;
    }
    console.log('MQTT subscribed: robot/color');
  });
});

mqttClient.on('reconnect', () => {
  console.log('HiveMQ reconnecting...');
});

mqttClient.on('error', (err) => {
  console.error('HiveMQ error:', err.message);
});

mqttClient.on('close', () => {
  console.log('HiveMQ connection closed');
});

mqttClient.on('message', async (topic, payload) => {
  try {
    const text = payload.toString();
    console.log(`MQTT message on ${topic}: ${text}`);

    if (topic === 'robot/color') {
      const data = JSON.parse(text);
      const color = typeof data.color === 'string' ? data.color.trim().toLowerCase() : '';
      if (color) {
        await PieceStat.findOneAndUpdate(
          { color },
          { $inc: { count: 1 }, $set: { updatedAt: new Date() } },
          { upsert: true, new: true }
        );
        console.log('Color stored:', color);
      } else {
        console.warn('MQTT robot/color ignored: missing "color" field');
      }
    }
  } catch (e) {
    console.error('MQTT parse error:', e.message);
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});