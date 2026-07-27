const RECOMMENDATIONS = {
    nv: `
        <strong>Status:</strong> Umumnya jinak (tahi lalat biasa).
        <br><strong>Pencegahan:</strong> Lakukan pemeriksaan kulit mandiri secara rutin (metode ABCDE - Asymmetry, Border, Color, Diameter, Evolving). Lindungi kulit dari paparan sinar UV berlebih.
        <br><strong>Penanggulangan:</strong> Umumnya tidak berbahaya. Namun, jika Anda melihat ada perubahan pada bentuk, ukuran, warna, atau terasa gatal/berdarah, <strong>segera periksakan ke dokter</strong> untuk menyingkirkan kemungkinan melanoma.
    `,
    mel: `
        <strong>Status:</strong> Berpotensi serius (kanker kulit melanoma).
        <br><strong>Pencegahan:</strong> Gunakan tabir surya setiap hari (SPF 30+), hindari jam puncak sinar matahari (10 pagi - 4 sore), dan kenakan pakaian pelindung.
        <br><strong>Penanggulangan:</strong> <strong>SANGAT PENTING untuk segera berkonsultasi dengan dokter kulit (dermatologis).</strong> Deteksi dini adalah kunci keberhasilan perawatan. Jangan menunda pemeriksaan.
    `,
    bkl: `
        <strong>Status:</strong> Jinak (seperti keratosis seboroik).
        <br><strong>Pencegahan:</strong> Tidak sepenuhnya dapat dicegah, seringkali berkaitan dengan faktor genetik dan penuaan.
        <br><strong>Penanggulangan:</strong> Umumnya tidak memerlukan perawatan medis karena bersifat jinak. Jika lesi terasa gatal, iritasi, atau mengganggu secara kosmetik, dokter dapat menghilangkannya dengan prosedur sederhana.
    `,
    bcc: `
        <strong>Status:</strong> Kanker kulit (karsinoma sel basal).
        <br><strong>Pencegahan:</strong> Perlindungan ketat dari sinar UV adalah kuncinya. Gunakan tabir surya dan hindari paparan matahari berlebih.
        <br><strong>Penanggulangan:</strong> <strong>Segera konsultasikan dengan dokter.</strong> BCC biasanya tumbuh lambat dan sangat dapat disembuhkan jika ditangani sejak dini, seringkali melalui pembedahan kecil atau perawatan topikal.
    `,
    akiec: `
        <strong>Status:</strong> Pra-kanker (keratosis aktinik).
        <br><strong>Pencegahan:</strong> Disebabkan oleh kerusakan akibat sinar matahari. Perlindungan UV yang ketat (tabir surya, topi, pakaian pelindung) sangat penting.
        <br><strong>Penanggulangan:</strong> <strong>Penting untuk diperiksa oleh dokter.</strong> Lesi ini memiliki potensi untuk berkembang menjadi kanker kulit. Perawatan mungkin termasuk krioterapi (pembekuan), krim resep, atau terapi lainnya.
    `,
    vasc: `
        <strong>Status:</strong> Umumnya jinak (lesi vaskular seperti angioma).
        <br><strong>Pencegahan:</strong> Umumnya tidak dapat dicegah, seringkali bersifat bawaan atau berkembang seiring bertambahnya usia.
        <br><strong>Penanggulangan:</strong> Biasanya tidak berbahaya dan tidak memerlukan perawatan. Jika mudah berdarah atau mengganggu secara kosmetik, dokter dapat menanganinya (misalnya dengan laser).
    `,
    df: `
        <strong>Status:</strong> Jinak (dermatofibroma).
        <br><strong>Pencegahan:</strong> Tidak dapat dicegah. Sering muncul setelah cedera ringan pada kulit (seperti gigitan serangga).
        <br><strong>Penanggulangan:</strong> Tidak berbahaya dan tidak memerlukan perawatan. Lesi ini biasanya keras saat disentuh. <strong>Konsultasikan dengan dokter</strong> hanya untuk memastikan diagnosis yang benar.
    `,
    default: `
        <strong>Rekomendasi:</strong> Silakan konsultasikan hasil prediksi ini dengan dokter kulit profesional untuk evaluasi lebih lanjut.
    `
};

const CLASS_NAMES = ['akiec', 'bcc', 'bkl', 'df', 'mel', 'nv', 'vasc'];
const FULL_CLASS_NAMES = {
    nv: 'Melanocytic nevi',
    mel: 'Melanoma',
    bkl: 'Benign keratosis-like lesions',
    bcc: 'Basal cell carcinoma',
    akiec: 'Actinic keratoses',
    vasc: 'Vascular lesions',
    df: 'Dermatofibroma'
};

let model = null;
let modelLoaded = false;
let modelLoadingPromise = null;

async function loadModel() {
    if (modelLoadingPromise) {
        return modelLoadingPromise;
    }

    modelLoadingPromise = (async () => {
        const candidates = [
            `${window.location.origin}/best.onnx`,
            new URL('./best.onnx', window.location.href).toString(),
            '/best.onnx',
            'best.onnx'
        ];

        console.log('🌐 Current location:', window.location.href);
        console.log('📦 Model candidates:', candidates);

        let lastError = null;

        for (const modelUrl of [...new Set(candidates)]) {
            try {
                console.log('🔎 Trying to load model from:', modelUrl);
                const res = await fetch(modelUrl, { method: 'HEAD' });
                console.log('📡 Fetch status for', modelUrl, res.status, res.ok);

                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                model = await ort.InferenceSession.create(modelUrl);
                modelLoaded = true;
                console.log('✅ ONNX model loaded from:', modelUrl);
                return model;
            } catch (error) {
                lastError = error;
                console.warn(`⚠️ Failed for ${modelUrl}:`, error.message);
            }
        }

        console.error('❌ Failed to load ONNX model:', lastError);
        showError('Gagal memuat model. Pastikan file best.onnx dan best.onnx.data ada di root project dan server sedang berjalan.');
        return null;
    })();

    return modelLoadingPromise;
}

async function ensureModelLoaded() {
    if (modelLoaded && model) {
        return model;
    }

    console.log('⏳ Model is still loading or not ready, waiting...');
    return loadModel();
}

function preprocessImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const size = 640;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, size, size);

                const imageData = ctx.getImageData(0, 0, size, size).data;
                const input = new Float32Array(1 * 3 * size * size);

                for (let i = 0; i < imageData.length; i += 4) {
                    const pixelIndex = i / 4;
                    const r = imageData[i] / 255.0;
                    const g = imageData[i + 1] / 255.0;
                    const b = imageData[i + 2] / 255.0;

                    input[pixelIndex] = r;
                    input[size * size + pixelIndex] = g;
                    input[2 * size * size + pixelIndex] = b;
                }

                resolve(input);
            };
            img.onerror = () => reject(new Error('Gagal membaca gambar'));
            img.src = event.target.result;
        };
        reader.onerror = () => reject(new Error('Gagal membaca file'));
        reader.readAsDataURL(file);
    });
}

function softmax(values) {
    const max = Math.max(...values);
    const exps = values.map((value) => Math.exp(value - max));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((value) => value / sum);
}

async function predictImage(imageData) {
    if (!modelLoaded || !model) {
        console.warn('⚠️ Model not ready yet.');
        showError('Model belum dimuat. Silakan refresh halaman.');
        return null;
    }

    try {
        console.log('🧠 Starting inference...');
        const feeds = { images: new ort.Tensor('float32', imageData, [1, 3, 640, 640]) };
        console.log('📥 Input tensor shape:', feeds.images.dims);
        const results = await model.run(feeds);
        console.log('📤 Raw inference results:', results);
        const outputTensor = results[Object.keys(results)[0]];
        const output = Array.from(outputTensor.data ?? outputTensor);
        console.log('📊 Output values:', output);
        const probs = softmax(output);
        console.log('📈 Softmax probabilities:', probs);

        const predictions = {};
        for (let i = 0; i < CLASS_NAMES.length; i += 1) {
            predictions[CLASS_NAMES[i]] = probs[i];
        }

        return predictions;
    } catch (error) {
        console.error('❌ Inference error:', error);
        showError('Gagal melakukan prediksi. Lihat console browser untuk detail.');
        return null;
    }
}

function showError(message) {
    const errorDiv = document.getElementById('error-msg');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
}

function hideError() {
    document.getElementById('error-msg').style.display = 'none';
}

function showLoading() {
    document.getElementById('loading-msg').style.display = 'block';
    document.getElementById('analyze-btn').disabled = true;
}

function hideLoading() {
    document.getElementById('loading-msg').style.display = 'none';
    document.getElementById('analyze-btn').disabled = false;
}

function displayAllPredictions(predictions) {
    const predictionsContainer = document.getElementById('all-predictions');
    predictionsContainer.innerHTML = '';
    
    // Sort predictions by confidence (highest first)
    const sortedPredictions = Object.entries(predictions)
        .sort(([, a], [, b]) => b - a);
    const topThreePredictions = sortedPredictions.slice(0, 3);
    
    topThreePredictions.forEach(([className, confidence], index) => {
        const percentage = (confidence * 100).toFixed(2);
        const fullName = FULL_CLASS_NAMES[className] || className;
        
        const predictionItem = document.createElement('div');
        predictionItem.style.marginBottom = '10px';
        predictionItem.style.padding = '8px';
        predictionItem.style.backgroundColor = '#f5f5f5';
        predictionItem.style.borderRadius = '4px';
        
        predictionItem.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <strong>${index + 1}. ${fullName}</strong>
                <span style="color: #0066cc; font-weight: bold;">${percentage}%</span>
            </div>
            <div style="background-color: #e0e0e0; height: 20px; border-radius: 4px; overflow: hidden;">
                <div style="background-color: #0066cc; height: 100%; width: ${percentage}%; transition: width 0.3s;"></div>
            </div>
        `;
        predictionsContainer.appendChild(predictionItem);
    });
}

function displayResults(file, predictions) {
    const topLabel = Object.keys(predictions).reduce((a, b) => (predictions[a] > predictions[b] ? a : b));
    const topConfidence = (predictions[topLabel] * 100).toFixed(2);
    const fullLabel = FULL_CLASS_NAMES[topLabel] || topLabel;
    const recommendation = RECOMMENDATIONS[topLabel] || RECOMMENDATIONS.default;

    document.getElementById('result-image').src = URL.createObjectURL(file);
    document.getElementById('predicted-label').textContent = fullLabel;
    document.getElementById('confidence-score').textContent = `${topConfidence}%`;
    document.getElementById('recommendation-text').innerHTML = recommendation;
    
    // Display all predictions with visualization
    displayAllPredictions(predictions);
    
    document.getElementById('result-card').classList.add('show');
}

document.getElementById('file-upload').addEventListener('change', function () {
    const fileName = this.files[0] ? this.files[0].name : 'Tidak ada file yang dipilih';
    document.getElementById('file-name').textContent = fileName;
    hideError();
});

document.getElementById('upload-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    hideError();

    const fileInput = document.getElementById('file-upload');
    if (!fileInput.files || fileInput.files.length === 0) {
        showError('Pilih gambar terlebih dahulu');
        return;
    }

    const file = fileInput.files[0];
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
        showError('Format gambar harus JPG, JPEG, atau PNG');
        return;
    }

    showLoading();

    try {
        await ensureModelLoaded();
        const imageData = await preprocessImage(file);
        const predictions = await predictImage(imageData);
        if (predictions) {
            displayResults(file, predictions);
        }
    } catch (error) {
        console.error('❌ Submit handler error:', error);
        showError(`Error: ${error.message}`);
    } finally {
        hideLoading();
    }
});

window.addEventListener('load', () => {
    loadModel().catch((error) => {
        console.error('❌ Initial model load failed:', error);
    });
});
