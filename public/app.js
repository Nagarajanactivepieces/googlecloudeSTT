class SpeechToTextApp {
    constructor() {
        this.ws = null;
        this.mediaRecorder = null;
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.isRecording = false;
        this.transcriptText = '';
        this.audioChunks = [];
        
        this.initializeElements();
        this.setupEventListeners();
        this.connectWebSocket();
        this.initializeAudioVisualization();
    }

    initializeElements() {
        // Control buttons
        this.startBtn = document.getElementById('start-btn');
        this.stopBtn = document.getElementById('stop-btn');
        this.clearBtn = document.getElementById('clear-btn');
        
        // UI elements
        this.connectionStatus = document.getElementById('connection-status');
        this.transcriptArea = document.getElementById('transcript-area');
        this.interimText = document.getElementById('interim-text');
        this.languageSelect = document.getElementById('language-select');
        
        // Action buttons
        this.copyBtn = document.getElementById('copy-btn');
        this.downloadBtn = document.getElementById('download-btn');
        
        // Modal elements
        this.errorModal = document.getElementById('error-modal');
        this.errorMessage = document.getElementById('error-message');
        this.closeModal = document.getElementById('close-modal');
        this.errorOkBtn = document.getElementById('error-ok-btn');
        
        // Audio visualization
        this.audioCanvas = document.getElementById('audio-canvas');
        this.volumeBar = document.getElementById('volume-bar');
        this.canvasCtx = this.audioCanvas.getContext('2d');
    }

    setupEventListeners() {
        this.startBtn.addEventListener('click', () => this.startRecording());
        this.stopBtn.addEventListener('click', () => this.stopRecording());
        this.clearBtn.addEventListener('click', () => this.clearTranscript());
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());
        this.downloadBtn.addEventListener('click', () => this.downloadTranscript());
        
        // Modal event listeners
        this.closeModal.addEventListener('click', () => this.hideErrorModal());
        this.errorOkBtn.addEventListener('click', () => this.hideErrorModal());
        
        // Close modal when clicking outside
        this.errorModal.addEventListener('click', (e) => {
            if (e.target === this.errorModal) {
                this.hideErrorModal();
            }
        });
    }

    connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
            console.log('WebSocket connected');
            this.updateConnectionStatus('connected');
        };
        
        this.ws.onclose = () => {
            console.log('WebSocket disconnected');
            this.updateConnectionStatus('disconnected');
            // Attempt to reconnect after 3 seconds
            setTimeout(() => this.connectWebSocket(), 3000);
        };
        
        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.showError('Connection error. Please check your server.');
        };
        
        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleWebSocketMessage(data);
        };
    }

    handleWebSocketMessage(data) {
        switch (data.type) {
            case 'transcript':
                if (data.isFinal) {
                    this.addFinalTranscript(data.transcript);
                    this.clearInterimText();
                } else {
                    this.updateInterimText(data.transcript);
                }
                break;
                
            case 'streamStarted':
                console.log('Speech recognition stream started');
                break;
                
            case 'streamStopped':
                console.log('Speech recognition stream stopped');
                break;
                
            case 'error':
                this.showError(data.message);
                this.stopRecording();
                break;
        }
    }

    async startRecording() {
        try {
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    sampleRate: 48000,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

            // Set up audio context for visualization
            this.setupAudioVisualization(stream);
            
            // Set up MediaRecorder for audio streaming
            this.mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus',
                audioBitsPerSecond: 128000
            });

            this.audioChunks = [];
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.sendAudioData(event.data);
                }
            };

            this.mediaRecorder.start(100); // Send data every 100ms
            this.isRecording = true;
            
            // Update UI
            this.updateRecordingState(true);
            
            // Clear placeholder if present
            if (this.transcriptArea.querySelector('.placeholder')) {
                this.transcriptArea.innerHTML = '';
            }
            
            // Start speech recognition stream
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({
                    type: 'start',
                    language: this.languageSelect.value
                }));
            }
            
        } catch (error) {
            console.error('Error starting recording:', error);
            this.showError('Could not access microphone. Please check your permissions.');
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            
            // Stop all tracks
            const tracks = this.mediaRecorder.stream.getTracks();
            tracks.forEach(track => track.stop());
            
            this.isRecording = false;
            this.updateRecordingState(false);
            
            // Stop speech recognition stream
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({ type: 'stop' }));
            }
            
            // Clean up audio context
            if (this.audioContext) {
                this.audioContext.close();
                this.audioContext = null;
            }
        }
    }

    async sendAudioData(audioBlob) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const arrayBuffer = await audioBlob.arrayBuffer();
            const base64Data = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
            
            this.ws.send(JSON.stringify({
                type: 'audio',
                data: base64Data
            }));
        }
    }

    setupAudioVisualization(stream) {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.analyser = this.audioContext.createAnalyser();
        this.microphone = this.audioContext.createMediaStreamSource(stream);
        
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.8;
        
        this.microphone.connect(this.analyser);
        
        this.drawAudioVisualization();
    }

    initializeAudioVisualization() {
        // Set up canvas
        const canvas = this.audioCanvas;
        const ctx = this.canvasCtx;
        
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#a0aec0';
        ctx.font = '14px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('Audio visualization will appear here when recording', canvas.width / 2, canvas.height / 2);
    }

    drawAudioVisualization() {
        if (!this.isRecording || !this.analyser) return;
        
        const canvas = this.audioCanvas;
        const ctx = this.canvasCtx;
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        const draw = () => {
            if (!this.isRecording) return;
            
            requestAnimationFrame(draw);
            
            this.analyser.getByteFrequencyData(dataArray);
            
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            const barWidth = (canvas.width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;
            
            // Calculate average volume for volume bar
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            const volumePercent = (average / 255) * 100;
            this.volumeBar.style.width = volumePercent + '%';
            
            for (let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * canvas.height;
                
                const r = barHeight + 25 * (i / bufferLength);
                const g = 250 * (i / bufferLength);
                const b = 50;
                
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
                
                x += barWidth + 1;
            }
        };
        
        draw();
    }

    addFinalTranscript(text) {
        if (!text.trim()) return;
        
        this.transcriptText += (this.transcriptText ? ' ' : '') + text.trim();
        
        const transcriptDiv = document.createElement('div');
        transcriptDiv.className = 'final-transcript';
        transcriptDiv.textContent = text.trim();
        
        this.transcriptArea.appendChild(transcriptDiv);
        this.transcriptArea.scrollTop = this.transcriptArea.scrollHeight;
    }

    updateInterimText(text) {
        if (this.interimText) {
            this.interimText.textContent = text || '';
        }
    }

    clearInterimText() {
        if (this.interimText) {
            this.interimText.textContent = '';
        }
    }

    clearTranscript() {
        this.transcriptText = '';
        this.transcriptArea.innerHTML = `
            <div class="placeholder">
                <i class="fas fa-microphone-slash"></i>
                <p>Click "Start Recording" to begin speech recognition</p>
                <small>Make sure to allow microphone access when prompted</small>
            </div>
        `;
        this.clearInterimText();
    }

    updateRecordingState(isRecording) {
        this.startBtn.disabled = isRecording;
        this.stopBtn.disabled = !isRecording;
        
        const controlPanel = document.querySelector('.control-panel');
        if (isRecording) {
            controlPanel.classList.add('recording');
        } else {
            controlPanel.classList.remove('recording');
        }
    }

    updateConnectionStatus(status) {
        this.connectionStatus.className = `status ${status}`;
        const statusText = this.connectionStatus.querySelector('span');
        statusText.textContent = status === 'connected' ? 'Connected' : 'Disconnected';
    }

    async copyToClipboard() {
        if (!this.transcriptText.trim()) {
            this.showError('No transcript to copy.');
            return;
        }
        
        try {
            await navigator.clipboard.writeText(this.transcriptText);
            
            // Visual feedback
            const originalIcon = this.copyBtn.innerHTML;
            this.copyBtn.innerHTML = '<i class="fas fa-check"></i>';
            
            setTimeout(() => {
                this.copyBtn.innerHTML = originalIcon;
            }, 2000);
            
        } catch (error) {
            console.error('Failed to copy text:', error);
            this.showError('Failed to copy text to clipboard.');
        }
    }

    downloadTranscript() {
        if (!this.transcriptText.trim()) {
            this.showError('No transcript to download.');
            return;
        }
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        const filename = `transcript_${timestamp}.txt`;
        
        const blob = new Blob([this.transcriptText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    showError(message) {
        this.errorMessage.textContent = message;
        this.errorModal.classList.remove('hidden');
    }

    hideErrorModal() {
        this.errorModal.classList.add('hidden');
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SpeechToTextApp();
});
