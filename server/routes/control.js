const express = require('express');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { mode, servo, angle, state } = req.body || {};

    if (!mode || (mode !== 'manual' && mode !== 'auto')) {
      return res.status(400).json({ message: 'Invalid mode. Use "manual" or "auto"' });
    }

    if (mode === 'manual') {
      if (typeof servo !== 'number' || typeof angle !== 'number') {
        return res.status(400).json({ message: 'Manual mode requires numeric servo and angle' });
      }
    }

    if (mode === 'auto') {
      if (state !== 'on' && state !== 'off') {
        return res.status(400).json({ message: 'Auto mode requires state "on" or "off"' });
      }
    }

    const mqttClient = req.app.locals.mqttClient;
    if (!mqttClient || !mqttClient.connected) {
      return res.status(503).json({ message: 'MQTT broker not connected' });
    }

    const payload = JSON.stringify(req.body);
    mqttClient.publish('robot/control', payload, { qos: 1 }, (err) => {
      if (err) {
        console.error('MQTT publish error (robot/control):', err.message);
        return res.status(500).json({ message: 'Failed to publish control command' });
      }

      console.log(`MQTT published robot/control: ${payload}`);
      return res.status(200).json({ message: 'Command published', topic: 'robot/control' });
    });
  } catch (e) {
    console.error('POST /control error:', e.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
