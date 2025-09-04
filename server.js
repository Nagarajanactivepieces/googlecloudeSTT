const express = require('express');
const WebSocket = require('ws');
const speech = require('@google-cloud/speech');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Create HTTP server
const server = require('http').createServer(app);

// Create WebSocket server
const wss = new WebSocket.Server({ server });

// Initialize Google Cloud Speech client
const speechClient = new speech.SpeechClient({
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS, // Path to your service account key
  projectId: process.env.GOOGLE_CLOUD_PROJECT_ID
});

// Speech recognition configuration
const speechConfig = {
  encoding: 'WEBM_OPUS',
  sampleRateHertz: 48000,
  languageCode: 'en-US',
  enableAutomaticPunctuation: true,
  enableWordTimeOffsets: true,
  model: 'latest_long',
  useEnhanced: true,
};

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('New WebSocket connection established');
  
  let recognizeStream = null;
  let isStreamActive = false;

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data);
      
      if (message.type === 'start') {
        console.log('Starting speech recognition stream');
        startRecognitionStream(ws);
      } else if (message.type === 'stop') {
        console.log('Stopping speech recognition stream');
        stopRecognitionStream();
      } else if (message.type === 'audio' && isStreamActive && recognizeStream) {
        // Convert base64 audio data to buffer and send to Google Speech API
        const audioBuffer = Buffer.from(message.data, 'base64');
        recognizeStream.write(audioBuffer);
      }
    } catch (error) {
      console.error('Error processing WebSocket message:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Error processing audio data'
      }));
    }
  });

  function startRecognitionStream(ws) {
    if (recognizeStream) {
      recognizeStream.destroy();
    }

    const request = {
      config: speechConfig,
      interimResults: true,
    };

    recognizeStream = speechClient
      .streamingRecognize(request)
      .on('error', (error) => {
        console.error('Speech recognition error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Speech recognition error: ' + error.message
        }));
        isStreamActive = false;
      })
      .on('data', (data) => {
        const transcript = data.results[0]?.alternatives[0]?.transcript || '';
        const isFinal = data.results[0]?.isFinal || false;
        const confidence = data.results[0]?.alternatives[0]?.confidence || 0;

        ws.send(JSON.stringify({
          type: 'transcript',
          transcript: transcript,
          isFinal: isFinal,
          confidence: confidence
        }));

        if (isFinal) {
          console.log('Final transcript:', transcript);
        }
      });

    isStreamActive = true;
    
    // Send confirmation that stream started
    ws.send(JSON.stringify({
      type: 'streamStarted',
      message: 'Speech recognition stream started'
    }));
  }

  function stopRecognitionStream() {
    if (recognizeStream) {
      recognizeStream.end();
      recognizeStream = null;
    }
    isStreamActive = false;
    
    ws.send(JSON.stringify({
      type: 'streamStopped',
      message: 'Speech recognition stream stopped'
    }));
  }

  ws.on('close', () => {
    console.log('WebSocket connection closed');
    stopRecognitionStream();
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    stopRecognitionStream();
  });
});

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Speech-to-text service is running' });
});

// Start server
server.listen(PORT, () => {
  console.log(`Speech-to-text server is running on http://localhost:${PORT}`);
  console.log('Make sure to set up your Google Cloud credentials in the .env file');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  wss.clients.forEach((ws) => {
    ws.close();
  });
  server.close(() => {
    console.log('Process terminated');
  });
});
