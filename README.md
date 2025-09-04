# Real-time Speech-to-Text Application

A modern, real-time speech-to-text application built with Node.js, Google Cloud Speech API, and WebSockets. Features a beautiful, responsive UI with live audio visualization and instant transcription display.

## Features

- 🎤 **Real-time Speech Recognition** - Instant transcription as you speak
- 🌐 **Multi-language Support** - Support for 10+ languages
- 📊 **Audio Visualization** - Live frequency analysis and volume indicator  
- 💾 **Export Options** - Copy to clipboard or download as text file
- 📱 **Responsive Design** - Works on desktop and mobile devices
- 🔄 **Auto Reconnection** - Automatic WebSocket reconnection on connection loss
- 🎨 **Modern UI** - Beautiful gradient backgrounds and smooth animations

## Prerequisites

Before you begin, ensure you have:

1. **Node.js** (version 14 or higher)
2. **Google Cloud Platform Account** with Speech-to-Text API enabled
3. **Google Cloud Service Account** with appropriate permissions

## Google Cloud Setup

### 1. Create a Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Note your Project ID

### 2. Enable the Speech-to-Text API

1. In the Cloud Console, go to **APIs & Services > Library**
2. Search for "Speech-to-Text API"
3. Click on it and press **Enable**

### 3. Create a Service Account

1. Go to **IAM & Admin > Service Accounts**
2. Click **Create Service Account**
3. Name it (e.g., "speech-to-text-service")
4. Grant the **Speech Developer** role
5. Click **Create Key** and choose **JSON**
6. Download and save the JSON key file securely

## Installation

### 1. Clone or Download

Download this project to your local machine.

### 2. Install Dependencies

```bash
cd speech-to-text-app
npm install
```

### 3. Configure Environment

```bash
# Copy the environment template
cp .env.example .env
```

Edit the `.env` file with your Google Cloud credentials:

```env
GOOGLE_APPLICATION_CREDENTIALS=path/to/your/service-account-key.json
GOOGLE_CLOUD_PROJECT_ID=your-project-id
PORT=3000
```

**Important:** 
- Replace `path/to/your/service-account-key.json` with the actual path to your downloaded JSON key file
- Replace `your-project-id` with your Google Cloud Project ID

### 4. Start the Application

```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The application will be available at `http://localhost:3000`

## Usage

### Getting Started

1. Open your browser and navigate to `http://localhost:3000`
2. Allow microphone access when prompted
3. Click "Start Recording" to begin speech recognition
4. Speak clearly into your microphone
5. Watch as your speech is transcribed in real-time

### Features Guide

#### Language Selection
- Use the language dropdown to select your preferred language
- Supports English, Spanish, French, German, Italian, Portuguese, Japanese, Korean, and Chinese

#### Audio Visualization
- The frequency bars show your voice input in real-time
- The volume indicator displays your current speaking volume

#### Transcript Management
- **Copy**: Click the copy button to copy transcript to clipboard
- **Download**: Click the download button to save transcript as a text file
- **Clear**: Click clear to reset the transcript area

#### Connection Status
- Green dot: Connected to server
- Red dot: Disconnected (will auto-reconnect)

## Configuration Options

### Audio Settings

The application is configured for optimal audio quality:

```javascript
{
  sampleRate: 48000,      // High quality audio
  channelCount: 1,        // Mono audio
  echoCancellation: true, // Reduce echo
  noiseSuppression: true, // Reduce background noise
  autoGainControl: true   // Automatic volume adjustment
}
```

### Speech Recognition Settings

Google Speech API configuration:

```javascript
{
  encoding: 'WEBM_OPUS',           // Audio encoding
  sampleRateHertz: 48000,          // Sample rate
  languageCode: 'en-US',           // Language (configurable via UI)
  enableAutomaticPunctuation: true, // Auto punctuation
  enableWordTimeOffsets: true,     // Word timing
  model: 'latest_long',            // Latest model for better accuracy
  useEnhanced: true                // Enhanced model
}
```

## Troubleshooting

### Common Issues

#### "Could not access microphone"
- Ensure you've granted microphone permissions
- Check if another application is using the microphone
- Try refreshing the browser page

#### "Connection error"
- Check if the server is running
- Verify your internet connection
- Check browser console for detailed errors

#### "Speech recognition error"
- Verify your Google Cloud credentials are correct
- Ensure the Speech-to-Text API is enabled
- Check that your service account has the correct permissions
- Verify your `.env` file configuration

#### "No audio detected"
- Check your microphone is working
- Adjust microphone volume in system settings
- Try speaking closer to the microphone

### Debugging

Enable detailed logging by adding this to your `.env` file:

```env
DEBUG=true
```

Check the browser console and server logs for detailed error messages.

## Browser Compatibility

- **Chrome** 66+ (Recommended)
- **Firefox** 60+
- **Safari** 14.1+
- **Edge** 79+

**Note:** HTTPS is required for microphone access in production environments.

## Project Structure

```
speech-to-text-app/
├── public/
│   ├── index.html      # Main HTML file
│   ├── styles.css      # CSS styles
│   └── app.js          # Frontend JavaScript
├── server.js           # Node.js server
├── package.json        # Dependencies
├── .env.example        # Environment template
└── README.md          # This file
```

## API Limits

Google Cloud Speech-to-Text has usage limits:
- **Free tier**: 60 minutes per month
- **Paid tier**: Pay-per-use pricing

Monitor your usage in the Google Cloud Console.

## Security Notes

- Never commit your `.env` file or service account keys to version control
- Store service account keys securely
- Consider using environment variables in production
- Use HTTPS in production environments

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the package.json file for details.

## Support

For issues and questions:
1. Check this README for common solutions
2. Review the troubleshooting section
3. Check browser console for errors
4. Review server logs for backend issues

## Acknowledgments

- Google Cloud Speech-to-Text API
- Web Audio API
- WebSocket API
- Font Awesome icons
- Inter font family
