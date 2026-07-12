const App = {
    state: {
        stream: null,
        facingMode: 'environment',
        isProcessing: false
    },

    async init() {
        this.cacheDOM();
        this.checkProtocol(); // Kiểm tra HTTPS
        this.bindEvents();
        
        // Đợi một chút để UI ổn định rồi mở camera
        setTimeout(() => this.startCamera(), 500);
    },

    cacheDOM() {
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('canvas');
        this.resultArea = document.getElementById('result-text');
        this.loader = document.getElementById('ocr-loader');
        this.statusText = document.getElementById('status-text');
        this.permissionScreen = document.getElementById('permission-screen');
        this.errMsg = document.getElementById('error-message');
        this.httpsWarning = document.getElementById('https-warning');
    },

    checkProtocol() {
        if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
            this.httpsWarning.style.display = 'block';
        }
    },

    bindEvents() {
        document.getElementById('capture-btn').onclick = () => this.performOCR();
        document.getElementById('switch-camera').onclick = () => this.switchCamera();
        document.getElementById('copy-btn').onclick = () => this.copyToClipboard();
        document.getElementById('retry-permission').onclick = () => this.startCamera();
        document.getElementById('theme-toggle').onclick = () => document.body.classList.toggle('dark');
    },

    async startCamera() {
        this.permissionScreen.style.display = 'none';
        
        if (this.state.stream) {
            this.state.stream.getTracks().forEach(t => t.stop());
        }

        // Cấu hình đơn giản nhất để tăng khả năng tương thích
        const constraints = {
            video: {
                facingMode: this.state.facingMode,
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        };

        try {
            this.state.stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.video.srcObject = this.state.stream;
            
            // Một số trình duyệt yêu cầu gọi play() rõ ràng
            await this.video.play();
            
            console.log("Camera started successfully");
        } catch (err) {
            console.error("Camera error:", err);
            this.permissionScreen.style.display = 'flex';
            
            if (err.name === 'NotAllowedError') {
                this.errMsg.innerText = "Bạn đã chặn camera. Hãy vào cài đặt trình duyệt để mở lại.";
            } else {
                this.errMsg.innerText = "Không thể tìm thấy camera hoặc lỗi phần cứng.";
            }
        }
    },

    async switchCamera() {
        this.state.facingMode = this.state.facingMode === 'user' ? 'environment' : 'user';
        await this.startCamera();
    },

    async performOCR() {
        if (this.state.isProcessing || !this.state.stream) return;

        const ctx = this.canvas.getContext('2d');
        this.canvas.width = this.video.videoWidth;
        this.canvas.height = this.video.videoHeight;
        ctx.drawImage(this.video, 0, 0);
        
        const image = this.canvas.toDataURL('image/jpeg', 0.8);
        this.toggleLoading(true);

        try {
            const worker = await Tesseract.createWorker('vie+eng');
            const { data: { text } } = await worker.recognize(image);
            await worker.terminate();

            this.resultArea.value = text.trim();
            this.showToast("Quét thành công!");
        } catch (err) {
            this.showToast("Lỗi OCR", "error");
        } finally {
            this.toggleLoading(false);
        }
    },

    toggleLoading(show) {
        this.state.isProcessing = show;
        this.loader.style.display = show ? 'flex' : 'none';
    },

    showToast(msg) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerText = msg;
        document.getElementById('toast-container').appendChild(toast);
        setTimeout(() => toast.remove(), 2000);
    },

    copyToClipboard() {
        navigator.clipboard.writeText(this.resultArea.value);
        this.showToast("Đã copy!");
    }
};

window.onload = () => App.init();